import logging

from fastapi import APIRouter

from app.api import auth, exports, projects, templates, usage
from app.core.config import settings
from app.models.schemas import HealthResponse
from app.services.deerflow_client import DeerFlowClient


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")
router.include_router(auth.router)
router.include_router(projects.router)
router.include_router(templates.router)
router.include_router(exports.router)
router.include_router(usage.router)


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    connected = False
    skill_ready = False

    if settings.deerflow_enabled:
        try:
            client = DeerFlowClient(
                base_url=settings.deerflow_base_url,
                assistant_id=settings.deerflow_assistant_id,
                timeout_seconds=settings.deerflow_timeout_seconds,
                internal_auth_token=settings.deerflow_internal_auth_token,
            )
            connected = await client.health_check()
            if connected:
                skill = await client.get_skill(settings.fashion_workflow_skill_name)
                skill_ready = bool(skill and skill.get("enabled"))
        except Exception as exc:
            logger.warning("DeerFlow health check failed: %s", exc)

    return HealthResponse(
        service=settings.app_name,
        deerflow={
            "enabled": settings.deerflow_enabled,
            "base_url": settings.deerflow_base_url,
            "connected": connected,
            "skill_name": settings.fashion_workflow_skill_name,
            "skill_ready": skill_ready,
        },
    )
