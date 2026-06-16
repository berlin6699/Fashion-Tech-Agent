from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta
from pathlib import Path
from uuid import uuid4

from app.core.config import settings
from app.models.schemas import (
    AiAnalysisResult,
    AnalyzeProjectRequest,
    AuthResponse,
    CreateExportRequest,
    CreateProjectRequest,
    ExportFormat,
    ExportRecord,
    ExportStatus,
    FontSuggestion,
    GenerateLayoutRequest,
    LayoutModeId,
    LayoutResult,
    LayoutSpread,
    LayoutSuggestion,
    LoginRequest,
    Project,
    ProjectStatus,
    RegisterRequest,
    Template,
    UpdateProjectRequest,
    UsageSummary,
    User,
)
from app.services.deerflow_client import DeerFlowClient


logger = logging.getLogger(__name__)

GENERATED_ROOT = settings.generated_dir / "ai-layout"
SPREAD_DIR = GENERATED_ROOT / "spreads"
EXPORT_DIR = GENERATED_ROOT / "exports"
SPREAD_DIR.mkdir(parents=True, exist_ok=True)
EXPORT_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_USER = User(
    id="user_demo",
    name="AiLayout User",
    email="designer@ailayout.studio",
    plan="pro",
)

USERS: dict[str, User] = {DEFAULT_USER.email: DEFAULT_USER}
PROJECTS: dict[str, Project] = {}
ANALYSES: dict[str, AiAnalysisResult] = {}
LAYOUTS: dict[str, LayoutResult] = {}
EXPORTS: dict[str, ExportRecord] = {}


TEMPLATES: list[Template] = [
    Template(
        id="template_deconstruction_portfolio",
        name="解构主义作品集",
        subtitle="Deconstructivist Portfolio",
        category="作品集",
        tags=["解构", "实验", "不对称"],
        preview_tone="bg-template-ink",
        page_count=8,
        usage_count=234,
        mode=LayoutModeId.moodboard,
        description="以黑白高反差和错位网格呈现系列叙事，适合毕业设计、先锋服装作品集和实验性品牌提案。",
    ),
    Template(
        id="template_minimal_lookbook",
        name="极简白空间 Lookbook",
        subtitle="Minimalist White Space Lookbook",
        category="LOOKBOOK",
        tags=["极简", "留白", "清冷"],
        preview_tone="bg-template-white",
        page_count=8,
        usage_count=312,
        mode=LayoutModeId.basic,
        description="强调单张图片和大面积留白，适合成衣系列、面料项目和安静克制的品牌展示。",
    ),
    Template(
        id="template_runway_week",
        name="时装周发布会手册",
        subtitle="Fashion Week Show Booklet",
        category="时装周",
        tags=["时装周", "程序册", "正式"],
        preview_tone="bg-template-soft",
        page_count=10,
        usage_count=158,
        mode=LayoutModeId.moodboard,
        description="适合发布会资料、秀场说明和媒体包，以清晰表格和系列图像组织内容。",
    ),
    Template(
        id="template_graduate_show",
        name="毕业设计展示册",
        subtitle="Graduate Show Portfolio",
        category="毕业设计",
        tags=["毕设", "叙事", "完整"],
        preview_tone="bg-template-warm",
        page_count=12,
        usage_count=489,
        mode=LayoutModeId.experimental,
        description="围绕设计过程、概念推导、结构图和成衣照片建立完整作品集叙事。",
    ),
    Template(
        id="template_brand_handbook",
        name="品牌视觉手册",
        subtitle="Brand Visual Handbook",
        category="品牌手册",
        tags=["品牌", "规范", "系统化"],
        preview_tone="bg-template-white",
        page_count=12,
        usage_count=98,
        mode=LayoutModeId.basic,
        description="用于品牌调性、字体、色彩、图像语言和传播物料的系统化呈现。",
    ),
    Template(
        id="template_organic_moodboard",
        name="有机质感系列 Moodboard",
        subtitle="Organic Texture Moodboard",
        category="LOOKBOOK",
        tags=["有机", "流动", "材质"],
        preview_tone="bg-template-soft",
        page_count=4,
        usage_count=201,
        mode=LayoutModeId.moodboard,
        description="适合自然材质、针织、染色实验和有机轮廓系列的情绪版展示。",
    ),
]


