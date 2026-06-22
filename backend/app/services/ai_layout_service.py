from __future__ import annotations

import asyncio
import json
from json import JSONDecoder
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
    CreativeDirection,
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
    WorkflowStagePlan,
)
from app.services.deerflow_client import DeerFlowClient
from app.services.image_generation_service import generate_portfolio_image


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

WORKFLOW_STAGES = [
    {
        "stage_id": "cover",
        "title": "封面 / Cover",
        "objective": "用单一英雄视觉、项目标题与明确留白建立系列身份。",
        "reference_ids": ["01-01", "01-04"],
        "prompt_focus": "a decisive hero motif, minimal title zone, controlled negative space, immediate collection identity",
    },
    {
        "stage_id": "inspiration",
        "title": "灵感研究 / Inspiration",
        "objective": "以可追溯的原始研究、图像序列与短注释说明灵感来源。",
        "reference_ids": ["02-01", "02-02", "02-03"],
        "prompt_focus": "primary research, archival image sequences, object studies, short annotations and visible source-to-shape connections",
    },
    {
        "stage_id": "concept-moodboard",
        "title": "概念情绪板 / Concept Moodboard",
        "objective": "将研究压缩为色彩、情绪、材质隐喻与视觉命题。",
        "reference_ids": ["03-01", "03-02"],
        "prompt_focus": "a synthesized moodboard with palette, atmosphere, material metaphors and a clear visual thesis",
    },
    {
        "stage_id": "silhouette-sketch",
        "title": "廓形与草图实验 / Silhouette & Sketch",
        "objective": "展示廓形矩阵、比例实验、草图家族与筛选逻辑。",
        "reference_ids": ["04-02", "04-06", "04-16"],
        "prompt_focus": "iterative silhouette matrices, gesture sketches, proportion experiments, selected design families and visible development logic",
    },
    {
        "stage_id": "fabric-experiment",
        "title": "面料实验 / Fabric Experiment",
        "objective": "以样布、微距肌理、改造实验和结论说明材料行为。",
        "reference_ids": ["05-01", "05-03", "05-04"],
        "prompt_focus": "fabric swatches, macro textures, manipulation tests, drape evidence and concise material conclusions",
    },
    {
        "stage_id": "fitting-render",
        "title": "试衣与效果图 / Fitting & Render",
        "objective": "并置试衣证据、结构修正、款式图和最终效果图。",
        "reference_ids": ["06-02", "06-04", "06-05"],
        "prompt_focus": "fitting or toile evidence paired with construction corrections, technical flats and resolved fashion renders",
    },
    {
        "stage_id": "lineup",
        "title": "系列款式图 / Collection Lineup",
        "objective": "以一致比例展示系列节奏、色彩推进和造型差异。",
        "reference_ids": ["07-01"],
        "prompt_focus": "a coherent multi-look collection lineup at consistent scale with controlled variation and readable progression",
    },
    {
        "stage_id": "editorial",
        "title": "时装大片 / Editorial",
        "objective": "以摄影、场景、光线与姿态把系列命题转化为最终叙事。",
        "reference_ids": ["08-02", "08-07", "08-09"],
        "prompt_focus": "campaign-level editorial art direction, coherent garments, intentional casting, set, gesture, lens and cinematic light",
    },
]

DEFAULT_NEGATIVE_PROMPT = (
    "low quality, illegible long text, random typography, duplicated garments, "
    "inconsistent collection identity, distorted anatomy, extra limbs, impossible seams, "
    "generic stock moodboard, copied reference artwork, watermark, logo"
)

_skill_sync_lock = asyncio.Lock()
_skill_sync_complete = False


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
            await ensure_fashion_workflow_skill(client)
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
            await ensure_fashion_workflow_skill(client)
            analysis = ANALYSES.get(request.analysis_id)
            payload = await client.generate_layout(
                {
                    "project_id": project_id,
                    "project_name": project.name,
                    "concept_text": project.concept_text or "",
                    "mode": project.mode.value,
                    "style": project.style,
                    "analysis_id": request.analysis_id,
                    "analysis": (
                        analysis.model_dump(exclude={"raw_deerflow_response"})
                        if analysis is not None
                        else None
                    ),
                    "layout_style_id": request.layout_style_id,
                    "font_scheme_id": request.font_scheme_id,
                }
            )
            result = coerce_layout(project_id, payload, request=request)
        except Exception as exc:
            logger.warning("DeerFlow layout generation failed, using mock layout: %s", exc)

    if result is None:
        result = build_mock_layout(project_id, request)

    result = await materialize_layout_previews(result)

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


async def ensure_fashion_workflow_skill(client: DeerFlowClient) -> None:
    global _skill_sync_complete

    if not settings.deerflow_skill_sync_enabled or _skill_sync_complete:
        return

    async with _skill_sync_lock:
        if _skill_sync_complete:
            return
        skill_dir = settings.fashion_workflow_skill_dir
        if not (skill_dir / "SKILL.md").exists():
            raise FileNotFoundError(f"Fashion workflow skill not found: {skill_dir}")
        status = await client.ensure_custom_skill(skill_dir)
        if not status.get("enabled"):
            raise RuntimeError(f"Fashion workflow skill is not enabled: {status}")
        logger.info("DeerFlow skill ready: %s", status)
        _skill_sync_complete = True


