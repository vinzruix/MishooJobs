# Phase 0 Research: Professional Profile Template for AI CVs & Hidden Vacancies Recovery

**Feature**: `010-cv-template-hidden-vacancies`  
**Date**: 2026-12-01  
**Status**: Complete (all technical context items resolved)

## 1. Canonical Master Profile Schema & Template Alignment

- **Decision**: Align the visual `"Plantilla de estructura"` guide and the copy/download `.yaml` blueprint 100% with the existing canonical `MasterProfileData` (`frontend/src/types/master_profile.ts`) and `MasterProfileSchema` (`backend/src/mishoojobs/schemas/master_profile.py`), validated client-side by `parseAndValidateYAML` (`frontend/src/services/master_profile_service.ts`).
- **Rationale**:
  - `parseAndValidateYAML` requires 9 exact root keys: `personal_info`, `about_me`, `tech`, `languages`, `experience`, `projects`, `education`, `certificates`, `logros_academicos`, plus `personal_info.full_name`.
  - Backend `/cv/generate-tailored`, `/cv/generate-role`, and `/cv/parse-resume` validate against `MasterProfileSchema` and call `_validate_profile_completeness` (requiring at least 1 `experience` or `projects` entry and >= 2 skills under `tech`).
  - Reusing the exact schema ensures zero friction: a `.yaml` downloaded from the template, edited offline, and uploaded into `MasterProfileEditor` (or inserted directly into the editor) passes validation on the first attempt (**SC-002**).
- **Alternatives Considered**:
  - Defining a simplified or human-friendly intermediate YAML schema and transforming it on import: rejected because it adds brittle mapping logic, violates "keep it lean", and creates mismatches when users inspect raw YAML in `MasterProfileEditor`.

## 2. Visual Structure Guide & Annotated YAML Distribution

- **Decision**: Create a dedicated data-driven definition module (`frontend/src/services/master_profile_template.ts`) exporting:
  1. `PROFILE_TEMPLATE_SECTIONS`: Structured metadata for all 9 sections (section key, Spanish title, required vs. optional indicator, concise Spanish guidance, STAR bullet tip for `experience`/`projects`, field-level specs with required/optional badges, and realistic Mexican early-career examples).
  2. `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML`: A valid, ready-to-edit YAML string containing inline Spanish `#` comments explaining every section and field, pre-populated with realistic Mexican early-career examples (e.g., *Becario de Desarrollo Backend*, UNAM/IPN/Tec examples, MX phone format) that passes `parseAndValidateYAML` immediately.
  3. `ProfileTemplateModal.tsx`: A clean, accessible modal (`z-[60]`, stacking cleanly above `MasterProfileEditor` at `z-50`) providing a scannable section-by-section visual guide (explicitly noting that all 9 root keys stay present in YAML even when optional lists use `[]`), 1-click **"Copiar plantilla YAML"**, 1-click **"Descargar .yaml"** (`plantilla_perfil_maestro.yaml`), and optional **"Usar en el editor"** trigger when opened from `MasterProfileEditor`.
- **Rationale**:
  - Keeps template content strictly local and 100% offline-capable (no server round-trips).
  - Using `z-[60]` allows opening the guide both directly from `ResumeLibraryView` ("Mis Currículums") and from inside `MasterProfileEditor` without closing or mutating an in-progress draft (**Edge Case 4**).
  - Adding a **"Cargar plantilla"** button directly inside `MasterProfileEditor` (alongside `"Plantilla de estructura"`) triggers a non-destructive check: if `yamlContent.trim().length > 0`, show an explicit confirmation dialog before overwriting; if empty, insert immediately.
- **Alternatives Considered**:
  - Embedding the guide only inside `MasterProfileEditor` as static markdown text: rejected because users browsing the CV library (`ResumeLibraryView`) need to discover and download/copy the template in <= 2 clicks (**SC-001**) before or outside editing, and a section-by-section visual guide is far easier to scan than raw commented YAML alone.

## 3. Hidden Vacancies Persistence & Metadata Backward Compatibility

