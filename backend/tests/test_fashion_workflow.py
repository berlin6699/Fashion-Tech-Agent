import asyncio
import json
import tempfile
import unittest
from unittest.mock import AsyncMock
import zipfile
from pathlib import Path

from app.core.config import settings
from app.models.schemas import AnalyzeProjectRequest, CreateProjectRequest, GenerateLayoutRequest, LayoutModeId
from app.services.ai_layout_service import (
    WORKFLOW_STAGES,
    analyze_project,
    build_mock_layout,
    create_project,
    extract_json_payload,
    generate_layout,
)
from app.services.deerflow_client import DeerFlowClient


class FashionWorkflowTests(unittest.TestCase):
    def test_extract_json_from_rich_deerflow_content(self) -> None:
        expected = {"analysis_id": "analysis_test", "keywords": ["a", "b", "c"]}
        payload = {
            "messages": [
                {
                    "content": [
                        {"type": "text", "text": f"```json\n{json.dumps(expected)}\n```"}
                    ]
                }
            ]
        }
        self.assertEqual(extract_json_payload(payload), expected)

    def test_mock_layout_has_canonical_eight_stages(self) -> None:
        project = create_project(
            CreateProjectRequest(
                name="Test Collection",
                subtitle="Test",
                mode=LayoutModeId.experimental,
            )
        )
        layout = build_mock_layout(
            project.id,
            GenerateLayoutRequest(
                analysis_id="analysis_missing",
                layout_style_id="style_experimental_grid",
                font_scheme_id="didone_editorial",
            ),
        )
        self.assertEqual(
            [spread.stage_id for spread in layout.spreads],
            [stage["stage_id"] for stage in WORKFLOW_STAGES],
        )
        self.assertTrue(all(spread.prompt and spread.negative_prompt for spread in layout.spreads))

    def test_skill_archive_contains_self_contained_skill(self) -> None:
        archive_path = DeerFlowClient._build_skill_archive(settings.fashion_workflow_skill_dir)
        try:
            with zipfile.ZipFile(archive_path) as archive:
                names = set(archive.namelist())
            root = settings.fashion_workflow_skill_name
            self.assertIn(f"{root}/SKILL.md", names)
            self.assertIn(f"{root}/references/output-contract.md", names)
            self.assertTrue(any(name.startswith(f"{root}/assets/references/08-editorial/") for name in names))
        finally:
            archive_path.unlink(missing_ok=True)


class FashionWorkflowAsyncTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_skill_is_installed_and_enabled(self) -> None:
        client = DeerFlowClient("http://deerflow.test")
        client.get_skill = AsyncMock(
            side_effect=[
                None,
                {
                    "name": settings.fashion_workflow_skill_name,
                    "category": "custom",
                    "enabled": False,
                },
            ]
        )
        client._install_skill = AsyncMock(
            return_value={"success": True, "skill_name": settings.fashion_workflow_skill_name}
        )
        client._enable_skill = AsyncMock(
            return_value={
                "name": settings.fashion_workflow_skill_name,
                "category": "custom",
                "enabled": True,
            }
        )

        result = await client.ensure_custom_skill(settings.fashion_workflow_skill_dir)

        self.assertTrue(result["installed"])
        self.assertTrue(result["enabled"])
        client._install_skill.assert_awaited_once_with(settings.fashion_workflow_skill_dir.resolve())
        client._enable_skill.assert_awaited_once_with(settings.fashion_workflow_skill_name)

    async def test_end_to_end_fallback_materializes_eight_previews(self) -> None:
        original_deerflow = settings.deerflow_enabled
        original_generation = settings.image_generation_enabled
        with tempfile.TemporaryDirectory() as generated_dir:
            original_generated_dir = settings.generated_dir
            settings.deerflow_enabled = False
            settings.image_generation_enabled = False
            settings.generated_dir = Path(generated_dir)
            try:
                project = create_project(
                    CreateProjectRequest(
                        name="Tidal Memory",
                        subtitle="Test",
                        mode=LayoutModeId.experimental,
                    )
                )
                analysis = await analyze_project(
                    project.id,
                    AnalyzeProjectRequest(
                        concept_text="Eroded urban memory, transparent layers and rigid structures",
                        mode=LayoutModeId.experimental,
                    ),
                )
                layout = await generate_layout(
                    project.id,
                    GenerateLayoutRequest(
                        analysis_id=analysis.analysis_id,
                        layout_style_id=analysis.layout_suggestions[0].id,
                        font_scheme_id=analysis.font_suggestions[0].id,
                    ),
                )
                self.assertEqual(len(analysis.stage_plan), 8)
                self.assertEqual(len(layout.spreads), 8)
                self.assertTrue(all(spread.preview_url.startswith("/generated/") for spread in layout.spreads))
                self.assertEqual(len(list(Path(generated_dir).glob("*.svg"))), 8)
            finally:
                settings.deerflow_enabled = original_deerflow
                settings.image_generation_enabled = original_generation
                settings.generated_dir = original_generated_dir


if __name__ == "__main__":
    unittest.main()
