"""Validated marketing dashboard analytics."""

from typing import Any

from database import (
    add_date_filter,
    append_pagination,
    load_query_section,
    query_rows,
)
from services.common import DateRange, response, run_section

CAMPAIGN_ATTRIBUTION_REASON = (
    "Attribution cannot be verified: campaign_history contains customer_id and "
    "exposure fields but no campaign_id or transaction_id; transactions contains "
    "transaction_id and customer_id but no campaign_id; digital_interactions "
    "contains neither campaign_id nor transaction_id. Matching a customer's "
    "later transaction to an exposure could assign one transaction to multiple "
    "campaigns, so no campaign revenue is inferred."
)
CAMPAIGN_ATTRIBUTION_REASON_ID = (
    "Atribusi tidak dapat diverifikasi: campaign_history memiliki customer_id "
    "dan data exposure tetapi tidak memiliki campaign_id atau transaction_id; "
    "transactions memiliki transaction_id dan customer_id tetapi tidak memiliki "
    "campaign_id; digital_interactions juga tidak memiliki campaign_id atau "
    "transaction_id. Mencocokkan transaksi setelah exposure hanya berdasarkan "
    "pelanggan dapat mengaitkan satu transaksi ke beberapa campaign, sehingga "
    "revenue campaign tidak disimpulkan."
)

AUDIENCE_SEGMENT_RULES = [
    {
        "segment": "New Customers",
        "priority": 1,
        "definition_id": (
            "Transaksi completed pertama atau tanggal registrasi berada dalam "
            "30 hari sebelum tanggal snapshot."
        ),
        "definition_en": (
            "First completed transaction or registration date is within 30 days "
            "before the snapshot date."
        ),
    },
    {
        "segment": "Reactivated Customers",
        "priority": 2,
        "definition_id": (
            "Transaksi completed terakhir berumur 0-90 hari dan ada jeda lebih "
            "dari 180 hari dari hari transaksi sebelumnya."
        ),
        "definition_en": (
            "Latest completed transaction is 0-90 days old after a gap of more "
            "than 180 days from the preceding transaction day."
        ),
    },
    {
        "segment": "Dormant Customers",
        "priority": 3,
        "definition_id": (
            "Tidak memiliki transaksi completed dan registrasi lebih dari 30 "
            "hari, atau recency transaksi lebih dari 180 hari."
        ),
        "definition_en": (
            "No completed transaction with registration older than 30 days, or "
            "transaction recency greater than 180 days."
        ),
    },
    {
        "segment": "At Risk Customers",
        "priority": 4,
        "definition_id": (
            "Prediksi churn tersimpan bernilai 1, atau recency 91-180 hari; "
            "segmen New, Reactivated, dan Dormant diprioritaskan lebih dahulu."
        ),
        "definition_en": (
            "Stored churn prediction is 1, or transaction recency is 91-180 "
            "days; New, Reactivated, and Dormant take precedence."
        ),
    },
    {
        "segment": "Loyal Customers",
        "priority": 5,
        "definition_id": (
            "Recency 0-90 hari, sedikitnya 3 transaksi completed, membership "
            "saat ini aktif, dan monetary minimal median pelanggan dengan "
            "monetary positif."
        ),
        "definition_en": (
            "Recency 0-90 days, at least 3 completed transactions, current "
            "active membership, and monetary value at least the median among "
            "customers with positive monetary value."
        ),
    },
    {
        "segment": "Active Customers",
        "priority": 6,
        "definition_id": (
            "Semua pelanggan lain yang tidak memenuhi aturan berprioritas lebih "
            "tinggi; termasuk pelanggan dengan transaksi completed dalam 90 hari."
        ),
        "definition_en": (
            "All remaining customers not matched by a higher-priority rule; "
            "includes customers with a completed transaction in the last 90 days."
        ),
    },
]


