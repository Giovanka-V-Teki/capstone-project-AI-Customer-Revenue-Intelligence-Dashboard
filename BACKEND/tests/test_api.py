"""HTTP-level smoke and contract tests for the V-TEKI API."""

from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from _auth_test_support import app, ensure_test_accounts, headers_for
from config import validate_database_path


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
            ("marketing", "/api/marketing/channel-performance?start_date=2025-01-01&end_date=2025-02-01"),
            ("marketing", "/api/marketing/campaign-trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("crm", "/api/crm/overview"),
            ("crm", "/api/crm/churn"),
            ("crm", "/api/crm/clv"),
            ("crm", "/api/crm/customer-analysis?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/overview"),
            ("sales", "/api/sales/revenue-trend?start_date=2025-01-01&end_date=2025-02-01"),
            ("sales", "/api/sales/branches?start_date=2025-01-01&end_date=2025-02-01"),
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

    def test_customer_directory_and_360_are_role_scoped_and_paginated(self) -> None:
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

    def test_marketing_and_product_results_match_validated_totals(self) -> None:
        marketing = self.get_as("marketing", "/api/marketing/overview").json()["data"]
        product = self.get_as("product", "/api/product/performance").json()["data"]
        categories = self.get_as("product", "/api/product/categories").json()["data"]
        self.assertEqual(marketing["total_campaign_exposures"], 20964)
        self.assertEqual(marketing["response_events"], 5411)
        self.assertEqual(sum(row["product_item_revenue"] for row in product), 165860640936)
        self.assertEqual(sum(row["product_item_revenue"] for row in categories), 165860640936)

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
        self.assertEqual(operation_count, 38)
        self.assertIn("/health", paths)
        self.assertTrue(
            {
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
