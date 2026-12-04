"""HTTP-level smoke and contract tests for the V-TEKI API."""

from pathlib import Path
from math import isclose
import tempfile
import unittest
from datetime import date
from typing import Any
from unittest.mock import patch

from fastapi.testclient import TestClient

from _auth_test_support import app, ensure_test_accounts, headers_for
from config import validate_database_path
from database import add_date_filter, append_pagination, load_query_section, query_rows
from services import crm_service, marketing_service, operations_service
from services.common import DateRange


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)
        cls.client.__enter__()
        ensure_test_accounts()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client.__exit__(None, None, None)

    def get_as(self, role: str, path: str, **kwargs):
        return self.client.get(path, headers=headers_for(role), **kwargs)

    def ask_as(self, role: str, question: str):
        return self.client.post(
            "/api/data-assistant/ask",
            headers=headers_for(role),
            json={"question": question},
        )

    def assert_rows_match_with_float_tolerance(
        self,
        actual_rows: list[dict[str, Any]],
        expected_rows: list[dict[str, Any]],
    ) -> None:
        self.assertEqual(len(actual_rows), len(expected_rows))
        for actual, expected in zip(actual_rows, expected_rows):
            self.assertEqual(set(actual), set(expected))
            for key, expected_value in expected.items():
                if isinstance(expected_value, float):
                    self.assertTrue(
                        isclose(
                            actual[key],
                            expected_value,
                            rel_tol=1e-12,
                            abs_tol=1e-9,
                        ),
                        f"{key} differs for {actual}",
                    )
                else:
                    self.assertEqual(actual[key], expected_value)

    def test_health_check_reports_readiness_without_database_details(self) -> None:
        healthy = self.client.get("/health")
        self.assertEqual(healthy.status_code, 200)
        self.assertEqual(healthy.json(), {"status": "ok"})

        with patch("database.DATABASE_PATH", Path("missing-test-database.duckdb")):
            unavailable = self.client.get("/health")
        self.assertEqual(unavailable.status_code, 503)
        self.assertEqual(unavailable.json(), {"status": "unavailable"})
        self.assertNotIn("missing-test-database.duckdb", unavailable.text)

    def test_database_path_validation_requires_an_existing_file(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            database_file = Path(temporary_directory) / "existing.duckdb"
            database_file.touch()
            self.assertEqual(validate_database_path(database_file), database_file.resolve())

            missing_file = Path(temporary_directory) / "missing.duckdb"
            with self.assertRaises(FileNotFoundError):
                validate_database_path(missing_file)

    def test_all_requested_endpoints_return_standard_envelopes(self) -> None:
        endpoints = [
            ("sales", "/api/executive/overview"),
            ("sales", "/api/executive/revenue-trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/executive/customer-analysis?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/overview?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/campaigns?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/branch-intelligence"),
            ("marketing", "/api/marketing/campaign-history?limit=5&offset=0"),
            ("marketing", "/api/marketing/channel-performance?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/digital-interactions?start_date=2026-03-01&end_date=2026-03-31"),
            ("marketing", "/api/marketing/campaign-trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/campaign-revenue?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/audience-segments?end_date=2026-06-29"),
            ("marketing", "/api/marketing/audience-analytics?end_date=2026-06-29"),
            ("marketing", "/api/marketing/product-affinity?limit=5&offset=0"),
            ("marketing", "/api/operations/overview"),
            ("crm", "/api/crm/overview"),
            ("crm", "/api/crm/churn"),
            ("crm", "/api/crm/clv"),
            ("crm", "/api/crm/customer-analysis?start_date=2025-01-01&end_date=2025-02-01"),
            ("crm", "/api/crm/customer-lifecycle"),
            ("crm", "/api/crm/customer-segmentation"),
            ("crm", "/api/crm/branch-intelligence"),
            ("sales", "/api/sales/overview"),
            ("sales", "/api/sales/revenue-trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/branches?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/customer-distribution-by-branch?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/products?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/transactions?limit=5&offset=0"),
            ("product", "/api/product/overview"),
            ("product", "/api/product/performance?start_date=2025-01-01&end_date=2025-02-01"),
            ("product", "/api/product/categories?start_date=2025-01-01&end_date=2025-02-01"),
            ("product", "/api/product/affinity?start_date=2025-01-01&end_date=2025-02-01&limit=5&offset=0"),
            ("product", "/api/product/catalog?limit=5&offset=0"),
            ("product", "/api/product/trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("product", "/api/product/branches"),
            ("product", "/api/product/insights"),
            ("crm", "/api/crm/customers/overview"),
            ("marketing", "/api/crm/customers?limit=5&offset=0"),
        ]

        for role, endpoint in endpoints:
            with self.subTest(role=role, endpoint=endpoint):
                result = self.get_as(role, endpoint)
                self.assertEqual(result.status_code, 200, result.text)
                body = result.json()
                self.assertTrue(body["success"])
                self.assertIn(body["status"], {"OK", "PARTIAL"})
                self.assertIn("data", body)
                self.assertTrue(body["message"])

    def test_marketing_branch_intelligence_matches_campaign_and_customer_sources(self) -> None:
        expected_customers = query_rows(
            load_query_section(
                "marketing.sql",
                "KPI: Customer distribution by latest completed transaction branch",
            )
        )
        expected_campaigns = query_rows(
            load_query_section(
                "marketing.sql",
                "KPI: Campaign performance by customer branch at exposure",
            )
        )
        result = self.get_as("marketing", "/api/marketing/branch-intelligence")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]

        for actual_rows, expected_rows in (
            (data["customer_distribution"], expected_customers),
            (data["campaign_performance"], expected_campaigns),
        ):
            self.assertEqual(len(actual_rows), len(expected_rows))
            for actual, expected in zip(actual_rows, expected_rows):
                self.assertEqual(set(actual), set(expected))
                for key, expected_value in expected.items():
                    if isinstance(expected_value, float):
                        self.assertTrue(
                            isclose(
                                actual[key],
                                expected_value,
                                rel_tol=1e-12,
                                abs_tol=1e-9,
                            ),
                            f"{key}: {actual[key]} != {expected_value}",
                        )
                    else:
                        self.assertEqual(actual[key], expected_value)

        source_counts = query_rows(
            """
            SELECT
                (SELECT count(DISTINCT customer_id) FROM crm_customers) AS customers,
                (SELECT count(*) FROM campaign_history) AS exposures,
                (SELECT count(*) FROM campaign_history WHERE responded = true) AS responses,
                (SELECT count(*) FROM campaign_history WHERE converted = true) AS conversions
            """
        )[0]
        self.assertEqual(sum(row["customers"] for row in expected_customers), source_counts["customers"])
        self.assertEqual(sum(row["campaign_exposures"] for row in expected_campaigns), source_counts["exposures"])
        self.assertEqual(sum(row["response_events"] for row in expected_campaigns), source_counts["responses"])
        self.assertEqual(sum(row["conversion_events"] for row in expected_campaigns), source_counts["conversions"])
        self.assertEqual(
            data["unassigned_exposures"],
            sum(row["unassigned_exposures"] for row in expected_campaigns),
        )

    def test_crm_segmentation_uses_stored_rfm_clv_and_membership_values(self) -> None:
        result = self.get_as("crm", "/api/crm/customer-segmentation")
        self.assertEqual(result.status_code, 200, result.text)
        body = result.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["status"], "PARTIAL")
        data = body["data"]

        expected_membership = query_rows(
            "SELECT membership_status, membership_tier, count(*) AS customers "
            "FROM crm_customers GROUP BY membership_status, membership_tier "
            "ORDER BY membership_status, membership_tier"
        )
        self.assertEqual(data["membership_distribution"], expected_membership)

        expected_feature_count = query_rows(
            "SELECT count(*) AS total FROM dataset_churn_features "
            "WHERE recency IS NOT NULL AND frequency IS NOT NULL "
            "AND monetary IS NOT NULL"
        )[0]["total"]
        comparison = data["rfm_score_comparison"]
        self.assertEqual(sum(row["customer_count"] for row in comparison), expected_feature_count)
        for dimension in ("recency", "frequency", "monetary"):
            quintiles = [
                row
                for row in data["rfm_dimension_distribution"]
                if row["dimension"] == dimension
            ]
            self.assertEqual(len(quintiles), 5)
            self.assertEqual(
                sum(row["customers"] for row in quintiles),
                expected_feature_count,
            )
        self.assertTrue(
            isclose(
                sum(row["customer_share"] for row in comparison),
                1.0,
                rel_tol=1e-12,
                abs_tol=1e-12,
            )
        )
        self.assertEqual(
            sum(row["customers_with_stored_clv"] for row in comparison),
            query_rows(
                "SELECT count(*) AS total "
                "FROM dataset_churn_features AS features "
                "JOIN hasil_clv_per_pelanggan USING (customer_id) "
                "WHERE features.recency IS NOT NULL "
                "AND features.frequency IS NOT NULL "
                "AND features.monetary IS NOT NULL"
            )[0]["total"],
        )
        self.assertEqual(
            data["named_rfm_segments"]["status"],
            "UNAVAILABLE",
        )
        self.assertEqual(data["customer_lifecycle"]["status"], "UNAVAILABLE")

        populated_score = next(row["rfm_score"] for row in comparison if row["customer_count"] > 0)
        page = self.get_as(
            "crm",
            "/api/crm/customers",
            params={"rfm_score": populated_score, "limit": 10},
        ).json()["data"]
        self.assertLessEqual(len(page["items"]), 10)
        self.assertTrue(
            all(
                item["descriptive_rfm_score"] == populated_score
                for item in page["items"]
            )
        )

    def test_crm_branch_intelligence_matches_duckdb_without_customer_duplication(self) -> None:
        expected_metrics = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Customer distribution and stored customer metrics by latest transaction branch",
            )
        )
        expected_retention = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Observed next-month customer retention by source branch",
            )
        )
        result = self.get_as("crm", "/api/crm/branch-intelligence")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        for actual_rows, expected_rows in (
            (data["branch_metrics"], expected_metrics),
            (data["retention_by_branch"], expected_retention),
        ):
            self.assertEqual(len(actual_rows), len(expected_rows))
            for actual, expected in zip(actual_rows, expected_rows):
                self.assertEqual(set(actual), set(expected))
                for key, expected_value in expected.items():
                    actual_value = actual[key]
                    if isinstance(expected_value, float):
                        self.assertTrue(
                            isclose(
                                actual_value,
                                expected_value,
                                rel_tol=1e-12,
                                abs_tol=1e-9,
                            ),
                            f"{key}: {actual_value} != {expected_value}",
                        )
                    else:
                        self.assertEqual(actual_value, expected_value)
        self.assertFalse(data["customer_lifecycle"]["available"])

        source_customer_count = query_rows(
            "SELECT count(DISTINCT customer_id) AS customers FROM crm_customers"
        )[0]["customers"]
        self.assertEqual(sum(row["customers"] for row in expected_metrics), source_customer_count)
        self.assertEqual(
            sum(row["customers_with_branch_assignment"] for row in expected_metrics),
            source_customer_count,
        )
        for row in expected_metrics:
            self.assertEqual(
                row["churn_class_0_customers"]
                + row["churn_class_1_customers"]
                + row["customers_without_churn_score"],
                row["customers"],
            )
        for row in expected_retention:
            self.assertTrue(
                isclose(
                    row["next_month_retention_rate"],
                    row["retained_customer_months"] / row["eligible_customer_months"],
                    rel_tol=1e-12,
                    abs_tol=1e-12,
                )
            )

    def test_crm_branch_intelligence_handles_empty_query_results(self) -> None:
        with patch("services.crm_service.run_section", side_effect=[[], []]):
            result = crm_service.get_branch_intelligence()
        self.assertEqual(result["status"], "PARTIAL")
        self.assertEqual(result["data"]["branch_metrics"], [])
        self.assertEqual(result["data"]["retention_by_branch"], [])
        self.assertFalse(result["data"]["customer_lifecycle"]["available"])

    def test_marketing_branch_intelligence_handles_empty_query_results(self) -> None:
        with patch("services.marketing_service.run_section", side_effect=[[], []]):
            result = marketing_service.get_branch_intelligence()
        self.assertEqual(result["data"]["customer_distribution"], [])
        self.assertEqual(result["data"]["campaign_performance"], [])
        self.assertEqual(result["data"]["unassigned_exposures"], 0)

    def test_campaign_history_matches_duckdb_and_applies_filters_and_pagination(self) -> None:
        direct_rows = query_rows(
            load_query_section(
                "marketing.sql",
                "API Query: Campaign history list",
            )
        )
        result = self.get_as("marketing", "/api/marketing/campaign-history")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        self.assertEqual(data["total"], len(direct_rows))
        expected_items = [
            {
                **row,
                "first_exposure_date": str(row["first_exposure_date"]),
                "last_exposure_date": str(row["last_exposure_date"]),
            }
            for row in direct_rows
        ]
        self.assertEqual(data["items"], expected_items)
        self.assertEqual(
            set(data["items"][0]),
            {
                "campaign_name",
                "campaign_type",
                "channels",
                "first_exposure_date",
                "last_exposure_date",
                "exposure_count",
                "unique_customers_reached",
                "response_events",
                "unique_responders",
                "response_rate_per_exposure",
                "conversion_events",
                "unique_converters",
                "conversion_rate_per_exposure",
            },
        )
        self.assertIn("no campaign_id exists", data["identity_basis"])
        for campaign in data["items"]:
            self.assertEqual(
                campaign["response_rate_per_exposure"],
                campaign["response_events"] / campaign["exposure_count"],
            )
            self.assertEqual(
                campaign["conversion_rate_per_exposure"],
                campaign["conversion_events"] / campaign["exposure_count"],
            )

        sample = direct_rows[0]
        channel = query_rows(
            """
            SELECT channel
            FROM campaign_history
            WHERE campaign_name = ? AND campaign_type = ?
            ORDER BY channel
            LIMIT 1
            """,
            [sample["campaign_name"], sample["campaign_type"]],
        )[0]["channel"]
        filtered = self.get_as(
            "marketing",
            "/api/marketing/campaign-history",
            params={
                "search": sample["campaign_name"],
                "campaign_type": sample["campaign_type"],
                "channel": channel,
                "limit": 1,
                "offset": 0,
            },
        )
        self.assertEqual(filtered.status_code, 200, filtered.text)
        filtered_data = filtered.json()["data"]
        self.assertEqual(filtered_data["total"], 1)
        self.assertEqual(len(filtered_data["items"]), 1)
        filtered_item = filtered_data["items"][0]
        self.assertEqual(filtered_item["campaign_name"], sample["campaign_name"])
        self.assertEqual(filtered_item["campaign_type"], sample["campaign_type"])
        self.assertEqual(filtered_item["channels"], channel)
        expected_exposures = query_rows(
            """
            SELECT count(*) AS exposure_count
            FROM campaign_history
            WHERE campaign_name = ? AND campaign_type = ? AND channel = ?
            """,
            [sample["campaign_name"], sample["campaign_type"], channel],
        )[0]["exposure_count"]
        self.assertEqual(filtered_item["exposure_count"], expected_exposures)

        if len(direct_rows) > 1:
            paginated = self.get_as(
                "marketing",
                "/api/marketing/campaign-history",
                params={"limit": 1, "offset": 1},
            )
            self.assertEqual(paginated.status_code, 200, paginated.text)
            paginated_data = paginated.json()["data"]
            self.assertEqual(paginated_data["total"], len(direct_rows))
            self.assertEqual(paginated_data["items"], [expected_items[1]])

    def test_data_assistant_returns_database_metrics_for_each_dashboard_role(self) -> None:
        expected_customers = query_rows(
            "SELECT count(DISTINCT customer_id) AS customer_count FROM crm_customers"
        )[0]["customer_count"]
        for role in ("marketing", "crm", "sales", "product"):
            with self.subTest(role=role):
                result = self.ask_as(role, "Berapa jumlah seluruh pelanggan?")
                self.assertEqual(result.status_code, 200, result.text)
                body = result.json()
                self.assertTrue(body["success"])
                self.assertEqual(body["data"]["dashboard_role"], role)
                self.assertEqual(body["data"]["source_tables"], ["crm_customers"])
                self.assertEqual(body["data"]["metrics"][0]["value"], expected_customers)
                self.assertIn("50,000", body["data"]["answer_en"])

    def test_data_assistant_preserves_unavailable_business_rules(self) -> None:
        result = self.ask_as(
            "crm",
            "Berapa pelanggan yang eligible untuk renewal?",
        )
        self.assertEqual(result.status_code, 200, result.text)
        body = result.json()
        self.assertEqual(body["status"], "PARTIAL")
        self.assertEqual(body["data"]["metrics"], [])
        self.assertIn("tidak akan mengarang", body["data"]["answer_id"])
        self.assertEqual(body["data"]["source_tables"], [])

    def test_data_assistant_campaign_and_product_answers_match_source_queries(self) -> None:
        campaign = self.ask_as(
            "marketing",
            "Which campaign type has the highest response rate?",
        )
        self.assertEqual(campaign.status_code, 200, campaign.text)
        campaign_data = campaign.json()["data"]
        campaign_rows = query_rows(
            load_query_section(
                "marketing.sql",
                "KPI: Campaign performance by type",
            )
        )
        expected_campaign = max(
            campaign_rows,
            key=lambda row: row["response_rate_per_exposure"] or 0,
        )
        self.assertEqual(
            campaign_data["rows"][0]["campaign_type"],
            expected_campaign["campaign_type"],
        )
        self.assertEqual(
            campaign_data["metrics"][0]["value"],
            expected_campaign["response_rate_per_exposure"],
        )

        product = self.ask_as(
            "product",
            "Which products have the highest sales?",
        )
        self.assertEqual(product.status_code, 200, product.text)
        product_data = product.json()["data"]
        direct_products = query_rows(
            load_query_section(
                "product.sql",
                "KPI: Product revenue (item subtotal) and sales volume",
            )
        )
        self.assertEqual(
            product_data["rows"][0]["product_id"],
            direct_products[0]["product_id"],
        )
        self.assertEqual(
            product_data["source_tables"],
            ["transaction_items", "transactions", "products"],
        )

    def test_campaign_revenue_reports_actual_overall_revenue_without_false_attribution(self) -> None:
        params = {"start_date": "2026-01-01", "end_date": "2026-01-31"}
        result = self.get_as(
            "marketing",
            "/api/marketing/campaign-revenue",
            params=params,
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        expected = query_rows(
            """
            SELECT
                coalesce(sum(final_amount), 0) AS total_revenue,
                count(DISTINCT transaction_id) AS total_transactions,
                count(DISTINCT customer_id) AS total_customers
            FROM transactions
            WHERE status = 'Completed'
              AND transaction_date >= CAST(? AS DATE)
              AND transaction_date <= CAST(? AS DATE)
            """,
            [params["start_date"], params["end_date"]],
        )[0]
        self.assertEqual(data["overall_revenue"], expected["total_revenue"])
        self.assertEqual(
            data["overall_completed_transactions"],
            expected["total_transactions"],
        )
        self.assertEqual(
            data["overall_transacting_customers"],
            expected["total_customers"],
        )
        self.assertFalse(data["attribution_available"])
        self.assertIsNone(data["attributed_revenue"])
        self.assertIsNone(data["attributed_transactions"])
        self.assertIsNone(data["attributed_customers"])
        self.assertIsNone(data["average_revenue_per_campaign"])
        self.assertIsNone(data["revenue_contribution_pct"])
        self.assertEqual(data["campaigns"], [])
        self.assertIn("campaign_id", data["reason"])
        self.assertIn("transaction_id", data["reason"])

    def test_audience_segments_match_duckdb_and_partition_every_customer_once(self) -> None:
        result = self.get_as(
            "marketing",
            "/api/marketing/audience-segments",
            params={"end_date": "2026-06-29"},
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]

        direct_rows = query_rows(
            load_query_section("marketing.sql", "KPI: Audience segment snapshot"),
            [date(2026, 6, 29)],
        )
        direct_counts = {rule["segment"]: 0 for rule in marketing_service.AUDIENCE_SEGMENT_RULES}
        for row in direct_rows:
            direct_counts[row["segment"]] += 1
        direct_segments = [
            (
                rule["segment"],
                direct_counts[rule["segment"]],
                direct_counts[rule["segment"]] / len(direct_rows),
            )
            for rule in marketing_service.AUDIENCE_SEGMENT_RULES
        ]
        api_segments = [
            (row["segment"], row["customer_count"], row["customer_share"])
            for row in data["segments"]
        ]
        self.assertEqual(api_segments, direct_segments)
        self.assertEqual(data["total_customers"], 50000)
        self.assertEqual(
            sum(segment["customer_count"] for segment in data["segments"]),
            data["total_customers"],
        )
        self.assertEqual(len(data["segments"]), 6)
        self.assertEqual(
            len({segment["segment"] for segment in data["segments"]}),
            len(data["segments"]),
        )
        self.assertAlmostEqual(
            sum(segment["customer_share"] for segment in data["segments"]),
            1.0,
        )
        self.assertEqual(str(data["as_of_date"]), "2026-06-29")
        self.assertEqual(len(data["segment_rules"]), 6)
        self.assertGreater(data["parameters"]["loyal_monetary_threshold"], 0)

    def test_crm_lifecycle_snapshot_has_verified_membership_and_branch_breakdowns(self) -> None:
        result = self.get_as("crm", "/api/crm/customer-lifecycle")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        self.assertEqual(data["total_customers"], 50000)
        self.assertEqual(sum(row["customer_count"] for row in data["segments"]), 50000)
        self.assertEqual(
            sum(row["customer_count"] for row in data["distribution_by_membership"]),
            50000,
        )
        self.assertEqual(
            sum(row["customer_count"] for row in data["distribution_by_branch"]),
            50000,
        )
        for segment in data["segments"]:
            self.assertEqual(
                sum(
                    row["customer_count"]
                    for row in data["distribution_by_membership"]
                    if row["segment"] == segment["segment"]
                ),
                segment["customer_count"],
            )
            self.assertEqual(
                sum(
                    row["customer_count"]
                    for row in data["distribution_by_branch"]
                    if row["segment"] == segment["segment"]
                ),
                segment["customer_count"],
            )
        self.assertNotIn("Churned Customers", [row["segment"] for row in data["segments"]])
        self.assertFalse(data["churned_customers"]["available"])
        self.assertFalse(data["lifecycle_trend"]["available"])
        self.assertFalse(data["customer_movement"]["available"])
        expected_membership_movement = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Observed membership tier changes by effective month",
            )
        )
        for row in expected_membership_movement:
            row["transition_month"] = row["transition_month"].isoformat()
        self.assertEqual(
            data["observed_membership_movement"],
            expected_membership_movement,
        )
        self.assertGreater(
            sum(row["unique_customers"] for row in data["observed_membership_movement"]),
            0,
        )
        self.assertNotIn(
            "customer_id",
            data["observed_membership_movement"][0],
        )
        self.assertIn("not an approved CRM lifecycle model", data["definitions_note"])

    def test_crm_churn_intelligence_uses_stored_outputs_and_verified_dimensions(self) -> None:
        result = self.get_as("crm", "/api/crm/churn")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]

        expected_probability_distribution = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Stored churn probability distribution by 10-point display band",
            )
        )
        expected_membership_distribution = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Stored churn predictions by observed membership",
            )
        )
        expected_branch_distribution = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Customer distribution and stored customer metrics by latest transaction branch",
            )
        )
        audience_source_rows = query_rows(
            load_query_section("marketing.sql", "KPI: Audience segment snapshot"),
            [None],
        )
        expected_segments: dict[str, dict[str, Any]] = {}
        for row in audience_source_rows:
            metrics = expected_segments.setdefault(
                row["segment"],
                {
                    "segment": row["segment"],
                    "customers": 0,
                    "scored_customers": 0,
                    "churn_class_0_customers": 0,
                    "churn_class_1_customers": 0,
                    "probability_total": 0.0,
                    "probability_count": 0,
                },
            )
            metrics["customers"] += 1
            if row["stored_churn_pred"] is not None:
                metrics["scored_customers"] += 1
                metrics[f"churn_class_{row['stored_churn_pred']}_customers"] += 1
            if row["churn_prob"] is not None:
                metrics["probability_total"] += row["churn_prob"]
                metrics["probability_count"] += 1
        expected_segment_distribution = [
            {
                "segment": metrics["segment"],
                "customers": metrics["customers"],
                "scored_customers": metrics["scored_customers"],
                "churn_class_0_customers": metrics["churn_class_0_customers"],
                "churn_class_1_customers": metrics["churn_class_1_customers"],
                "average_stored_churn_probability": (
                    metrics["probability_total"] / metrics["probability_count"]
                    if metrics["probability_count"]
                    else None
                ),
            }
            for metrics in expected_segments.values()
        ]
        self.assertEqual(data["probability_distribution"], expected_probability_distribution)
        self.assertEqual(data["risk_by_membership"], expected_membership_distribution)
        self.assert_rows_match_with_float_tolerance(
            data["risk_by_branch"],
            expected_branch_distribution,
        )
        self.assertEqual(
            data["risk_by_descriptive_segment"],
            expected_segment_distribution,
        )
        self.assertEqual(
            str(data["descriptive_segment_as_of_date"]),
            audience_source_rows[0]["as_of_date"].isoformat(),
        )
        self.assertNotIn(
            "customer_id",
            data["risk_by_descriptive_segment"][0],
        )
        self.assertEqual(
            sum(row["customers"] for row in data["probability_distribution"]),
            query_rows(
                "SELECT count(*) AS customers FROM dataset_churn_predicted "
                "WHERE churn_prob BETWEEN 0 AND 1"
            )[0]["customers"],
        )
        self.assertFalse(data["risk_by_lifecycle"]["available"])

        directory = self.get_as(
            "crm",
            "/api/crm/customers",
            params={
                "sort_by": "churn_prob",
                "sort_order": "desc",
                "limit": 25,
                "offset": 0,
            },
        )
        self.assertEqual(directory.status_code, 200, directory.text)
        directory_data = directory.json()["data"]
        self.assertEqual(len(directory_data["items"]), 25)
        self.assertEqual(directory_data["total"], 50000)
        self.assertGreaterEqual(
            directory_data["items"][0]["churn_prob"],
            directory_data["items"][-1]["churn_prob"],
        )
        self.assertNotIn("email", directory_data["items"][0])
        self.assertNotIn("phone", directory_data["items"][0])

    def test_crm_action_review_queue_uses_descriptive_prompts_without_eligibility_decisions(self) -> None:
        result = self.get_as(
            "crm",
            "/api/crm/action-review-queue",
            params={"limit": 10, "offset": 0},
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        self.assertTrue(data["prototype"])
        self.assertFalse(data["decision_output_available"])
        self.assertEqual(data["eligibility_status"], "NEEDS_VERIFICATION")
        self.assertEqual(data["total"], 50000)
        self.assertEqual(len(data["items"]), 10)

        audience_rows = query_rows(
            load_query_section("marketing.sql", "KPI: Audience segment snapshot"),
            [None],
        )
        segment_by_customer = {
            row["customer_id"]: row["segment"]
            for row in audience_rows
        }
        expected_directory = self.get_as(
            "crm",
            "/api/crm/customers",
            params={
                "sort_by": "churn_prob",
                "sort_order": "desc",
                "limit": 10,
                "offset": 0,
            },
        ).json()["data"]
        self.assertEqual(
            [row["customer_id"] for row in data["items"]],
            [row["customer_id"] for row in expected_directory["items"]],
        )
        self.assertEqual(
            data["summary"]["review_profiles"],
            len(audience_rows),
        )
        self.assertEqual(
            sum(row["customers"] for row in data["summary"]["by_descriptive_segment"]),
            len(audience_rows),
        )
        self.assertEqual(
            data["summary"]["stored_churn_class_1_customers"],
            sum(row["stored_churn_pred"] == 1 for row in audience_rows),
        )
        for rank, row in enumerate(data["items"], start=1):
            segment = segment_by_customer[row["customer_id"]]
            self.assertEqual(row["descriptive_segment"], segment)
            self.assertEqual(
                row["recommended_action_code"],
                crm_service.MANUAL_REVIEW_ACTIONS[segment],
            )
            self.assertEqual(row["action_priority"], rank)
            self.assertEqual(row["eligibility_status"], "NEEDS_VERIFICATION")
            self.assertEqual(
                row["eligibility_reason_code"],
                "SAFEGUARDS_NOT_VERIFIED",
            )
            self.assertIsNone(row["consent_status"])
            self.assertIsNone(row["open_complaint_count"])
        self.assertGreaterEqual(
            data["items"][0]["churn_prob"],
            data["items"][-1]["churn_prob"],
        )

        forbidden_role = self.get_as(
            "marketing",
            "/api/crm/action-review-queue",
            params={"limit": 1},
        )
        self.assertEqual(forbidden_role.status_code, 403)

    def test_audience_analytics_matches_stored_clv_and_rfm_sources(self) -> None:
        result = self.get_as(
            "marketing",
            "/api/marketing/audience-analytics",
            params={"end_date": "2026-06-29"},
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]

        direct_clv = query_rows(
            load_query_section(
                "marketing.sql",
                "KPI: Stored CLV quintile distribution",
            )
        )
        direct_rfm = query_rows(
            load_query_section(
                "marketing.sql",
                "KPI: RFM score distribution",
            )
        )
        self.assertEqual(data["customer_value_distribution"], direct_clv)
        self.assertEqual(data["rfm_score_distribution"], direct_rfm)
        self.assertEqual(
            sum(row["customer_count"] for row in data["customer_value_distribution"]),
            50000,
        )
        self.assertEqual(
            sum(row["customer_count"] for row in data["rfm_score_distribution"]),
            50000,
        )
        self.assertEqual(
            sum(
                row["customer_count"]
                for row in data["customer_lifecycle_distribution"]
            ),
            data["lifecycle_total_customers"],
        )
        self.assertEqual(
            data["insights"]["largest_lifecycle_segment"]["segment"],
            max(
                data["customer_lifecycle_distribution"],
                key=lambda row: row["customer_count"],
            )["segment"],
        )
        self.assertEqual(data["source_tables"][-2:], [
            "hasil_clv_per_pelanggan",
            "dataset_churn_features",
        ])
        self.assertIn("not a named business segment", data["rfm_definition_note"])
        self.assertIn("not approved business value tiers", data["customer_value_definition_note"])

    def test_crm_clv_matches_stored_values_and_observed_dimensions(self) -> None:
        result = self.get_as("crm", "/api/crm/clv")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]

        expected_summary = query_rows(
            load_query_section("crm.sql", "KPI: Existing CLV results")
        )[0]
        expected_membership = query_rows(
            load_query_section("crm.sql", "KPI: Stored CLV by observed membership")
        )
        expected_branch = query_rows(
            load_query_section(
                "crm.sql",
                "KPI: Customer distribution and stored customer metrics by latest transaction branch",
            )
        )
        self.assertEqual(data["stored_clv"], expected_summary)
        self.assert_rows_match_with_float_tolerance(
            data["clv_by_membership"],
            expected_membership,
        )
        self.assert_rows_match_with_float_tolerance(
            data["clv_by_branch"],
            expected_branch,
        )

        audience_rows = query_rows(
            load_query_section("marketing.sql", "KPI: Audience segment snapshot"),
            [None],
        )
        stored_clv_rows = query_rows(
            load_query_section("crm.sql", "KPI: Stored CLV values by customer identifier")
        )
        clv_by_customer = {
            row["customer_id"]: row["stored_clv"]
            for row in stored_clv_rows
        }
        expected_segments: dict[str, dict[str, Any]] = {}
        for row in audience_rows:
            metrics = expected_segments.setdefault(
                row["segment"],
                {
                    "segment": row["segment"],
                    "customers": 0,
                    "customers_with_stored_clv": 0,
                    "total_stored_clv": 0.0,
                },
            )
            metrics["customers"] += 1
            stored_clv = clv_by_customer.get(row["customer_id"])
            if stored_clv is not None:
                metrics["customers_with_stored_clv"] += 1
                metrics["total_stored_clv"] += stored_clv
        expected_segments_list = [
            {
                **metrics,
                "average_stored_clv": (
                    metrics["total_stored_clv"] / metrics["customers_with_stored_clv"]
                    if metrics["customers_with_stored_clv"]
                    else None
                ),
            }
            for metrics in expected_segments.values()
        ]
        self.assertEqual(data["clv_by_descriptive_segment"], expected_segments_list)
        self.assertEqual(
            str(data["descriptive_segment_as_of_date"]),
            audience_rows[0]["as_of_date"].isoformat(),
        )
        self.assertNotIn("customer_id", data["clv_by_descriptive_segment"][0])
        self.assertEqual(data["clv_segments"]["status"], "UNAVAILABLE")
        self.assertEqual(data["clv_by_lifecycle"]["status"], "UNAVAILABLE")

        directory_response = self.get_as(
            "crm",
            "/api/crm/customers",
            params={
                "sort_by": "stored_clv",
                "sort_order": "desc",
                "limit": 10,
                "offset": 0,
            },
        )
        self.assertEqual(directory_response.status_code, 200, directory_response.text)
        directory = directory_response.json()["data"]
        self.assertEqual(directory["total"], 50000)
        self.assertEqual(len(directory["items"]), 10)
        values = [item["stored_clv"] for item in directory["items"]]
        self.assertEqual(values, sorted(values, reverse=True))

    def test_digital_interactions_match_duckdb_and_respect_date_filters(self) -> None:
        params = {"start_date": "2026-03-01", "end_date": "2026-03-31"}
        result = self.get_as(
            "marketing",
            "/api/marketing/digital-interactions",
            params=params,
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        expected = query_rows(
            """
            SELECT
                channel,
                count(*) AS interaction_events,
                count(DISTINCT customer_id) AS unique_interacting_customers,
                count(DISTINCT session_id) AS unique_sessions,
                count(DISTINCT activity_type) AS activity_types
            FROM digital_interactions
            WHERE activity_date >= CAST(? AS DATE)
              AND activity_date <= CAST(? AS DATE)
            GROUP BY channel
            ORDER BY interaction_events DESC, channel
            """,
            [params["start_date"], params["end_date"]],
        )
        self.assertEqual(data, expected)
        self.assertEqual(len({row["channel"] for row in data}), len(data))
        self.assertTrue(
            all(
                row["unique_interacting_customers"] <= row["interaction_events"]
                and row["unique_sessions"] <= row["interaction_events"]
                for row in data
            )
        )
        self.assertIn("not consent", result.json()["message"])

    def test_marketing_metrics_handle_empty_database_without_dummy_rows(self) -> None:
        import duckdb

        with tempfile.TemporaryDirectory() as temporary_directory:
            empty_database = Path(temporary_directory) / "empty.duckdb"
            connection = duckdb.connect(str(empty_database))
            try:
                connection.execute(
                    """
                    CREATE TABLE transactions (
                        transaction_id VARCHAR,
                        customer_id VARCHAR,
                        transaction_date DATE,
                        branch_id VARCHAR,
                        final_amount BIGINT,
                        status VARCHAR
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE branches (
                        branch_id VARCHAR,
                        branch_name VARCHAR
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE transaction_items (
                        transaction_id VARCHAR,
                        item_code VARCHAR,
                        item_type VARCHAR
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE products (
                        product_id VARCHAR,
                        product_name VARCHAR
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE crm_customers (
                        customer_id VARCHAR,
                        registration_date DATE,
                        membership_status VARCHAR
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE membership_history (
                        customer_id VARCHAR,
                        membership_tier VARCHAR,
                        is_current BOOLEAN,
                        effective_date DATE,
                        end_date DATE
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE dataset_churn_predicted (
                        customer_id VARCHAR,
                        churn_pred INTEGER,
                        churn_prob DOUBLE
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE hasil_clv_per_pelanggan (
                        customer_id VARCHAR,
                        CLV DOUBLE
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE dataset_churn_features (
                        customer_id VARCHAR,
                        recency BIGINT,
                        frequency BIGINT,
                        monetary BIGINT
                    )
                    """
                )
                connection.execute(
                    """
                    CREATE TABLE digital_interactions (
                        customer_id VARCHAR,
                        channel VARCHAR,
                        activity_type VARCHAR,
                        activity_date DATE,
                        session_id VARCHAR
                    )
                    """
                )
            finally:
                connection.close()

            with patch("database.DATABASE_PATH", empty_database):
                revenue = marketing_service.get_campaign_revenue(
                    DateRange(None, None)
                )["data"]
                audience = marketing_service.get_audience_segments(
                    DateRange(None, None)
                )
                audience_analytics = marketing_service.get_audience_analytics(
                    DateRange(None, None)
                )["data"]
                digital_interactions = marketing_service.get_digital_interactions(
                    DateRange(None, None)
                )
                product_affinity = self.get_as(
                    "marketing",
                    "/api/marketing/product-affinity",
                )

        self.assertEqual(revenue["overall_revenue"], 0)
        self.assertEqual(revenue["overall_completed_transactions"], 0)
        self.assertFalse(revenue["attribution_available"])
        self.assertEqual(audience["status"], "PARTIAL")
        self.assertEqual(audience["data"]["total_customers"], 0)
        self.assertEqual(len(audience["data"]["segments"]), 6)
        self.assertTrue(
            all(
                row["customer_count"] == 0
                for row in audience["data"]["segments"]
            )
        )
        self.assertEqual(
            audience_analytics["insights"]["largest_lifecycle_segment"],
            None,
        )
        self.assertEqual(
            audience_analytics["insights"]["highest_clv_quintile"],
            None,
        )
        self.assertTrue(
            all(
                row["customer_count"] == 0
                for row in audience_analytics["customer_value_distribution"]
            )
        )
        self.assertTrue(
            all(
                row["customer_count"] == 0
                for row in audience_analytics["rfm_score_distribution"]
            )
        )
        self.assertEqual(digital_interactions["status"], "PARTIAL")
        self.assertEqual(digital_interactions["data"], [])
        self.assertEqual(product_affinity.status_code, 200, product_affinity.text)
        self.assertEqual(product_affinity.json()["data"]["items"], [])

    def test_product_catalog_trend_affinity_and_branch_queries_return_actual_rows(self) -> None:
        catalog = self.get_as(
            "product",
            "/api/product/catalog",
            params={"limit": 7, "offset": 0, "item_type": "PRODUCT"},
        ).json()["data"]
        self.assertEqual(len(catalog["items"]), 7)
        self.assertGreaterEqual(catalog["total"], 7)
        self.assertTrue(all(item["item_type"] == "PRODUCT" for item in catalog["items"]))

        services = self.get_as(
            "product",
            "/api/product/catalog",
            params={"item_type": "SERVICE", "limit": 3},
        ).json()["data"]
        self.assertEqual(len(services["items"]), 3)
        self.assertTrue(all(item["item_type"] == "SERVICE" for item in services["items"]))

        trend = self.get_as("product", "/api/product/trend").json()["data"]
        branches = self.get_as("product", "/api/product/branches").json()["data"]
        affinity = self.get_as(
            "product",
            "/api/product/affinity",
            params={"limit": 5},
        ).json()["data"]["items"]
        insights = self.get_as("product", "/api/product/insights").json()["data"]
        self.assertTrue(trend)
        self.assertTrue(branches)
        self.assertTrue(affinity)
        self.assertTrue(
            {
                "support",
                "confidence_a_to_b",
                "confidence_b_to_a",
                "lift",
            }.issubset(affinity[0])
        )
        self.assertTrue(insights["top_products_by_item_revenue"])
        self.assertEqual(insights["product_eligibility"]["status"], "UNAVAILABLE")

    def test_product_eligibility_mapping_preview_uses_actual_products_and_keeps_rules_pending(self) -> None:
        expected_products = query_rows(
            load_query_section(
                "product.sql",
                "API query: Product eligibility mapping preview",
            )
        )
        result = self.get_as("product", "/api/product/eligibility/mapping-preview")
        self.assertEqual(result.status_code, 200, result.text)

        payload = result.json()
        data = payload["data"]
        self.assertEqual(payload["status"], "PENDING_APPROVAL")
        self.assertEqual(data["total"], len(expected_products))
        self.assertEqual(
            [
                {key: item[key] for key in ("product_id", "product_name", "category")}
                for item in data["items"]
            ],
            expected_products,
        )
        self.assertTrue(
            all(item["mapping_status"] == "PENDING_APPROVAL" for item in data["items"])
        )
        self.assertTrue(
            all(
                item["eligibility_condition"] == "PENDING_APPROVAL"
                and item["customer_fields"] == "PENDING_APPROVAL"
                and item["operator_threshold"] == "PENDING_APPROVAL"
                and item["exceptions"] == "PENDING_APPROVAL"
                and item["rejection_reason"] == "PENDING_APPROVAL"
                and item["default_for_unmapped"] == "PENDING_APPROVAL"
                for item in data["items"]
            )
        )
        self.assertFalse(data["subcategory_field_available"])
        self.assertEqual(data["suitability_fields"], [])
        self.assertFalse(data["eligibility_output_table_available"])
        self.assertEqual(data["declared_foreign_keys"], [])
        self.assertEqual(
            data["unapproved_signals"],
            [
                "membership_history",
                "CLV",
                "product_active_status",
                "transaction_history",
                "churn_probability",
                "customer_consent",
            ],
        )
        self.assertTrue(
            any(
                item["source"] == "transaction_items.item_code"
                and item["target"] == "products.product_id"
                for item in data["relationships"]
            )
        )

    def test_product_insights_rank_branch_product_pairs_by_observed_revenue(self) -> None:
        branch_query = load_query_section(
            "product.sql",
            "KPI: Product performance by branch",
        )
        expected_rows = sorted(
            query_rows(branch_query),
            key=lambda row: (
                -row["product_item_revenue"],
                row["branch_id"],
                row["product_id"],
            ),
        )[:5]
        result = self.get_as("product", "/api/product/insights")
        self.assertEqual(result.status_code, 200, result.text)

        actual_rows = result.json()["data"]["observed_branch_performance"]
        self.assertEqual(actual_rows, expected_rows)
        self.assertTrue(
            all(row["branch_name"] and row["product_name"] for row in actual_rows)
        )

    def test_product_insights_compare_equal_periods_and_show_observed_units(self) -> None:
        start_date = date(2025, 2, 1)
        end_date = date(2025, 2, 28)
        result = self.get_as(
            "product",
            "/api/product/insights",
            params={
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
            },
        )
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        comparison = data["product_growth_comparison"]
        self.assertEqual(comparison["status"], "AVAILABLE")
        self.assertEqual(
            comparison["comparison_period"],
            {"start_date": "2025-01-04", "end_date": "2025-01-31"},
        )

        current_query = load_query_section(
            "product.sql",
            "KPI: Product revenue comparison",
        )
        current_query, current_parameters = add_date_filter(
            current_query,
            column="transactions.transaction_date",
            anchor="AND transactions.status = 'Completed'",
            start_date=start_date,
            end_date=end_date,
        )
        prior_query, prior_parameters = add_date_filter(
            load_query_section(
                "product.sql",
                "KPI: Product revenue comparison",
            ),
            column="transactions.transaction_date",
            anchor="AND transactions.status = 'Completed'",
            start_date=date(2025, 1, 4),
            end_date=date(2025, 1, 31),
        )
        current_revenue = {
            row["product_id"]: row["product_item_revenue"]
            for row in query_rows(current_query, current_parameters)
        }
        prior_revenue = {
            row["product_id"]: row["product_item_revenue"]
            for row in query_rows(prior_query, prior_parameters)
        }
        growth_row = comparison["items"][0]
        self.assertEqual(
            growth_row["current_item_revenue"],
            current_revenue[growth_row["product_id"]],
        )
        self.assertEqual(
            growth_row["comparison_item_revenue"],
            prior_revenue[growth_row["product_id"]],
        )
        self.assertEqual(
            growth_row["revenue_change"],
            current_revenue[growth_row["product_id"]]
            - prior_revenue[growth_row["product_id"]],
        )
        if prior_revenue[growth_row["product_id"]]:
            self.assertTrue(
                isclose(
                    growth_row["growth_percent"],
                    growth_row["revenue_change"]
                    / prior_revenue[growth_row["product_id"]]
                    * 100,
                )
            )
        else:
            self.assertIsNone(growth_row["growth_percent"])
        self.assertEqual(
            data["product_growth_opportunities"]["status"],
            "PENDING_APPROVAL",
        )

        purchase_query = load_query_section(
            "product.sql",
            "KPI: Customer product purchases by units",
        )
        purchase_query, purchase_parameters = add_date_filter(
            purchase_query,
            column="transactions.transaction_date",
            anchor="AND transactions.status = 'Completed'",
            start_date=start_date,
            end_date=end_date,
        )
        purchase_query, pagination = append_pagination(
            purchase_query,
            limit=10,
            offset=0,
        )
        expected_purchases = query_rows(
            purchase_query,
            [*purchase_parameters, *pagination],
        )
        actual_purchases = data["observed_customer_product_purchases"]
        self.assertEqual(actual_purchases, expected_purchases)
        self.assertTrue(
            all(
                "customer_name" not in row and "units_purchased" in row
                for row in actual_purchases
            )
        )
        self.assertEqual(
            data["customer_product_preferences"]["status"],
            "OBSERVED_PURCHASES_ONLY",
        )
        self.assertEqual(
            data["recommendations"]["status"],
            "MANUAL_REVIEW_ONLY",
        )
        self.assertEqual(data["product_eligibility"]["status"], "UNAVAILABLE")

    def test_product_insights_leave_growth_percent_undefined_for_zero_baseline(self) -> None:
        result = self.get_as(
            "product",
            "/api/product/insights",
            params={
                "start_date": "2099-01-01",
                "end_date": "2099-01-01",
            },
        )
        self.assertEqual(result.status_code, 200, result.text)
        comparison = result.json()["data"]["product_growth_comparison"]
        self.assertEqual(comparison["status"], "AVAILABLE")
        self.assertTrue(comparison["items"])
        self.assertTrue(
            all(
                row["current_item_revenue"] == 0
                and row["comparison_item_revenue"] == 0
                and row["growth_percent"] is None
                for row in comparison["items"]
            )
        )

    def test_marketing_product_affinity_matches_duckdb_query(self) -> None:
        start_date = date(2025, 1, 1)
        end_date = date(2025, 2, 1)
        query = load_query_section("product.sql", "KPI: Product affinity")
        query, date_parameters = add_date_filter(
            query,
            column="transactions.transaction_date",
            anchor="AND transactions.status = 'Completed'",
            start_date=start_date,
            end_date=end_date,
        )
        query, pagination = append_pagination(query, limit=5, offset=0)
        expected_rows = query_rows(query, [*date_parameters, *pagination])

        result = self.get_as(
            "marketing",
            "/api/marketing/product-affinity",
            params={
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat(),
                "limit": 5,
                "offset": 0,
            },
        )
        self.assertEqual(result.status_code, 200, result.text)
        actual_rows = result.json()["data"]["items"]
        self.assertEqual(actual_rows, expected_rows)
        if actual_rows:
            self.assertIn("co_purchase_customers", actual_rows[0])
            self.assertGreater(actual_rows[0]["co_purchase_customers"], 0)
            self.assertLessEqual(
                actual_rows[0]["co_purchase_customers"],
                actual_rows[0]["co_purchase_transactions"],
            )

    def test_operations_overview_matches_available_duckdb_sources(self) -> None:
        result = self.get_as("marketing", "/api/operations/overview")
        self.assertEqual(result.status_code, 200, result.text)
        data = result.json()["data"]
        expected = query_rows(
            """
            SELECT
                (SELECT count(DISTINCT customer_id) FROM dataset_churn_predicted)
                    AS scored_customers,
                (SELECT count(DISTINCT membership_status) FROM crm_customers)
                    AS membership_state_count,
                (SELECT count(*) FROM complaints
                 WHERE lower(trim(status)) = 'in progress') AS open_complaints,
                (SELECT count(*) FROM complaints
                 WHERE lower(trim(status)) = 'resolved' AND resolved_date IS NULL)
                    AS unresolved_resolution_dates,
                (SELECT count(DISTINCT customer_id) FROM customer_consents
                 WHERE consent_email IS TRUE) AS email_consented_customers
            """
        )[0]
        self.assertEqual(
            data["summary"]["customers_scored"],
            expected["scored_customers"],
        )
        self.assertEqual(
            data["summary"]["membership_state_count"],
            expected["membership_state_count"],
        )
        self.assertEqual(
            data["summary"]["data_quality_flag_rows"],
            expected["unresolved_resolution_dates"],
        )
        audit = {item["name"]: item for item in data["audit_metrics"]}
        self.assertEqual(audit["Open complaints"]["value"], expected["open_complaints"])
        self.assertIsNone(audit["Decision output"]["value"])
        self.assertEqual(audit["Decision output"]["status"], "Unavailable")
        self.assertEqual(
            audit["Operational audit checks"]["value"],
            len(data["audit_records"]),
        )
        self.assertEqual(
            next(
                item["granted"]
                for item in data["consent_summary"]
                if item["channel"] == "Email"
            ),
            expected["email_consented_customers"],
        )
        self.assertFalse(data["audit_metadata"]["individual_decision_records_available"])
        self.assertEqual(data["database"]["present_source_count"], 8)
        self.assertEqual(data["database"]["expected_source_count"], 8)
        self.assertNotIn('"customer_id"', result.text)

    def test_audit_reason_codes_have_actual_counts_for_all_dashboard_roles(self) -> None:
        expected = query_rows(
            """
            SELECT
                (SELECT count(*) FROM crm_customers
                 WHERE customer_id IS NULL OR trim(customer_id) = '')
                    AS missing_customer_ids,
                (SELECT count(*) FROM (
                    SELECT customer_id FROM crm_customers
                    WHERE customer_id IS NOT NULL AND trim(customer_id) <> ''
                    GROUP BY customer_id HAVING count(*) > 1
                )) AS duplicate_customers,
                (SELECT count(*) FROM (
                    SELECT transaction_id FROM transactions
                    WHERE transaction_id IS NOT NULL
                    GROUP BY transaction_id HAVING count(*) > 1
                )) AS duplicate_transactions,
                (SELECT count(*) FROM dataset_churn_predicted
                 WHERE churn_pred IS NULL OR churn_prob IS NULL)
                    AS incomplete_predictions,
                (SELECT count(*) FROM complaints
                 WHERE lower(trim(status)) = 'resolved' AND resolved_date IS NULL)
                    AS resolved_missing_date,
                (SELECT count(*) FROM complaints
                 WHERE lower(trim(status)) = 'in progress')
                    AS open_complaints
            """
        )[0]
        expected_counts = {
            "CUSTOMER_ID_MISSING": expected["missing_customer_ids"],
            "DUPLICATE_CUSTOMER_ID": expected["duplicate_customers"],
            "DUPLICATE_TRANSACTION_ID": expected["duplicate_transactions"],
            "CHURN_OUTPUT_INCOMPLETE": expected["incomplete_predictions"],
            "PREDICTION_CUSTOMER_ORPHAN": 0,
            "RESOLVED_COMPLAINT_DATE_MISSING": expected["resolved_missing_date"],
            "OPEN_COMPLAINTS_PRESENT": expected["open_complaints"],
        }

        payloads = []
        data = None
        last_response = None
        for role in ("marketing", "crm", "sales", "product"):
            last_response = self.get_as(role, "/api/operations/overview")
            self.assertEqual(last_response.status_code, 200, last_response.text)
            data = last_response.json()["data"]
            payloads.append(data["reason_codes"])

        self.assertTrue(all(codes == payloads[0] for codes in payloads[1:]))
        actual_counts = {item["code"]: item["count"] for item in payloads[0]}
        self.assertEqual(actual_counts, expected_counts)
        self.assertTrue(all("status" in item for item in payloads[0]))
        self.assertIsNotNone(data)
        self.assertIsNotNone(last_response)
        self.assertNotIn('"customer_id"', last_response.text)

    def test_operations_overview_handles_missing_sources_without_fabricating_counts(self) -> None:
        import duckdb

        with tempfile.TemporaryDirectory() as temporary_directory:
            empty_database = Path(temporary_directory) / "operations-empty.duckdb"
            connection = duckdb.connect(str(empty_database))
            try:
                connection.execute(
                    """
                    CREATE TABLE crm_customers (
                        customer_id VARCHAR,
                        membership_status VARCHAR
                    )
                    """
                )
            finally:
                connection.close()

            with patch("database.DATABASE_PATH", empty_database):
                data = operations_service.get_overview()["data"]

        self.assertEqual(data["summary"]["customers_scored"], None)
        self.assertEqual(data["summary"]["membership_state_count"], 0)
        self.assertEqual(data["database"]["present_source_count"], 1)
        self.assertEqual(data["database"]["expected_source_count"], 8)
        source_tables = {item["name"]: item for item in data["database"]["source_tables"]}
        self.assertEqual(source_tables["crm_customers"]["row_count"], 0)
        self.assertEqual(source_tables["transactions"]["status"], "Missing")
        self.assertIsNone(
            next(
                item["count"]
                for item in data["quality_findings"]
                if item["name"] == "Duplicate transaction identifiers"
            )
        )

    def test_customer_directory_and_360_are_shared_and_paginated(self) -> None:
        directory = self.get_as(
            "sales",
            "/api/crm/customers",
            params={"limit": 3, "offset": 0, "sort_by": "customer_name"},
        ).json()["data"]
        self.assertEqual(len(directory["items"]), 3)
        self.assertEqual(directory["total"], 50000)
        self.assertIn("membership_tiers", directory["filter_options"])
        customer_id = directory["items"][0]["customer_id"]

        detail = self.get_as(
            "product",
            f"/api/crm/customers/{customer_id}",
        ).json()["data"]
        self.assertEqual(detail["profile"]["customer_id"], customer_id)
        self.assertIn("stored_clv", detail["profile"])
        self.assertEqual(
            detail["intelligence"]["customer_lifecycle"]["status"],
            "UNAVAILABLE",
        )
        self.assertNotIn("email", detail["profile"])
        self.assertNotIn("phone", detail["profile"])

        shared_customer_endpoints = [
            "/api/crm/churn",
            "/api/crm/clv",
            "/api/crm/customer-analysis",
            "/api/crm/customer-lifecycle",
            "/api/crm/customers/overview",
            "/api/crm/customers?limit=1",
            f"/api/crm/customers/{customer_id}",
            f"/api/crm/customers/{customer_id}/membership-history",
        ]
        for role in ("marketing", "crm", "sales", "product"):
            for endpoint in shared_customer_endpoints:
                with self.subTest(role=role, endpoint=endpoint):
                    result = self.get_as(role, endpoint)
                    self.assertEqual(result.status_code, 200, result.text)

        expected_profile = query_rows(
            """
            SELECT
                crm_customers.full_name AS customer_name,
                hasil_clv_per_pelanggan.CLV AS stored_clv,
                dataset_churn_predicted.churn_pred,
                dataset_churn_predicted.churn_prob
            FROM crm_customers
            LEFT JOIN hasil_clv_per_pelanggan USING (customer_id)
            LEFT JOIN dataset_churn_predicted USING (customer_id)
            WHERE crm_customers.customer_id = ?
            """,
            [customer_id],
        )[0]
        for field, value in expected_profile.items():
            self.assertEqual(detail["profile"][field], value)

        transactions = self.get_as(
            "marketing",
            f"/api/crm/customers/{customer_id}/transactions",
            params={"limit": 2},
        ).json()["data"]
        self.assertLessEqual(len(transactions["items"]), 2)
        self.assertGreaterEqual(transactions["total"], len(transactions["items"]))
        if transactions["items"]:
            transaction_id = transactions["items"][0]["transaction_id"]
            items = self.get_as(
                "product",
                f"/api/crm/customers/{customer_id}/transactions/{transaction_id}/items",
            )
            self.assertEqual(items.status_code, 200, items.text)
            self.assertIsInstance(items.json()["data"], list)
            another_customer_id = directory["items"][1]["customer_id"]
            wrong_owner = self.get_as(
                "product",
                f"/api/crm/customers/{another_customer_id}/transactions/{transaction_id}/items",
            )
            self.assertEqual(wrong_owner.status_code, 404)

        memberships = self.get_as(
            "crm",
            f"/api/crm/customers/{customer_id}/membership-history",
        ).json()["data"]
        self.assertIsInstance(memberships, list)
        products = self.get_as(
            "product",
            f"/api/crm/customers/{customer_id}/products",
        ).json()["data"]
        self.assertIsInstance(products, list)
        interactions = self.get_as(
            "marketing",
            f"/api/crm/customers/{customer_id}/interactions",
            params={"limit": 5},
        ).json()["data"]
        self.assertLessEqual(len(interactions["items"]), 5)

        private_allowed = None
        for role in ("marketing", "crm", "sales", "product"):
            role_detail = self.get_as(role, f"/api/crm/customers/{customer_id}")
            self.assertEqual(role_detail.status_code, 200, role_detail.text)
            private_data = self.get_as(
                role,
                f"/api/crm/customers/{customer_id}/private",
            )
            if role == "crm":
                private_allowed = private_data
                self.assertEqual(private_data.status_code, 200, private_data.text)
            else:
                self.assertEqual(private_data.status_code, 403)
        self.assertIsNotNone(private_allowed)
        self.assertIn("email", private_allowed.json()["data"]["profile"][0])

    def test_customer_search_and_filter_use_parameterized_values(self) -> None:
        initial = self.get_as(
            "crm",
            "/api/crm/customers",
            params={"limit": 1},
        ).json()["data"]["items"][0]
        result = self.get_as(
            "crm",
            "/api/crm/customers",
            params={
                "search": initial["customer_id"],
                "membership_tier": initial["membership_tier"],
                "limit": 5,
            },
        )
        self.assertEqual(result.status_code, 200, result.text)
        self.assertTrue(
            all(
                item["customer_id"] == initial["customer_id"]
                for item in result.json()["data"]["items"]
            )
        )
        branch_row = next(
            item
            for item in self.get_as(
                "crm",
                "/api/crm/customers",
                params={"limit": 100},
            ).json()["data"]["items"]
            if item["last_transaction_branch_id"] is not None
        )
        branch_filter = self.get_as(
            "crm",
            "/api/crm/customers",
            params={
                "membership_tier": branch_row["membership_tier"],
                "branch_id": branch_row["last_transaction_branch_id"],
                "churn_pred": branch_row["churn_pred"],
                "limit": 5,
            },
        )
        self.assertEqual(branch_filter.status_code, 200, branch_filter.text)
        filtered_rows = branch_filter.json()["data"]["items"]
        self.assertTrue(filtered_rows)
        self.assertTrue(
            all(
                item["membership_tier"] == branch_row["membership_tier"]
                and item["last_transaction_branch_id"]
                == branch_row["last_transaction_branch_id"]
                and item["churn_pred"] == branch_row["churn_pred"]
                for item in filtered_rows
            )
        )
        invalid_sort = self.get_as(
            "crm",
            "/api/crm/customers",
            params={"sort_by": "customer_id; DROP TABLE products"},
        )
        self.assertEqual(invalid_sort.status_code, 422)

    def test_sales_revenue_matches_phase_two_validated_result(self) -> None:
        sales = self.get_as("sales", "/api/sales/overview").json()["data"]
        executive = self.get_as("sales", "/api/executive/overview").json()["data"]
        trend = self.get_as("sales", "/api/sales/revenue-trend").json()["data"]
        branches = self.get_as("sales", "/api/sales/branches").json()["data"]
        self.assertEqual(sales["total_revenue"], 277656316142)
        self.assertEqual(sales["total_transactions"], 604029)
        self.assertEqual(executive["total_revenue"], sales["total_revenue"])
        self.assertEqual(executive["total_transactions"], sales["total_transactions"])
        self.assertEqual(sum(row["total_revenue"] for row in trend), sales["total_revenue"])
        self.assertEqual(sum(row["total_revenue"] for row in branches), sales["total_revenue"])

    def test_sales_customer_distribution_uses_completed_transactions_by_branch(self) -> None:
        expected = query_rows(
            load_query_section(
                "sales.sql",
                "KPI: Unique transacting customers by branch",
            )
        )
        response = self.get_as(
            "sales",
            "/api/sales/customer-distribution-by-branch",
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["status"], "OK")
        self.assertEqual(body["data"], expected)

    def test_marketing_and_product_results_match_validated_totals(self) -> None:
        marketing = self.get_as("marketing", "/api/marketing/overview").json()["data"]
        product = self.get_as("product", "/api/product/performance").json()["data"]
        categories = self.get_as("product", "/api/product/categories").json()["data"]
        self.assertEqual(marketing["total_campaign_exposures"], 20964)
        self.assertEqual(marketing["response_events"], 5411)
        self.assertEqual(sum(row["product_item_revenue"] for row in product), 165860640936)
        self.assertEqual(sum(row["product_item_revenue"] for row in categories), 165860640936)

    def test_product_analysis_filters_apply_to_all_product_aggregates(self) -> None:
        params = {"search": "Bundle Sequi 017", "active": True}
        results = {
            endpoint: self.get_as("product", endpoint, params=params)
            for endpoint in (
                "/api/product/performance",
                "/api/product/categories",
                "/api/product/trend",
                "/api/product/branches",
            )
        }
        for endpoint, result in results.items():
            self.assertEqual(result.status_code, 200, f"{endpoint}: {result.text}")

        performance = results["/api/product/performance"].json()["data"]
        self.assertTrue(performance)
        self.assertTrue(
            all(
                row["is_active"] is True
                and "bundle sequi 017" in row["product_name"].casefold()
                for row in performance
            )
        )
        expected_revenue = sum(row["product_item_revenue"] for row in performance)
        for endpoint in ("/api/product/categories", "/api/product/trend", "/api/product/branches"):
            rows = results[endpoint].json()["data"]
            self.assertAlmostEqual(
                sum(row["product_item_revenue"] for row in rows),
                expected_revenue,
            )

    def test_date_filter_and_transaction_aggregation_are_parameterized(self) -> None:
        body = self.get_as(
            "sales",
            "/api/sales/transactions",
            params={
                "start_date": "2025-01-01",
                "end_date": "2025-01-31",
                "limit": 5,
            },
        ).json()
        self.assertEqual(body["status"], "OK")
        self.assertLessEqual(len(body["data"]["items"]), 5)
        self.assertEqual(body["data"]["grain"], "transaction date, branch, channel, and payment method")
        self.assertTrue(
            all(
                item["transaction_date"].startswith("2025-01-")
                for item in body["data"]["items"]
            )
        )

    def test_unavailable_business_metrics_are_explicit_and_not_zero_filled(self) -> None:
        checks = [
            ("crm", "/api/crm/overview", "revenue_at_risk"),
            ("crm", "/api/crm/overview", "renewal_opportunity"),
            ("crm", "/api/crm/clv", "clv_segments"),
            ("crm", "/api/crm/customer-analysis", "rfm_segments"),
            ("crm", "/api/crm/customer-analysis", "customer_lifecycle"),
            ("product", "/api/product/overview", "product_eligibility"),
        ]
        for role, endpoint, key in checks:
            with self.subTest(endpoint=endpoint, metric=key):
                metric = self.get_as(role, endpoint).json()["data"][key]
                self.assertEqual(metric["status"], "UNAVAILABLE")
                self.assertFalse(metric["available"])
                self.assertTrue(metric["business_decision_required"])
                self.assertTrue(metric["reason"])
                self.assertNotIn("value", metric)

    def test_validation_errors_use_the_api_envelope(self) -> None:
        result = self.get_as(
            "marketing",
            "/api/marketing/overview",
            params={"start_date": "2026-03-01", "end_date": "2026-02-01"},
        )
        self.assertEqual(result.status_code, 422)
        self.assertFalse(result.json()["success"])
        self.assertEqual(result.json()["status"], "ERROR")
        self.assertIsNone(result.json()["data"])

        invalid_date = self.get_as(
            "marketing",
            "/api/marketing/overview",
            params={"start_date": "not-a-date"},
        )
        self.assertEqual(invalid_date.status_code, 422)
        self.assertEqual(invalid_date.json()["status"], "ERROR")

        invalid_limit = self.get_as("sales", "/api/sales/transactions?limit=501")
        self.assertEqual(invalid_limit.status_code, 422)
        self.assertEqual(invalid_limit.json()["status"], "ERROR")

        missing_route = self.client.get("/api/not-a-route")
        self.assertEqual(missing_route.status_code, 404)
        self.assertEqual(missing_route.json()["status"], "ERROR")
        self.assertIsNone(missing_route.json()["data"])

    def test_unexpected_errors_are_sanitized(self) -> None:
        client = TestClient(app, raise_server_exceptions=False)
        with patch(
            "services.sales_service.run_section",
            side_effect=RuntimeError("internal SQL/database detail"),
        ):
            result = client.get(
                "/api/sales/overview", headers=headers_for("sales")
            )
        self.assertEqual(result.status_code, 500)
        self.assertEqual(result.json()["status"], "ERROR")
        self.assertNotIn("internal SQL/database detail", result.text)

    def test_cors_is_restricted_to_vite_origins(self) -> None:
        allowed = self.client.options(
            "/api/executive/overview",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173")
        self.assertEqual(allowed.headers.get("access-control-allow-credentials"), "true")

        vite_5174 = self.client.options(
            "/api/crm/customers",
            headers={
                "Origin": "http://127.0.0.1:5174",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(
            vite_5174.headers.get("access-control-allow-origin"),
            "http://127.0.0.1:5174",
        )
        self.assertEqual(vite_5174.headers.get("access-control-allow-credentials"), "true")

        denied = self.client.options(
            "/api/executive/overview",
            headers={
                "Origin": "https://not-vteki.example",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertNotIn("access-control-allow-origin", denied.headers)

    def test_openapi_documents_all_requested_routes(self) -> None:
        specification = self.client.get("/openapi.json")
        self.assertEqual(specification.status_code, 200)
        paths = specification.json()["paths"]
        operation_count = sum(len(methods) for methods in paths.values())
        self.assertEqual(operation_count, 51)
        self.assertIn("/health", paths)
        self.assertTrue(
            {
                "/api/auth/demo-login",
                "/api/data-assistant/ask",
                "/api/marketing/campaign-history",
                "/api/marketing/audience-analytics",
                "/api/marketing/digital-interactions",
                "/api/operations/overview",
                "/api/product/catalog",
                "/api/product/trend",
                "/api/product/branches",
                "/api/product/insights",
                "/api/crm/customers",
                "/api/crm/customers/{customer_id}",
                "/api/crm/customers/{customer_id}/private",
            }.issubset(paths)
        )

    def test_api_does_not_return_direct_customer_identifiers(self) -> None:
        paths = [
            ("sales", "/api/executive/customer-analysis"),
            ("crm", "/api/crm/customer-analysis"),
            ("crm", "/api/crm/customer-lifecycle"),
            ("sales", "/api/sales/transactions?limit=5"),
        ]
        for role, path in paths:
            with self.subTest(path=path):
                body_text = self.get_as(role, path).text
                self.assertNotIn('"customer_id"', body_text)
                self.assertNotIn('"full_name"', body_text)
                self.assertNotIn('"phone"', body_text)
                self.assertNotIn('"email"', body_text)


if __name__ == "__main__":
    unittest.main()
