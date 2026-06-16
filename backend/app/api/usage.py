from fastapi import APIRouter

from app.models.schemas import UsageSummary
from app.services.ai_layout_service import get_usage_summary


router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("/summary", response_model=UsageSummary)
async def read_usage_summary() -> UsageSummary:
    return get_usage_summary()


@router.get("/monthly", response_model=UsageSummary)
async def read_usage_monthly() -> UsageSummary:
    return get_usage_summary()
