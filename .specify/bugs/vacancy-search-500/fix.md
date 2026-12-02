# Bug Fix: HTTP 500 Internal Server Error When Searching Vacancies

- **Slug**: vacancy-search-500
- **Fixed**: 2026-12-01T21:44:00-06:00
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Replaced Vite's opaque empty HTTP `500` proxy failure on `ECONNREFUSED` with a structured HTTP `503` JSON diagnostic response (`BackendUnavailable`) when `http://localhost:8000` is unreachable, and wired end-to-end stream error propagation through `sse.ts`, `useJobStream.ts`, `PortalStatusBar.tsx`, and `App.tsx` so search failures render an actionable inline alert with a retry button instead of failing silently. Also replaced `.scalar_one_or_none()` with `.scalars().first()` + `.limit(1)` in `backend/src/mishoojobs/api/sse.py` so duplicate `scam_assessments` rows do not abort batch persistence.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `frontend/vite.config.ts` | modified | Added shared `configureBackendProxy` `error` handler returning HTTP `503` JSON (`BackendUnavailable`) when `localhost:8000` is unreachable (`!res.headersSent` guarded) |
| `frontend/src/services/sse.ts` | modified | Parsed JSON `message`/`detail` from non-OK stream responses with safe fallback to `Error en el servidor: HTTP ${status}` |
| `frontend/src/hooks/useJobStream.ts` | modified | Updated `onError` to mark pending `"searching"` portals as `"error"` while preserving already `"completed"` portals |
| `frontend/src/components/PortalStatusBar.tsx` | modified | Added distinct `"error"` pill (`{label}: Error`) instead of falling through to `"Inactivo"` |
| `frontend/src/App.tsx` | modified | Destructured `error: streamError` from `useJobStream()`, rendered inline `[data-testid="search-stream-error"]` alert with `"Reintentar"` button, and suppressed misleading empty-search prompt during stream failure |
| `backend/src/mishoojobs/api/sse.py` | modified | Replaced `.scalar_one_or_none()` with `.limit(1)` + `.scalars().first()` in `persist_vacancies_safe` |
| `frontend/tests/App.test.tsx` | added test | Added test verifying inline stream error banner + retry action when `useJobStream().error` is non-null |
| `frontend/tests/hooks/useJobStream.test.ts` | added test | Added test verifying `onError` clears `isSearching`, sets `error`, and transitions pending portals to `"error"` |
| `frontend/tests/services/sse.test.ts` | added | Added unit tests verifying JSON error extraction (`503`) and empty-body fallback (`500`) in `startJobStream` |

## Diff Highlights

```tsx
// frontend/src/App.tsx
{streamError && !isSearching && (
  <div
    role="alert"
    data-testid="search-stream-error"
    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3.5 text-rose-900 shadow-xs"
  >
    ...
    <button
      type="button"
      data-testid="retry-search-btn"
      onClick={() => handleSearch(currentQuery)}
      ...
    >
      <RotateCw className="w-3.5 h-3.5" />
      <span>Reintentar</span>
    </button>
  </div>
)}
```

## Tests Added or Updated

- `frontend/tests/App.test.tsx::App Stream Error Handling & Retry Tests > renders inline stream error banner with retry button instead of empty search prompt when stream fails` — pins down visible `role="alert"` error rendering and `"Reintentar"` click calling `search()`.
- `frontend/tests/hooks/useJobStream.test.ts::useJobStream hook > clears isSearching, stores error, and marks pending portals as error on stream failure` — pins down `isSearching === false`, `error` state population, and pending-only `"error"` portal status transition.
- `frontend/tests/services/sse.test.ts::startJobStream > extracts JSON message from 503 proxy error response` — pins down structured JSON proxy/backend error extraction.
- `frontend/tests/services/sse.test.ts::startJobStream > falls back to HTTP status error when response body is empty or non-JSON` — pins down graceful fallback when an upstream proxy emits an empty `500`.

## Local Verification

- Commands run:
  - `cd frontend && npm test -- --run` → `30` test files passed, `212` tests passed.
  - `cd frontend && npm run build` → `tsc && vite build` succeeded cleanly (`dist/` built in `1.91s`).
  - `.venv/bin/pytest backend/tests/ -v -k "stream or jobs"` → `2 passed` (`66 deselected`).
- Manual checks: None on live Vite server restart yet (`/speckit-bug-test` can verify live proxy `503` vs running Uvicorn `200`).

## Deviations from Assessment

- Expanded scope beyond the initial file list in `assessment.md` to include `frontend/src/services/sse.ts`, `frontend/src/components/PortalStatusBar.tsx`, and `frontend/tests/services/sse.test.ts` so the `503` JSON diagnostic message from the Vite proxy is parsed into the UI error alert and `"error"` portal statuses render distinctly from `"Inactivo"`.

## Follow-ups

- Start the FastAPI backend (`source .venv/bin/activate && uvicorn mishoojobs.api.main:app --reload --port 8000`) and restart Vite (`npm run dev` in `frontend/`) so live vacancy searches reach `http://localhost:8000` (and Vite picks up the updated `vite.config.ts` proxy error handler).
- Run `/speckit-bug-test slug=vacancy-search-500` to validate the fix.
