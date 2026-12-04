"""Shared request and response types for API routers."""

from typing import Any

from pydantic import BaseModel

from services.common import DateRange, validated_date_range


class ApiEnvelope(BaseModel):
    success: bool
    data: Any
    message: str
    status: str
    errors: list[dict[str, Any]] | None = None


__all__ = ["ApiEnvelope", "DateRange", "validated_date_range"]
