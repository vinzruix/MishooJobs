---

description: "Task list for Professional Profile Template for AI CVs & Hidden Vacancies Recovery"
---

# Tasks: Professional Profile Template for AI CVs & Hidden Vacancies Recovery

**Input**: Design documents from `/specs/010-cv-template-hidden-vacancies/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Offline Vitest + React Testing Library + `fake-indexeddb/auto` test tasks are included per [plan.md](./plan.md) and [quickstart.md](./quickstart.md).

**Organization**: Tasks are grouped by user story in priority order (`P1` stories first, then `P2` stories) to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`[US1]`, `[US2]`, `[US3]`, `[US4]`) — included only in user story phases
- Exact repository-relative file paths are included in every task

## Path Conventions

- **Frontend source**: `frontend/src/`
- **Frontend tests**: `frontend/tests/`
- **Backend**: Unchanged (`backend/tests/` run offline for regression verification)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install the toast notification library (`sonner`) and configure root toast rendering.

- [X] T001 Add `sonner` dependency to `frontend/package.json` and install packages via `npm install` in `frontend/`
- [X] T002 Mount a single `<Toaster position="bottom-right" richColors />` at the root of `frontend/src/App.tsx` per `ask-sonner` skill guidelines

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extend client-side TypeScript contracts and local IndexedDB hook state required across multiple user stories.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 [P] Extend `ApplicationRecord` in `frontend/src/types/application.ts` with optional `hidden_at?: string | null` (ISO 8601 timestamp, unindexed in Dexie `db.applications`, falling back to `updated_at` for legacy `status: "ignored"` records)
- [X] T004 [P] Update `FilterToolbarProps` in `frontend/src/types/job.ts` with optional `hiddenManualCount?: number` and `onOpenHiddenDrawer?: () => void`
- [X] T005 Update `frontend/src/hooks/useApplications.ts` to accept optional `fitScore?: number` in `setApplicationStatus`, set `hidden_at = now` when transitioning to `"ignored"` and `hidden_at = null` when moving to active stages (preserving `fitScore ?? vacancy.heuristic_fit_score ?? existing?.fit_score` and existing `applied_at` across post-application transitions, setting `applied_at = now` when `"applied"`), and derive `hiddenApplications` (sorted descending by `hidden_at ?? updated_at`), `hiddenManualCount` (`hiddenApplications.length`), and `activeApplicationsCount` (`status !== "ignored"`)
- [X] T006 Update `frontend/tests/hooks/useApplications.test.ts` to test `hidden_at` lifecycle, `fit_score` preservation across transitions, `hiddenApplications` descending sort, `hiddenManualCount`, `activeApplicationsCount` exclusion of `"ignored"`, and `removeApplication` restoration

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel (`US1` and `US3` can proceed independently).

---

## Phase 3: User Story 1 - View, Copy, and Download a Professional Information Template for AI CVs (Priority: P1) 🎯 MVP

**Goal**: Provide a discoverable, 100% offline `"Plantilla de estructura"` visual section-by-section guide documenting all 9 canonical `MasterProfileData` sections with required/optional indicators, Spanish guidance, Mexican early-career examples, 1-click clipboard copy, and `.yaml` download.

**Independent Test**: Open `ResumeLibraryView` ("CVs"), click `"Plantilla de estructura"` in 1 click, inspect all 9 sections and Mexican examples, copy the annotated YAML template to clipboard, and download `plantilla_perfil_maestro.yaml` without modifying `db.master_profile`.

### Implementation for User Story 1

- [X] T007 [P] [US1] Create `frontend/src/services/master_profile_template.ts` exporting `ProfileTemplateFieldSpec`, `ProfileTemplateSectionSpec`, `PROFILE_TEMPLATE_SECTIONS` (covering all 9 canonical `MasterProfileData` root keys in order: `personal_info`, `about_me`, `tech`, `languages`, `experience`, `projects`, `education`, `certificates`, `logros_academicos`, with required/optional indicators, explicit note that all 9 root YAML keys must remain present even as `[]` for optional lists, STAR highlights tip, Spanish guidance, and Mexican early-career examples), `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` (valid under `parseAndValidateYAML`), `copyProfileTemplateToClipboard()`, and `downloadProfileTemplateYAML(filename = "plantilla_perfil_maestro.yaml")` (reusing `exportMasterProfileYAML` from `master_profile_service.ts`)
- [X] T008 [US1] Create `frontend/src/components/ProfileTemplateModal.tsx` (`z-[60]`) displaying the section-by-section visual guide from `PROFILE_TEMPLATE_SECTIONS`, `"Obligatoria"` / `"Opcional"` pills (plus the root-key presence note for `[]` sections), Mexican examples, `"Copiar plantilla YAML"` (`data-testid="copy-template-yaml-btn"`) with Sonner confirmation toast and `"Copiado"` state, `"Descargar .yaml"` (`data-testid="download-template-yaml-btn"`), conditional `"Usar en el editor"` (`data-testid="apply-template-to-editor-btn"` when `onApplyToEditor` is provided), and capture-phase `Escape` dismissal (`e.stopImmediatePropagation()`) without closing an underlying `MasterProfileEditor` or altering saved profile data
- [X] T009 [US1] Update `frontend/src/components/ResumeLibraryView.tsx` to surface `"Plantilla de estructura"` buttons in both the header action bar (`data-testid="open-profile-template-header-btn"`) and the empty state (`data-testid="open-profile-template-empty-btn"`), opening `ProfileTemplateModal` in 1 click without modifying saved profile data

### Tests for User Story 1

- [X] T010 [P] [US1] Create `frontend/tests/services/master_profile_template.test.ts` validating that `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` passes `parseAndValidateYAML(...).valid === true`, `PROFILE_TEMPLATE_SECTIONS` covers all 9 canonical keys in order, and clipboard/Blob download helpers work offline
- [X] T011 [P] [US1] Create `frontend/tests/components/ProfileTemplateModal.test.tsx` testing section-by-section rendering, required/optional indicators, clipboard copy + confirmation state, `.yaml` download trigger, capture-phase `Escape` closing, and non-destructive behavior
- [X] T012 [P] [US1] Update `frontend/tests/components/ResumeLibraryView.test.tsx` to verify 1-click `"Plantilla de estructura"` discovery in both header (`open-profile-template-header-btn`) and empty state (`open-profile-template-empty-btn`) and modal opening

**Checkpoint**: User Story 1 is independently functional and testable (`<= 2` clicks from CV library to view, copy, or download the canonical YAML template).

---

## Phase 4: User Story 3 - View and Restore Hidden Vacancies (Priority: P1) 🎯 MVP

**Goal**: Standardize `"Ocultar"` / `"Oculta"` / `"Ocultas"` terminology across search cards, detail pane, and pipeline, and add a dedicated `"Ocultas (N)"` tab in `PipelineView` displaying compact hidden vacancy metadata with 1-click `"Restaurar"`, status reassignment, and `"Eliminar"` without inflating active pipeline totals (**SC-005**).

**Independent Test**: Hide a vacancy via `"Ocultar"` from a card or detail pane, open `"Postulaciones"` (`PipelineView`), verify `Postulaciones (N)` excludes hidden items, select `"Ocultas (M)"`, inspect title/company/date hidden/match score/portal link, and test `"Restaurar"` and status change to `"Guardada"` or `"Postulada"`.

### Implementation for User Story 3

- [X] T013 [P] [US3] Update `frontend/src/components/VacancyCard.tsx` to standardize the hide button `aria-label` (`"Ocultar"`) and tooltip from `"Descartar de futuros resultados"` to `"Ocultar de futuros resultados"`
- [X] T014 [P] [US3] Update `frontend/src/components/VacancyDetailPane.tsx` to add an `"Ocultar"` action button (`onHide?: () => void`) in the detail action bar for both desktop split pane and mobile detail sheet
- [X] T015 [US3] Update `frontend/src/components/PipelineView.tsx` to keep `Postulaciones (N)` strictly scoped to `status !== "ignored"` (**SC-005**), add the `"Ocultas (M)"` filter pill (`data-testid="pipeline-tab-ignored"`) after `"Rechazadas"`, standardize `<option value="ignored">Oculta</option>`, render compact hidden cards (`title`, `company_name`, `"Oculta el <fecha>"` using `hidden_at ?? updated_at`, optional `fit_score`, optional `direct_url` with `rel="noopener noreferrer"`), and wire `"Restaurar"`, status `<select>`, `"Eliminar"`, and the `"Ocultas"` empty state

### Tests for User Story 3

- [X] T016 [P] [US3] Update `frontend/tests/components/VacancyCard.test.tsx` to verify standardized `"Ocultar"` label/tooltip and callback behavior
- [X] T017 [P] [US3] Update `frontend/tests/components/VacancyDetailPane.test.tsx` to verify the `"Ocultar"` detail action button renders and invokes `onHide`
- [X] T018 [P] [US3] Update `frontend/tests/components/PipelineView.test.tsx` to verify `Postulaciones (N)` excludes hidden records (**SC-005**), `"Ocultas (M)"` tab rendering, `"Oculta"` label, `"Restaurar"`, status change to `"Guardada"`/`"Postulada"`, `"Eliminar"`, and empty state

**Checkpoint**: User Story 3 is independently functional and testable — hidden vacancies are never lost and can be inspected, restored, or reclassified in `PipelineView`.

---

## Phase 5: User Story 2 - Apply Template Structure into the Profile Editor Safely (Priority: P2)

**Goal**: Enable candidates inside `MasterProfileEditor` to view `"Plantilla de estructura"` without disturbing their draft and to trigger `"Cargar plantilla"` (or `"Usar en el editor"`) with an explicit overwrite confirmation dialog whenever existing editor content is present.

**Independent Test**: Open `MasterProfileEditor` with existing YAML content, click `"Cargar plantilla"`, verify `template-overwrite-confirm-modal` prompts before replacing, test canceling leaves draft intact, test confirming inserts `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` and passes `parseAndValidateYAML` (`"Estructura válida"`), without auto-saving to IndexedDB.

### Implementation for User Story 2

- [X] T019 [US2] Update `frontend/src/components/MasterProfileEditor.tsx` to add `"Plantilla de estructura"` (`data-testid="editor-view-template-btn"`) opening `ProfileTemplateModal` with `onApplyToEditor`, add `"Cargar plantilla"` (`data-testid="editor-load-template-btn"`), and implement the overwrite guard (`data-testid="template-overwrite-confirm-modal"`, with capture-phase `Escape` isolation so `MasterProfileEditor` stays open on cancel) when `yamlContent.trim().length > 0` so confirming replaces `yamlContent` with `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` and re-runs `parseAndValidateYAML` (`Estructura válida`) while canceling leaves the draft untouched (preserving `db.master_profile` until explicit save)

### Tests for User Story 2

- [X] T020 [US2] Update `frontend/tests/components/MasterProfileEditor.test.tsx` to test non-destructive `"Plantilla de estructura"` viewing, immediate template insertion when editor is empty, overwrite confirmation prompt when content exists, cancel preservation, and immediate `"Estructura válida"` validation on confirm

**Checkpoint**: User Story 2 is independently functional and testable — users can safely inspect or reset to the canonical template inside `MasterProfileEditor`.

---

## Phase 6: User Story 4 - Discover Hidden Vacancies Directly from the Search Feed (Priority: P2)

**Goal**: Provide immediate `"Vacante ocultada"` Sonner toast feedback with 1-click `"Deshacer"`, an in-place `"Ocultas (N)"` drawer (`HiddenVacanciesDrawer`) triggered from `FilterToolbar` whenever `N >= 1` manually hidden vacancies exist, safe split-pane/mobile-drawer selection advancement on hide, and a dedicated all-hidden search empty state.

**Independent Test**: Hide a vacancy from live search, verify `<16ms` removal + Sonner `"Deshacer"` toast + `"Ocultas (1)"` button in `FilterToolbar`, open `HiddenVacanciesDrawer` over active search without resetting results/filters, restore the vacancy (`<1s` reappearance in feed, `"Ocultas"` button hides at `0`), and hide all results to verify the all-hidden empty state offers `"Ver ocultas (N)"`.

### Implementation for User Story 4

- [X] T021 [P] [US4] Create `frontend/src/components/HiddenVacanciesDrawer.tsx` (`z-[60]`) accepting `HiddenVacanciesDrawerProps` (`isOpen`, `hiddenApplications`, `onClose`, `onRestore`, `onUpdateStatus`, `onRemove`), displaying compact metadata (`title`, `company_name`, formatted `hidden_at ?? updated_at`, optional `fit_score`, external `direct_url` link), `"Restaurar"` (`data-testid="restore-hidden-btn-<fingerprint>"`), status `<select>` (`Guardada`, `Postulada`, `En Entrevista`, `Rechazada`, `Oculta`), `"Eliminar"` action, empty state, and `Escape` dismissal
- [X] T022 [P] [US4] Update `frontend/src/components/FilterToolbar.tsx` to render `"Ocultas (N)"` (`data-testid="open-hidden-vacancies-btn"`) whenever `hiddenManualCount >= 1` and omit it completely when `hiddenManualCount === 0`
- [X] T023 [US4] Update `frontend/src/components/VacancyList.tsx` to accept `hasRawVacancies?: boolean`, `hiddenManualCount?: number`, and `onOpenHiddenDrawer?: () => void`, distinguishing `hasRawVacancies && totalUnignoredCount === 0` (all search results manually hidden -> empty state explaining matching vacancies are hidden with a 1-click **"Ver ocultas (N)"** button) and mixed hidden/applied zero-visible states from the initial zero-search state
- [X] T024 [US4] Update `frontend/src/App.tsx` to gate the initial `"Empieza tu búsqueda..."` fallback strictly on `vacancies.length === 0 && !isSearching` (so `VacancyList` mounts when `vacancies.length > 0`), pass `fitScore` (`scoresByFingerprint[v.fingerprint] ?? v.heuristic_fit_score`) and `"ignored"` status on `"Ocultar"` from card or `VacancyDetailPane`, trigger `toast("Vacante ocultada", { description, action: { label: "Deshacer", onClick: () => removeApplication(v.fingerprint) } })`, advance `selectedVacancy` on desktop (clearing when none remain) and close `isMobileDrawerOpen` whenever hidden from the mobile detail drawer or when none remain, mount `HiddenVacanciesDrawer` with `Escape` / `isBlockingModalOpen` integration and `"Vacante restaurada"` toast, and wire `hasRawVacancies`, `hiddenManualCount`, and `onOpenHiddenDrawer` into `FilterToolbar` and `VacancyList`

### Tests for User Story 4

- [X] T025 [P] [US4] Create `frontend/tests/components/HiddenVacanciesDrawer.test.tsx` testing compact metadata rendering, `"Restaurar"` callback, status reassignment `<select>`, `"Eliminar"`, `Escape` closing, and empty state
- [X] T026 [P] [US4] Update `frontend/tests/components/FilterToolbar.test.tsx` to test conditional `"Ocultas (N)"` visibility (`N >= 1` visible, `N === 0` hidden) and click callback
- [X] T027 [US4] Update `frontend/tests/App.test.tsx` to test hide + Sonner `"Deshacer"` undo toast, `"Ocultas (N)"` in-place drawer opening/restoring without losing active search results, split-pane/mobile-drawer selection safety on hide, and the all-hidden search empty state with `"Ver ocultas (N)"`

**Checkpoint**: All 4 user stories are independently functional and verified.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Stress-test responsive layouts (`break-ui`), verify full offline test/build/typecheck gates, and update project architectural documentation.

- [X] T028 Stress-test `FilterToolbar` (with `"Ocultas (N)"`), `ProfileTemplateModal`, and `HiddenVacanciesDrawer` at `375px` mobile and `1440px` desktop widths with long vacancy titles and `0` / many hidden items per `break-ui` skill
- [X] T029 Run `npx tsc --noEmit`, `npm run build`, and `npm test -- --run` in `frontend/` plus `.venv/bin/pytest backend/tests/ -v` offline per [quickstart.md](./quickstart.md)
- [X] T030 **Mandatory Maintenance Step**: Update `GEMINI.md` Architectural Decisions & Conventions Log with concise `[010]` entries documenting the canonical YAML profile structure template/modal convention, `sonner` toast undo pattern, and `"Ocultar"`/`"Oculta"`/`"Ocultas"` local hidden-vacancy recovery lifecycle

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately (`T001` → `T002`).
- **Foundational (Phase 2)**: Depends on Setup (`T003`, `T004` in parallel → `T005` → `T006`). BLOCKS all user story phases.
- **User Story 1 (Phase 3 - P1)**: Depends on Setup (`sonner` `<Toaster />`) and Foundational completion. Independent of US3/US4.
- **User Story 3 (Phase 4 - P1)**: Depends on Foundational completion (`T003`, `T005`). Independent of US1/US2.
- **User Story 2 (Phase 5 - P2)**: Depends on US1 (`T007` `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` and `T008` `ProfileTemplateModal`).
- **User Story 4 (Phase 6 - P2)**: Depends on Foundational completion (`T004`, `T005`) and integrates with US3's standardized `"Ocultar"` actions (`T013`, `T014`).
- **Polish (Phase 7)**: Depends on all desired user stories being complete (`T028` → `T029` → `T030`).

### Parallel Opportunities

- **Phase 2**: `T003` (`application.ts`) and `T004` (`job.ts`) can run in parallel.
- **Phase 3 (US1)** and **Phase 4 (US3)** can run completely in parallel after Phase 2.
- **Within US1**: `T007` (`master_profile_template.ts`) can run in parallel with Phase 2 or start immediately; `T010`, `T011`, `T012` test tasks can run in parallel after implementation.
- **Within US3**: `T013` (`VacancyCard.tsx`) and `T014` (`VacancyDetailPane.tsx`) can run in parallel; `T016`, `T017`, `T018` test tasks can run in parallel.
- **Within US4**: `T021` (`HiddenVacanciesDrawer.tsx`) and `T022` (`FilterToolbar.tsx`) can run in parallel; `T025` and `T026` test tasks can run in parallel.

---

## Parallel Example: User Stories 1 & 3 After Foundational Phase

```bash
# Stream A (US1 - CV Template):
Task: "Create frontend/src/services/master_profile_template.ts" (T007)
Task: "Create frontend/src/components/ProfileTemplateModal.tsx" (T008)

