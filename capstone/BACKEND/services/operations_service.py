"""Read-only operational readiness and data-quality summaries."""

from typing import Any

from config import DATABASE_PATH
from database import read_only_connection
from services.common import response


_SOURCE_TABLES = (
    "crm_customers",
    "transactions",
    "membership_history",
    "customer_consents",
    "dataset_churn_features",
    "dataset_churn_predicted",
    "hasil_clv_per_pelanggan",
    "complaints",
)
_SOURCE_LABELS = {
    "crm_customers": "Customer profiles",
    "transactions": "Transactions",
    "membership_history": "Membership history",
    "customer_consents": "Customer consents",
    "dataset_churn_features": "Churn features",
    "dataset_churn_predicted": "Stored churn predictions",
    "hasil_clv_per_pelanggan": "Stored customer CLV",
    "complaints": "Complaints",
}
_RENEWAL_PARAMETERS = (
    ("as_of_date", "Reference date for a renewal calculation."),
    ("valid_days", "Membership validity period used by a renewal rule."),
    ("min_p", "Minimum return-probability threshold."),
    ("business_weight", "Business decision weight."),
    ("trigger_day", "Reminder trigger day."),
    ("p_return", "Return probability produced by the rule."),
    ("cycles", "Number of observation cycles."),
    ("returns_by_expiry", "Returns observed around membership expiry."),
)
_RENEWAL_UNAVAILABLE_REASON = (
    "No validated renewal-rule configuration or decision-output table is stored."
)
_AUDIT_REASON_CODES = {
    "Customer rows missing customer_id": (
        "CUSTOMER_ID_MISSING",
        "Customer source rows have a null or blank customer identifier.",
        "Baris sumber pelanggan memiliki identifier kosong.",
    ),
    "Duplicate customer identifiers": (
        "DUPLICATE_CUSTOMER_ID",
        "Customer identifiers are duplicated in the customer profile source.",
        "Identifier pelanggan terduplikasi pada sumber profil pelanggan.",
    ),
    "Duplicate transaction identifiers": (
        "DUPLICATE_TRANSACTION_ID",
        "Transaction identifiers are duplicated in transaction headers.",
        "Identifier transaksi terduplikasi pada header transaksi.",
    ),
    "Incomplete stored churn predictions": (
        "CHURN_OUTPUT_INCOMPLETE",
        "Stored churn prediction rows are missing a class or probability.",
        "Baris prediksi churn tersimpan tidak memiliki kelas atau probabilitas.",
    ),
    "Predictions without a matching customer": (
        "PREDICTION_CUSTOMER_ORPHAN",
        "Stored predictions reference customer IDs absent from customer profiles.",
        "Prediksi tersimpan merujuk ke ID pelanggan yang tidak ada pada profil.",
    ),
    "Resolved complaints missing resolved_date": (
        "RESOLVED_COMPLAINT_DATE_MISSING",
        "Complaints marked Resolved have no resolution date.",
        "Keluhan berstatus Resolved tidak memiliki tanggal penyelesaian.",
    ),
}


def _fetch_rows(connection: Any, query: str) -> list[dict[str, Any]]:
    cursor = connection.execute(query)
    columns = [description[0] for description in cursor.description or ()]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def _table_count(connection: Any, table_name: str) -> int:
    return int(connection.execute(f'SELECT count(*) FROM "{table_name}"').fetchone()[0])


def _quality_finding(
    name: str,
    count: int | None,
    note: str,
    note_id: str,
) -> dict[str, Any]:
    if count is None:
        return {
            "name": name,
            "count": None,
            "available": False,
            "status": "Unavailable",
            "note": "Required source table or columns are missing.",
            "note_id": "Tabel atau kolom sumber yang diperlukan tidak tersedia.",
        }
    return {
        "name": name,
        "count": count,
        "available": True,
        "status": "Review" if count else "Ready",
        "note": note,
        "note_id": note_id,
    }