- **Decision**: Retain the internal `ApplicationStatus` value `"ignored"` in Dexie (`db.applications`) while standardizing all user-facing terminology to **"Ocultar"** (action), **"Oculta"** (status option), and **"Ocultas"** (recovery view, tab, drawer, and counter), and extend `ApplicationRecord` with an optional `hidden_at?: string | null` timestamp.
- **Rationale**:
  - Users may already have `status: "ignored"` rows stored in their local browser `IndexedDB` (`mishoojobs_local_db` v2). Keeping `"ignored"` as the internal enum value guarantees zero data loss and requires **no Dexie schema version migration** (`hidden_at` is stored as an unindexed field on `ApplicationRecord`, with graceful fallback to `updated_at` for legacy records).
  - Passing `fitScore` into `setApplicationStatus` (falling back to `scoresByFingerprint[v.fingerprint] ?? v.heuristic_fit_score`) and preserving existing `fit_score` / `hidden_at` / `applied_at` timestamps across status transitions ensures `"Ocultas"` displays accurate match scores and hide dates without storing full job descriptions (**FR-008**).
- **Alternatives Considered**:
  - Renaming `"ignored"` to `"hidden"` in IndexedDB with a Dexie `version(3)` migration: rejected as unnecessary risk for existing local user records with zero functional benefit over UI label standardization.

## 4. Toast Feedback with Undo (`sonner`) & In-Place Recovery UX (`emil-design-eng`, `ask-sonner`)

- **Decision**: Install `sonner` (Emil Kowalski's React toast library) and mount a single root `<Toaster position="bottom-right" />` in `App.tsx` (following `.agents/skills/ask-sonner/SKILL.md`), combined with an in-place `HiddenVacanciesDrawer.tsx` modal/drawer triggered by an **"Ocultas (N)"** pill in `FilterToolbar.tsx`.
- **Rationale**:
  - **Ask-Sonner & Emil-Design-Eng Compliance**: `GEMINI.md` explicitly designates `ask-sonner` for polished toast feedback. When a user hides a vacancy via `"Ocultar"`, `toast("Vacante ocultada", { description: ..., action: { label: "Deshacer", onClick: () => removeApplication(v.fingerprint) } })` gives immediate spatial confirmation and 1-click undo (**FR-010**). Similarly, copying the CV template triggers a clean confirmation toast (`"Plantilla YAML copiada al portapapeles"`).
  - **Non-Disruptive Search Recovery**: Mounting `"Ocultas (N)"` inside `FilterToolbar.tsx` (rendered only when `hiddenManualCount >= 1`, hidden when `0`) ensures it stays accessible in the search view even when all active search cards are hidden, and opens `HiddenVacanciesDrawer` in place without clearing `vacancies`, `portalStatuses`, or active filters.
  - **Split-Pane & Mobile Drawer Selection Safety**: When hiding the currently selected vacancy (`VacancyCard` or `VacancyDetailPane`), `App.tsx`'s optimistic removal shrinks `displayedVacancies`; desktop split-pane selection auto-advances to the next remaining vacancy (or clears to `null` when none remain), and the mobile detail drawer closes cleanly whenever hidden directly from the mobile detail drawer or when no vacancies remain, preventing stale hidden vacancy details from lingering open (**Edge Case 2**).
  - **Zero-Result Empty State Gap Fix**: `App.tsx` currently checks `displayedVacancies.length === 0 && !isSearching && unignoredVacancies.length === 0` and falls back to `"Empieza tu búsqueda de empleo en México"`, which bypasses `VacancyList` and mistakenly treats "all search results manually hidden" as "no search executed yet". Gating `App.tsx`'s initial prompt strictly on `vacancies.length === 0 && !isSearching` lets `VacancyList` mount and distinguish `hasRawVacancies && totalUnignoredCount === 0` (and mixed hidden/applied zero-visible states) with a **"Ver ocultas (N)"** button, resolving **FR-011** and **US4 Scenario 3**.
- **Alternatives Considered**:
  - Custom hand-rolled toast state in `App.tsx`: rejected because `sonner` is lightweight, swipe-dismissible, accessible, and directly prescribed by `GEMINI.md`'s `ask-sonner` skill.
  - Navigating away to the `"Postulaciones"` tab when clicking `"Ocultas (N)"`: rejected by Clarification 2 & **FR-010**, as switching tabs disrupts the active search view on mobile and desktop.

## 5. Offline Testing & Performance Budget

- **Decision**: Keep 100% of logic client-side with zero backend endpoint changes required, and cover every new component, hook transition, and edge case in Vitest + React Testing Library (`fake-indexeddb/auto`, mocked `navigator.clipboard` and `URL.createObjectURL`).
- **Rationale**:
  - All template viewing/copying/downloading and hidden-vacancy storage/restoration occur in browser memory and IndexedDB (`<16ms` optimistic state updates, satisfying **SC-004** `< 1 second`).
  - Zero network calls or `agy` CLI invocations are introduced, keeping backend tests and frontend tests 100% offline.
