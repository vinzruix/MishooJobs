# Bug Assessment: HTTP 500 Internal Server Error When Searching Vacancies

- **Slug**: vacancy-search-500
- **Created**: 2026-12-01T21:41:30-06:00
- **Source**: pasted text
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

> Failed to load resource: the server responded with a status of 500 (Internal Server Error).
> This happens when i try to search vacancies

## Symptom

When the user submits a vacancy search from the frontend (`http://localhost:5173`), the browser request to `/api/v1/jobs/stream?...` fails with `HTTP 500 (Internal Server Error)` in the browser console (`Failed to load resource: the server responded with a status of 500 (Internal Server Error)`). Simultaneously, the MishooJobs UI displays no error message—all portal pills drop back to `Inactivo` and the main area returns to the initial empty-search prompt, giving the user no indication that the API call failed or that the backend server is unreachable.

## Reproduction

1. Run the Vite frontend dev server (`npm run dev` in `frontend/`, listening on `localhost:5173`) and PostgreSQL (`localhost:5432`), without running the FastAPI/Uvicorn backend on `localhost:8000` (verified in the active workspace via `lsof -i :8000 -i :5173 -i :5432` and `ps aux`).
2. Open the app at `http://localhost:5173` and search for a role (e.g., `Python Junior` or `python`), or issue `GET http://localhost:5173/api/v1/jobs/stream?query=python`.
3. Observed: Vite's `/api` proxy attempts to connect to `http://localhost:8000`, encounters `ECONNREFUSED`, and responds with `HTTP/1.1 500 Internal Server Error` (`Content-Type: text/plain`, empty body). `App.tsx` ignores `useJobStream().error` and renders no error banner or toast.
4. Expected: Either the backend is running on port `8000` and `/api/v1/jobs/stream` returns `200 OK` (`text/event-stream`), or—when the backend is unreachable / returns a 5xx—the proxy returns a clear `502`/`503` diagnostic payload and the frontend surfaces a visible, actionable error state to the user.

## Suspected Code Paths

- `frontend/vite.config.ts:8-17` — Configures Vite dev proxy `/api` -> `http://localhost:8000` with no custom proxy `error` handler; when Uvicorn is not running on port `8000`, `http-proxy` emits an opaque `500 Internal Server Error` (`Content-Type: text/plain`, empty body).
- `frontend/src/services/sse.ts:35-41,89-93` — Calls `fetch("/api/v1/jobs/stream?...")` and throws `Error("Error en el servidor: HTTP 500")` via `callbacks.onError` when `!response.ok`.
- `frontend/src/hooks/useJobStream.ts:15,131-134,148-157` — Captures `err.message` into `error` state and sets `isSearching(false)`, while leaving `portalStatuses` in `"searching"` (which `PortalStatusBar` then renders as `"Inactivo"` once `isSearching` becomes `false`).
- `frontend/src/App.tsx:115-121,576-586` — Destructures `isSearching`, `portalStatuses`, `vacancies`, `summary`, and `search` from `useJobStream()`, **omitting `error`**. No error alert, retry action, or toast is rendered when `error` is non-null.
- `backend/src/mishoojobs/api/routes/jobs.py:9-33` & `backend/src/mishoojobs/api/sse.py:144-284` — Verified healthy when the app runs directly (`TestClient(app)` returns `200` on `/api/v1/health` and `/api/v1/jobs/stream?query=python`; `job_search_stream_generator` yields all 11 SSE events cleanly; offline SSE tests pass `2/2`).
- `backend/src/mishoojobs/api/sse.py:110-113` — Secondary non-500 observation: `persist_vacancies_safe` runs `existing_scam.scalar_one_or_none()`, which raised `Multiple rows were found when one or none was required` during live testing (caught by `except Exception` on line 141 so it does not return HTTP 500, though it aborts persisting the rest of the batch).

## Root Cause Hypothesis