def get_overview(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign summary",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(rows[0], "Campaign counts and rates use exposure rows as denominator.")


def get_campaigns(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign performance by type",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign performance grouped by campaign type; rates use type exposure rows.",
    )


def get_campaign_history(
    date_range: DateRange,
    *,
    search: str | None,
    campaign_type: str | None,
    channel: str | None,
    limit: int,
    offset: int,
) -> dict[str, Any]:
    query = load_query_section("marketing.sql", "API Query: Campaign history list")
    query, parameters = add_date_filter(
        query,
        column="exposure_date",
        anchor="WHERE 1 = 1",
        start_date=date_range.start_date,
        end_date=date_range.end_date,
    )
    filters: list[str] = []
    filter_parameters: list[Any] = []
    if search:
        filters.append(
            "(lower(campaign_name) LIKE ? OR lower(campaign_type) LIKE ?)"
        )
        search_pattern = f"%{search.casefold()}%"
        filter_parameters.extend([search_pattern, search_pattern])
    if campaign_type:
        filters.append("campaign_type = ?")
        filter_parameters.append(campaign_type)
    if channel:
        filters.append("channel = ?")
        filter_parameters.append(channel)
    if filters:
        group_marker = "GROUP BY campaign_name, campaign_type"
        if query.count(group_marker) != 1:
            raise RuntimeError("The campaign history grouping changed in marketing.sql.")
        query = query.replace(
            group_marker,
            f"AND {' AND '.join(filters)}\n{group_marker}",
            1,
        )
    parameters.extend(filter_parameters)

    count_query = (
        "SELECT count(*) AS total FROM ("
        f"{query.rstrip().rstrip(';')}"
        ") AS campaign_history_groups"
    )
    total = query_rows(count_query, parameters)[0]["total"]
    paginated_query, pagination = append_pagination(
        query,
        limit=limit,
        offset=offset,
    )
    data = {
        "items": query_rows(paginated_query, [*parameters, *pagination]),
        "total": total,
        "limit": limit,
        "offset": offset,
        "filter_options": {
            "campaign_types": [
                row["campaign_type"]
                for row in query_rows(
                    """
                    SELECT DISTINCT campaign_type
                    FROM campaign_history
                    ORDER BY campaign_type
                    """
                )
            ],
            "channels": [
                row["channel"]
                for row in query_rows(
                    """
                    SELECT DISTINCT channel
                    FROM campaign_history
                    ORDER BY channel
                    """
                )
            ],
        },
        "identity_basis": "Grouped by campaign_name and campaign_type; no campaign_id exists.",
    }
    return response(
        data,
        "Read-only campaign exposure history grouped by observed campaign name and type.",
        status="OK" if total else "PARTIAL",
    )


def get_channel_performance(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign performance by channel",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign performance grouped by channel; rates use channel exposure rows.",
    )


def get_digital_interactions(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Digital interactions by channel",
        date_column="activity_date",
        date_anchor="WHERE 1 = 1",
        date_range=date_range,
    )
    total_events = sum(row["interaction_events"] for row in rows)
    return response(
        rows,
        (
            "Each row is one recorded digital interaction; customer and session "
            "counts are distinct and are not consent or campaign-delivery counts."
        ),
        status="OK" if total_events else "PARTIAL",
    )


def get_campaign_trend(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign exposure-month trend",
        date_column="exposure_date",
        date_anchor="FROM campaign_history",
        has_where=False,
        date_range=date_range,
    )
    return response(
        rows,
        "Campaign activity is attributed to exposure month, not response month.",
    )


def get_campaign_revenue(date_range: DateRange) -> dict[str, Any]:
    rows = run_section(
        "marketing.sql",
        "Campaign revenue attribution audit",
        date_column="transaction_date",
        date_anchor="WHERE status = 'Completed'",
        date_range=date_range,
    )
    totals = rows[0]
    data = {
        "attribution_available": False,
        "reason": CAMPAIGN_ATTRIBUTION_REASON,
        "reason_id": CAMPAIGN_ATTRIBUTION_REASON_ID,
        "overall_revenue": totals["overall_completed_revenue"],
        "overall_completed_transactions": totals[
            "overall_completed_transactions"
        ],
        "overall_transacting_customers": totals[
            "overall_transacting_customers"
        ],
        "attributed_revenue": None,
        "attributed_transactions": None,
        "attributed_customers": None,
        "average_revenue_per_campaign": None,
        "revenue_contribution_pct": None,
        "campaigns": [],
    }
    return response(
        data,
        "Overall completed revenue is available; campaign attribution is "
        "unavailable because the source tables have no verified campaign-to-transaction key.",
        status="PARTIAL",
    )


def get_audience_segment_rows(date_range: DateRange) -> list[dict[str, Any]]:
    """Return internal snapshot rows for trusted server-side aggregation."""
    query = load_query_section("marketing.sql", "KPI: Audience segment snapshot")
    return query_rows(query, [date_range.end_date])


def get_audience_segments(date_range: DateRange) -> dict[str, Any]:
    rows = get_audience_segment_rows(date_range)
    total_customers = len(rows)
    monetary_threshold = (
        rows[0]["minimum_loyal_monetary_value"] if rows else None
    )
    segment_counts = {
        rule["segment"]: 0
        for rule in AUDIENCE_SEGMENT_RULES
    }
    membership_counts: dict[tuple[str, str | None, str | None], int] = {}
    branch_counts: dict[tuple[str, str | None, str | None, str], int] = {}
    for row in rows:
        segment = row["segment"]
        segment_counts[segment] += 1

        membership_key = (
            segment,
            row["membership_tier"],
            row["membership_status"],
        )
        membership_counts[membership_key] = (
            membership_counts.get(membership_key, 0) + 1
        )

        branch_label = row["branch_name"] or (
            "Unmapped branch" if row["branch_id"] else "Unassigned"
        )
        branch_key = (
            segment,
            row["branch_id"],
            row["branch_name"],
            branch_label,
        )
        branch_counts[branch_key] = branch_counts.get(branch_key, 0) + 1

    segment_priority = {
        rule["segment"]: rule["priority"]
        for rule in AUDIENCE_SEGMENT_RULES
    }
    segments = [
        {
            "segment": rule["segment"],
            "customer_count": segment_counts[rule["segment"]],
            "customer_share": (
                segment_counts[rule["segment"]] / total_customers
                if total_customers
                else 0
            ),
        }
        for rule in AUDIENCE_SEGMENT_RULES
    ]
    membership_distribution = [
        {
            "segment": segment,
            "membership_tier": membership_tier,
            "membership_status": membership_status,
            "customer_count": customer_count,
        }
        for (
            segment,
            membership_tier,
            membership_status,
        ), customer_count in sorted(
            membership_counts.items(),
            key=lambda item: (
                segment_priority[item[0][0]],
                item[0][1] or "",
                item[0][2] or "",
            ),
        )
    ]
    branch_distribution = [
        {
            "segment": segment,
            "branch_id": branch_id,
            "branch_name": branch_name,
            "branch_label": branch_label,
            "customer_count": customer_count,
        }
        for (
            segment,
            branch_id,
            branch_name,
            branch_label,
        ), customer_count in sorted(
            branch_counts.items(),
            key=lambda item: (
                segment_priority[item[0][0]],
                item[0][3],
                item[0][1] or "",
            ),
        )
    ]
    data = {
        "total_customers": total_customers,
        "as_of_date": rows[0]["as_of_date"] if rows else date_range.end_date,
        "segments": segments,
        "membership_distribution_by_segment": membership_distribution,
        "branch_distribution_by_segment": branch_distribution,
        "segment_rules": AUDIENCE_SEGMENT_RULES,
        "parameters": {
            "new_customer_window_days": 30,
            "active_recency_days": 90,
            "dormant_recency_days": 180,
            "reactivation_gap_days": 180,
            "minimum_loyal_completed_transactions": 3,
            "loyal_monetary_threshold": monetary_threshold,
            "loyal_monetary_threshold_basis": (
                "Median positive monetary value in this customer snapshot."
            ),
            "transaction_basis": "Distinct transactions with status='Completed'.",
            "date_filter_basis": (
                "Snapshot as of end_date when supplied; otherwise latest "
                "completed transaction date."
            ),
        },
        "definitions_note": (
            "These are transparent descriptive reporting rules, not an "
            "approved CRM lifecycle model or a replacement for stored churn predictions."
        ),
        "definitions_note_id": (
            "Aturan deskriptif ini transparan, bukan model lifecycle CRM yang "
            "telah disetujui dan bukan pengganti prediksi churn tersimpan."
        ),
    }
    message = (
        "Each CRM customer is assigned to exactly one prioritized segment."
        if total_customers
        else "No CRM customer records are available for this snapshot."
    )
    return response(
        data,
        message,
        status="OK" if total_customers else "PARTIAL",
    )


def get_audience_analytics(date_range: DateRange) -> dict[str, Any]:
    lifecycle = get_audience_segments(date_range)["data"]
    clv_distribution = run_section(
        "marketing.sql",
        "Stored CLV quintile distribution",
    )
    rfm_distribution = run_section(
        "marketing.sql",
        "RFM score distribution",
    )
    churn_distribution = run_section(
        "crm.sql",
        "Churn prediction class distribution",
    )

    largest_lifecycle_segment = (
        max(
            lifecycle["segments"],
            key=lambda segment: segment["customer_count"],
            default=None,
        )
        if lifecycle["total_customers"]
        else None
    )
    highest_clv_quintile = next(
        (
            quintile
            for quintile in clv_distribution
            if quintile["quintile"] == 5 and quintile["customer_count"] > 0
        ),
        None,
    )
    total_scored_customers = sum(
        row["customers"] for row in churn_distribution
    )
    predicted_churn_customers = sum(
        row["customers"]
        for row in churn_distribution
        if row["churn_pred"] == 1
    )

    data = {
        "as_of_date": lifecycle["as_of_date"],
        "customer_lifecycle_distribution": lifecycle["segments"],
        "lifecycle_total_customers": lifecycle["total_customers"],
        "lifecycle_rules": lifecycle["segment_rules"],
        "lifecycle_definition_note": lifecycle["definitions_note"],
        "lifecycle_definition_note_id": lifecycle["definitions_note_id"],
        "customer_value_distribution": clv_distribution,
        "customer_value_definition_note": (
            "Stored CLV values are divided into five equal-count statistical "
            "rank groups; these are not approved business value tiers."
        ),
        "customer_value_definition_note_id": (
            "Nilai CLV tersimpan dibagi menjadi lima kelompok peringkat "
            "statistik dengan jumlah pelanggan seimbang; ini bukan tier nilai "
            "bisnis yang telah disetujui."
        ),
        "rfm_score_distribution": rfm_distribution,
        "rfm_definition_note": (
            "R, F, and M are ranked into quintiles from stored churn features. "
            "Recency is reversed; frequency and monetary increase with score. "
            "The displayed score is the sum (3-15), not a named business segment."
        ),
        "rfm_definition_note_id": (
            "R, F, dan M diberi peringkat kuintil dari fitur churn tersimpan. "
            "Recency dibalik; frequency dan monetary meningkat searah skor. "
            "Skor yang ditampilkan adalah jumlah peringkat (3-15), bukan nama "
            "segmen bisnis."
        ),
        "insights": {
            "largest_lifecycle_segment": largest_lifecycle_segment,
            "highest_clv_quintile": highest_clv_quintile,
            "predicted_churn_class_1": {
                "customer_count": predicted_churn_customers,
                "customer_share": (
                    predicted_churn_customers / total_scored_customers
                    if total_scored_customers
                    else 0
                ),
                "total_scored_customers": total_scored_customers,
            },
        },
        "source_tables": [
            "crm_customers",
            "transactions",
            "membership_history",
            "dataset_churn_predicted",
            "hasil_clv_per_pelanggan",
            "dataset_churn_features",
        ],
        "date_filter_basis": (
            "The lifecycle snapshot uses end_date when supplied. Stored CLV "
            "and RFM feature distributions are the existing source snapshots "
            "and are not recalculated or filtered by transaction period."
        ),
    }
    has_data = bool(
        lifecycle["total_customers"]
        or any(row["customer_count"] for row in clv_distribution)
        or any(row["customer_count"] for row in rfm_distribution)
    )
    return response(
        data,
        "Audience distributions use observed customer, stored CLV, and stored RFM-feature data.",
        status="OK" if has_data else "PARTIAL",
    )


def get_branch_intelligence() -> dict[str, Any]:
    customer_distribution = run_section(
        "marketing.sql",
        "Customer distribution by latest completed transaction branch",
    )
    campaign_performance = run_section(
        "marketing.sql",
        "Campaign performance by customer branch at exposure",
    )
    unassigned_exposures = next(
        (
            row["unassigned_exposures"]
            for row in campaign_performance
            if row["branch_id"] is None
        ),
        0,
    )
    return response(
        {
            "customer_distribution": customer_distribution,
            "campaign_performance": campaign_performance,
            "unassigned_exposures": unassigned_exposures,
            "definitions": {
                "customer_branch": (
                    "Customer profiles are grouped by their latest completed "
                    "transaction branch."
                ),
                "campaign_branch": (
                    "Each exposure is grouped by the customer's latest completed "
                    "transaction branch on or before exposure_date. This describes "
                    "customer location, not the campaign's originating branch. "
                    "Exposures without a prior completed transaction are Unassigned."
                ),
                "rates": (
                    "Response and conversion rates are event counts divided by "
                    "campaign exposure rows; no campaign revenue attribution is inferred."
                ),
            },
            "definitions_id": {
                "customer_branch": (
                    "Profil pelanggan dikelompokkan berdasarkan branch transaksi "
                    "selesai terakhir."
                ),
                "campaign_branch": (
                    "Setiap exposure dikelompokkan berdasarkan branch transaksi "
                    "selesai terakhir pelanggan pada atau sebelum exposure_date. "
                    "Ini menggambarkan lokasi pelanggan, bukan branch asal campaign. "
                    "Exposure tanpa transaksi selesai sebelumnya masuk ke Unassigned."
                ),
                "rates": (
                    "Rate respons dan konversi adalah jumlah event dibagi baris "
                    "exposure campaign; atribusi revenue campaign tidak disimpulkan."
                ),
            },
        },
        "Campaign outcomes use exposure rows and verified transaction-to-branch relationships.",
    )
