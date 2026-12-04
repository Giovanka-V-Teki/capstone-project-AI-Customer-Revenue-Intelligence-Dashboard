"""Read-only, source-grounded answers for Ask the Data."""

import unicodedata
from typing import Any

from services import (
    crm_service,
    marketing_service,
    product_service,
    sales_service,
)
from services.common import DateRange, response


def _normalize(question: str) -> str:
    normalized = unicodedata.normalize("NFKD", question.casefold())
    return "".join(
        character
        for character in normalized
        if not unicodedata.combining(character)
    )


def _has(text: str, *terms: str) -> bool:
    return any(term in text for term in terms)


def _number(value: Any) -> str:
    if value is None:
        return "Data Not Available"
    try:
        return f"{float(value):,.0f}"
    except (TypeError, ValueError):
        return str(value)


def _currency(value: Any) -> str:
    if value is None:
        return "Data Not Available"
    try:
        return f"Rp {_number(value)}"
    except (TypeError, ValueError):
        return str(value)


def _metric(
    label_id: str,
    label_en: str,
    value: Any,
    value_format: str = "count",
) -> dict[str, Any]:
    return {
        "label_id": label_id,
        "label_en": label_en,
        "value": value,
        "format": value_format,
    }


def _column(
    key: str,
    label_id: str,
    label_en: str,
    value_format: str = "text",
) -> dict[str, str]:
    return {
        "key": key,
        "label_id": label_id,
        "label_en": label_en,
        "format": value_format,
    }


def _answer(
    *,
    role: str,
    answer_id: str,
    answer_en: str,
    sources: list[str],
    metrics: list[dict[str, Any]] | None = None,
    rows: list[dict[str, Any]] | None = None,
    columns: list[dict[str, str]] | None = None,
    note_id: str = "",
    note_en: str = "",
    status: str = "OK",
) -> dict[str, Any]:
    data = {
        "dashboard_role": role,
        "answer_id": answer_id,
        "answer_en": answer_en,
        "metrics": metrics or [],
        "rows": rows or [],
        "columns": columns or [],
        "source_tables": sources,
        "note_id": note_id,
        "note_en": note_en,
    }
    return response(data, answer_en, status=status)


def _unsupported(question: str, role: str) -> dict[str, Any]:
    answer_id = (
        "Saya belum memiliki metrik terverifikasi untuk pertanyaan ini. "
        "Coba tanyakan jumlah pelanggan, revenue/transaksi, segmen pelanggan, "
        "prediksi churn, CLV tersimpan, performa campaign/channel, penjualan "
        "produk/cabang, atau produk yang dibeli bersama."
    )
    answer_en = (
        "I do not have a verified metric for that question yet. Try asking about "
        "customer counts, revenue/transactions, customer segments, stored churn "
        "predictions or CLV, campaign/channel performance, product/branch sales, "
        "or observed product co-purchases."
    )
    unsupported_business_metric = _has(
        _normalize(question),
        "renewal",
        "perpanjangan",
        "consent",
        "eligibility",
        "eligible",
        "kelayakan",
        "revenue at risk",
        "rfm",
        "lifecycle",
        "siklus hidup",
    )
    if unsupported_business_metric:
        answer_id = (
            "Metrik tersebut belum memiliki aturan atau output tervalidasi "
            "di database. Ask the Data tidak akan mengarang eligibility, "
            "renewal, consent, RFM, atau lifecycle."
        )
        answer_en = (
            "That metric has no validated rule or output in the database. "
            "Ask the Data will not invent eligibility, renewal, consent, RFM, "
            "or lifecycle results."
        )
    return _answer(
        role=role,
        answer_id=answer_id,
        answer_en=answer_en,
        sources=[],
        status="PARTIAL",
    )