The immediate `500 (Internal Server Error)` is caused by the FastAPI/Uvicorn backend (`localhost:8000`) not running while the Vite frontend dev server (`localhost:5173`) is running: Vite's `/api` proxy (`frontend/vite.config.ts:9-12`) turns `ECONNREFUSED` against `http://localhost:8000` into an opaque `HTTP 500 Internal Server Error` (`text/plain`). Direct execution of `mishoojobs.api.main:app` via `TestClient` and `job_search_stream_generator` succeeded with `200 OK` and streamed live vacancies normally, ruling out a crash in `/api/v1/jobs/stream` itself. The bug is compounded in the frontend by `frontend/src/App.tsx:115-121` ignoring the `error` string returned by `useJobStream`, causing any 500/502/503 stream failure to fail silently in the UI. Confidence: **high**.

## Proposed Remediation

**Preferred**:
1. **Run the backend service & improve dev diagnostics in Vite proxy**: Ensure `uvicorn mishoojobs.api.main:app --reload --port 8000` is running alongside `npm run dev` (and optionally add a root convenience script or Vite `proxy.configure` `error` handler in `frontend/vite.config.ts` that returns HTTP `503 Service Unavailable` with a JSON diagnostic message when `localhost:8000` is unreachable, rather than an empty `500`).
2. **Surface `useJobStream().error` in the UI (`frontend/src/App.tsx` / `useJobStream.ts`)**: Destructure `error` from `useJobStream()` in `App.tsx`, render a clear, high-contrast Mexican Spanish error banner (e.g., `"No se pudo conectar con el servidor de búsqueda (HTTP 500/503). Verifica que el backend esté activo en el puerto 8000 e intenta de nuevo."`) with a retry button above or inside the search results area, and update `useJobStream.ts` `onError` to mark non-completed portals as `"error"` (or expose stream error state to `PortalStatusBar`) instead of leaving them `"Inactivo"`.
3. **(Optional cleanup if touching backend)**: Replace `.scalar_one_or_none()` with `.scalars().first()` (or `.limit(1)`) in `backend/src/mishoojobs/api/sse.py:110-113` so duplicate `scam_assessments` rows do not abort `persist_vacancies_safe`.

**Alternatives**:
- *Show only a `sonner` toast on `useJobStream` error*: Lighter UI change in `App.tsx`, but a transient toast disappears and leaves the blank search prompt behind; an inline error state with retry in the search results pane is clearer and more resilient.

**Files likely to change**:
- `frontend/src/App.tsx`
- `frontend/src/hooks/useJobStream.ts`
- `frontend/vite.config.ts`
- `frontend/tests/App.test.tsx`
- `frontend/tests/hooks/useJobStream.test.ts`
- (Optional) `backend/src/mishoojobs/api/sse.py`

**Tests to add or update**:
- Update `frontend/tests/App.test.tsx` (which currently mocks `useJobStream`) to verify that when `useJobStream` returns a non-null `error`, `App` renders a visible error banner/alert instead of silently showing the initial empty prompt.
- Add/verify a test in `frontend/tests/hooks/useJobStream.test.ts` confirming `onError` clears `isSearching`, sets `error`, and updates pending portal statuses to `"error"`.
- (If Vite proxy `configure` error handler is added) verify proxy error handling or document `503` JSON payload behavior.

## Risks & Considerations

- **Runtime environment vs. code fix**: Fixing the frontend error UI and Vite proxy response will turn the opaque silent `500` into a clear `503` + UI message, **but searching vacancies will still fail until the Uvicorn backend is actually started on port `8000`**.
- **Vite proxy `configure` hook**: Must guard `if (!res.headersSent)` before writing headers/body in `proxy.on("error", ...)` to avoid crashing the Vite dev server on aborted client connections.
- **No PII / Constitution compliance**: Surfacing connection/HTTP errors client-side introduces no backend candidate tables, auth, or API keys.

## Open Questions

- [NEEDS CLARIFICATION: Did the backend fail to start earlier (e.g., via an IDE run configuration or terminal error), or was only `frontend` (`npm run dev`) started in this session?]
