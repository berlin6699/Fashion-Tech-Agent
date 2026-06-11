import logging

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.config import settings
from app.models.schemas import (
    CreateTaskRequest,
    CreateTaskResponse,
    HealthResponse,
    TaskResultResponse,
    TaskStatusResponse,
    UploadResponse,
)
from app.services.deerflow_client import DeerFlowClient
from app.services.task_service import create_task, get_task, get_task_result, get_task_status
from app.services.upload_service import save_upload


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    connected = False

    if settings.deerflow_enabled:
        try:
            client = DeerFlowClient(
                base_url=settings.deerflow_base_url,
                assistant_id=settings.deerflow_assistant_id,
                timeout_seconds=settings.deerflow_timeout_seconds,
                internal_auth_token=settings.deerflow_internal_auth_token,
            )
            connected = await client.health_check()
        except Exception as exc:
            logger.warning("DeerFlow health check failed: %s", exc)

    return HealthResponse(
        service=settings.app_name,
        deerflow={
            "enabled": settings.deerflow_enabled,
            "base_url": settings.deerflow_base_url,
            "connected": connected,
        },
    )


@router.post("/upload", response_model=UploadResponse)
async def upload_garment_image(file: UploadFile = File(...)) -> UploadResponse:
    if file.content_type not in {"image/jpeg", "image/png", "image/webp", "image/svg+xml"}:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, WEBP, and SVG files are supported")

    return await save_upload(file)


@router.post("/tasks", response_model=CreateTaskResponse)
async def start_generation_task(request: CreateTaskRequest) -> CreateTaskResponse:
    try:
        return await create_task(request)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Task creation failed: %s", exc)
        raise HTTPException(status_code=500, detail="Task creation failed") from exc


@router.get("/tasks/{task_id}", response_model=TaskStatusResponse)
async def read_task_status(task_id: str) -> TaskStatusResponse:
    task_status = get_task_status(task_id)
    if task_status is None:
        raise HTTPException(status_code=404, detail="Task not found")

    return task_status


@router.get("/tasks/{task_id}/result", response_model=TaskResultResponse)
async def read_task_result(task_id: str) -> TaskResultResponse:
    task = get_task(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    task_result = get_task_result(task_id)
    if task_result is None:
        raise HTTPException(status_code=409, detail="Task result is not ready")

    return task_result
