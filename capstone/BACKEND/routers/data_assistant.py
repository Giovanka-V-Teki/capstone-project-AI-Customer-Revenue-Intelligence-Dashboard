"""Read-only Ask the Data API."""

from typing import Any

from fastapi import APIRouter, Depends

from auth_service import require_roles
from auth_store import AuthUser
from routers.common import ApiEnvelope
from schemas.data_assistant import AskDataRequest
from services import data_assistant_service

DATA_ASSISTANT_ACCESS = require_roles(
    "marketing",
    "crm",
    "sales",
    "product",
    allow_demo_dashboard_access=True,
)

router = APIRouter(
    prefix="/api/data-assistant",
    tags=["Ask the Data"],
    dependencies=[Depends(DATA_ASSISTANT_ACCESS)],
)


@router.post("/ask", response_model=ApiEnvelope)
def ask_data(
    request: AskDataRequest,
    user: AuthUser = Depends(DATA_ASSISTANT_ACCESS),
) -> dict[str, Any]:
    return data_assistant_service.answer_question(
        request.question,
        role=user.role,
    )
