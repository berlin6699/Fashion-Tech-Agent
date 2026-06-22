import base64
from html import escape
import logging
import mimetypes
from pathlib import Path
import textwrap
from urllib.parse import urlparse

import httpx

from app.core.config import settings


logger = logging.getLogger(__name__)


class ImageGenerationError(Exception):
    pass


def _mock_hoodie_svg(prompt: str) -> str:
    escaped_prompt = (
        prompt.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")[:260]
    )

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 560">
  <rect width="920" height="560" rx="24" fill="#ffffff"/>
  <text x="176" y="50" fill="#0f172a" font-family="Arial" font-size="16" font-weight="700">正面 / FRONT</text>
  <text x="606" y="50" fill="#0f172a" font-family="Arial" font-size="16" font-weight="700">背面 / BACK</text>
  <g fill="none" stroke="#111827" stroke-linecap="round" stroke-linejoin="round">
    <path d="M236 108c28-52 146-52 174 0l-45 74h-84l-45-74Z" stroke-width="4"/>
    <path d="M260 122c18 36 43 54 63 54s45-18 63-54" stroke-width="3"/>
    <path d="M219 169c35-28 65-43 104-43s69 15 104 43l50 232-62 18-27-152v220H258V267l-27 152-62-18 50-232Z" stroke-width="4"/>
    <path d="M260 486h126" stroke-width="15"/>
    <path d="M172 401l59 18M415 419l59-18" stroke-width="13"/>
    <path d="M282 310h82c31 0 55 24 55 55v54H227v-54c0-31 24-55 55-55Z" stroke-width="3"/>
    <path d="M300 196v92M346 196v92" stroke-width="2.6"/>
    <circle cx="300" cy="304" r="4" fill="#111827"/>
    <circle cx="346" cy="304" r="4" fill="#111827"/>
    <path d="M610 112c42-50 124-50 166 0l-24 87H634l-24-87Z" stroke-width="4"/>
    <path d="M588 172c36-30 68-45 105-45s69 15 105 45l52 230-61 18-27-153v220H624V267l-27 153-61-18 52-230Z" stroke-width="4"/>
    <path d="M624 486h138" stroke-width="15"/>
    <path d="M539 402l58 18M789 420l58-18" stroke-width="13"/>
    <path d="M623 173c14 30 36 48 70 48s56-18 70-48" stroke-width="2.8"/>
  </g>
  <text x="282" y="530" fill="#334155" font-family="Arial" font-size="16" font-weight="700">正面图</text>
  <text x="650" y="530" fill="#334155" font-family="Arial" font-size="16" font-weight="700">背面图</text>
  <text x="48" y="548" fill="#94a3b8" font-family="Arial" font-size="10">{escaped_prompt}</text>
</svg>"""


def _write_mock_technical_image(prompt: str, task_id: str | None = None) -> str:
    filename = f"{task_id or 'mock'}_front_back_hoodie.svg"
    output_path: Path = settings.generated_dir / filename
    output_path.write_text(_mock_hoodie_svg(prompt), encoding="utf-8")
    return f"/generated/{output_path.name}"


def _mock_portfolio_svg(stage_id: str, stage_title: str, prompt: str) -> str:
    safe_stage_id = escape(stage_id.upper())
    safe_title = escape(stage_title)
    prompt_lines = textwrap.wrap(" ".join(prompt.split())[:300], width=95)[:3]
    prompt_markup = "".join(
        f'<text x="78" y="{642 + index * 18}" fill="#5f5b55" font-family="Arial" font-size="12">{escape(line)}</text>'
        for index, line in enumerate(prompt_lines)
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f4f1ea"/>
  <rect x="42" y="42" width="1116" height="676" fill="#fff" stroke="#d6d0c5"/>
  <text x="78" y="94" fill="#9f2d20" font-family="Arial" font-size="15" font-weight="700">{safe_stage_id}</text>
  <text x="78" y="145" fill="#171717" font-family="Georgia" font-size="42">{safe_title}</text>
  <rect x="78" y="190" width="660" height="420" fill="#d7ddd8"/>
  <path d="M130 540 C250 315 330 470 430 280 S620 210 695 525" fill="none" stroke="#60736a" stroke-width="12" opacity=".7"/>
  <rect x="775" y="190" width="305" height="172" fill="#262a27"/>
  <rect x="775" y="386" width="142" height="224" fill="#b5aaa0"/>
  <rect x="938" y="386" width="142" height="224" fill="#8d5a4b"/>
  {prompt_markup}
  <text x="1080" y="684" text-anchor="end" fill="#99928a" font-family="Arial" font-size="12">AI LAYOUT PREVIEW</text>
</svg>"""


def _write_mock_portfolio_image(
    prompt: str,
    stage_id: str,
    stage_title: str,
    task_id: str | None = None,
) -> str:
    safe_stage = "".join(char if char.isalnum() or char in {"-", "_"} else "-" for char in stage_id)
    filename = f"{task_id or 'mock'}_{safe_stage}.svg"
    output_path: Path = settings.generated_dir / filename
    output_path.write_text(
        _mock_portfolio_svg(stage_id=stage_id, stage_title=stage_title, prompt=prompt),
        encoding="utf-8",
    )
    return f"/generated/{output_path.name}"