def build_mock_analysis(request: AnalyzeProjectRequest) -> AiAnalysisResult:
    lower_text = request.concept_text.lower()
    if "organic" in lower_text or "有机" in request.concept_text:
        style = "流动有机风格"
        mood = "柔和、自然、材料感"
        keywords = ["有机", "材质", "流动", "自然肌理"]
        palette = ["雾灰绿", "柔和象牙白", "深苔藓绿"]
        materials = ["半透明欧根纱", "褶皱棉麻", "再生纤维"]
        silhouette_family = "流动包裹、柔软层叠与局部体积扩张"
    elif request.mode == LayoutModeId.basic:
        style = "极简高留白"
        mood = "清晰、克制、秩序化"
        keywords = ["留白", "网格", "清晰", "作品归档"]
        palette = ["暖白", "石墨黑", "信号红"]
        materials = ["精纺羊毛", "挺括棉", "哑光尼龙"]
        silhouette_family = "清晰直线、精确肩线与克制体积"
    else:
        style = "实验性不对称网格"
        mood = "冷静、克制、结构化"
        keywords = ["解构", "建筑", "不对称", "空间张力"]
        palette = ["骨白", "炭黑", "氧化红"]
        materials = ["挺括斜纹布", "半透明薄膜", "压褶技术面料"]
        silhouette_family = "偏移轴线、不对称包裹与建筑式放量"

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
        creative_direction=CreativeDirection(
            collection_title="Form Follows Concept",
            concept_summary=request.concept_text.strip() or "将服装概念转译为结构、材料与影像节奏。",
            audience="服装作品集评审、设计工作室与品牌提案受众",
            palette=palette,
            materials=materials,
            silhouette_family=silhouette_family,
            signature_details=["可见结构线", "重复模块细节", "前后关系的非对称处理"],
            image_language="编辑感横向构图、克制光线、清晰材质层次与一致的冷静镜头语言",
            continuity_key=f"{style} / {silhouette_family} / {palette[0]}-{palette[-1]}",
        ),
        stage_plan=[
            WorkflowStagePlan(
                stage_id=stage["stage_id"],
                title=stage["title"],
                objective=stage["objective"],
                reference_ids=stage["reference_ids"],
            )
            for stage in WORKFLOW_STAGES
        ],
    )


def _build_stage_prompt(
    stage: dict[str, object],
    project: Project | None,
    analysis: AiAnalysisResult | None,
) -> str:
    direction = analysis.creative_direction if analysis else CreativeDirection(
        palette=["bone white", "charcoal", "oxidized red"],
        materials=["structured twill", "translucent technical textile"],
        silhouette_family="asymmetric architectural volumes",
        signature_details=["visible construction lines", "offset closures"],
        image_language="controlled editorial light and a cool, precise camera language",
        continuity_key="architectural asymmetry / visible structure / restrained contrast",
    )
    palette = ", ".join(direction.palette)
    materials = ", ".join(direction.materials)
    signature_details = ", ".join(direction.signature_details)
    project_name = project.name if project else direction.collection_title
    return (
        f"Landscape fashion portfolio spread for the collection '{project_name}', "
        f"stage: {stage['stage_id']}. Show {stage['prompt_focus']}. "
        f"Maintain the collection DNA: {direction.silhouette_family}; materials: {materials}; "
        f"palette: {palette}; signature details: {signature_details}. "
        f"Use {direction.image_language}. Apply a professional editorial hierarchy with intentional "
        "negative space, short labels and reserved text zones instead of long generated paragraphs. "
        "High-end fashion school portfolio presentation, coherent with every other stage, no copied reference design."
    )


def build_mock_layout(project_id: str, request: GenerateLayoutRequest) -> LayoutResult:
    project = get_project(project_id)
    analysis = ANALYSES.get(request.analysis_id)
    direction = analysis.creative_direction if analysis else CreativeDirection(
        palette=["骨白", "炭黑", "氧化红"],
        continuity_key="实验性结构 / 克制对比 / 编辑式留白",
    )
    return LayoutResult(
        layout_id=f"layout_{uuid4().hex[:10]}",
        project_id=project_id,
        title=direction.collection_title or (project.name if project else "Form Follows Concept"),
        spreads=[
            LayoutSpread(
                index=index,
                stage_id=str(stage["stage_id"]),
                title=str(stage["title"]),
                preview_url="",
                notes=str(stage["objective"]),
                prompt=_build_stage_prompt(stage, project, analysis),
                negative_prompt=DEFAULT_NEGATIVE_PROMPT,
                reference_ids=list(stage["reference_ids"]),
                output_type="portfolio_spread",
            )
            for index, stage in enumerate(WORKFLOW_STAGES, start=1)
        ],
        project_info={
            "mode": (project.mode.value if project else "moodboard"),
            "style": project.style if project else "实验性不对称网格",
            "fonts": request.font_scheme_id.replace("_", " "),
            "size": "A4 landscape",
            "palette": " / ".join(direction.palette) or "骨白 / 炭黑 / 氧化红",
            "continuity_key": direction.continuity_key or "实验性结构 / 克制对比 / 编辑式留白",
        },
    )


