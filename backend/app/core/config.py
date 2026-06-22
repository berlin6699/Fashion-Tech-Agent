import os
from pathlib import Path

from dotenv import load_dotenv


def _parse_bool(value: str | None, default: bool) -> bool:
    if value is None:
        return default

    return value.strip().lower() in {"1", "true", "yes", "y", "on"}


def _parse_int(value: str | None, default: int) -> int:
    if value is None:
        return default

    try:
        return int(value)
    except ValueError:
        return default


BASE_DIR = Path(__file__).resolve().parents[2]
PROJECT_DIR = BASE_DIR.parent
WORKSPACE_DIR = PROJECT_DIR.parent
DEERFLOW_ENV_PATH = WORKSPACE_DIR / "deer-flow" / ".env"
DEFAULT_SKILLS_ROOT = (
    BASE_DIR / "skills"
    if (BASE_DIR / "skills").exists()
    else PROJECT_DIR / "skills"
    if (PROJECT_DIR / "skills").exists()
    else WORKSPACE_DIR / "skills"
)


def _load_env_file(path: Path) -> None:
    if not path.exists():
        return

    for encoding in ("utf-8", "utf-8-sig", "gbk"):
        try:
            load_dotenv(path, encoding=encoding)
            return
        except UnicodeDecodeError:
            continue


_load_env_file(BASE_DIR / ".env")
_load_env_file(DEERFLOW_ENV_PATH)

DEERFLOW_BASE_URL = os.getenv("DEERFLOW_BASE_URL", "http://localhost:2026").rstrip("/")
DEERFLOW_ASSISTANT_ID = os.getenv("DEERFLOW_ASSISTANT_ID", "ai-layout")
DEERFLOW_TIMEOUT_SECONDS = _parse_int(os.getenv("DEERFLOW_TIMEOUT_SECONDS"), 300)
DEERFLOW_ENABLED = _parse_bool(os.getenv("DEERFLOW_ENABLED"), True)
DEERFLOW_INTERNAL_AUTH_TOKEN = os.getenv("DEER_FLOW_INTERNAL_AUTH_TOKEN", "")
DEERFLOW_SKILL_SYNC_ENABLED = _parse_bool(os.getenv("DEERFLOW_SKILL_SYNC_ENABLED"), True)
FASHION_WORKFLOW_SKILL_NAME = os.getenv(
    "FASHION_WORKFLOW_SKILL_NAME",
    "fashion-portfolio-workflow",
)
FASHION_WORKFLOW_SKILL_DIR = Path(
    os.getenv(
        "FASHION_WORKFLOW_SKILL_DIR",
        str(DEFAULT_SKILLS_ROOT / "custom" / FASHION_WORKFLOW_SKILL_NAME),
    )
).expanduser()
IMAGE_GENERATION_ENABLED = _parse_bool(os.getenv("IMAGE_GENERATION_ENABLED"), True)
IMAGE_GENERATION_BASE_URL = os.getenv(
    "IMAGE_GENERATION_BASE_URL",
    os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1"),
).rstrip("/")
IMAGE_GENERATION_API_KEY = (
    os.getenv("IMAGE_GENERATION_API_KEY")
    or os.getenv("SILICONFLOW_API_KEY")
    or os.getenv("OPENAI_API_KEY")
    or ""
)
IMAGE_GENERATION_MODEL = os.getenv("IMAGE_GENERATION_MODEL", "Tongyi-MAI/Z-Image-Turbo")
IMAGE_GENERATION_IMAGE_SIZE = os.getenv("IMAGE_GENERATION_IMAGE_SIZE", "1024x1024")
IMAGE_GENERATION_TIMEOUT_SECONDS = _parse_int(
    os.getenv("IMAGE_GENERATION_TIMEOUT_SECONDS"),
    180,
)


class Settings:
    app_name: str = "AI Layout Backend"
    base_dir: Path = BASE_DIR
    workspace_dir: Path = WORKSPACE_DIR
    deerflow_env_path: Path = DEERFLOW_ENV_PATH
    upload_dir: Path = BASE_DIR / "uploads"
    generated_dir: Path = BASE_DIR / "generated"
    deerflow_base_url: str = DEERFLOW_BASE_URL
    deerflow_assistant_id: str = DEERFLOW_ASSISTANT_ID
    deerflow_timeout_seconds: int = DEERFLOW_TIMEOUT_SECONDS
    deerflow_enabled: bool = DEERFLOW_ENABLED
    deerflow_internal_auth_token: str = DEERFLOW_INTERNAL_AUTH_TOKEN
    deerflow_skill_sync_enabled: bool = DEERFLOW_SKILL_SYNC_ENABLED
    fashion_workflow_skill_name: str = FASHION_WORKFLOW_SKILL_NAME
    fashion_workflow_skill_dir: Path = FASHION_WORKFLOW_SKILL_DIR
    image_generation_enabled: bool = IMAGE_GENERATION_ENABLED
    image_generation_base_url: str = IMAGE_GENERATION_BASE_URL
    image_generation_api_key: str = IMAGE_GENERATION_API_KEY
    image_generation_model: str = IMAGE_GENERATION_MODEL
    image_generation_image_size: str = IMAGE_GENERATION_IMAGE_SIZE
    image_generation_timeout_seconds: int = IMAGE_GENERATION_TIMEOUT_SECONDS


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
settings.generated_dir.mkdir(parents=True, exist_ok=True)
