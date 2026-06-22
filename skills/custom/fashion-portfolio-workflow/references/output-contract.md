# Backend Output Contract

## Contents

- General rules
- Concept analysis response
- Layout generation response
- Stage prompt requirements
- Field invariants

## General rules

- Return one JSON object only.
- Use UTF-8 strings and valid JSON double quotes.
- Do not add Markdown fences, comments, trailing commas, or prose outside JSON.
- Generate IDs with the prefixes shown below. Do not reuse example IDs verbatim when a new result is requested.
- Keep `preview_url` empty. The Fashion-Tech-Agent backend generates and stores preview assets.
- Keep user-facing titles and notes in the caller's language. Keep image prompts and negative prompts in English.

## Concept analysis response

Return this shape for `concept_analysis`:

```json
{
  "analysis_id": "analysis_<unique-id>",
  "keywords": ["keyword 1", "keyword 2", "keyword 3"],
  "style_direction": "Concise visual direction",
  "mood": "Concise emotional register",
  "narrative": "A short explanation of how the concept becomes a collection and portfolio sequence.",
  "layout_suggestions": [
    {
      "id": "style_<slug>",
      "name": "Layout direction name",
      "description": "Why this layout direction serves the concept.",
      "tags": ["tag 1", "tag 2", "tag 3"]
    }
  ],
  "font_suggestions": [
    {
      "id": "font_<slug>",
      "name": "Font pairing name",
      "title_font": "Title font",
      "body_font": "Body font",
      "title_size": "48pt",
      "subtitle_size": "26pt",
      "body_size": "10pt",
      "tone": "Why it fits"
    }
  ],
  "creative_direction": {
    "collection_title": "Working collection title",
    "concept_summary": "One-sentence collection thesis",
    "audience": "Intended viewer or market context",
    "palette": ["dominant color", "support color", "accent color"],
    "materials": ["material family 1", "material family 2"],
    "silhouette_family": "Proportion and volume rule",
    "signature_details": ["detail 1", "detail 2"],
    "image_language": "Casting, setting, light, camera, and post-production direction",
    "continuity_key": "Compact phrase summarizing the non-negotiable visual DNA"
  },
  "stage_plan": [
    {
      "stage_id": "cover",
      "title": "封面 / Cover",
      "objective": "What this stage must communicate",
      "reference_ids": ["01-01", "01-04"]
    }
  ]
}
```

Requirements:

- Provide two or three layout suggestions.
- Provide two or three font suggestions using fonts that can reasonably be substituted in common design software.
- Provide all eight `stage_plan` entries in canonical order.
- Use one to four stage-appropriate reference IDs per entry. Prefer two or more when available.

## Layout generation response

Return this shape for `layout_generation`:

```json
{
  "layout_id": "layout_<unique-id>",
  "project_id": "<project-id-from-request>",
  "title": "Collection title",
  "spreads": [
    {
      "index": 1,
      "stage_id": "cover",
      "title": "封面 / Cover",
      "preview_url": "",
      "notes": "A concise explanation of the page decision.",
      "prompt": "English image-generation prompt for one landscape fashion portfolio spread.",
      "negative_prompt": "English comma-separated exclusions.",
      "reference_ids": ["01-01", "01-04"],
      "output_type": "portfolio_spread"
    }
  ],
  "project_info": {
    "mode": "moodboard",
    "style": "Selected layout style",
    "fonts": "Selected title font / body font",
    "size": "A4 landscape",
    "palette": "dominant / support / accent",
    "continuity_key": "Non-negotiable visual DNA"
  }
}
```

Emit exactly eight spread objects with this order and mapping:

| index | stage_id | default bilingual title | reference prefix |
| ---: | --- | --- | --- |
| 1 | `cover` | `封面 / Cover` | `01-` |
| 2 | `inspiration` | `灵感研究 / Inspiration` | `02-` |
| 3 | `concept-moodboard` | `概念情绪板 / Concept Moodboard` | `03-` |
| 4 | `silhouette-sketch` | `廓形与草图实验 / Silhouette & Sketch` | `04-` |
| 5 | `fabric-experiment` | `面料实验 / Fabric Experiment` | `05-` |
| 6 | `fitting-render` | `试衣与效果图 / Fitting & Render` | `06-` |
| 7 | `lineup` | `系列款式图 / Collection Lineup` | `07-` |
| 8 | `editorial` | `时装大片 / Editorial` | `08-` |

## Stage prompt requirements

Write each `prompt` as one cohesive production brief. Include:

1. `landscape fashion portfolio spread` or an equivalent explicit output format.
2. The stage-specific evidence and subject matter.
3. Composition, hierarchy, density, and negative-space direction.
4. Rendering or photographic medium.
5. Palette and material behavior from `creative_direction`.
6. The same silhouette family and signature construction details where garments appear.
7. Lighting and camera language where photographic content appears.
8. A request for short labels or reserved text zones instead of long generated paragraphs.
9. Professional fashion-school or editorial presentation quality.

Use `negative_prompt` to block common failures and stage-specific drift. Include relevant exclusions such as:

`low quality, illegible long text, random typography, duplicated garments, inconsistent collection identity, distorted anatomy, extra limbs, impossible seams, generic stock moodboard, copied reference artwork, watermark, logo`

Do not ban models or photography in the editorial stage. Do ban them when a technical flat or material board must remain diagrammatic.

## Field invariants

- `analysis_id` starts with `analysis_`.
- `layout_id` starts with `layout_`.
- `project_id` exactly matches the request.
- `keywords` contains three to six distinct values.
- `creative_direction.palette` contains at least three values.
- `creative_direction.signature_details` contains at least two values.
- `stage_plan` and `spreads` contain exactly eight canonical stages.
- Each `reference_ids` entry uses the prefix assigned to that stage.
- Each spread has a non-empty `prompt`, `negative_prompt`, and `notes`.
- Each `preview_url` is an empty string before backend image materialization.
- Every `project_info` value is a string for backend compatibility.
