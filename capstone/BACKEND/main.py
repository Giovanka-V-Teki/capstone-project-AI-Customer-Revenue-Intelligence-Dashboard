"""FastAPI application for V-TEKI analytics."""

from contextlib import asynccontextmanager
import logging
import os
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
import uvicorn

from auth_store import initialize_auth_store
from config import CORS_ORIGINS, validate_auth_configuration
from database import connect_database
from routers import (
    auth,
    crm,
    data_assistant,
    executive,
    marketing,
    operations,
    product,
    sales,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("vteki.api")


@asynccontextmanager
async def lifespan(_: FastAPI):
    validate_auth_configuration()
    initialize_auth_store()
    connection = connect_database(read_only=True)
    try:
        connection.execute("SELECT 1")
    finally:
        connection.close()
    yield


app = FastAPI(
    title="V-TEKI Customer & Revenue Intelligence API",
    version="1.0.0",
    description=(
        "Read-only analytics API backed by the validated DuckDB Phase 2 queries. "
        "Undecided business metrics are explicitly marked UNAVAILABLE."
    ),
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(CORS_ORIGINS),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Accept", "Authorization", "Content-Type"],
)

for router in (
    auth.router,
    executive.router,
    marketing.router,
    data_assistant.router,
    operations.router,
    crm.router,
    sales.router,
    product.router,
):
    app.include_router(router)


@app.get("/health", tags=["Operations"])
def health_check() -> JSONResponse:
    """Report readiness without exposing database paths or query details."""
    connection = None
    try:
        connection = connect_database(read_only=True)
        connection.execute("SELECT 1")
    except Exception:
        logger.exception("Health check failed")
        return JSONResponse(
            status_code=503,
            content={"status": "unavailable"},
        )
    finally:
        if connection is not None:
            connection.close()
    return JSONResponse(content={"status": "ok"})


def error_payload(message: str, status: str, *, errors: list[dict[str, Any]] | None = None):
    payload: dict[str, Any] = {
        "success": False,
        "data": None,
        "message": message,
        "status": status,
    }
    if errors is not None:
        payload["errors"] = errors
    return payload


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    _: Request,
    exception: RequestValidationError,
) -> JSONResponse:
    errors = [
        {
            "location": list(error.get("loc", ())),
            "message": error.get("msg", "Invalid request parameter."),
            "type": error.get("type", "validation_error"),
        }
        for error in exception.errors()
    ]
    return JSONResponse(
        status_code=422,
        content=error_payload(
            "Request parameter validation failed.",
            "ERROR",
            errors=errors,
        ),
    )


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(
    _: Request,
    exception: StarletteHTTPException,
) -> JSONResponse:
    message = (
        str(exception.detail)
        if exception.status_code < 500 and isinstance(exception.detail, str)
        else "The analytics request could not be completed."
    )
    return JSONResponse(
        status_code=exception.status_code,
        content=error_payload(message, "ERROR"),
        headers=exception.headers,
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(_: Request, exception: Exception) -> JSONResponse:
    logger.exception("Unhandled API request failure")
    return JSONResponse(
        status_code=500,
        content=error_payload(
            "The analytics request could not be completed.",
            "ERROR",
        ),
    )


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
    )
