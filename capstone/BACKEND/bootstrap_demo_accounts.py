"""One-time, local-Administrator-only provisioning of V-TEKI demo accounts."""

import argparse
import ctypes
import os
import secrets

from auth_service import hash_password
from auth_store import create_users, get_user_by_email, initialize_auth_store
from config import AUTH_DB_PATH

DEMO_ACCOUNTS = (
    ("marketing.demo@example.com", "marketing", "Marketing Manager"),
    ("crm.demo@example.com", "crm", "CRM Manager"),
    ("sales.demo@example.com", "sales", "Sales Manager"),
    ("product.demo@example.com", "product", "Product Manager"),
)


def _is_administrator() -> bool:
    if os.name == "nt":
        try:
            return bool(ctypes.windll.shell32.IsUserAnAdmin())
        except (AttributeError, OSError):
            return False
    return hasattr(os, "geteuid") and os.geteuid() == 0


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--confirm-demo-accounts",
        action="store_true",
        help="Explicitly confirm creation of the four demo accounts.",
    )
    arguments = parser.parse_args()

    if not _is_administrator():
        raise SystemExit(
            "Run this command from an elevated Administrator terminal. "
            "No accounts were created."
        )
    if not arguments.confirm_demo_accounts:
        parser.error("Pass --confirm-demo-accounts to create the demo accounts.")

    initialize_auth_store()
    existing = [
        email for email, _, _ in DEMO_ACCOUNTS if get_user_by_email(email) is not None
    ]
    if existing:
        raise SystemExit(
            "Demo bootstrap refused because one or more demo accounts already exist. "
            "No accounts were changed."
        )

    passwords = {email: secrets.token_urlsafe(32) for email, _, _ in DEMO_ACCOUNTS}
    users = create_users(
        [
            (email, role, hash_password(passwords[email]))
            for email, role, _ in DEMO_ACCOUNTS
        ]
    )

    print(f"Account store: {AUTH_DB_PATH}")
    print(
        "Demo accounts created. Save these initial passwords now; "
        "they are not stored in plaintext."
    )
    for user, (_, _, display_role) in zip(users, DEMO_ACCOUNTS):
        print(f"{display_role} | {user.email} | {passwords[user.email]}")


if __name__ == "__main__":
    main()