def answer_question(question: str, *, role: str) -> dict[str, Any]:
    """Resolve supported question intents to fixed, read-only analytics."""
    text = _normalize(question)
    dates = DateRange(None, None)

    if _has(
        text,
        "siapa",
        "pelanggan mana",
        "customer who",
        "which customer",
        "which customers",
    ):
        return _unsupported(question, role)

    if _has(
        text,
        "renewal",
        "perpanjangan",
        "consent",
        "eligibility",
        "eligible",
        "kelayakan",
        "revenue at risk",
        "rfm",
        "lifecycle",
        "siklus hidup",
    ):
        return _unsupported(question, role)

    if _has(text, "segmen", "segment", "audience", "audiens"):
        result = marketing_service.get_audience_segments(dates)["data"]
        rows = result["segments"]
        return _answer(
            role=role,
            answer_id=(
                f"Database mencakup {_number(result['total_customers'])} pelanggan "
                f"pada snapshot {result['as_of_date']}; jumlah per segmen ditampilkan."
            ),
            answer_en=(
                f"The database contains {_number(result['total_customers'])} customers "
                f"as of {result['as_of_date']}; counts by segment are shown."
            ),
            metrics=[
                _metric("Total pelanggan", "Total customers", result["total_customers"]),
                _metric(
                    "Batas monetary Loyal",
                    "Loyal monetary threshold",
                    result["parameters"]["loyal_monetary_threshold"],
                    "currency",
                ),
            ],
            rows=rows,
            columns=[
                _column("segment", "Segmen", "Segment"),
                _column("customer_count", "Pelanggan", "Customers", "count"),
                _column("customer_share", "Persentase", "Share", "percent"),
            ],
            sources=[
                "crm_customers",
                "transactions",
                "membership_history",
                "dataset_churn_predicted",
            ],
            note_id=result["definitions_note_id"],
            note_en=result["definitions_note"],
            status="OK" if result["total_customers"] else "PARTIAL",
        )

    if _has(text, "churn", "berisiko", "risiko churn", "risk of churn"):
        result = crm_service.get_churn()["data"]
        classes = result["class_distribution"]
        predicted_churn = next(
            (row for row in classes if row["churn_pred"] == 1),
            None,
        )
        scored_customers = result["overall_probability"]["scored_customers"]
        predicted_count = predicted_churn["customers"] if predicted_churn else 0
        predicted_share = (
            predicted_count / scored_customers if scored_customers else None
        )
        return _answer(
            role=role,
            answer_id=(
                f"Model tersimpan memprediksi churn (churn_pred=1) untuk "
                f"{_number(predicted_count)} dari {_number(scored_customers)} pelanggan."
            ),
            answer_en=(
                f"The stored model predicts churn (churn_pred=1) for "
                f"{_number(predicted_count)} of {_number(scored_customers)} customers."
            ),
            metrics=[
                _metric(
                    "Prediksi churn = 1",
                    "Stored churn prediction = 1",
                    predicted_count,
                ),
                _metric(
                    "Porsi prediksi churn = 1",
                    "Share with churn prediction = 1",
                    predicted_share,
                    "percent",
                ),
                _metric(
                    "Rata-rata probabilitas churn",
                    "Average churn probability",
                    result["overall_probability"]["average_churn_probability"],
                    "percent",
                ),
            ],
            rows=classes,
            columns=[
                _column("churn_pred", "Kelas tersimpan", "Stored class"),
                _column("customers", "Pelanggan", "Customers", "count"),
                _column(
                    "average_churn_probability",
                    "Rata-rata probabilitas",
                    "Average probability",
                    "percent",
                ),
            ],
            sources=["dataset_churn_predicted"],
            note_id="Kelas 1 adalah prediksi model tersimpan; ini bukan label risiko tinggi yang ditetapkan ulang.",
            note_en="Class 1 is the stored model prediction; it is not a newly defined high-risk band.",
        )

    if _has(text, "clv", "customer lifetime value", "nilai seumur hidup pelanggan"):
        result = crm_service.get_clv()["data"]["stored_clv"]
        return _answer(
            role=role,
            answer_id=(
                f"Rata-rata CLV tersimpan adalah {_currency(result['average_existing_clv'])} "
                f"untuk {_number(result['customers_with_clv'])} pelanggan."
            ),
            answer_en=(
                f"Average stored CLV is {_currency(result['average_existing_clv'])} "
                f"across {_number(result['customers_with_clv'])} customers."
            ),
            metrics=[
                _metric(
                    "Pelanggan dengan CLV",
                    "Customers with CLV",
                    result["customers_with_clv"],
                ),
                _metric(
                    "Rata-rata CLV tersimpan",
                    "Average stored CLV",
                    result["average_existing_clv"],
                    "currency",
                ),
                _metric(
                    "Median CLV tersimpan",
                    "Median stored CLV",
                    result["median_existing_clv"],
                    "currency",
                ),
                _metric(
                    "CLV maksimum",
                    "Maximum CLV",
                    result["maximum_existing_clv"],
                    "currency",
                ),
            ],
            sources=["hasil_clv_per_pelanggan"],
            note_id="Nilai CLV mengikuti hasil tersimpan; tidak dihitung ulang dan tidak dibagi ke segmen tanpa aturan yang disetujui.",
            note_en="CLV values are read as stored; they are not recalculated or assigned to unapproved segments.",
        )

    if _has(text, "campaign", "kampanye"):
        if _has(text, "revenue", "pendapatan", "omzet"):
            result = marketing_service.get_campaign_revenue(dates)["data"]
            return _answer(
                role=role,
                answer_id=(
                    f"Total revenue transaksi selesai adalah "
                    f"{_currency(result['overall_revenue'])}. Revenue per campaign "
                    "tidak tersedia karena relasi atribusi campaign-transaksi belum terverifikasi."
                ),
                answer_en=(
                    f"Total completed-transaction revenue is "
                    f"{_currency(result['overall_revenue'])}. Per-campaign revenue "
                    "is unavailable because no campaign-to-transaction attribution key is verified."
                ),
                metrics=[
                    _metric(
                        "Total revenue transaksi selesai",
                        "Total completed revenue",
                        result["overall_revenue"],
                        "currency",
                    ),
                    _metric(
                        "Revenue teratribusi ke campaign",
                        "Campaign-attributed revenue",
                        result["attributed_revenue"],
                        "currency",
                    ),
                    _metric(
                        "Transaksi teratribusi",
                        "Attributed transactions",
                        result["attributed_transactions"],
                    ),
                ],
                sources=["transactions", "campaign_history", "digital_interactions"],
                note_id=result["reason_id"],
                note_en=result["reason"],
                status="PARTIAL",
            )

        if _has(text, "channel", "saluran"):
            rows = marketing_service.get_channel_performance(dates)["data"]
            return _answer(
                role=role,
                answer_id="Ringkasan respons dan konversi campaign per channel ditampilkan berdasarkan baris exposure.",
                answer_en="Campaign response and conversion by channel are shown using exposure rows.",
                rows=rows,
                columns=[
                    _column("channel", "Channel", "Channel"),
                    _column("campaign_exposures", "Exposure", "Exposures", "count"),
                    _column("response_events", "Respons", "Responses", "count"),
                    _column("conversion_events", "Konversi", "Conversions", "count"),
                    _column("response_rate_per_exposure", "Rate respons", "Response rate", "percent"),
                    _column("conversion_rate_per_exposure", "Rate konversi", "Conversion rate", "percent"),
                ],
                sources=["campaign_history"],
                note_id="Rate dihitung per baris exposure, bukan atribusi transaksi.",
                note_en="Rates use exposure rows as denominator; they are not transaction attribution.",
            )

        if _has(text, "response rate", "response", "respons", "conversion", "konversi"):
            rows = marketing_service.get_campaigns(dates)["data"]
            metric_key = (
                "conversion_rate_per_exposure"
                if _has(text, "conversion", "konversi")
                else "response_rate_per_exposure"
            )
            ordered_rows = sorted(
                rows,
                key=lambda row: row[metric_key] or 0,
                reverse=True,
            )
            leader = ordered_rows[0] if ordered_rows else None
            metric_label_id = (
                "Rate konversi tertinggi"
                if metric_key == "conversion_rate_per_exposure"
                else "Rate respons tertinggi"
            )
            metric_label_en = (
                "Highest conversion rate"
                if metric_key == "conversion_rate_per_exposure"
                else "Highest response rate"
            )
            value = leader[metric_key] if leader else None
            answer_id = (
                f"Tipe campaign dengan {metric_label_id.lower()} adalah "
                f"{leader['campaign_type']} ({value:.1%})."
                if leader and value is not None
                else "Data performa tipe campaign tidak tersedia."
            )
            answer_en = (
                f"The campaign type with the highest "
                f"{'conversion' if metric_key == 'conversion_rate_per_exposure' else 'response'} "
                f"rate is {leader['campaign_type']} ({value:.1%})."
                if leader and value is not None
                else "Campaign-type performance data is unavailable."
            )
            return _answer(
                role=role,
                answer_id=answer_id,
                answer_en=answer_en,
                metrics=[
                    _metric(
                        metric_label_id,
                        metric_label_en,
                        value,
                        "percent",
                    )
                ],
                rows=ordered_rows[:5],
                columns=[
                    _column("campaign_type", "Tipe campaign", "Campaign type"),
                    _column("campaign_exposures", "Exposure", "Exposures", "count"),
                    _column("response_events", "Respons", "Responses", "count"),
                    _column("conversion_events", "Konversi", "Conversions", "count"),
                    _column("response_rate_per_exposure", "Rate respons", "Response rate", "percent"),
                    _column("conversion_rate_per_exposure", "Rate konversi", "Conversion rate", "percent"),
                ],
                sources=["campaign_history"],
                note_id="Data dikelompokkan menurut campaign_type; rate menggunakan jumlah baris exposure sebagai denominator.",
                note_en="Data is grouped by campaign_type; rates use exposure-row counts as denominator.",
            )

        result = marketing_service.get_overview(dates)["data"]
        response_count = (
            result["unique_responders"]
            if _has(text, "pelanggan", "customer")
            else result["response_events"]
        )
        response_label_id = (
            "Pelanggan unik yang merespons"
            if _has(text, "pelanggan", "customer")
            else "Event respons"
        )
        response_label_en = (
            "Unique customers responding"
            if _has(text, "pelanggan", "customer")
            else "Response events"
        )
        return _answer(
            role=role,
            answer_id=(
                f"Terdapat {_number(result['total_campaign_exposures'])} baris exposure "
                f"campaign dan {_number(result['unique_audience_reach'])} pelanggan unik."
            ),
            answer_en=(
                f"There are {_number(result['total_campaign_exposures'])} campaign exposure "
                f"rows and {_number(result['unique_audience_reach'])} unique customers reached."
            ),
            metrics=[
                _metric("Baris exposure", "Exposure rows", result["total_campaign_exposures"]),
                _metric("Pelanggan unik terjangkau", "Unique customers reached", result["unique_audience_reach"]),
                _metric(response_label_id, response_label_en, response_count),
                _metric("Event konversi", "Conversion events", result["conversion_events"]),
            ],
            sources=["campaign_history"],
            note_id="Exposure, respons, dan konversi adalah hitungan event pada campaign_history; tidak sama dengan atribusi revenue.",
            note_en="Exposure, response, and conversion are event counts from campaign_history, not attributed revenue.",
        )

    if _has(text, "cabang", "branch"):
        rows = sales_service.get_branches(dates)["data"]
        by_transactions = _has(text, "transaksi", "transaction", "order")
        key = "total_transactions" if by_transactions else "total_revenue"
        ordered_rows = sorted(rows, key=lambda row: row[key] or 0, reverse=True)
        leader = ordered_rows[0] if ordered_rows else None
        if by_transactions:
            metric_id = "Transaksi selesai"
            metric_en = "Completed transactions"
            value = leader[key] if leader else 0
            answer_id = (
                f"Cabang dengan transaksi selesai terbanyak adalah {leader['branch_name']} "
                f"({_number(value)} transaksi)." if leader else "Tidak ada data transaksi cabang."
            )
            answer_en = (
                f"The branch with the most completed transactions is {leader['branch_name']} "
                f"({_number(value)} transactions)." if leader else "No branch transaction data is available."
            )
            fmt = "count"
        else:
            metric_id = "Revenue"
            metric_en = "Revenue"
            value = leader[key] if leader else 0
            answer_id = (
                f"Cabang dengan revenue tertinggi adalah {leader['branch_name']} "
                f"({_currency(value)})." if leader else "Tidak ada data revenue cabang."
            )
            answer_en = (
                f"The highest-revenue branch is {leader['branch_name']} "
                f"({_currency(value)})." if leader else "No branch revenue data is available."
            )
            fmt = "currency"
        return _answer(
            role=role,
            answer_id=answer_id,
            answer_en=answer_en,
            metrics=[_metric(metric_id, metric_en, value, fmt)],
            rows=ordered_rows[:5],
            columns=[
                _column("branch_name", "Cabang", "Branch"),
                _column("city", "Kota", "City"),
                _column("total_transactions", "Transaksi", "Transactions", "count"),
                _column("total_revenue", "Revenue", "Revenue", "currency"),
            ],
            sources=["transactions", "branches"],
            note_id="Revenue memakai final_amount transaksi berstatus Completed.",
            note_en="Revenue uses final_amount for transactions with Completed status.",
        )

    if _has(text, "bersama", "bersamaan", "co-purchase", "bought together", "purchased together", "affinity"):
        result = product_service.get_affinity(dates, limit=5, offset=0)["data"]
        rows = result["items"]
        first = rows[0] if rows else None
        answer_id = (
            f"Pasangan produk dengan transaksi pembelian bersama terbanyak adalah "
            f"{first['product_name_a']} dan {first['product_name_b']} "
            f"({_number(first['co_purchase_transactions'])} transaksi)."
            if first else "Belum ada pasangan produk yang dapat ditampilkan."
        )
        answer_en = (
            f"The most frequently co-purchased pair is {first['product_name_a']} "
            f"and {first['product_name_b']} ({_number(first['co_purchase_transactions'])} transactions)."
            if first else "No product pair is available."
        )
        return _answer(
            role=role,
            answer_id=answer_id,
            answer_en=answer_en,
            rows=rows,
            columns=[
                _column("product_name_a", "Produk A", "Product A"),
                _column("product_name_b", "Produk B", "Product B"),
                _column("co_purchase_transactions", "Transaksi bersama", "Co-purchase transactions", "count"),
                _column("support", "Support", "Support", "percent"),
                _column("lift", "Lift", "Lift", "number"),
            ],
            sources=["transactions", "transaction_items", "products"],
            note_id="Hubungan ini adalah asosiasi pembelian teramati, bukan sebab-akibat atau rekomendasi otomatis.",
            note_en="This is observed purchase association, not causation or an automatic recommendation.",
        )

    if _has(text, "produk", "product", "kategori", "category"):
        if _has(text, "kategori", "category"):
            rows = product_service.get_categories(dates)["data"]
            columns = [
                _column("category", "Kategori", "Category"),
                _column("product_item_revenue", "Revenue produk", "Product revenue", "currency"),
                _column("units_sold", "Unit terjual", "Units sold", "count"),
                _column("purchasing_transactions", "Transaksi", "Transactions", "count"),
                _column("purchasing_customers", "Pelanggan", "Customers", "count"),
            ]
            answer_id = "Performa kategori produk berdasarkan subtotal item dan transaksi selesai ditampilkan."
            answer_en = "Product category performance by item subtotal and completed transactions is shown."
        else:
            rows = product_service.get_performance(dates)["data"]
            columns = [
                _column("product_name", "Produk", "Product"),
                _column("category", "Kategori", "Category"),
                _column("product_item_revenue", "Revenue item", "Item revenue", "currency"),
                _column("units_sold", "Unit terjual", "Units sold", "count"),
                _column("purchasing_transactions", "Transaksi", "Transactions", "count"),
            ]
            leader = rows[0] if rows else None
            answer_id = (
                f"Produk dengan subtotal penjualan tertinggi adalah {leader['product_name']} "
                f"({_currency(leader['product_item_revenue'])})."
                if leader else "Tidak ada penjualan produk untuk ditampilkan."
            )
            answer_en = (
                f"The product with the highest item subtotal is {leader['product_name']} "
                f"({_currency(leader['product_item_revenue'])})."
                if leader else "No product sales are available."
            )
            rows = rows[:5]
        return _answer(
            role=role,
            answer_id=answer_id,
            answer_en=answer_en,
            rows=rows,
            columns=columns,
            sources=["transaction_items", "transactions", "products"],
            note_id="Revenue produk menggunakan subtotal item PRODUCT, bukan final_amount transaksi.",
            note_en="Product revenue uses PRODUCT item subtotals, not transaction final_amount.",
        )

    if _has(text, "pelanggan", "customer"):
        result = crm_service.get_overview()["data"]["customer_summary"]
        return _answer(
            role=role,
            answer_id=(
                f"Database berisi {_number(result['total_customers'])} pelanggan; "
                f"{_number(result['active_membership_customers'])} memiliki membership berstatus Active."
            ),
            answer_en=(
                f"The database contains {_number(result['total_customers'])} customers; "
                f"{_number(result['active_membership_customers'])} have Active membership status."
            ),
            metrics=[
                _metric("Total pelanggan", "Total customers", result["total_customers"]),
                _metric(
                    "Membership berstatus Active",
                    "Active membership status",
                    result["active_membership_customers"],
                ),
                _metric(
                    "Membership berstatus Inactive",
                    "Inactive membership status",
                    result["inactive_membership_customers"],
                ),
            ],
            sources=["crm_customers"],
            note_id="Status membership tidak ditafsirkan sebagai lifecycle pelanggan.",
            note_en="Membership status is not interpreted as customer lifecycle.",
        )

    if _has(text, "revenue", "pendapatan", "omzet", "transaksi", "transaction", "average transaction", "rata-rata transaksi"):
        result = sales_service.get_overview()["data"]
        return _answer(
            role=role,
            answer_id=(
                f"Total revenue transaksi selesai adalah {_currency(result['total_revenue'])} "
                f"dari {_number(result['total_transactions'])} transaksi."
            ),
            answer_en=(
                f"Total completed-transaction revenue is {_currency(result['total_revenue'])} "
                f"across {_number(result['total_transactions'])} transactions."
            ),
            metrics=[
                _metric("Total revenue", "Total revenue", result["total_revenue"], "currency"),
                _metric("Transaksi selesai", "Completed transactions", result["total_transactions"]),
                _metric(
                    "Rata-rata nilai transaksi",
                    "Average transaction value",
                    result["average_transaction_value"],
                    "currency",
                ),
            ],
            sources=["transactions"],
            note_id="Revenue menggunakan final_amount transaksi berstatus Completed.",
            note_en="Revenue uses final_amount for transactions with Completed status.",
        )

    return _unsupported(question, role)
