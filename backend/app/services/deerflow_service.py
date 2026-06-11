import json
import logging
import re
from json import JSONDecoder
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.models.schemas import DeerFlowAgentResult, TaskRecord
from app.services.deerflow_client import DeerFlowClient, DeerFlowError


logger = logging.getLogger(__name__)

EXPECTED_RESULT_KEYS = {
    "garment_type",
    "fit",
    "fabric",
    "style",
    "season",
    "structure_description",
    "technical_notes",
    "front_prompt",
    "back_prompt",
    "combined_prompt",
    "negative_prompt",
}


def _fallback_deerflow_dict(raw_response: dict | str | None = None) -> dict[str, Any]:
    return {
        "garment_type": "未知服装类型",
        "fit": "待分析",
        "fabric": "待分析",
        "style": "待分析",
        "season": "待分析",
        "structure_description": "DeerFlow 返回结果无法解析为结构化 JSON。",
        "technical_notes": [],
        "front_prompt": "",
        "back_prompt": "",
        "combined_prompt": "",
        "negative_prompt": "human model, mannequin, photography, complex background",
        "raw_deerflow_response": raw_response,
    }


def build_fashion_task_prompt(
    generation_type: str,
    skill_name: str,
    user_prompt: str | None = None,
) -> str:
    user_requirements = user_prompt.strip() if user_prompt and user_prompt.strip() else "无"

    return f"""你是 Fashion Tech Agent 的服装技术图分析 Agent。

用户已经上传了一张服装图片，请你读取上传图片，并使用指定 skill 完成分析。

指定 skill：
{skill_name}

生成类型：
{generation_type}

任务目标：
1. 分析服装品类、版型、结构、面料特征和工艺细节；
2. 生成适合图像生成模型使用的服装款式图 prompt；
3. 如果是 front_back_flat，请生成正面和背面放在同一张图里的 combined_prompt；
4. 输出必须是严格 JSON，不要输出 Markdown，不要解释，不要包裹 ```json。

输出 JSON 格式：

{{
  "garment_type": "",
  "fit": "",
  "fabric": "",
  "style": "",
  "season": "",
  "structure_description": "",
  "technical_notes": [],
  "front_prompt": "",
  "back_prompt": "",
  "combined_prompt": "",
  "negative_prompt": ""
}}

技术图要求：
- white background
- fashion technical flat drawing
- front and back view together
- orthographic view
- clean vector line art
- no human model
- no mannequin
- no hanger
- preserve original garment color
- preserve neckline, sleeves, pockets, zipper, buttons, pattern and seams
- suitable for fashion design reference

用户补充要求：
{user_requirements}
"""


def _json_object_from_text(text: str) -> dict[str, Any] | None:
    stripped_text = text.strip()

    try:
        direct_payload = json.loads(stripped_text)
    except json.JSONDecodeError:
        direct_payload = None

    if isinstance(direct_payload, dict):
        return direct_payload

    fenced_blocks = re.findall(r"```(?:json)?\s*(.*?)```", stripped_text, flags=re.DOTALL)
    for block in fenced_blocks:
        parsed_block = _json_object_from_text(block)
        if parsed_block is not None:
            return parsed_block

    decoder = JSONDecoder()
    for index, char in enumerate(stripped_text):
        if char != "{":
            continue

        try:
            payload, _ = decoder.raw_decode(stripped_text[index:])
        except json.JSONDecodeError:
            continue

        if isinstance(payload, dict):
            return payload

    return None


def _iter_response_texts(value: Any) -> list[str]:
    texts: list[str] = []

    if isinstance(value, str):
        return [value]

    if isinstance(value, list):
        for item in value:
            texts.extend(_iter_response_texts(item))
        return texts

    if isinstance(value, dict):
        for key in ("content", "text", "message", "output", "response"):
            child = value.get(key)
            if isinstance(child, str):
                texts.append(child)
            elif isinstance(child, (dict, list)):
                texts.extend(_iter_response_texts(child))

        messages = value.get("messages")
        if isinstance(messages, list):
            texts.extend(_iter_response_texts(messages))

        for key, child in value.items():
            if key in {"content", "text", "message", "output", "response", "messages"}:
                continue
            if isinstance(child, (dict, list)):
                texts.extend(_iter_response_texts(child))

    return texts


