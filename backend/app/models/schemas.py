from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


class TaskStatus(str, Enum):
    queued = "queued"
    analyzing = "analyzing"
    understanding = "understanding"
    generating = "generating"
    completed = "completed"
    failed = "failed"


class UploadResponse(BaseModel):
    file_id: str
    filename: str
    image_url: str | None = None
    preview_url: str | None = None
    content_type: str | None = None
    size: int
    message: str = "uploaded"


class CreateTaskRequest(BaseModel):
    file_id: str
    generation_type: str
    skill_name: str
    user_prompt: str | None = None


class CreateTaskResponse(BaseModel):
    task_id: str
    status: TaskStatus
    current_step: int = 1
    progress: int = 0
    message: str = "task created"


class TaskStatusResponse(BaseModel):
    task_id: str
    status: TaskStatus
    current_step: int
    progress: int
    message: str | None = None
    error: str | None = None


class DeerFlowAgentResult(BaseModel):
    garment_type: str = "未知服装类型"
    fit: str = "待分析"
    fabric: str = "待分析"
    style: str = "待分析"
    season: str = "待分析"
    structure_description: str = "暂无结构描述"
    technical_notes: list[str] = Field(default_factory=list)
    front_prompt: str = ""
    back_prompt: str = ""
    combined_prompt: str = ""
    negative_prompt: str = "human model, mannequin, photography, complex background"
    raw_deerflow_response: dict | str | None = None


class GenerationResult(BaseModel):
    garment_type: str
    fit: str
    fabric: str
    style: str
    season: str
    front_image_url: str | None = None
    back_image_url: str | None = None
    combined_image_url: str | None = None
    structure_description: str
    technical_notes: list[str]
    prompt: str
    negative_prompt: str


class TaskResultResponse(GenerationResult):
    task_id: str
    status: TaskStatus


class TaskRecord(BaseModel):
    task_id: str
    file_id: str
    file_path: str
    filename: str
    content_type: str | None = None
    generation_type: str
    skill_name: str
    user_prompt: str | None = None
    status: TaskStatus = TaskStatus.queued
    current_step: int = 1
    progress: int = 0
    result: GenerationResult | None = None
    error: str | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str
    deerflow: dict[str, bool | str]