def coerce_analysis(payload: dict) -> AiAnalysisResult:
    candidate = extract_json_payload(payload)
    if not isinstance(candidate, dict):
        return build_mock_analysis(
            AnalyzeProjectRequest(concept_text="", mode=LayoutModeId.moodboard)
        ).model_copy(update={"raw_deerflow_response": payload})

    try:
        result = AiAnalysisResult(**candidate)
        if not result.stage_plan:
            result = result.model_copy(
                update={
                    "stage_plan": [
                        WorkflowStagePlan(
                            stage_id=stage["stage_id"],
                            title=stage["title"],
                            objective=stage["objective"],
                            reference_ids=stage["reference_ids"],
                        )
                        for stage in WORKFLOW_STAGES
                    ]
                }
            )
        return result
    except Exception:
        mock = build_mock_analysis(AnalyzeProjectRequest(concept_text="", mode=LayoutModeId.moodboard))
        return mock.model_copy(update={"raw_deerflow_response": payload})


def coerce_layout(
    project_id: str,
    payload: dict,
    request: GenerateLayoutRequest | None = None,
) -> LayoutResult:
    candidate = extract_json_payload(payload)
    if isinstance(candidate, dict):
        try:
            if "project_id" not in candidate:
                candidate["project_id"] = project_id
            result = LayoutResult(**candidate)
            expected_stages = [stage["stage_id"] for stage in WORKFLOW_STAGES]
            if (
                len(result.spreads) == len(WORKFLOW_STAGES)
                and [spread.stage_id for spread in result.spreads] == expected_stages
                and all(spread.prompt.strip() and spread.negative_prompt.strip() for spread in result.spreads)
            ):
                return result
        except Exception:
            pass

    return build_mock_layout(
        project_id,
        request
        or GenerateLayoutRequest(
            analysis_id="analysis_deerflow",
            layout_style_id="style_experimental_grid",
            font_scheme_id="didone_editorial",
        ),
    )


async def materialize_layout_previews(result: LayoutResult) -> LayoutResult:
    semaphore = asyncio.Semaphore(2)

    async def materialize(spread: LayoutSpread) -> LayoutSpread:
        if spread.preview_url:
            return spread
        async with semaphore:
            preview_url = await generate_portfolio_image(
                prompt=spread.prompt,
                negative_prompt=spread.negative_prompt,
                stage_id=spread.stage_id,
                stage_title=spread.title,
                task_id=f"{result.layout_id}_{spread.index:02d}",
            )
        return spread.model_copy(update={"preview_url": preview_url})

    spreads = await asyncio.gather(*(materialize(spread) for spread in result.spreads))
    return result.model_copy(update={"spreads": list(spreads)})


def _json_object_from_text(text: str) -> dict | list | None:
    cleaned = text.strip()
    if cleaned.startswith("```") and cleaned.endswith("```"):
        cleaned = cleaned[3:-3].strip()
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()

    try:
        direct = json.loads(cleaned)
        if isinstance(direct, (dict, list)):
            return direct
    except json.JSONDecodeError:
        pass

    decoder = JSONDecoder()
    for index, char in enumerate(cleaned):
        if char not in "[{":
            continue
        try:
            value, _ = decoder.raw_decode(cleaned[index:])
        except json.JSONDecodeError:
            continue
        if isinstance(value, (dict, list)):
            return value
    return None


def _iter_response_texts(value: object) -> list[str]:
    if isinstance(value, str):
        return [value]
    texts: list[str] = []
    if isinstance(value, list):
        for item in value:
            texts.extend(_iter_response_texts(item))
    elif isinstance(value, dict):
        for key in ("content", "text", "output", "result", "message", "response", "messages"):
            if key in value:
                texts.extend(_iter_response_texts(value[key]))
        for key, child in value.items():
            if key not in {"content", "text", "output", "result", "message", "response", "messages"} and isinstance(child, (dict, list)):
                texts.extend(_iter_response_texts(child))
    return texts


def extract_json_payload(payload: dict) -> dict | list | str:
    if "analysis_id" in payload or "layout_id" in payload:
        return payload

    for text in _iter_response_texts(payload):
        candidate = _json_object_from_text(text)
        if candidate is not None:
            return candidate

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
    layout = LAYOUTS.get(layout_id)
    return ExportRecord(
        id=export_id,
        project_id=project_id,
        project_name=project_name,
        format=export_format,
        status=ExportStatus.ready,
        file_url=f"/generated/ai-layout/exports/{filename}",
        file_size="4.2 MB",
        spread_count=len(layout.spreads) if layout is not None else len(WORKFLOW_STAGES),
        expires_at=datetime.utcnow() + timedelta(days=30),
    )
