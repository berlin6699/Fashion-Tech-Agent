import json
import logging
from pathlib import Path
import secrets
import tempfile
from uuid import uuid4
import zipfile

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

    async def get_skill(self, skill_name: str) -> dict | None:
        endpoint = f"/api/skills/{skill_name}"
        timeout = httpx.Timeout(10.0, connect=5.0)
        async with httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._headers(),
            trust_env=False,
        ) as client:
            response = await client.get(endpoint)
        if response.status_code == 404:
            return None
        return self._read_json_response(response, "DeerFlow skill lookup failed")

    async def _enable_skill(self, skill_name: str) -> dict:
        endpoint = f"/api/skills/{skill_name}"
        timeout = httpx.Timeout(15.0, connect=5.0)
        async with httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._headers(include_csrf=True),
            cookies=self._cookies(include_csrf=True),
            trust_env=False,
        ) as client:
            response = await client.put(endpoint, json={"enabled": True})
        return self._read_json_response(response, "DeerFlow skill enable failed")

    async def _update_custom_skill_markdown(self, skill_name: str, content: str) -> None:
        endpoint = f"/api/skills/custom/{skill_name}"
        timeout = httpx.Timeout(30.0, connect=5.0)
        async with httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._headers(include_csrf=True),
            cookies=self._cookies(include_csrf=True),
            trust_env=False,
        ) as client:
            current = await client.get(endpoint)
            if current.status_code == 404:
                return
            current_payload = self._read_json_response(current, "DeerFlow custom skill lookup failed")
            if current_payload.get("content") == content:
                return
            response = await client.put(endpoint, json={"content": content})
        self._read_json_response(response, "DeerFlow custom skill update failed")

    @staticmethod
    def _build_skill_archive(skill_dir: Path) -> Path:
        if not (skill_dir / "SKILL.md").exists():
            raise DeerFlowError(f"Skill is missing SKILL.md: {skill_dir}")

        archive_file = tempfile.NamedTemporaryFile(
            prefix=f"{skill_dir.name}-",
            suffix=".skill",
            delete=False,
        )
        archive_path = Path(archive_file.name)
        archive_file.close()

        ignored_parts = {"__pycache__", ".DS_Store"}
        with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for path in sorted(skill_dir.rglob("*")):
                if not path.is_file() or any(part in ignored_parts for part in path.parts):
                    continue
                if path.suffix == ".pyc":
                    continue
                relative_path = path.relative_to(skill_dir)
                archive.write(path, arcname=str(Path(skill_dir.name) / relative_path))
        return archive_path

    async def _install_skill(self, skill_dir: Path) -> dict:
        archive_path = self._build_skill_archive(skill_dir)
        try:
            thread_id = await self.create_thread_id()
            await self.create_thread(thread_id)
            upload = await self.upload_file_to_thread(
                thread_id=thread_id,
                file_path=archive_path,
                content_type="application/zip",
            )
            files = upload.get("files")
            if not isinstance(files, list) or not files or not isinstance(files[0], dict):
                raise DeerFlowError("DeerFlow skill upload did not return a file path")
            virtual_path = files[0].get("virtual_path")
            if not isinstance(virtual_path, str) or not virtual_path:
                raise DeerFlowError("DeerFlow skill upload virtual path is missing")

            endpoint = "/api/skills/install"
            timeout = httpx.Timeout(self.timeout_seconds, connect=10.0)
            async with httpx.AsyncClient(
                base_url=self.base_url,
                timeout=timeout,
                headers=self._headers(include_csrf=True),
                cookies=self._cookies(include_csrf=True),
                trust_env=False,
            ) as client:
                response = await client.post(
                    endpoint,
                    json={"thread_id": thread_id, "path": virtual_path},
                )
            if response.status_code == 409:
                return {"success": True, "skill_name": skill_dir.name, "message": "already installed"}
            return self._read_json_response(response, "DeerFlow skill installation failed")
        finally:
            archive_path.unlink(missing_ok=True)

    async def ensure_custom_skill(self, skill_dir: Path) -> dict:
        skill_dir = skill_dir.resolve()
        skill_name = skill_dir.name
        skill = await self.get_skill(skill_name)
        installed = False
        if skill is None:
            await self._install_skill(skill_dir)
            installed = True
            skill = await self.get_skill(skill_name)
            if skill is None:
                raise DeerFlowError(f"DeerFlow did not discover installed skill: {skill_name}")
        elif skill.get("category") == "custom":
            content = (skill_dir / "SKILL.md").read_text(encoding="utf-8")
            await self._update_custom_skill_markdown(skill_name, content)

        enabled = bool(skill.get("enabled"))
        if not enabled:
            skill = await self._enable_skill(skill_name)
            enabled = bool(skill.get("enabled"))

        return {
            "name": skill_name,
            "installed": installed,
            "enabled": enabled,
        }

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
必须使用已安装的 fashion-portfolio-workflow skill。
Operation: concept_analysis
请根据用户的设计概念、排版模式和模板信息，按照该 skill 的 concept_analysis contract 输出结构化 JSON。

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
        payload_json = json.dumps(payload, ensure_ascii=False, indent=2)
        prompt = f"""
你是 AI Layout 的服装作品集版式生成智能体。
必须使用已安装的 fashion-portfolio-workflow skill。
Operation: layout_generation
请根据以下项目配置生成可供前端预览的八阶段结构化 JSON。

要求：
- 必须只返回 JSON，不要返回 Markdown。
- JSON 字段必须包含：
  - layout_id
  - project_id
  - title
  - spreads
  - project_info

spreads 必须严格包含 skill 定义的八个阶段。
spreads 每项包含 index、stage_id、title、preview_url、notes、prompt、negative_prompt、reference_ids、output_type。
preview_url 必须返回空字符串，由后端图像服务填充。

项目配置：
{payload_json}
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
