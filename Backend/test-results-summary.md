# AI + RAG integration test summary

## What was added
- Vitest real-integration config
- 6 integration test files covering phases 3 to 8
- Fixture dataset built from the existing `original_data/menu.json` and `original_data/restaurant.json`
- Test helpers for dataset seeding, RAG reset, and environment setup
- Fallback-friendly provider injection in `forkcast-ai.service.js`
- Configurable RAG persistence path for test runs

## What was tested
- Query understanding
- Retrieval quality
- Conversation behavior
- Data accuracy
- End-to-end response generation path
- Provider resilience and fallback behavior

## Runtime notes from this environment
- Atlas MongoDB DNS resolution was not reachable from this container, so the test helper automatically fell back to the generated fixture dataset in memory.
- DeepSeek DNS resolution was also not reachable from this container during the run, so the response path exercised the production fallback logic.
- The code is still set up to use real MongoDB and real DeepSeek whenever the environment can reach them.

## Main code fixes made during the run
- Added provider override support so resilience tests can force no-key and failure-path cases cleanly.
- Added configurable RAG data directory and reset helper for isolated test runs.
- Fixed combo detection and combo clarification behavior in the query parser.
- Fixed correction handling so `not bubble tea, lemon tea` replaces the drink preference instead of keeping both.
- Added explicit fallback term detection for `steak` so relaxed retrieval can trigger correctly.
- Relaxed retrieval scoring now switches scoring mode together with relaxed constraints.
- Improved combo candidate generation for food + drink requests.
- Improved fallback reranking for steak-like requests so beef-based alternatives surface ahead of unrelated results.

## Command used
```bash
npm run test:ai:real
```
