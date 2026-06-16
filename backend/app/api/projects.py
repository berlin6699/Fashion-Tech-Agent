from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    AiAnalysisResult,
    AnalyzeProjectRequest,
    CreateExportRequest,
    CreateProjectRequest,
    ExportRecord,
    GenerateLayoutRequest,
    LayoutResult,
    Project,
    UpdateProjectRequest,
)
from app.services.ai_layout_service import (
    analyze_project,
    create_export,
    create_project,
    delete_project,
    generate_layout,
    get_project,
    list_projects,
    update_project,
)


router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[Project])
async def read_projects() -> list[Project]:
    return list_projects()


@router.post("", response_model=Project)
async def create_new_project(request: CreateProjectRequest) -> Project:
    return create_project(request)


@router.get("/{project_id}", response_model=Project)
async def read_project(project_id: str) -> Project:
    project = get_project(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/{project_id}", response_model=Project)
async def patch_project(project_id: str, request: UpdateProjectRequest) -> Project:
    project = update_project(project_id, request)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/{project_id}")
async def remove_project(project_id: str) -> dict[str, str]:
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted"}


@router.post("/{project_id}/analyze", response_model=AiAnalysisResult)
async def analyze(project_id: str, request: AnalyzeProjectRequest) -> AiAnalysisResult:
    try:
        return await analyze_project(project_id, request)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{project_id}/generate-layout", response_model=LayoutResult)
async def generate(project_id: str, request: GenerateLayoutRequest) -> LayoutResult:
    try:
        return await generate_layout(project_id, request)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/{project_id}/exports", response_model=ExportRecord)
async def export_project(project_id: str, request: CreateExportRequest) -> ExportRecord:
    try:
        return create_export(project_id, request)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
