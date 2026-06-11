import re
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.config import settings
from app.models.schemas import UploadResponse


_uploads: dict[str, UploadResponse] = {}
_upload_paths: dict[str, Path] = {}


def _safe_filename(filename: str) -> str:
    clean_name = re.sub(r"[^A-Za-z0-9._-]+", "_", filename).strip("._")
    return clean_name or "garment_image"


async def save_upload(file: UploadFile) -> UploadResponse:
    file_id = str(uuid4())
    filename = _safe_filename(file.filename or "garment_image")
    target_path = settings.upload_dir / f"{file_id}_{filename}"
    size = 0

    with target_path.open("wb") as output:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            output.write(chunk)

    response = UploadResponse(
        file_id=file_id,
        filename=filename,
        image_url=f"/uploads/{target_path.name}",
        preview_url=f"/uploads/{target_path.name}",
        content_type=file.content_type,
        size=size,
    )
    _uploads[file_id] = response
    _upload_paths[file_id] = target_path
    return response


def get_upload(file_id: str) -> UploadResponse | None:
    return _uploads.get(file_id)


def get_upload_path(file_id: str) -> Path | None:
    return _upload_paths.get(file_id)
