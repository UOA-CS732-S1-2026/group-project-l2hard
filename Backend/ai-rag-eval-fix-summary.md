# AI RAG + Eval Fix Summary

## Core changes
- Reworked query parsing to keep prior context, merge corrections, and build explicit `preferenceProfile`, `strictnessLevel`, and `correctedEntities`.
- Reworked retrieval into staged fallback:
  - `strict_all_constraints`
  - `relax_surface_term_keep_semantic_intent`
  - `relax_cuisine_keep_meal_type`
  - `fallback_semantic_nearest_safe`
- Added safer reranking for:
  - light meal requests
  - Japanese lunch requests
  - cheap drink requests
  - steak fallback requests
  - lemon tea correction / combo requests
- Tightened combo building so drink candidates must look like real drinks.
- Rebuilt response composition so reasons are constraint-aware instead of generic.
- Added reason coverage metadata on recommendations.
- Expanded eval output with `failureTypes`, `evalDebug`, `activeConstraintMode`, and `fallbackMeta`.

## Main files changed
- `Backend/src/services/rag/queryParser.service.js`
- `Backend/src/services/rag/retriever.service.js`
- `Backend/src/services/rag/responseComposer.service.js`
- `Backend/src/services/forkcast-ai.service.js`
- `Backend/eval/judges/scoreRetrievalQuality.js`
- `Backend/eval/judges/scoreReasonQuality.js`
- `Backend/eval/runners/runAiEval.js`
- `Backend/eval/reports/ai-eval-report.latest.json`
- `Backend/eval/reports/ai-eval-report.latest.md`

## Current local result
- Previous overall average: `1.48`
- Updated overall average: `1.79`

## Validation notes
- `node --check` passed for the main edited service files and eval files.
- `node eval/runners/runAiEval.js` completed successfully.
- Vitest integration tests were not runnable in this container because `vitest` is not installed in the project dependencies here, so those tests were not fully executed in-container.
