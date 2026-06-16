from fastapi import APIRouter, HTTPException

from app.models.schemas import ExportRecord
from app.services.ai_layout_service import get_export, list_exports


router = APIRouter(prefix="/exports", tags=["exports"])


@router.get("", response_model=list[ExportRecord])
async def read_exports() -> list[ExportRecord]:
    return list_exports()


@router.get("/{export_id}", response_model=ExportRecord)
async def read_export(export_id: str) -> ExportRecord:
    record = get_export(export_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Export not found")
    return record
