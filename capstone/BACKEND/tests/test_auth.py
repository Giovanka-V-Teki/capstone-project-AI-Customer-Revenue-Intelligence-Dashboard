"""Authentication and role-authorization regression tests."""

from datetime import timedelta
import sqlite3
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from _auth_test_support import (
    app,
    ensure_test_accounts,
    headers_for,
    login_payload,
    token_for,
    user_for,
    TEST_EMAILS,
    TEST_PASSWORDS,
)
from auth_store import create_users, get_user_by_email, set_user_role
from config import AUTH_COOKIE_NAME, validate_auth_configuration

TEST_ORIGIN = {"Origin": "http://localhost:5173"}


ANALYTICS_ENDPOINTS = [
    "/api/executive/overview",
    "/api/executive/revenue-trend",
    "/api/executive/customer-analysis",
    "/api/marketing/overview",
    "/api/marketing/campaigns",
    "/api/marketing/branch-intelligence",
    "/api/marketing/channel-performance",
    "/api/marketing/campaign-trend",
    "/api/crm/overview",
    "/api/crm/churn",
    "/api/crm/clv",
    "/api/crm/customer-analysis",
    "/api/crm/customer-lifecycle",
    "/api/crm/customer-segmentation",
    "/api/crm/branch-intelligence",
    "/api/crm/customers/overview",
    "/api/crm/customers?limit=1",
    "/api/crm/customers/CUST00001/membership-history",
    "/api/sales/overview",
    "/api/sales/revenue-trend",
    "/api/sales/branches",
    "/api/sales/customer-distribution-by-branch",
    "/api/sales/products",
    "/api/sales/transactions",
    "/api/product/overview",
    "/api/product/performance",
    "/api/product/categories",
    "/api/product/affinity",
    "/api/operations/overview",
]


class AuthenticationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client = TestClient(app)
        cls.client.__enter__()
        ensure_test_accounts()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client.__exit__(None, None, None)

    def test_every_analytics_endpoint_requires_authentication(self) -> None:
        for endpoint in ANALYTICS_ENDPOINTS:
            with self.subTest(endpoint=endpoint):
                result = self.client.get(endpoint)
                self.assertEqual(result.status_code, 401, result.text)
                self.assertEqual(result.json()["status"], "ERROR")
                self.assertEqual(
                    result.headers.get("www-authenticate"), "Bearer"
                )

    def test_invalid_and_expired_tokens_are_rejected(self) -> None:
        invalid = self.client.get(
            "/api/crm/overview",
            headers={"Authorization": "Bearer not-a-valid-token"},
        )
        self.assertEqual(invalid.status_code, 401)

        expired_token = token_for(
            "crm",
            expires_delta=timedelta(seconds=-30),
        )
        expired = self.client.get(
            "/api/crm/overview",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        self.assertEqual(expired.status_code, 401)

    def test_accounts_only_access_permitted_role_endpoints(self) -> None:
        allowed = [
            ("marketing", "/api/marketing/overview"),
            ("marketing", "/api/marketing/product-affinity"),
            ("marketing", "/api/marketing/branch-intelligence"),
            ("crm", "/api/crm/overview"),
            ("sales", "/api/sales/overview"),
            ("sales", "/api/sales/customer-distribution-by-branch"),
            ("product", "/api/product/overview"),
            ("sales", "/api/executive/overview"),
        ]
        for role, endpoint in allowed:
            with self.subTest(role=role, endpoint=endpoint):
                result = self.client.get(endpoint, headers=headers_for(role))
                self.assertEqual(result.status_code, 200, result.text)

        shared_customer_endpoints = [
            "/api/crm/churn",
            "/api/crm/clv",
            "/api/crm/customer-analysis",
            "/api/crm/customer-lifecycle",
            "/api/crm/customer-segmentation",
            "/api/crm/branch-intelligence",
            "/api/crm/customers/overview",
            "/api/crm/customers?limit=1",
            "/api/operations/overview",
        ]
        for role in ("marketing", "crm", "sales", "product"):
            for endpoint in shared_customer_endpoints:
                with self.subTest(role=role, endpoint=endpoint):
                    result = self.client.get(
                        endpoint,
                        headers=headers_for(role),
                    )
                    self.assertEqual(result.status_code, 200, result.text)

        denied = [
            ("marketing", "/api/crm/overview"),
            ("sales", "/api/crm/overview"),
            ("product", "/api/crm/overview"),
            ("marketing", "/api/crm/customers/CUST00001/private"),
            ("sales", "/api/crm/customers/CUST00001/private"),
            ("product", "/api/crm/customers/CUST00001/private"),
            ("crm", "/api/marketing/overview"),
            ("crm", "/api/marketing/branch-intelligence"),
            ("crm", "/api/marketing/product-affinity"),
            ("sales", "/api/marketing/branch-intelligence"),
            ("sales", "/api/marketing/product-affinity"),
            ("product", "/api/marketing/branch-intelligence"),
            ("product", "/api/marketing/product-affinity"),
            ("sales", "/api/product/overview"),
            ("product", "/api/sales/customer-distribution-by-branch"),
            ("product", "/api/sales/overview"),
            ("marketing", "/api/executive/overview"),
            ("crm", "/api/executive/overview"),
            ("product", "/api/executive/overview"),
        ]
        for role, endpoint in denied:
            with self.subTest(role=role, endpoint=endpoint):
                result = self.client.get(endpoint, headers=headers_for(role))
                self.assertEqual(result.status_code, 403, result.text)
                self.assertEqual(result.json()["status"], "ERROR")

    def test_login_derives_role_from_registered_account(self) -> None:
        rejected_role = self.client.post(
            "/api/auth/login",
            json=login_payload("marketing", requested_role="crm"),
            headers=TEST_ORIGIN,
        )
        self.assertEqual(rejected_role.status_code, 403)
        self.assertNotIn("access_token", rejected_role.text)

        result = self.client.post(
            "/api/auth/login",
            json=login_payload("marketing", requested_role="marketing"),
            headers=TEST_ORIGIN,
        )
        self.assertEqual(result.status_code, 200, result.text)
        payload = result.json()["data"]
        self.assertEqual(payload["user"]["role"], "marketing")
        self.assertGreater(payload["expires_in"], 0)
        self.assertEqual(payload["token_type"], "bearer")
        self.assertNotIn("access_token", payload)
        set_cookie = result.headers.get("set-cookie", "").casefold()
        self.assertIn("httponly", set_cookie)
        self.assertIn("path=/api", set_cookie)
        self.assertIn("samesite=lax", set_cookie)
        self.assertIn("max-age=", set_cookie)
        self.assertNotIn("secure", set_cookie)
        self.assertNotIn("password", result.text.casefold())
        self.assertNotIn("password_hash", result.text.casefold())
        self.assertNotIn("requested_role", payload)

        refreshed_session = self.client.get("/api/auth/me")
        self.assertEqual(refreshed_session.status_code, 200, refreshed_session.text)
        self.assertEqual(
            refreshed_session.json()["data"]["user"]["role"],
            "marketing",
        )
        self.client.cookies.clear()

        wrong_password = login_payload("marketing", requested_role="marketing")
        wrong_password["password"] = "incorrect " + wrong_password["password"]
        invalid_login = self.client.post(
            "/api/auth/login",
            json=wrong_password,
            headers=TEST_ORIGIN,
        )
        self.assertEqual(invalid_login.status_code, 401)

    def test_local_frontend_origin_supports_credentialed_cors(self) -> None:
        result = self.client.options(
            "/api/auth/login",
            headers={
                "Origin": "http://127.0.0.1:5174",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(
            result.headers.get("access-control-allow-origin"),
            "http://127.0.0.1:5174",
        )
        self.assertEqual(
            result.headers.get("access-control-allow-credentials"),
            "true",
        )

    def test_demo_login_uses_selected_role_and_invalidates_sessions(self) -> None:
        with (
            patch("auth_service.DEMO_LOGIN_ENABLED", True),
            patch("routers.auth.DEMO_LOGIN_ENABLED", True),
        ):
            missing_role = self.client.post(
                "/api/auth/demo-login",
                json={},
                headers=TEST_ORIGIN,
            )
            self.assertEqual(missing_role.status_code, 422)

            for role in ("marketing", "crm", "sales", "product"):
                with self.subTest(role=role):
                    self.client.cookies.clear()
                    logged_in = self.client.post(
                        "/api/auth/demo-login",
                        json={"role": role},
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(logged_in.status_code, 200, logged_in.text)
                    user = logged_in.json()["data"]["user"]
                    self.assertEqual(
                        user,
                        {
                            "email": f"local-demo-{role}@vteki.local",
                            "role": role,
                            "dashboard_roles": [
                                "marketing",
                                "crm",
                                "sales",
                                "product",
                            ],
                            "is_demo": True,
                        },
                    )

                    current = self.client.get("/api/auth/me")
                    self.assertEqual(current.status_code, 200, current.text)
                    self.assertEqual(current.json()["data"]["user"], user)

                    analytics = self.client.get(f"/api/{role}/overview")
                    self.assertEqual(analytics.status_code, 200, analytics.text)

                    other_role = "crm" if role != "crm" else "sales"
                    previous_token = self.client.cookies.get(AUTH_COOKIE_NAME)
                    self.assertIsNotNone(previous_token)
                    role_switch = self.client.post(
                        "/api/auth/switch-role",
                        json={"role": other_role},
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(role_switch.status_code, 200, role_switch.text)
                    switched_user = role_switch.json()["data"]["user"]
                    self.assertEqual(
                        switched_user["email"],
                        f"local-demo-{role}@vteki.local",
                    )
                    self.assertEqual(switched_user["role"], other_role)
                    self.assertTrue(switched_user["is_demo"])
                    self.assertGreater(role_switch.json()["data"]["expires_in"], 0)

                    cross_dashboard = self.client.get(f"/api/{role}/overview")
                    self.assertEqual(
                        cross_dashboard.status_code, 403, cross_dashboard.text
                    )
                    active_dashboard = self.client.get(
                        f"/api/{other_role}/overview"
                    )
                    self.assertEqual(
                        active_dashboard.status_code, 200, active_dashboard.text
                    )
                    stale_token = self.client.get(
                        f"/api/{role}/overview",
                        headers={"Authorization": f"Bearer {previous_token}"},
                    )
                    self.assertEqual(stale_token.status_code, 401)

                    unchanged_identity = self.client.get("/api/auth/me")
                    self.assertEqual(
                        unchanged_identity.json()["data"]["user"]["role"],
                        other_role,
                    )

                    logged_out = self.client.post(
                        "/api/auth/logout",
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(logged_out.status_code, 200, logged_out.text)
                    invalidated = self.client.get("/api/auth/me")
                    self.assertEqual(invalidated.status_code, 401)
                    self.client.cookies.clear()

    def test_demo_roles_can_read_shared_customer_data_but_not_private_data(self) -> None:
        customer_id = self.client.get(
            "/api/crm/customers?limit=1",
            headers=headers_for("crm"),
        ).json()["data"]["items"][0]["customer_id"]
        dashboard_endpoints = {
            "marketing": "/api/marketing/overview",
            "crm": "/api/crm/overview",
            "sales": "/api/sales/overview",
            "product": "/api/product/overview",
        }
        marketing_history_endpoint = "/api/marketing/campaign-history"
        marketing_audience_endpoint = "/api/marketing/audience-analytics"
        marketing_interactions_endpoint = "/api/marketing/digital-interactions"
        customer_record_endpoints = [
            "/api/crm/churn",
            "/api/crm/clv",
            "/api/crm/customer-analysis",
            "/api/crm/customer-lifecycle",
            "/api/crm/customer-segmentation",
            "/api/crm/customers/overview",
            "/api/crm/customers?limit=1",
            f"/api/crm/customers/{customer_id}",
            f"/api/crm/customers/{customer_id}/transactions",
            f"/api/crm/customers/{customer_id}/transactions/not-a-transaction/items",
            f"/api/crm/customers/{customer_id}/membership-history",
            f"/api/crm/customers/{customer_id}/products",
            f"/api/crm/customers/{customer_id}/interactions",
            f"/api/crm/customers/{customer_id}/private",
        ]
        with (
            patch("auth_service.DEMO_LOGIN_ENABLED", True),
            patch("routers.auth.DEMO_LOGIN_ENABLED", True),
        ):
            for role, endpoint in dashboard_endpoints.items():
                with self.subTest(role=role):
                    self.client.cookies.clear()
                    login = self.client.post(
                        "/api/auth/demo-login",
                        json={"role": role},
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(login.status_code, 200, login.text)
                    own_dashboard = self.client.get(endpoint)
                    self.assertEqual(own_dashboard.status_code, 200)
                    marketing_history = self.client.get(marketing_history_endpoint)
                    marketing_audience = self.client.get(marketing_audience_endpoint)
                    marketing_interactions = self.client.get(
                        marketing_interactions_endpoint
                    )
                    if role == "marketing":
                        self.assertEqual(
                            marketing_history.status_code,
                            200,
                            marketing_history.text,
                        )
                        self.assertEqual(
                            marketing_audience.status_code,
                            200,
                            marketing_audience.text,
                        )
                        self.assertEqual(
                            marketing_interactions.status_code,
                            200,
                            marketing_interactions.text,
                        )
                    else:
                        self.assertEqual(marketing_history.status_code, 403)
                        self.assertEqual(marketing_audience.status_code, 403)
                        self.assertEqual(marketing_interactions.status_code, 403)

                    other_role = next(
                        item for item in dashboard_endpoints if item != role
                    )
                    denied_dashboard = self.client.get(
                        dashboard_endpoints[other_role]
                    )
                    self.assertEqual(denied_dashboard.status_code, 403)

                    aggregate = self.client.get("/api/crm/customers/overview")
                    self.assertEqual(aggregate.status_code, 200, aggregate.text)
                    for private_field in (
                        '"customer_id"',
                        '"customer_name"',
                        '"email"',
                        '"phone"',
                    ):
                        self.assertNotIn(private_field, aggregate.text)

                    for record_endpoint in customer_record_endpoints:
                        with self.subTest(endpoint=record_endpoint):
                            result = self.client.get(record_endpoint)
                            if record_endpoint.endswith("/private"):
                                self.assertEqual(403, result.status_code, result.text)
                            elif record_endpoint.endswith(
                                "/transactions/not-a-transaction/items"
                            ):
                                self.assertEqual(404, result.status_code, result.text)
                            else:
                                self.assertEqual(200, result.status_code, result.text)

                    directory = self.client.get(
                        "/api/crm/customers?limit=1"
                    ).json()["data"]
                    self.assertEqual(directory["total"], 50000)
                    self.assertEqual(len(directory["items"]), 1)
                    self.assertEqual(
                        directory["items"][0]["customer_id"],
                        customer_id,
                    )

                    detail = self.client.get(
                        f"/api/crm/customers/{customer_id}"
                    ).json()["data"]
                    self.assertEqual(
                        detail["profile"]["customer_id"],
                        customer_id,
                    )
                    self.assertIn("stored_clv", detail["profile"])
                    self.assertIn("churn_prob", detail["profile"])
                    self.assertNotIn("email", detail["profile"])
                    self.assertNotIn("phone", detail["profile"])

                    self.client.cookies.clear()

    def test_demo_tokens_are_rejected_when_demo_mode_is_disabled(self) -> None:
        with (
            patch("auth_service.DEMO_LOGIN_ENABLED", True),
            patch("routers.auth.DEMO_LOGIN_ENABLED", True),
        ):
            login = self.client.post(
                "/api/auth/demo-login",
                json={"role": "marketing"},
                headers=TEST_ORIGIN,
            )
            self.assertEqual(login.status_code, 200, login.text)

        with patch("auth_service.DEMO_LOGIN_ENABLED", False):
            rejected = self.client.get("/api/auth/me")
            self.assertEqual(rejected.status_code, 401)
        self.client.cookies.clear()

    def test_permanent_account_login_remains_available_in_demo_mode(self) -> None:
        with (
            patch("auth_service.DEMO_LOGIN_ENABLED", True),
            patch("routers.auth.DEMO_LOGIN_ENABLED", True),
        ):
            result = self.client.post(
                "/api/auth/login",
                json=login_payload("marketing", requested_role="marketing"),
                headers=TEST_ORIGIN,
            )
        self.assertEqual(result.status_code, 200, result.text)
        self.assertFalse(result.json()["data"]["user"]["is_demo"])
        self.assertEqual(result.json()["data"]["user"]["role"], "marketing")
        self.client.cookies.clear()

    def test_demo_login_is_disabled_outside_local_demo_configuration(self) -> None:
        with patch("routers.auth.DEMO_LOGIN_ENABLED", False):
            rejected = self.client.post(
                "/api/auth/demo-login",
                json={"role": "crm"},
                headers=TEST_ORIGIN,
            )
        self.assertEqual(rejected.status_code, 403, rejected.text)

    def test_demo_mode_fails_closed_when_configuration_is_unsafe(self) -> None:
        with (
            patch("config.DEMO_LOGIN_REQUESTED", True),
            patch("config.DEMO_LOGIN_ENABLED", False),
        ):
            with self.assertRaisesRegex(RuntimeError, "localhost-only HTTP CORS"):
                validate_auth_configuration()

    def test_each_registered_role_can_login_and_bulk_creation_is_atomic(self) -> None:
        for role, email in TEST_EMAILS.items():
            with self.subTest(role=role):
                result = self.client.post(
                    "/api/auth/login",
                    json={
                        "email": email,
                        "password": TEST_PASSWORDS[role],
                        "requested_role": role,
                    },
                    headers=TEST_ORIGIN,
                )
                self.assertEqual(result.status_code, 200, result.text)
                self.assertEqual(result.json()["data"]["user"]["role"], role)
                self.assertIn("httponly", result.headers.get("set-cookie", "").casefold())
                self.client.cookies.clear()

        with self.assertRaises(sqlite3.IntegrityError):
            create_users(
                [
                    ("new.atomic@example.com", "product", "hashed-password"),
                    (TEST_EMAILS["marketing"], "marketing", "hashed-password"),
                ]
            )
        self.assertIsNone(get_user_by_email("new.atomic@example.com"))

    def test_registered_roles_persist_across_logout_and_login(self) -> None:
        for role in ("marketing", "crm", "sales", "product"):
            with self.subTest(role=role):
                self.client.cookies.clear()
                account_before = get_user_by_email(TEST_EMAILS[role])
                self.assertIsNotNone(account_before)

                for _ in range(2):
                    login = self.client.post(
                        "/api/auth/login",
                        json=login_payload(role, requested_role=role),
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(login.status_code, 200, login.text)
                    current = self.client.get("/api/auth/me")
                    self.assertEqual(current.status_code, 200, current.text)
                    self.assertEqual(
                        current.json()["data"]["user"]["role"],
                        role,
                    )

                    logout = self.client.post(
                        "/api/auth/logout",
                        headers=TEST_ORIGIN,
                    )
                    self.assertEqual(logout.status_code, 200, logout.text)
                    self.assertEqual(
                        self.client.get("/api/auth/me").status_code,
                        401,
                    )

                account_after = get_user_by_email(TEST_EMAILS[role])
                self.assertIsNotNone(account_after)
                self.assertEqual(account_after.user_id, account_before.user_id)
                self.assertEqual(account_after.role, role)
                self.client.cookies.clear()

    def test_login_rejects_untrusted_or_missing_origin(self) -> None:
        result = self.client.post(
            "/api/auth/login",
            json=login_payload("marketing", requested_role="marketing"),
        )
        self.assertEqual(result.status_code, 403)

    def test_role_switch_cannot_elevate_account_permissions(self) -> None:
        result = self.client.post(
            "/api/auth/switch-role",
            headers={**headers_for("marketing"), **TEST_ORIGIN},
            json={"role": "crm"},
        )
        self.assertEqual(result.status_code, 403)

        current = self.client.get(
            "/api/auth/me",
            headers=headers_for("marketing"),
        )
        self.assertEqual(current.status_code, 200)
        self.assertEqual(current.json()["data"]["user"]["role"], "marketing")

    def test_logout_invalidates_existing_access_token(self) -> None:
        token = token_for("crm")
        headers = {"Authorization": f"Bearer {token}"}
        logged_out = self.client.post(
            "/api/auth/logout",
            headers={**headers, **TEST_ORIGIN},
        )
        self.assertEqual(logged_out.status_code, 200, logged_out.text)

        after_logout = self.client.get("/api/crm/overview", headers=headers)
        self.assertEqual(after_logout.status_code, 401)

    def test_operator_role_change_invalidates_old_tokens(self) -> None:
        user = user_for("marketing")
        old_token = token_for("marketing")
        self.assertTrue(set_user_role(user.user_id, "crm"))
        try:
            stale = self.client.get(
                "/api/crm/overview",
                headers={"Authorization": f"Bearer {old_token}"},
            )
            self.assertEqual(stale.status_code, 401)

            updated_user = get_user_by_email(user.email)
            self.assertIsNotNone(updated_user)
            self.assertEqual(updated_user.role, "crm")
        finally:
            self.assertTrue(set_user_role(user.user_id, "marketing"))


if __name__ == "__main__":
    unittest.main()