def seed_data() -> None:
    if PROJECTS:
        return

    sample_projects = [
        ("project_deconstruction", "解构主义系列 III", "Deconstruction Series III", LayoutModeId.moodboard, "实验性不对称网格", ExportFormat.idml, "2026-06-14"),
        ("project_minimal_white", "极简白系列", "Minimalist White Collection", LayoutModeId.experimental, "极简高留白", None, "2026-06-10"),
        ("project_organic_aw", "有机质感秋冬", "Organic Autumn/Winter", LayoutModeId.basic, "流动有机风格", ExportFormat.psd, "2026-06-03"),
        ("project_architecture", "建筑解构毕设", "Architectural Graduate Show", LayoutModeId.moodboard, "实验性不对称网格", ExportFormat.pptx, "2026-05-28"),
    ]

    for project_id, name, subtitle, mode, style, export_format, date_text in sample_projects:
        created = datetime.fromisoformat(date_text)
        PROJECTS[project_id] = Project(
            id=project_id,
            name=name,
            subtitle=subtitle,
            mode=mode,
            style=style,
            export_format=export_format,
            status=ProjectStatus.exported if export_format else ProjectStatus.generated,
            created_at=created,
            updated_at=created,
        )

    sample_export = create_export_record(
        project_id="project_deconstruction",
        project_name="解构主义系列 III",
        layout_id="layout_seed",
        export_format=ExportFormat.idml,
    )
    EXPORTS[sample_export.id] = sample_export


def login_user(request: LoginRequest) -> AuthResponse:
    user = USERS.get(request.email) or User(
        id=f"user_{uuid4().hex[:8]}",
        name=request.email.split("@")[0],
        email=request.email,
        plan="pro",
    )
    USERS[user.email] = user
    return AuthResponse(token=f"mock-token-{uuid4().hex}", user=user)


def register_user(request: RegisterRequest) -> AuthResponse:
    user = User(id=f"user_{uuid4().hex[:8]}", name=request.name, email=request.email, plan="pro")
    USERS[user.email] = user
    return AuthResponse(token=f"mock-token-{uuid4().hex}", user=user)


def get_current_user() -> User:
    return DEFAULT_USER


def list_projects() -> list[Project]:
    seed_data()
    return sorted(PROJECTS.values(), key=lambda project: project.created_at, reverse=True)


def create_project(request: CreateProjectRequest) -> Project:
    project = Project(
        id=f"project_{uuid4().hex[:10]}",
        name=request.name,
        subtitle=request.subtitle,
        mode=request.mode,
        template_id=request.template_id,
        style="待分析",
        status=ProjectStatus.draft,
    )
    PROJECTS[project.id] = project
    return project


def get_project(project_id: str) -> Project | None:
    seed_data()
    return PROJECTS.get(project_id)


def update_project(project_id: str, request: UpdateProjectRequest) -> Project | None:
    project = get_project(project_id)
    if project is None:
        return None

    data = project.model_dump()
    for key, value in request.model_dump(exclude_none=True).items():
        data[key] = value
    data["updated_at"] = datetime.utcnow()
    updated = Project(**data)
    PROJECTS[project_id] = updated
    return updated


def delete_project(project_id: str) -> bool:
    seed_data()
    return PROJECTS.pop(project_id, None) is not None


async def analyze_project(project_id: str, request: AnalyzeProjectRequest) -> AiAnalysisResult:
    project = get_project(project_id)
    if project is None:
        raise ValueError("Project not found")

    result: AiAnalysisResult | None = None
    if settings.deerflow_enabled:
        try:
            client = build_deerflow_client()
            payload = await client.analyze_concept(
                concept_text=request.concept_text,
                mode=request.mode.value,
                template_id=request.template_id,
            )
            result = coerce_analysis(payload)
        except Exception as exc:
            logger.warning("DeerFlow analyze failed, using mock analysis: %s", exc)

    if result is None:
        result = build_mock_analysis(request)

    ANALYSES[result.analysis_id] = result
    PROJECTS[project_id] = project.model_copy(
        update={
            "concept_text": request.concept_text,
            "mode": request.mode,
            "style": result.style_direction,
            "status": ProjectStatus.analyzed,
            "updated_at": datetime.utcnow(),
        }
    )
    return result


