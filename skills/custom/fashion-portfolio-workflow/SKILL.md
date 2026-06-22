---
name: fashion-portfolio-workflow
description: Turn a fashion collection concept, garment image, or design brief into a coherent eight-stage portfolio workflow covering cover, inspiration, concept moodboard, silhouette and sketch development, fabric experiments, fitting and render development, final lineup, and editorial campaign imagery. Use for fashion portfolio planning, AI Layout analysis, image-generation prompt systems, collection development, graduate portfolios, lookbooks, or DeerFlow requests that require structured concept analysis and eight-stage layout JSON.
---

# Fashion Portfolio Workflow

Build one traceable design story across eight portfolio stages. Treat the bundled images as visual grammar references, not designs to copy.

## Select the operation

Read [references/output-contract.md](references/output-contract.md) before responding.

- For `concept_analysis`, analyze the brief and return the analysis JSON contract.
- For `layout_generation`, return the layout JSON contract with exactly eight ordered spreads.
- For a general end-to-end request, perform concept analysis first, then use it internally to produce the eight-stage layout result requested by the caller.
- If the caller supplies its own JSON schema, preserve that schema while applying this workflow's continuity and stage rules.

Return strict JSON when the request says the response is machine-consumed. Do not wrap JSON in Markdown or add commentary.

## Establish the continuity ledger

Derive these anchors before writing any stage prompt:

1. Collection thesis and emotional tension
2. Three to six concept keywords
3. Silhouette family and proportion rules
4. Material family and surface treatments
5. Color palette with one dominant, one support, and one accent relationship
6. Signature construction details
7. Graphic and typographic language
8. Casting, setting, lighting, and camera language for final imagery

Express the ledger as `creative_direction` during analysis and preserve it across every layout spread. Change the presentation task between stages; do not silently redesign the collection.

## Use references progressively

Read [references/visual-reference-index.md](references/visual-reference-index.md) to select reference IDs. Inspect only the assets for the current stage under `assets/references/` unless cross-stage comparison is necessary.

- Use references for hierarchy, density, sequencing, page rhythm, and evidence types.
- Do not reproduce a reference garment, photograph, artwork, title, or distinctive composition.
- Select one to four reference IDs per stage. Prefer two or more when the library contains complementary examples.
- Keep a reference ID only when the prompt visibly uses the intended lesson.

## Build the eight stages

Always emit these stage IDs in this order:

1. `cover` — establish title, tension, hero motif, and visual identity.
2. `inspiration` — show primary research, source imagery, and annotated connections.
3. `concept-moodboard` — synthesize palette, atmosphere, material cues, and narrative.
4. `silhouette-sketch` — show iteration, proportion experiments, sketch families, and selection logic.
5. `fabric-experiment` — show swatches, macro surfaces, manipulations, tests, and material conclusions.
6. `fitting-render` — connect toile or fitting evidence, construction diagrams, flats, and resolved render views.
7. `lineup` — present a coherent collection at consistent scale with readable look-to-look progression.
8. `editorial` — conclude with campaign-level art direction that embodies the original thesis.

Each stage prompt must specify subject, composition, medium, palette, lighting, detail priority, continuity anchors, and exclusions. Write image prompts in English for model compatibility. Write human-facing `notes` in the language used by the caller.

## Apply quality gates

Reject or revise a result when any condition fails:

- A stage is missing, duplicated, or out of order.
- The palette, silhouette family, materials, or signature details drift without explanation.
- A process stage looks like a final campaign image, or the editorial stage looks like a process board.
- The lineup contains inconsistent garment identities, scales, or model proportions.
- Prompts ask image models to render long readable paragraphs; reserve text zones and keep generated labels short.
- References are listed but their compositional lesson is absent.
- A prompt copies a reference's named project or recognizable garment.
- `preview_url` contains invented URLs. Leave it empty for the backend to materialize.

When producing a JSON file inside the sandbox, validate it with:

```bash
python /mnt/skills/custom/fashion-portfolio-workflow/scripts/validate_workflow.py layout result.json
```

Use `analysis` instead of `layout` for the analysis contract.
