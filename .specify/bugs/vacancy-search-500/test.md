# Bug Verification: HTTP 500 Internal Server Error When Searching Vacancies

- **Slug**: vacancy-search-500
- **Tested**: 2026-12-01T21:44:45-06:00
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The original `HTTP 500 Internal Server Error` on `http://localhost:5173/api/v1/jobs/stream` no longer reproduces: the live Vite dev server now returns `HTTP 503 Service Unavailable` with a structured JSON `BackendUnavailable` diagnostic payload when port `8000` is unreachable, and all frontend, type-check/build, and backend test suites pass with zero regressions.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `curl -i -sS -m 3 "http://localhost:5173/api/v1/jobs/stream?query=python"` | pass | Live Vite dev server auto-reloaded `vite.config.ts` and returned `HTTP/1.1 503 Service Unavailable` with JSON `BackendUnavailable` message instead of empty `500` |
| New / updated tests | `cd frontend && npm test -- --run` | pass | Includes new error tests in `App.test.tsx`, `useJobStream.test.ts`, and `sse.test.ts` (`30` files, `212` tests passed) |
| Regression suite (backend) | `.venv/bin/pytest backend/tests/unit/ backend/tests/test_cv_service.py backend/tests/integration/test_sse_stream.py -v` | pass | `61 passed` (unit, CV service, and SSE stream integration tests) |
| Lint / type-check | `cd frontend && npm run build` | pass | `tsc && vite build` completed with 0 errors (`dist/` built in `2.40s`) |

## Output Excerpts

```text
HTTP/1.1 503 Service Unavailable
Vary: Origin
Content-Type: application/json

{"error":"BackendUnavailable","message":"El servidor backend no está disponible en http://localhost:8000. Inicia Uvicorn e intenta de nuevo."}
```

```text
 Test Files  30 passed (30)
      Tests  212 passed (212)
   Start at  21:44:27
   Duration  4.64s
```

```text
✓ 2255 modules transformed.
✓ built in 2.40s
```

```text
======================== 61 passed, 1 warning in 6.87s =========================
```

## Residual Risks

- **Operational dependency**: The FastAPI/Uvicorn backend (`uvicorn mishoojobs.api.main:app --reload --port 8000`) is still not running in the current environment; until it is started, live searches will display the new `503` diagnostic alert and `"Reintentar"` button rather than returning vacancy cards.
- **Browser end-to-end visual check**: The inline error banner and `"Reintentar"` flow were verified via Vitest + React Testing Library (`App.test.tsx`), not manually clicked in a live desktop browser window.

## Recommendation

Close the bug — the opaque silent `500` symptom is eliminated and verified against the live Vite dev proxy, and all frontend/backend checks pass. Start Uvicorn (`source .venv/bin/activate && uvicorn mishoojobs.api.main:app --reload --port 8000`) when running live searches locally.