def get_overview() -> dict[str, Any]:
    with read_only_connection() as connection:
        tables = {
            row["table_name"]
            for row in _fetch_rows(
                connection,
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'main'
                """,
            )
        }
        columns: dict[str, set[str]] = {}
        if tables:
            for row in _fetch_rows(
                connection,
                """
                SELECT table_name, column_name
                FROM information_schema.columns
                WHERE table_schema = 'main'
                """,
            ):
                columns.setdefault(row["table_name"], set()).add(row["column_name"])

        source_tables = []
        source_counts: dict[str, int | None] = {}
        for table_name in _SOURCE_TABLES:
            row_count = _table_count(connection, table_name) if table_name in tables else None
            source_counts[table_name] = row_count
            source_tables.append(
                {
                    "name": table_name,
                    "label": _SOURCE_LABELS[table_name],
                    "row_count": row_count,
                    "status": (
                        "Missing"
                        if row_count is None
                        else "Ready"
                        if row_count > 0
                        else "Empty"
                    ),
                }
            )

        customer_summary = None
        membership_states: list[dict[str, Any]] = []
        if {"customer_id", "membership_status"}.issubset(columns.get("crm_customers", set())):
            customer_summary = _fetch_rows(
                connection,
                """
                SELECT
                    count(*) AS customer_rows,
                    count(DISTINCT customer_id) AS distinct_customers,
                    count(DISTINCT nullif(trim(membership_status), ''))
                        AS membership_state_count,
                    count(*) FILTER (
                        WHERE customer_id IS NULL OR trim(customer_id) = ''
                    ) AS missing_customer_ids
                FROM crm_customers
                """,
            )[0]
            membership_states = _fetch_rows(
                connection,
                """
                SELECT
                    coalesce(nullif(trim(membership_status), ''), 'Missing')
                        AS membership_status,
                    count(DISTINCT customer_id) AS customers
                FROM crm_customers
                GROUP BY 1
                ORDER BY 1
                """,
            )

        churn_summary = None
        if {"customer_id", "churn_pred", "churn_prob"}.issubset(
            columns.get("dataset_churn_predicted", set())
        ):
            churn_summary = _fetch_rows(
                connection,
                """
                SELECT
                    count(*) AS prediction_rows,
                    count(DISTINCT customer_id) AS scored_customers,
                    count(DISTINCT churn_pred) AS stored_class_count,
                    count(*) FILTER (
                        WHERE churn_pred IS NULL OR churn_prob IS NULL
                    ) AS incomplete_prediction_rows,
                    avg(churn_prob) AS average_churn_probability
                FROM dataset_churn_predicted
                """,
            )[0]

        complaint_summary = None
        if {"status", "resolved_date"}.issubset(columns.get("complaints", set())):
            complaint_summary = _fetch_rows(
                connection,
                """
                SELECT
                    count(*) AS complaint_records,
                    count(*) FILTER (
                        WHERE lower(trim(status)) = 'in progress'
                    ) AS open_complaints,
                    count(*) FILTER (
                        WHERE lower(trim(status)) = 'resolved'
                          AND resolved_date IS NULL
                    ) AS resolved_missing_date
                FROM complaints
                """,
            )[0]

        consent_summary: list[dict[str, Any]] = []
        consent_columns = columns.get("customer_consents", set())
        if "customer_id" in consent_columns:
            for channel, consent_column in (
                ("Email", "consent_email"),
                ("SMS", "consent_sms"),
                ("WhatsApp", "consent_whatsapp"),
                ("Push", "consent_push"),
                ("Personalization", "consent_personalization"),
            ):
                if consent_column not in consent_columns:
                    consent_summary.append(
                        {
                            "channel": channel,
                            "total_records": None,
                            "granted": None,
                            "not_granted": None,
                            "missing": None,
                            "status": "Unavailable",
                        }
                    )
                    continue
                consent_row = _fetch_rows(
                    connection,
                    f"""
                    SELECT
                        count(DISTINCT customer_id) AS total_records,
                        count(DISTINCT customer_id) FILTER (
                            WHERE "{consent_column}" IS TRUE
                        ) AS granted,
                        count(DISTINCT customer_id) FILTER (
                            WHERE "{consent_column}" IS FALSE
                        ) AS not_granted,
                        count(DISTINCT customer_id) FILTER (
                            WHERE "{consent_column}" IS NULL
                        ) AS missing
                    FROM customer_consents
                    """,
                )[0]
                consent_summary.append(
                    {
                        "channel": channel,
                        **consent_row,
                        "status": "Ready",
                    }
                )

        churn_classes = (
            _fetch_rows(
                connection,
                """
                SELECT
                    churn_pred,
                    count(*) AS customers,
                    avg(churn_prob) AS average_churn_probability
                FROM dataset_churn_predicted
                GROUP BY churn_pred
                ORDER BY churn_pred
                """,
            )
            if {"churn_pred", "churn_prob"}.issubset(
                columns.get("dataset_churn_predicted", set())
            )
            else []
        )

        quality_findings = []
        if {"customer_id"}.issubset(columns.get("crm_customers", set())):
            missing_ids = int(
                connection.execute(
                    """
                    SELECT count(*) FROM crm_customers
                    WHERE customer_id IS NULL OR trim(customer_id) = ''
                    """
                ).fetchone()[0]
            )
            duplicate_ids = int(
                connection.execute(
                    """
                    SELECT count(*) FROM (
                        SELECT customer_id
                        FROM crm_customers
                        WHERE customer_id IS NOT NULL AND trim(customer_id) <> ''
                        GROUP BY customer_id
                        HAVING count(*) > 1
                    )
                    """
                ).fetchone()[0]
            )
            quality_findings.extend(
                [
                    _quality_finding(
                        "Customer rows missing customer_id",
                        missing_ids,
                        "Customer profile rows with a null or blank identifier.",
                        "Baris profil pelanggan dengan identifier kosong.",
                    ),
                    _quality_finding(
                        "Duplicate customer identifiers",
                        duplicate_ids,
                        "Duplicate non-empty customer_id groups in crm_customers.",
                        "Kelompok customer_id duplikat pada crm_customers.",
                    ),
                ]
            )
        else:
            quality_findings.extend(
                [
                    _quality_finding(
                        "Customer rows missing customer_id",
                        None,
                        "",
                        "",
                    ),
                    _quality_finding(
                        "Duplicate customer identifiers",
                        None,
                        "",
                        "",
                    ),
                ]
            )

        if "transaction_id" in columns.get("transactions", set()):
            duplicate_transactions = int(
                connection.execute(
                    """
                    SELECT count(*) FROM (
                        SELECT transaction_id
                        FROM transactions
                        WHERE transaction_id IS NOT NULL
                        GROUP BY transaction_id
                        HAVING count(*) > 1
                    )
                    """
                ).fetchone()[0]
            )
            quality_findings.append(
                _quality_finding(
                    "Duplicate transaction identifiers",
                    duplicate_transactions,
                    "Duplicate transaction_id groups in transaction headers.",
                    "Kelompok transaction_id duplikat pada data transaksi.",
                )
            )
        else:
            quality_findings.append(
                _quality_finding(
                    "Duplicate transaction identifiers",
                    None,
                    "",
                    "",
                )
            )

        if {"customer_id", "churn_pred", "churn_prob"}.issubset(
            columns.get("dataset_churn_predicted", set())
        ):
            incomplete_predictions = int(churn_summary["incomplete_prediction_rows"])
            if "crm_customers" in tables and "customer_id" in columns.get(
                "crm_customers", set()
            ):
                orphan_predictions = int(
                    connection.execute(
                        """
                        SELECT count(DISTINCT predictions.customer_id)
                        FROM dataset_churn_predicted AS predictions
                        LEFT JOIN crm_customers AS customers USING (customer_id)
                        WHERE customers.customer_id IS NULL
                        """
                    ).fetchone()[0]
                )
            else:
                orphan_predictions = None
            quality_findings.extend(
                [
                    _quality_finding(
                        "Incomplete stored churn predictions",
                        incomplete_predictions,
                        "Prediction rows missing churn_pred or churn_prob.",
                        "Baris prediksi tanpa churn_pred atau churn_prob.",
                    ),
                    _quality_finding(
                        "Predictions without a matching customer",
                        orphan_predictions,
                        "Distinct predicted customer IDs absent from crm_customers.",
                        "Customer ID prediksi yang tidak ditemukan di crm_customers.",
                    ),
                ]
            )
        else:
            quality_findings.extend(
                [
                    _quality_finding(
                        "Incomplete stored churn predictions",
                        None,
                        "",
                        "",
                    ),
                    _quality_finding(
                        "Predictions without a matching customer",
                        None,
                        "",
                        "",
                    ),
                ]
            )

        if {"status", "resolved_date"}.issubset(columns.get("complaints", set())):
            resolved_missing_date = int(complaint_summary["resolved_missing_date"])
            quality_findings.append(
                _quality_finding(
                    "Resolved complaints missing resolved_date",
                    resolved_missing_date,
                    "Complaint rows marked Resolved without a resolution date.",
                    "Keluhan berstatus Resolved tetapi tidak memiliki tanggal penyelesaian.",
                )
            )
        else:
            quality_findings.append(
                _quality_finding(
                    "Resolved complaints missing resolved_date",
                    None,
                    "",
                    "",
                )
            )

    flagged_rows = sum(
        finding["count"]
        for finding in quality_findings
        if finding["available"] and finding["count"] is not None
    )
    active_quality_checks = sum(
        1
        for finding in quality_findings
        if finding["available"] and finding["count"] is not None and finding["count"] > 0
    )
    audit_records = []
    reason_codes = []
    for index, finding in enumerate(quality_findings, start=1):
        reason_definition = _AUDIT_REASON_CODES.get(finding["name"])
        if reason_definition is None:
            continue
        reason_code, evidence, evidence_id = reason_definition
        audit_records.append(
            {
                "audit_id": f"DATA-QUALITY-{index:03d}",
                "record_type": "Data quality check",
                "source": finding["name"],
                "source_table": (
                    "crm_customers"
                    if "customer" in finding["name"].casefold()
                    else "transactions"
                    if "transaction" in finding["name"].casefold()
                    else "dataset_churn_predicted"
                    if "prediction" in finding["name"].casefold()
                    or "churn" in finding["name"].casefold()
                    else "complaints"
                ),
                "record_count": finding["count"],
                "status": finding["status"],
                "reason_code": reason_code,
                "evidence": finding["note"],
                "evidence_id": evidence_id,
                "recorded_at": None,
            }
        )
        reason_codes.append(
            {
                "code": reason_code,
                "description": evidence,
                "description_id": evidence_id,
                "source": finding["name"],
                "count": finding["count"],
                "status": finding["status"],
            }
        )
    if complaint_summary is not None:
        audit_records.append(
            {
                "audit_id": f"OPERATIONAL-{len(audit_records) + 1:03d}",
                "record_type": "Operational safeguard",
                "source": "Open complaints",
                "source_table": "complaints",
                "record_count": int(complaint_summary["open_complaints"]),
                "status": (
                    "Review"
                    if complaint_summary["open_complaints"] > 0
                    else "Ready"
                ),
                "reason_code": "OPEN_COMPLAINTS_PRESENT",
                "evidence": (
                    "Complaint records with status 'In Progress'; not a customer-level action or decision."
                ),
                "evidence_id": (
                    "Baris keluhan berstatus 'In Progress'; bukan tindakan atau keputusan pada tingkat pelanggan."
                ),
                "recorded_at": None,
            }
        )
        reason_codes.append(
            {
                "code": "OPEN_COMPLAINTS_PRESENT",
                "description": (
                    "Open complaint records require handling; the source does not prove a contact decision."
                ),
                "description_id": (
                    "Catatan keluhan terbuka memerlukan penanganan; sumber tidak membuktikan keputusan komunikasi."
                ),
                "source": "Open complaints",
                "count": int(complaint_summary["open_complaints"]),
                "status": (
                    "Review"
                    if complaint_summary["open_complaints"] > 0
                    else "Ready"
                ),
            }
        )

    source_required = (
        "crm_customers",
        "transactions",
        "membership_history",
        "customer_consents",
    )
    unavailable_core_sources = [
        table_name
        for table_name in source_required
        if source_counts[table_name] is None or source_counts[table_name] == 0
    ]
    feature_ready = (
        source_counts["dataset_churn_features"] is not None
        and source_counts["dataset_churn_features"] > 0
        and source_counts["hasil_clv_per_pelanggan"] is not None
        and source_counts["hasil_clv_per_pelanggan"] > 0
    )
    predictions_recorded = (
        churn_summary is not None and churn_summary["scored_customers"] > 0
    )
    pipeline = [
        {
            "name": "Source tables",
            "description": "Customer, transaction, membership and consent data.",
            "description_id": "Data pelanggan, transaksi, membership, dan consent.",
            "status": "Ready" if not unavailable_core_sources else "Review",
            "detail": (
                "All core source tables are present."
                if not unavailable_core_sources
                else f"Core source tables missing or empty: {', '.join(unavailable_core_sources)}."
            ),
            "detail_id": (
                "Semua tabel sumber utama tersedia."
                if not unavailable_core_sources
                else f"Tabel sumber utama kosong atau belum tersedia: {', '.join(unavailable_core_sources)}."
            ),
        },
        {
            "name": "Feature preparation",
            "description": "Stored customer features and CLV outputs.",
            "description_id": "Fitur pelanggan dan keluaran CLV yang tersimpan.",
            "status": "Recorded" if feature_ready else "Unavailable",
            "detail": (
                "Feature and CLV output tables are present; this endpoint does not rerun preparation."
                if feature_ready
                else "Stored feature or CLV output tables are missing or empty."
            ),
            "detail_id": (
                "Tabel fitur dan keluaran CLV tersedia; endpoint ini tidak menjalankan ulang proses persiapan."
                if feature_ready
                else "Tabel fitur atau keluaran CLV tidak tersedia."
            ),
        },
        {
            "name": "Churn scoring",
            "description": "Stored churn probability and class outputs.",
            "description_id": "Probabilitas churn dan klasifikasi tersimpan.",
            "status": "Recorded" if predictions_recorded else "Unavailable",
            "detail": (
                f"{churn_summary['scored_customers']} distinct customers have stored predictions."
                if predictions_recorded
                else "No stored churn prediction output is available."
            ),
            "detail_id": (
                f"{churn_summary['scored_customers']} pelanggan memiliki prediksi tersimpan."
                if predictions_recorded
                else "Keluaran prediksi churn tersimpan tidak tersedia."
            ),
        },
        {
            "name": "Renewal decision rules",
            "description": "Validated renewal eligibility, timing and value rules.",
            "description_id": "Aturan eligibility, waktu, dan nilai renewal yang tervalidasi.",
            "status": "Unavailable",
            "detail": _RENEWAL_UNAVAILABLE_REASON,
            "detail_id": "Tidak ada konfigurasi aturan renewal tervalidasi atau tabel keluaran keputusan.",
        },
        {
            "name": "Action output",
            "description": "Customer actions, priorities and reason codes.",
            "description_id": "Tindakan pelanggan, prioritas, dan reason code.",
            "status": "Unavailable",
            "detail": "No validated customer action or renewal decision output is stored.",
            "detail_id": "Tidak ada keluaran tindakan pelanggan atau keputusan renewal tervalidasi.",
        },
    ]

    model_registry = [
        {
            "name": "Churn Prediction Model",
            "version": "Metadata unavailable",
            "date": "Not recorded",
            "status": "Recorded" if predictions_recorded else "Unavailable",
            "detail": (
                "Stored predictions are present. Model version, training time and evaluation metadata are not stored; no model is trained or rerun here."
                if predictions_recorded
                else "No stored prediction output or model registry metadata is available."
            ),
            "detail_id": (
                "Prediksi tersimpan tersedia. Versi model, waktu pelatihan, dan metadata evaluasi tidak tersimpan; halaman ini tidak melatih atau menjalankan ulang model."
                if predictions_recorded
                else "Keluaran prediksi tersimpan dan metadata registry model tidak tersedia."
            ),
        },
        {
            "name": "Renewal Decision Engine",
            "version": "Configuration unavailable",
            "date": "Not recorded",
            "status": "Unavailable",
            "detail": _RENEWAL_UNAVAILABLE_REASON,
            "detail_id": "Tidak ada konfigurasi aturan renewal tervalidasi atau tabel keluaran keputusan.",
        },
        {
            "name": "Customer Segmentation",
            "version": "No approved segment mapping",
            "date": "Not recorded",
            "status": "Review",
            "detail": (
                "Membership states and stored churn classes exist, but no approved lifecycle or RFM segment mapping is stored."
            ),
            "detail_id": (
                "Status membership dan kelas churn tersimpan tersedia, tetapi pemetaan segmen lifecycle atau RFM yang disetujui tidak ditemukan."
            ),
        },
    ]

    open_complaints = (
        int(complaint_summary["open_complaints"])
        if complaint_summary is not None
        else None
    )
    renewal_parameters = [
        {
            "name": name,
            "value": None,
            "description": description,
            "status": "Unavailable",
            "reason": _RENEWAL_UNAVAILABLE_REASON,
        }
        for name, description in _RENEWAL_PARAMETERS
    ]
    audit_metrics = [
        {
            "name": "Decision output",
            "value": None,
            "status": "Unavailable",
            "note": "Stored churn predictions are model outputs, not customer action decisions.",
            "note_id": "Prediksi churn tersimpan adalah keluaran model, bukan keputusan tindakan pelanggan.",
        },
        {
            "name": "Win-back not eligible",
            "value": None,
            "status": "Unavailable",
            "note": "No validated win-back eligibility rule or decision output is present.",
            "note_id": "Aturan eligibility win-back atau keluaran keputusan tervalidasi tidak tersedia.",
        },
        {
            "name": "Open complaints",
            "value": open_complaints,
            "status": (
                "Review"
                if open_complaints is not None and open_complaints > 0
                else "Ready"
                if open_complaints is not None
                else "Unavailable"
            ),
            "note": "Count of complaint rows with status 'In Progress'.",
            "note_id": "Jumlah baris keluhan dengan status 'In Progress'.",
        },
        {
            "name": "Operational audit checks",
            "value": len(audit_records),
            "status": "Recorded",
            "note": "Aggregated source-quality and complaint checks; not individual decision records.",
            "note_id": "Pemeriksaan kualitas sumber dan keluhan secara agregat; bukan catatan keputusan individu.",
        },
    ]

    operational_checks = [
        {
            "name": "Database file",
            "value": DATABASE_PATH.name,
            "status": "Ready",
            "detail": "Read-only DuckDB connection succeeded.",
            "detail_id": "Koneksi DuckDB hanya-baca berhasil.",
        },
        {
            "name": "Decision output",
            "value": None,
            "status": "Unavailable",
            "detail": _RENEWAL_UNAVAILABLE_REASON,
            "detail_id": "Tidak ada konfigurasi aturan renewal tervalidasi atau tabel keluaran keputusan.",
        },
        {
            "name": "Open complaint handling",
            "value": open_complaints,
            "status": (
                "Review"
                if open_complaints is not None and open_complaints > 0
                else "Ready"
                if open_complaints is not None
                else "Unavailable"
            ),
            "detail": "Open count uses complaint status 'In Progress'; no customer actions are triggered.",
            "detail_id": "Jumlah terbuka memakai status keluhan 'In Progress'; tidak ada tindakan pelanggan yang dijalankan.",
        },
        {
            "name": "Win-back eligibility",
            "value": None,
            "status": "Unavailable",
            "detail": "No validated win-back rule or eligible-customer output is stored.",
            "detail_id": "Aturan win-back tervalidasi atau keluaran pelanggan eligible tidak tersedia.",
        },
    ]

    data = {
        "database": {
            "name": DATABASE_PATH.name,
            "status": "Ready",
            "source_tables": source_tables,
            "present_source_count": sum(
                1 for source in source_tables if source["row_count"] is not None
            ),
            "expected_source_count": len(source_tables),
        },
        "summary": {
            "customers_scored": (
                int(churn_summary["scored_customers"])
                if churn_summary is not None
                else None
            ),
            "membership_state_count": (
                int(customer_summary["membership_state_count"])
                if customer_summary is not None
                else None
            ),
            "data_quality_flag_rows": flagged_rows,
            "active_quality_checks": active_quality_checks,
            "renewal_rule_status": "Unavailable",
            "renewal_rule_reason": _RENEWAL_UNAVAILABLE_REASON,
            "renewal_rule_reason_id": (
                "Tidak ada konfigurasi aturan renewal tervalidasi atau tabel keluaran keputusan."
            ),
            "lifecycle_segments_status": "Unavailable",
            "lifecycle_segments_reason": (
                "No approved lifecycle-stage source, mapping or thresholds are stored."
            ),
        },
        "membership_states": membership_states,
        "consent_summary": consent_summary,
        "churn_summary": churn_summary,
        "churn_classes": churn_classes,
        "pipeline": pipeline,
        "model_registry": model_registry,
        "operational_checks": operational_checks,
        "renewal_parameters": renewal_parameters,
        "audit_metrics": audit_metrics,
        "quality_findings": quality_findings,
        "audit_records": audit_records,
        "reason_codes": reason_codes,
        "audit_metadata": {
            "decision_output_available": False,
            "decision_output_reason": _RENEWAL_UNAVAILABLE_REASON,
            "audit_records_are_aggregated_checks": True,
            "individual_decision_records_available": False,
            "recorded_at_available": False,
        },
    }
    return response(
        data,
        "Read-only operational summary from available DuckDB tables. Missing rule outputs and model metadata are not inferred.",
        status="PARTIAL",
    )