def _extension_from_content_type(content_type: str | None, fallback: str = ".png") -> str:
    if not content_type:
        return fallback

    extension = mimetypes.guess_extension(content_type.split(";")[0].strip())
    if extension == ".jpe":
        return ".jpg"

    return extension or fallback


async def _download_remote_image(image_url: str, output_path: Path) -> None:
    timeout = httpx.Timeout(settings.image_generation_timeout_seconds, connect=10.0)

    async with httpx.AsyncClient(timeout=timeout, trust_env=False) as client:
        response = await client.get(image_url)
        response.raise_for_status()
        output_path.write_bytes(response.content)


def _write_data_url(image_url: str, output_stem: str) -> str:
    header, encoded_data = image_url.split(",", 1)
    content_type = header.removeprefix("data:").split(";")[0]
    extension = _extension_from_content_type(content_type)
    output_path = settings.generated_dir / f"{output_stem}{extension}"
    output_path.write_bytes(base64.b64decode(encoded_data))
    return f"/generated/{output_path.name}"


async def _store_generated_image(image_url: str, task_id: str | None = None) -> str:
    output_stem = f"{task_id or 'z_image'}_generated"

    if image_url.startswith("data:"):
        return _write_data_url(image_url, output_stem)

    parsed_url = urlparse(image_url)
    extension = Path(parsed_url.path).suffix or ".png"
    output_path = settings.generated_dir / f"{output_stem}{extension}"
    await _download_remote_image(image_url, output_path)
    return f"/generated/{output_path.name}"


async def _generate_image_with_siliconflow(
    prompt: str,
    negative_prompt: str,
    task_id: str | None = None,
) -> str:
    if not settings.image_generation_api_key:
        raise ImageGenerationError("IMAGE_GENERATION_API_KEY is missing")

    endpoint = f"{settings.image_generation_base_url}/images/generations"
    payload = {
        "model": settings.image_generation_model,
        "prompt": prompt,
        "negative_prompt": negative_prompt,
        "image_size": settings.image_generation_image_size,
        "batch_size": 1,
        "num_inference_steps": 8,
    }
    timeout = httpx.Timeout(settings.image_generation_timeout_seconds, connect=10.0)

    logger.info(
        "Calling image generation model=%s base_url=%s image_size=%s",
        settings.image_generation_model,
        settings.image_generation_base_url,
        settings.image_generation_image_size,
    )

    try:
        async with httpx.AsyncClient(timeout=timeout, trust_env=False) as client:
            response = await client.post(
                endpoint,
                headers={
                    "Authorization": f"Bearer {settings.image_generation_api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
    except httpx.TimeoutException as exc:
        raise ImageGenerationError("Image generation timed out") from exc
    except httpx.HTTPError as exc:
        raise ImageGenerationError(f"Image generation request failed: {exc}") from exc

    if response.is_error:
        raise ImageGenerationError(
            f"Image generation failed: HTTP {response.status_code} {response.text[:500]}"
        )

    try:
        data = response.json()
    except ValueError as exc:
        raise ImageGenerationError("Image generation response was not JSON") from exc

    images = data.get("images") if isinstance(data, dict) else None
    if not isinstance(images, list) or not images:
        raise ImageGenerationError("Image generation response did not include images")

    first_image = images[0]
    if not isinstance(first_image, dict) or not isinstance(first_image.get("url"), str):
        raise ImageGenerationError("Image generation response image url is missing")

    stored_url = await _store_generated_image(first_image["url"], task_id=task_id)
    logger.info("Image generation succeeded stored_url=%s", stored_url)
    return stored_url


async def generate_technical_image(
    prompt: str,
    negative_prompt: str,
    task_id: str | None = None,
) -> str:
    if not settings.image_generation_enabled:
        logger.warning("Image generation disabled; using mock SVG fallback")
        return _write_mock_technical_image(prompt, task_id=task_id)

    try:
        return await _generate_image_with_siliconflow(
            prompt=prompt,
            negative_prompt=negative_prompt,
            task_id=task_id,
        )
    except ImageGenerationError as exc:
        logger.warning("Image generation fallback to mock SVG: %s", exc)
        return _write_mock_technical_image(prompt, task_id=task_id)


async def generate_portfolio_image(
    prompt: str,
    negative_prompt: str,
    stage_id: str,
    stage_title: str,
    task_id: str | None = None,
) -> str:
    if not settings.image_generation_enabled:
        logger.warning("Image generation disabled; using portfolio mock SVG fallback")
        return _write_mock_portfolio_image(
            prompt=prompt,
            stage_id=stage_id,
            stage_title=stage_title,
            task_id=task_id,
        )

    try:
        return await _generate_image_with_siliconflow(
            prompt=prompt,
            negative_prompt=negative_prompt,
            task_id=task_id,
        )
    except ImageGenerationError as exc:
        logger.warning("Portfolio image generation fallback to mock SVG: %s", exc)
        return _write_mock_portfolio_image(
            prompt=prompt,
            stage_id=stage_id,
            stage_title=stage_title,
            task_id=task_id,
        )