async def generate_layout(project_id: str, request: GenerateLayoutRequest) -> LayoutResult:
    project = get_project(project_id)
    if project is None:
        raise ValueError("Project not found")

    result: LayoutResult | None = None
    if settings.deerflow_enabled:
        try:
            client = build_deerflow_client()
            payload = await client.generate_layout(
                {
                    "project_id": project_id,
                    "analysis_id": request.analysis_id,
                    "layout_style_id": request.layout_style_id,
                    "font_scheme_id": request.font_scheme_id,
                }
            )
            result = coerce_layout(project_id, payload)
        except Exception as exc:
            logger.warning("DeerFlow layout generation failed, using mock layout: %s", exc)

    if result is None:
        result = build_mock_layout(project_id, request)

    LAYOUTS[result.layout_id] = result
    PROJECTS[project_id] = project.model_copy(
        update={
            "status": ProjectStatus.generated,
            "updated_at": datetime.utcnow(),
        }
    )
    return result


def list_templates(category: str | None = None) -> list[Template]:
    if category and category not in {"全部", "all"}:
        return [template for template in TEMPLATES if template.category.lower() == category.lower()]
    return TEMPLATES


def get_template(template_id: str) -> Template | None:
    return next((template for template in TEMPLATES if template.id == template_id), None)


def create_export(project_id: str, request: CreateExportRequest) -> ExportRecord:
    project = get_project(project_id)
    if project is None:
        raise ValueError("Project not found")

    record = create_export_record(
        project_id=project_id,
        project_name=project.name,
        layout_id=request.layout_id,
        export_format=request.format,
    )
    EXPORTS[record.id] = record
    PROJECTS[project_id] = project.model_copy(
        update={
            "export_format": request.format,
            "status": ProjectStatus.exported,
            "updated_at": datetime.utcnow(),
        }
    )
    return record


def list_exports() -> list[ExportRecord]:
    seed_data()
    return sorted(EXPORTS.values(), key=lambda record: record.created_at, reverse=True)


def get_export(export_id: str) -> ExportRecord | None:
    seed_data()
    return EXPORTS.get(export_id)


def get_usage_summary() -> UsageSummary:
    seed_data()
    return UsageSummary(
        month_projects=4,
        month_exports=9,
        ai_calls=11,
        avg_duration_seconds=2.4,
        quota_used=4,
        quota_limit=10,
        monthly_trend=[
            {"month": "1月", "projects": 1, "exports": 1},
            {"month": "2月", "projects": 0, "exports": 0},
            {"month": "3月", "projects": 2, "exports": 2},
            {"month": "4月", "projects": 1, "exports": 1},
            {"month": "5月", "projects": 3, "exports": 3},
            {"month": "6月", "projects": 4, "exports": 9},
        ],
        format_breakdown=[
            {"format": "idml", "count": 4},
            {"format": "pptx", "count": 2},
            {"format": "psd", "count": 2},
            {"format": "pdf", "count": 1},
        ],
        style_preference=[
            {"style": "实验性不对称", "count": 5},
            {"style": "极简高留白", "count": 3},
            {"style": "流动有机风格", "count": 2},
            {"style": "编辑设计风格", "count": 2},
        ],
        mode_distribution=[
            {"mode": "Moodboard", "percent": 45},
            {"mode": "Experimental", "percent": 33},
            {"mode": "Basic", "percent": 22},
        ],
    )


def build_deerflow_client() -> DeerFlowClient:
    return DeerFlowClient(
        base_url=settings.deerflow_base_url,
        assistant_id=settings.deerflow_assistant_id,
        timeout_seconds=settings.deerflow_timeout_seconds,
        internal_auth_token=settings.deerflow_internal_auth_token,
    )


