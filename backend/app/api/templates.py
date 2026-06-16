from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import Template
from app.services.ai_layout_service import get_template, list_templates


router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("", response_model=list[Template])
async def read_templates(category: str | None = Query(default=None)) -> list[Template]:
    return list_templates(category)


@router.get("/{template_id}", response_model=Template)
async def read_template(template_id: str) -> Template:
    template = get_template(template_id)
    if template is None:
        raise HTTPException(status_code=404, detail="Template not found")
    return template
