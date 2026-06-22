#!/usr/bin/env python3
"""Validate Fashion-Tech-Agent analysis or layout JSON without dependencies."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any


STAGES = [
    ("cover", "01-"),
    ("inspiration", "02-"),
    ("concept-moodboard", "03-"),
    ("silhouette-sketch", "04-"),
    ("fabric-experiment", "05-"),
    ("fitting-render", "06-"),
    ("lineup", "07-"),
    ("editorial", "08-"),
]


def require(condition: bool, message: str, errors: list[str]) -> None:
    if not condition:
        errors.append(message)


def is_nonempty_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def validate_references(values: Any, prefix: str, path: str, errors: list[str]) -> None:
    require(isinstance(values, list) and 1 <= len(values) <= 4, f"{path} must contain 1-4 reference IDs", errors)
    if isinstance(values, list):
        for value in values:
            require(is_nonempty_string(value) and value.startswith(prefix), f"{path} contains invalid stage reference: {value!r}", errors)


def validate_analysis(payload: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    require(str(payload.get("analysis_id", "")).startswith("analysis_"), "analysis_id must start with analysis_", errors)
    keywords = payload.get("keywords")
    require(isinstance(keywords, list) and 3 <= len(keywords) <= 6, "keywords must contain 3-6 values", errors)
    for field in ("style_direction", "mood", "narrative"):
        require(is_nonempty_string(payload.get(field)), f"{field} must be a non-empty string", errors)

    for field in ("layout_suggestions", "font_suggestions"):
        values = payload.get(field)
        require(isinstance(values, list) and 2 <= len(values) <= 3, f"{field} must contain 2-3 entries", errors)

    direction = payload.get("creative_direction")
    require(isinstance(direction, dict), "creative_direction must be an object", errors)
    if isinstance(direction, dict):
        for field in ("collection_title", "concept_summary", "audience", "silhouette_family", "image_language", "continuity_key"):
            require(is_nonempty_string(direction.get(field)), f"creative_direction.{field} must be a non-empty string", errors)
        palette = direction.get("palette")
        require(isinstance(palette, list) and len(palette) >= 3, "creative_direction.palette must contain at least 3 values", errors)
        materials = direction.get("materials")
        require(isinstance(materials, list) and len(materials) >= 2, "creative_direction.materials must contain at least 2 values", errors)
        details = direction.get("signature_details")
        require(isinstance(details, list) and len(details) >= 2, "creative_direction.signature_details must contain at least 2 values", errors)

    plans = payload.get("stage_plan")
    require(isinstance(plans, list) and len(plans) == 8, "stage_plan must contain exactly 8 entries", errors)
    if isinstance(plans, list):
        for index, (stage_id, prefix) in enumerate(STAGES):
            if index >= len(plans) or not isinstance(plans[index], dict):
                continue
            plan = plans[index]
            require(plan.get("stage_id") == stage_id, f"stage_plan[{index}].stage_id must be {stage_id}", errors)
            require(is_nonempty_string(plan.get("title")), f"stage_plan[{index}].title must be non-empty", errors)
            require(is_nonempty_string(plan.get("objective")), f"stage_plan[{index}].objective must be non-empty", errors)
            validate_references(plan.get("reference_ids"), prefix, f"stage_plan[{index}].reference_ids", errors)
    return errors


def validate_layout(payload: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    require(str(payload.get("layout_id", "")).startswith("layout_"), "layout_id must start with layout_", errors)
    require(is_nonempty_string(payload.get("project_id")), "project_id must be a non-empty string", errors)
    require(is_nonempty_string(payload.get("title")), "title must be a non-empty string", errors)
    spreads = payload.get("spreads")
    require(isinstance(spreads, list) and len(spreads) == 8, "spreads must contain exactly 8 entries", errors)
    if isinstance(spreads, list):
        for index, (stage_id, prefix) in enumerate(STAGES):
            if index >= len(spreads) or not isinstance(spreads[index], dict):
                continue
            spread = spreads[index]
            path = f"spreads[{index}]"
            require(spread.get("index") == index + 1, f"{path}.index must be {index + 1}", errors)
            require(spread.get("stage_id") == stage_id, f"{path}.stage_id must be {stage_id}", errors)
            for field in ("title", "notes", "prompt", "negative_prompt", "output_type"):
                require(is_nonempty_string(spread.get(field)), f"{path}.{field} must be non-empty", errors)
            require(spread.get("preview_url") == "", f"{path}.preview_url must be empty before materialization", errors)
            validate_references(spread.get("reference_ids"), prefix, f"{path}.reference_ids", errors)
    project_info = payload.get("project_info")
    require(isinstance(project_info, dict), "project_info must be an object", errors)
    if isinstance(project_info, dict):
        for field in ("mode", "style", "fonts", "size", "palette", "continuity_key"):
            require(is_nonempty_string(project_info.get(field)), f"project_info.{field} must be a non-empty string", errors)
    return errors


def main() -> int:
    if len(sys.argv) != 3 or sys.argv[1] not in {"analysis", "layout"}:
        print("usage: validate_workflow.py <analysis|layout> <json-file>", file=sys.stderr)
        return 2
    try:
        payload = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"invalid JSON input: {exc}", file=sys.stderr)
        return 2
    if not isinstance(payload, dict):
        print("root value must be a JSON object", file=sys.stderr)
        return 1
    errors = validate_analysis(payload) if sys.argv[1] == "analysis" else validate_layout(payload)
    if errors:
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    print(f"valid {sys.argv[1]} workflow JSON")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
