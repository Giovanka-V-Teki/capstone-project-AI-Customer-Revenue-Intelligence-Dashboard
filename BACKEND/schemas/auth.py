"""Authentication request schemas."""

from typing import Literal

from pydantic import BaseModel, EmailStr, SecretStr, field_validator

Role = Literal["marketing", "crm", "sales", "product"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: SecretStr
    requested_role: Role | None = None

    @field_validator("password")
    @classmethod
    def validate_password_length(cls, value: SecretStr) -> SecretStr:
        if not 1 <= len(value.get_secret_value()) <= 1024:
            raise ValueError("Password length is invalid.")
        return value


class RoleSwitchRequest(BaseModel):
    role: Role
