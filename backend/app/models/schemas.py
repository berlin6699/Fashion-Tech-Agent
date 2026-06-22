from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


class PlanId(str, Enum):
    free = "free"
    pro = "pro"
    studio = "studio"


class LayoutModeId(str, Enum):
    basic = "basic"
    moodboard = "moodboard"
    experimental = "experimental"


class ExportFormat(str, Enum):
    idml = "idml"
    psd = "psd"
    pptx = "pptx"
    pdf = "pdf"


class ProjectStatus(str, Enum):
    draft = "draft"
    analyzed = "analyzed"
    generated = "generated"
    exported = "exported"


class ExportStatus(str, Enum):
    ready = "ready"
    expired = "expired"
    processing = "processing"


class HealthResponse(BaseModel):
    service: str
    status: str = "ok"
    deerflow: dict[str, bool | str]


class User(BaseModel):
    id: str
    name: str
    email: str
    plan: PlanId = PlanId.pro


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1)
    email: str
    password: str = Field(min_length=1)


class AuthResponse(BaseModel):
    token: str
    user: User


class Project(BaseModel):
    id: str
    name: str
    subtitle: str = ""
    mode: LayoutModeId = LayoutModeId.moodboard
    style: str = "实验性不对称网格"
    export_format: ExportFormat | None = ExportFormat.idml
    status: ProjectStatus = ProjectStatus.draft
    template_id: str | None = None
    concept_text: str | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class CreateProjectRequest(BaseModel):
    name: str
    subtitle: str = ""
    mode: LayoutModeId = LayoutModeId.moodboard
    template_id: str | None = None


class UpdateProjectRequest(BaseModel):
    name: str | None = None
    subtitle: str | None = None
    mode: LayoutModeId | None = None
    style: str | None = None
    status: ProjectStatus | None = None


class AnalyzeProjectRequest(BaseModel):
    concept_text: str
    mode: LayoutModeId = LayoutModeId.moodboard
    template_id: str | None = None


class LayoutSuggestion(BaseModel):
    id: str
    name: str
    description: str
    tags: list[str] = Field(default_factory=list)


class FontSuggestion(BaseModel):
    id: str
    name: str
    title_font: str
    body_font: str
    title_size: str = "48pt"
    subtitle_size: str = "26pt"
    body_size: str = "10pt"
    tone: str = "推荐"


class CreativeDirection(BaseModel):
    collection_title: str = "Untitled Collection"
    concept_summary: str = ""
    audience: str = "Fashion portfolio audience"
    palette: list[str] = Field(default_factory=list)
    materials: list[str] = Field(default_factory=list)
    silhouette_family: str = ""
    signature_details: list[str] = Field(default_factory=list)
    image_language: str = ""
    continuity_key: str = ""


class WorkflowStagePlan(BaseModel):
    stage_id: str
    title: str
    objective: str
    reference_ids: list[str] = Field(default_factory=list)


class AiAnalysisResult(BaseModel):
    analysis_id: str
    keywords: list[str]
    style_direction: str
    mood: str
    narrative: str
    layout_suggestions: list[LayoutSuggestion]
    font_suggestions: list[FontSuggestion]
    creative_direction: CreativeDirection = Field(default_factory=CreativeDirection)
    stage_plan: list[WorkflowStagePlan] = Field(default_factory=list)
    raw_deerflow_response: dict | str | None = None


class GenerateLayoutRequest(BaseModel):
    analysis_id: str
    layout_style_id: str
    font_scheme_id: str


class LayoutSpread(BaseModel):
    index: int
    stage_id: str = ""
    title: str
    preview_url: str
    notes: str
    prompt: str = ""
    negative_prompt: str = ""
    reference_ids: list[str] = Field(default_factory=list)
    output_type: str = "portfolio_spread"


class LayoutResult(BaseModel):
    layout_id: str
    project_id: str
    title: str
    spreads: list[LayoutSpread]
    project_info: dict[str, str]


class Template(BaseModel):
    id: str
    name: str
    subtitle: str
    category: str
    tags: list[str]
    preview_tone: str
    page_count: int
    usage_count: int
    mode: LayoutModeId
    description: str


class CreateExportRequest(BaseModel):
    layout_id: str
    format: ExportFormat


class ExportRecord(BaseModel):
    id: str
    project_id: str
    project_name: str
    format: ExportFormat
    status: ExportStatus = ExportStatus.ready
    file_url: str
    file_size: str
    spread_count: int
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime


class UsageSummary(BaseModel):
    month_projects: int
    month_exports: int
    ai_calls: int
    avg_duration_seconds: float
    quota_used: int
    quota_limit: int
    monthly_trend: list[dict[str, int | str]]
    format_breakdown: list[dict[str, int | str]]
    style_preference: list[dict[str, int | str]]
    mode_distribution: list[dict[str, int | str]]