def build_mock_analysis(request: AnalyzeProjectRequest) -> AiAnalysisResult:
    lower_text = request.concept_text.lower()
    if "organic" in lower_text or "有机" in request.concept_text:
        style = "流动有机风格"
        mood = "柔和、自然、材料感"
        keywords = ["有机", "材质", "流动", "自然肌理"]
    elif request.mode == LayoutModeId.basic:
        style = "极简高留白"
        mood = "清晰、克制、秩序化"
        keywords = ["留白", "网格", "清晰", "作品归档"]
    else:
        style = "实验性不对称网格"
        mood = "冷静、克制、结构化"
        keywords = ["解构", "建筑", "不对称", "空间张力"]

    return AiAnalysisResult(
        analysis_id=f"analysis_{uuid4().hex[:10]}",
        keywords=keywords,
        style_direction=style,
        mood=mood,
        narrative="AI 根据概念文本提炼出系列关键词，并将其转译为版式节奏、留白比例和字体方向。",
        layout_suggestions=[
            LayoutSuggestion(
                id="style_experimental_grid",
                name="实验性不对称网格",
                description="通过错位轴线和非对称比例组织页面，适合强调结构、身体与空间关系。",
                tags=["非对称", "轴线偏移", "结构化"],
            ),
            LayoutSuggestion(
                id="style_minimal_white",
                name="极简高留白",
                description="用更安静的图文关系突出单件作品、材料细节和文字叙事。",
                tags=["留白", "克制", "清晰"],
            ),
        ],
        font_suggestions=[
            FontSuggestion(
                id="didone_editorial",
                name="Didone 编辑风格",
                title_font="Libre Bodoni",
                body_font="Archivo",
                title_size="48pt",
                subtitle_size="26pt",
                body_size="10pt",
                tone="推荐",
            ),
            FontSuggestion(
                id="swiss_grotesque",
                name="Swiss Grotesque",
                title_font="Inter Tight",
                body_font="Inter",
                title_size="42pt",
                subtitle_size="22pt",
                body_size="10pt",
                tone="实验性",
            ),
            FontSuggestion(
                id="mixed_editorial",
                name="混合编辑体",
                title_font="Cormorant Garamond",
                body_font="IBM Plex Sans",
                title_size="46pt",
                subtitle_size="24pt",
                body_size="10pt",
                tone="情绪化",
            ),
        ],
    )


def build_mock_layout(project_id: str, request: GenerateLayoutRequest) -> LayoutResult:
    spread_urls = ensure_mock_spread_assets(project_id)
    project = get_project(project_id)
    return LayoutResult(
        layout_id=f"layout_{uuid4().hex[:10]}",
        project_id=project_id,
        title="Form Follows Concept",
        spreads=[
            LayoutSpread(index=1, title="Look 01", preview_url=spread_urls[0], notes="Hero image, swatches and silhouette studies."),
            LayoutSpread(index=2, title="Look 02", preview_url=spread_urls[1], notes="Front/back composition and material detail blocks."),
            LayoutSpread(index=3, title="Look 03", preview_url=spread_urls[2], notes="Process fragments and editorial closing spread."),
        ],
        project_info={
            "mode": (project.mode.value if project else "moodboard"),
            "style": project.style if project else "实验性不对称网格",
            "fonts": request.font_scheme_id.replace("_", " "),
            "size": "A4 (210 x 297mm)",
        },
    )


def coerce_analysis(payload: dict) -> AiAnalysisResult:
    candidate = extract_json_payload(payload)
    if not isinstance(candidate, dict):
        return build_mock_analysis(
            AnalyzeProjectRequest(concept_text="", mode=LayoutModeId.moodboard)
        ).model_copy(update={"raw_deerflow_response": payload})

    try:
        return AiAnalysisResult(**candidate)
    except Exception:
        mock = build_mock_analysis(AnalyzeProjectRequest(concept_text="", mode=LayoutModeId.moodboard))
        return mock.model_copy(update={"raw_deerflow_response": payload})