def extract_json_from_deerflow_response(response: dict | str) -> dict[str, Any]:
    if isinstance(response, dict) and EXPECTED_RESULT_KEYS.intersection(response.keys()):
        logger.info("DeerFlow JSON parse succeeded from direct JSON object")
        return response

    if isinstance(response, str):
        parsed_text = _json_object_from_text(response)
        if parsed_text is not None:
            logger.info("DeerFlow JSON parse succeeded from text response")
            return parsed_text

    for text in _iter_response_texts(response):
        parsed_text = _json_object_from_text(text)
        if parsed_text is not None:
            logger.info("DeerFlow JSON parse succeeded from nested content")
            return parsed_text

    logger.warning("DeerFlow JSON parse failed; using fallback result")
    return _fallback_deerflow_dict(response)


def _normalize_agent_result(payload: dict[str, Any], raw_response: dict | str | None) -> DeerFlowAgentResult:
    normalized = _fallback_deerflow_dict(raw_response)
    for key in EXPECTED_RESULT_KEYS:
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            normalized[key] = value
        elif isinstance(value, list) and value:
            normalized[key] = value

    technical_notes = normalized.get("technical_notes")
    if isinstance(technical_notes, str):
        normalized["technical_notes"] = [technical_notes]
    elif not isinstance(technical_notes, list):
        normalized["technical_notes"] = []

    normalized["raw_deerflow_response"] = payload.get("raw_deerflow_response", raw_response)
    return DeerFlowAgentResult(**normalized)


def _mock_agent_result(reason: str, raw_response: dict | str | None = None) -> DeerFlowAgentResult:
    logger.warning("Using DeerFlow fallback result. Reason: %s", reason)
    return DeerFlowAgentResult(
        garment_type="连帽卫衣 Hoodie",
        fit="宽松版型",
        fabric="棉质卫衣面料",
        style="休闲",
        season="秋冬",
        structure_description="包含连帽、抽绳、袋鼠口袋、罗纹袖口与罗纹下摆的基础 Hoodie 结构。",
        technical_notes=[
            "连帽设计，抽绳调节",
            "袋鼠口袋",
            "罗纹袖口与下摆",
            "双针车缝工艺",
            "内部包边处理",
        ],
        front_prompt="fashion technical flat drawing of a hoodie front view, white background, vector line art",
        back_prompt="fashion technical flat drawing of a hoodie back view, white background, vector line art",
        combined_prompt=(
            "fashion technical flat drawing of a hoodie, front and back view together, "
            "white background, vector line art, clean professional technical illustration, "
            "showing hood with drawstring, kangaroo pocket, ribbed cuffs and hem, oversized fit"
        ),
        negative_prompt="human model, mannequin, hanger, photography, complex background, blurry, low quality",
        raw_deerflow_response=raw_response,
    )


async def run_deerflow_agent(task: TaskRecord) -> DeerFlowAgentResult:
    logger.info(
        "DeerFlow settings: enabled=%s base_url=%s assistant_id=%s",
        settings.deerflow_enabled,
        settings.deerflow_base_url,
        settings.deerflow_assistant_id,
    )

    if not settings.deerflow_enabled:
        return _mock_agent_result("DEERFLOW_ENABLED=false")

    file_path = Path(task.file_path)
    if not file_path.exists():
        return _mock_agent_result(f"Upload file missing: {file_path}")

    client = DeerFlowClient(
        base_url=settings.deerflow_base_url,
        assistant_id=settings.deerflow_assistant_id,
        timeout_seconds=settings.deerflow_timeout_seconds,
        internal_auth_token=settings.deerflow_internal_auth_token,
    )

    try:
        thread_id = await client.create_thread_id()
        logger.info("Created DeerFlow thread_id=%s", thread_id)

        thread_response = await client.create_thread(thread_id=thread_id)
        logger.info("Registered DeerFlow thread_id=%s response=%s", thread_id, thread_response)

        upload_response = await client.upload_file_to_thread(
            thread_id=thread_id,
            file_path=file_path,
            content_type=task.content_type,
        )
        logger.info("Uploaded file to DeerFlow thread_id=%s response=%s", thread_id, upload_response)

        prompt = build_fashion_task_prompt(
            generation_type=task.generation_type,
            skill_name=task.skill_name,
            user_prompt=task.user_prompt,
        )
        run_response = await client.run_agent(thread_id=thread_id, prompt=prompt)
        logger.info("DeerFlow run succeeded thread_id=%s", thread_id)

        parsed_payload = extract_json_from_deerflow_response(run_response)
        result = _normalize_agent_result(parsed_payload, run_response)
        logger.info("DeerFlow result normalized thread_id=%s", thread_id)
        return result
    except DeerFlowError as exc:
        logger.warning("DeerFlow call failed; falling back to mock result: %s", exc)
        return _mock_agent_result(str(exc))
    except Exception as exc:
        logger.exception("Unexpected DeerFlow service error; falling back to mock result: %s", exc)
        return _mock_agent_result(str(exc))
