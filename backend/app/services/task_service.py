import asyncio
import logging
from datetime import datetime
from uuid import uuid4

from app.models.schemas import (
    CreateTaskRequest,
    CreateTaskResponse,
    GenerationResult,
    TaskRecord,
    TaskResultResponse,
    TaskStatus,
    TaskStatusResponse,
)
from app.services.deerflow_service import run_deerflow_agent
from app.services.image_generation_service import generate_technical_image
from app.services.upload_service import get_upload, get_upload_path


logger = logging.getLogger(__name__)

_tasks: dict[str, TaskRecord] = {}


def _touch(task: TaskRecord) -> None:
    task.updated_at = datetime.utcnow()


def _set_task_progress(
    task: TaskRecord,
    status: TaskStatus,
    current_step: int,
    progress: int,
    message: str | None = None,
) -> None:
    task.status = status
    task.current_step = current_step
    task.progress = progress
    task.error = message if status == TaskStatus.failed else None
    _touch(task)
    logger.info(
        "Task progress task_id=%s status=%s step=%s progress=%s message=%s",
        task.task_id,
        status.value,
        current_step,
        progress,
        message,
    )


def _build_prompt(agent_result_combined: str, front_prompt: str, back_prompt: str) -> str:
    if agent_result_combined.strip():
        return agent_result_combined

    prompts = [prompt for prompt in (front_prompt.strip(), back_prompt.strip()) if prompt]
    return "\n".join(prompts)


async def create_task(request: CreateTaskRequest) -> CreateTaskResponse:
    upload = get_upload(request.file_id)
    upload_path = get_upload_path(request.file_id)

    if upload is None or upload_path is None:
        raise ValueError(f"file_id not found: {request.file_id}")

    task_id = str(uuid4())
    task = TaskRecord(
        task_id=task_id,
        file_id=request.file_id,
        file_path=str(upload_path),
        filename=upload.filename,
        content_type=upload.content_type,
        generation_type=request.generation_type,
        skill_name=request.skill_name,
        user_prompt=request.user_prompt,
    )
    _tasks[task_id] = task

    asyncio.create_task(process_task(task_id))
    logger.info("Created task task_id=%s file_id=%s", task_id, request.file_id)

    return CreateTaskResponse(
        task_id=task.task_id,
        status=task.status,
        current_step=task.current_step,
        progress=task.progress,
    )


async def process_task(task_id: str) -> None:
    task = _tasks.get(task_id)
    if task is None:
        logger.error("Cannot process missing task_id=%s", task_id)
        return

    try:
        _set_task_progress(task, TaskStatus.analyzing, 1, 10)
        agent_result = await run_deerflow_agent(task)

        _set_task_progress(task, TaskStatus.understanding, 2, 55)
        await asyncio.sleep(0.1)

        prompt = _build_prompt(
            agent_result.combined_prompt,
            agent_result.front_prompt,
            agent_result.back_prompt,
        )
        if not prompt:
            prompt = "fashion technical flat drawing, front and back view together, white background"

        _set_task_progress(task, TaskStatus.generating, 3, 82)
        combined_image_url = await generate_technical_image(
            prompt=prompt,
            negative_prompt=agent_result.negative_prompt,
            task_id=task.task_id,
        )

        task.result = GenerationResult(
            garment_type=agent_result.garment_type,
            fit=agent_result.fit,
            fabric=agent_result.fabric,
            style=agent_result.style,
            season=agent_result.season,
            front_image_url=None,
            back_image_url=None,
            combined_image_url=combined_image_url,
            structure_description=agent_result.structure_description,
            technical_notes=agent_result.technical_notes,
            prompt=prompt,
            negative_prompt=agent_result.negative_prompt,
        )
        _set_task_progress(task, TaskStatus.completed, 4, 100)
    except Exception as exc:
        logger.exception("Task execution failed task_id=%s: %s", task_id, exc)
        _set_task_progress(task, TaskStatus.failed, 3, task.progress, str(exc))


def get_task(task_id: str) -> TaskRecord | None:
    return _tasks.get(task_id)


def get_task_status(task_id: str) -> TaskStatusResponse | None:
    task = get_task(task_id)
    if task is None:
        return None

    return TaskStatusResponse(
        task_id=task.task_id,
        status=task.status,
        current_step=task.current_step,
        progress=task.progress,
        message=None,
        error=task.error,
    )


def get_task_result(task_id: str) -> TaskResultResponse | None:
    task = get_task(task_id)
    if task is None or task.result is None:
        return None

    result = task.result
    return TaskResultResponse(
        task_id=task.task_id,
        status=task.status,
        garment_type=result.garment_type,
        fit=result.fit,
        fabric=result.fabric,
        style=result.style,
        season=result.season,
        front_image_url=result.front_image_url,
        back_image_url=result.back_image_url,
        combined_image_url=result.combined_image_url,
        structure_description=result.structure_description,
        technical_notes=result.technical_notes,
        prompt=result.prompt,
        negative_prompt=result.negative_prompt,
    )