def coerce_layout(project_id: str, payload: dict) -> LayoutResult:
    candidate = extract_json_payload(payload)
    if isinstance(candidate, dict):
        try:
            if "project_id" not in candidate:
                candidate["project_id"] = project_id
            return LayoutResult(**candidate)
        except Exception:
            pass

    return build_mock_layout(
        project_id,
        GenerateLayoutRequest(
            analysis_id="analysis_deerflow",
            layout_style_id="style_experimental_grid",
            font_scheme_id="didone_editorial",
        ),
    )


def extract_json_payload(payload: dict) -> dict | list | str:
    if "analysis_id" in payload or "layout_id" in payload:
        return payload

    text_candidates: list[str] = []
    for key in ("content", "output", "result", "message"):
        value = payload.get(key)
        if isinstance(value, str):
            text_candidates.append(value)
        elif isinstance(value, dict):
            return value

    messages = payload.get("messages")
    if isinstance(messages, list):
        for message in messages:
            if isinstance(message, dict) and isinstance(message.get("content"), str):
                text_candidates.append(message["content"])

    for text in text_candidates:
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            cleaned = cleaned.replace("json", "", 1).strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            continue

    return payload


def ensure_mock_spread_assets(project_id: str) -> list[str]:
    urls: list[str] = []
    colors = [("#111111", "#f3efe8", "#d7d0c5"), ("#f8f7f3", "#202020", "#c7bfb3"), ("#2f2f2f", "#ffffff", "#b6afa5")]

    for index, (primary, secondary, accent) in enumerate(colors, start=1):
        filename = f"{project_id}_spread_{index}.svg"
        path = SPREAD_DIR / filename
        if not path.exists():
            path.write_text(build_spread_svg(index, primary, secondary, accent), encoding="utf-8")
        urls.append(f"/generated/ai-layout/spreads/{filename}")

    return urls


def build_spread_svg(index: int, primary: str, secondary: str, accent: str) -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#fffdf9"/>
  <text x="44" y="58" font-family="Georgia,serif" font-size="16" fill="#b91c1c">SPREAD 0{index} — LOOKBOOK</text>
  <rect x="44" y="96" width="690" height="430" fill="{primary}"/>
  <rect x="44" y="548" width="320" height="150" fill="{secondary}"/>
  <rect x="386" y="548" width="348" height="150" fill="#efede8"/>
  <text x="420" y="606" font-family="Georgia,serif" font-size="42" fill="#111">Look 0{index}</text>
  <line x1="420" y1="626" x2="476" y2="626" stroke="#b91c1c" stroke-width="3"/>
  <text x="420" y="660" font-family="Arial,sans-serif" font-size="14" fill="#555">Material 100% Organic Wool</text>
  <rect x="780" y="96" width="150" height="150" fill="{accent}"/>
  <rect x="952" y="96" width="150" height="150" fill="#111"/>
  <rect x="780" y="278" width="322" height="120" fill="#f3f1ec" stroke="#dedbd3"/>
  <rect x="780" y="430" width="90" height="90" fill="#e4dfd6"/>
  <rect x="890" y="430" width="90" height="90" fill="#9a948c"/>
  <rect x="1000" y="430" width="90" height="90" fill="#1f1f1f"/>
  <text x="1034" y="706" font-family="Georgia,serif" font-size="68" font-style="italic" fill="#d6d2c9">0{index}</text>
</svg>"""


def create_export_record(
    project_id: str,
    project_name: str,
    layout_id: str,
    export_format: ExportFormat,
) -> ExportRecord:
    export_id = f"export_{uuid4().hex[:10]}"
    filename = f"{export_id}.{export_format.value}"
    path = EXPORT_DIR / filename
    path.write_text(
        f"AI Layout mock export\nproject={project_name}\nlayout={layout_id}\nformat={export_format.value}\n",
        encoding="utf-8",
    )
    return ExportRecord(
        id=export_id,
        project_id=project_id,
        project_name=project_name,
        format=export_format,
        status=ExportStatus.ready,
        file_url=f"/generated/ai-layout/exports/{filename}",
        file_size="4.2 MB",
        spread_count=3,
        expires_at=datetime.utcnow() + timedelta(days=30),
    )
