import logging
from pathlib import Path
import secrets
from uuid import uuid4

import httpx


logger = logging.getLogger(__name__)


class DeerFlowError(Exception):
    pass


class DeerFlowClient:
    def __init__(
        self,
        base_url: str,
        assistant_id: str = "lead_agent",
        timeout_seconds: int = 300,
        internal_auth_token: str | None = None,
    ):
        self.base_url = base_url.rstrip("/")
        self.assistant_id = assistant_id
        self.timeout_seconds = timeout_seconds
        self.internal_auth_token = internal_auth_token.strip() if internal_auth_token else ""
        self.csrf_token = secrets.token_urlsafe(24)

    def _headers(self, include_csrf: bool = False) -> dict[str, str]:
        headers: dict[str, str] = {}
        if self.internal_auth_token:
            headers["X-DeerFlow-Internal-Token"] = self.internal_auth_token
        if include_csrf:
            headers["X-CSRF-Token"] = self.csrf_token
        return headers

    def _cookies(self, include_csrf: bool = False) -> dict[str, str]:
        return {"csrf_token": self.csrf_token} if include_csrf else {}

    async def health_check(self) -> bool:
        timeout = httpx.Timeout(5.0, connect=3.0)
        endpoints = ("/api/models", "/health") if self.internal_auth_token else ("/health",)

        async with httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._headers(),
            trust_env=False,
        ) as client:
            for endpoint in endpoints:
                try:
                    response = await client.get(endpoint)
                except httpx.HTTPError as exc:
                    logger.info("DeerFlow health check failed at %s: %s", endpoint, exc)
                    continue

                if 200 <= response.status_code < 400:
                    return True

        return False

    async def create_thread_id(self) -> str:
        return str(uuid4())

    async def create_thread(self, thread_id: str) -> dict:
        endpoint = "/api/threads"
        timeout = httpx.Timeout(30.0, connect=10.0)
        payload = {
            "thread_id": thread_id,
            "assistant_id": self.assistant_id,
            "metadata": {
                "source": "fashion-tech-agent",
            },
        }

        try:
            async with httpx.AsyncClient(
                base_url=self.base_url,
                timeout=timeout,
                headers=self._headers(include_csrf=True),
                cookies=self._cookies(include_csrf=True),
                trust_env=False,
            ) as client:
                response = await client.post(endpoint, json=payload)
        except httpx.TimeoutException as exc:
            raise DeerFlowError("DeerFlow thread creation timed out") from exc
        except httpx.HTTPError as exc:
            raise DeerFlowError(f"DeerFlow thread creation failed: {exc}") from exc

        return self._read_json_response(response, "DeerFlow thread creation failed")

    async def upload_file_to_thread(
        self,
        thread_id: str,
        file_path: Path,
        content_type: str | None = None,
    ) -> dict:
        if not file_path.exists():
            raise DeerFlowError(f"Upload file does not exist: {file_path}")

        endpoint = f"/api/threads/{thread_id}/uploads"
        timeout = httpx.Timeout(self.timeout_seconds, connect=10.0)

        try:
            async with httpx.AsyncClient(
                base_url=self.base_url,
                timeout=timeout,
                headers=self._headers(include_csrf=True),
                cookies=self._cookies(include_csrf=True),
                trust_env=False,
            ) as client:
                with file_path.open("rb") as file_obj:
                    files = [
                        (
                            "files",
                            (
                                file_path.name,
                                file_obj,
                                content_type or "application/octet-stream",
                            ),
                        )
                    ]
                    response = await client.post(endpoint, files=files)
        except httpx.TimeoutException as exc:
            raise DeerFlowError("DeerFlow upload timed out") from exc
        except httpx.HTTPError as exc:
            raise DeerFlowError(f"DeerFlow upload failed: {exc}") from exc

        return self._read_json_response(response, "DeerFlow upload failed")

    async def run_agent(
        self,
        thread_id: str,
        prompt: str,
    ) -> dict:
        endpoint = f"/api/threads/{thread_id}/runs/wait"
        timeout = httpx.Timeout(self.timeout_seconds, connect=10.0)
        payload = {
            "assistant_id": self.assistant_id,
            "input": {
                "messages": [
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ]
            },
            "config": {
                "recursion_limit": 100,
            },
            "context": {
                "thinking_enabled": True,
                "is_plan_mode": False,
                "subagent_enabled": False,
            },
        }

        try:
            async with httpx.AsyncClient(
                base_url=self.base_url,
                timeout=timeout,
                headers=self._headers(include_csrf=True),
                cookies=self._cookies(include_csrf=True),
                trust_env=False,
            ) as client:
                response = await client.post(endpoint, json=payload)
        except httpx.TimeoutException as exc:
            raise DeerFlowError("DeerFlow run timed out") from exc
        except httpx.HTTPError as exc:
            raise DeerFlowError(f"DeerFlow run failed: {exc}") from exc

        return self._read_json_response(response, "DeerFlow run failed")

    async def analyze_concept(
        self,
        concept_text: str,
        mode: str,
        template_id: str | None = None,
    ) -> dict:
        thread_id = await self.create_thread_id()
        prompt = f"""
你是 AI Layout 的服装作品集排版智能体。
请根据用户的设计概念、排版模式和模板信息，输出结构化 JSON。

要求：
- 必须只返回 JSON，不要返回 Markdown。
- JSON 字段必须包含：
  - analysis_id
  - keywords
  - style_direction
  - mood
  - narrative
  - layout_suggestions
  - font_suggestions

layout_suggestions 每项包含 id、name、description、tags。
font_suggestions 每项包含 id、name、title_font、body_font、title_size、subtitle_size、body_size、tone。

用户设计概念：
{concept_text}

排版模式：
{mode}

模板 ID：
{template_id or "none"}
""".strip()

        try:
            await self.create_thread(thread_id)
        except DeerFlowError:
            # Some DeerFlow deployments create threads lazily when a run starts.
            logger.info("DeerFlow thread pre-create failed; trying run directly")

        return await self.run_agent(thread_id, prompt)

    async def generate_layout(self, payload: dict) -> dict:
        thread_id = await self.create_thread_id()
        prompt = f"""
你是 AI Layout 的服装作品集版式生成智能体。
请根据以下项目配置生成可供前端预览的结构化 JSON。

要求：
- 必须只返回 JSON，不要返回 Markdown。
- JSON 字段必须包含：
  - layout_id
  - project_id
  - title
  - spreads
  - project_info

spreads 每项包含 index、title、preview_url、notes。
如果无法生成真实 preview_url，请返回空字符串。

项目配置：
{payload}
""".strip()

        try:
            await self.create_thread(thread_id)
        except DeerFlowError:
            logger.info("DeerFlow thread pre-create failed; trying run directly")

        return await self.run_agent(thread_id, prompt)

    @staticmethod
    def _read_json_response(response: httpx.Response, error_prefix: str) -> dict:
        if response.is_error:
            raise DeerFlowError(
                f"{error_prefix}: HTTP {response.status_code} {response.text[:500]}"
            )

        try:
            payload = response.json()
        except ValueError as exc:
            raise DeerFlowError(f"{error_prefix}: response was not JSON") from exc

        if not isinstance(payload, dict):
            raise DeerFlowError(f"{error_prefix}: response JSON was not an object")

        return payload