# Stream B (US3 - Hidden Vacancies Pipeline & Terminology):
Task: "Update frontend/src/components/VacancyCard.tsx with 'Ocultar'" (T013)
Task: "Update frontend/src/components/VacancyDetailPane.tsx with 'Ocultar'" (T014)
```

---

## Implementation Strategy

### MVP First (P1 User Stories: US1 + US3)

1. Complete Phase 1: Setup (`T001`–`T002`)
2. Complete Phase 2: Foundational (`T003`–`T006`)
3. Complete Phase 3: US1 (`T007`–`T012`) — CV Structure Template view, copy, and `.yaml` download
4. Complete Phase 4: US3 (`T013`–`T018`) — Standardized `"Ocultar"`/`"Oculta"`/`"Ocultas"` + Pipeline `"Ocultas"` tab & recovery
5. **STOP and VALIDATE**: Verify both P1 stories independently

### Incremental Delivery (P2 User Stories: US2 + US4 + Polish)

1. Complete Phase 5: US2 (`T019`–`T020`) — Safe `"Cargar plantilla"` overwrite guard in `MasterProfileEditor`
2. Complete Phase 6: US4 (`T021`–`T027`) — Sonner `"Deshacer"` toast, `"Ocultas (N)"` in-place drawer, and all-hidden empty state
3. Complete Phase 7: Polish (`T028`–`T030`) — `break-ui` stress testing, full offline test/build gates, and `GEMINI.md` `[010]` log update
