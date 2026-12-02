# Implementation Plan: Professional Profile Template for AI CVs & Hidden Vacancies Recovery

**Branch**: `010-cv-template-hidden-vacancies` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-cv-template-hidden-vacancies/spec.md`

## Summary

Add a discoverable, offline-capable **"Plantilla de estructura"** guide (`ProfileTemplateModal`) accessible from both `ResumeLibraryView` and `MasterProfileEditor` that documents all 9 canonical `MasterProfileData` sections with required/optional badges, Spanish guidance, and Mexican early-career examples, alongside 1-click clipboard copy, `.yaml` download (`plantilla_perfil_maestro.yaml`), and guarded **"Cargar plantilla"** insertion into `MasterProfileEditor` with overwrite confirmation. Simultaneously implement complete local hidden-vacancy visibility and recovery: standardize UI terminology on **"Ocultar"** / **"Oculta"** / **"Ocultas"** (preserving `"ignored"` in IndexedDB for backward compatibility), record `hidden_at` and `fit_score` metadata on `ApplicationRecord`, integrate `sonner` toast confirmation with 1-click **"Deshacer"**, surface an in-place `"Ocultas (N)"` quick-access drawer (`HiddenVacanciesDrawer`) in `FilterToolbar` whenever `N >= 1`, fix the all-hidden search empty state, and add a dedicated `"Ocultas (N)"` tab in `PipelineView` without inflating active pipeline totals.

## Technical Context

**Language/Version**: TypeScript 5.7+ (Frontend React 19, Strict Mode)  
**Primary Dependencies**: React 19, Vite 6, Tailwind CSS 3.4+, Dexie.js 4, `yaml` 2.7, Lucide React, Vaul, `sonner` (Emil Kowalski toast library)  
**Storage**: Browser-local IndexedDB via Dexie.js (`mishoojobs_local_db` v2, optional `hidden_at` property on `ApplicationRecord` requiring zero Dexie schema migration); zero PostgreSQL changes  
**Testing**: Vitest + React Testing Library + `fake-indexeddb/auto` (100% offline); backend Pytest baseline verification  
**Target Platform**: Modern evergreen desktop and mobile web browsers (`375px` mobile to `1440px+` desktop)  
**Project Type**: Frontend SPA extension within full-stack web app (`frontend/` + unchanged `backend/`)  
**Performance Goals**: `<16ms` optimistic hide/restore UI updates; `<1s` search feed restoration without reload/re-search; zero server round-trips for template viewing, copying, downloading, or hidden-vacancy management  
**Constraints**: Zero candidate accounts/PII on server; 100% offline automated tests; strict TypeScript (`noImplicitAny: true`); Mexican Spanish localization; backward compatibility with existing `status: "ignored"` IndexedDB records  
**Scale/Scope**: 1 new dependency (`sonner`), 2 new frontend modules/components (`master_profile_template.ts`, `ProfileTemplateModal.tsx`, `HiddenVacanciesDrawer.tsx`), 8 updated frontend files, and expanded unit/component/integration tests

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle / Rule | Pre-Research Status | Post-Design Status | Justification / Notes |
|------------------|---------------------|--------------------|-----------------------|
| **I. Privacy & Zero Friction** | **PASS** | **PASS** | All profile templates, editor drafts, and hidden vacancy records stay strictly local in browser memory/IndexedDB (`mishoojobs_local_db`). Zero server candidate storage. |
| **II. Mexican Labor Market Calibration** | **PASS** | **PASS** | Natural Mexican Spanish throughout (`"Plantilla de estructura"`, `"Ocultar"`, `"Oculta"`, `"Ocultas"`, `"Restaurar"`, `"Deshacer"`); template includes Mexican early-career examples (*Becario*, UNAM, `+52`, STAR highlights). |
| **III. Zero Scope Creep & Anti-Bloat** | **PASS** | **PASS** | Scoped strictly to CV profile structure template + editor insertion and hidden vacancy recovery/standardization. |
| **IV. Technical Whitelist** | **PASS** | **PASS** | React 19, Vite, TypeScript Strict Mode (zero `any`), Tailwind CSS, Dexie.js, `sonner`. No unapproved frameworks or backend untyped dicts. |
| **V. Cost-Optimized AI & Scraping** | **PASS** | **PASS** | Zero extra `agy` CLI calls or scraping runs; template uses canonical schema already consumed by `AgyAIClient`; restoring hidden vacancies works completely client-side. |
| **VI. Visual Transparency** | **PASS** | **PASS** | Scam warnings, seniority badges, and match scores remain visible; hidden vacancies retain optional `fit_score` summary metadata. |
| **Security & Defensive Coding** | **PASS** | **PASS** | No `dangerouslySetInnerHTML`; clipboard/file download uses plain text YAML and client-side `Blob`; external links keep `rel="noopener noreferrer"`. |
| **Testing & Quality Gates** | **PASS** | **PASS** | 100% offline Vitest suite with `fake-indexeddb/auto` and mocked clipboard/Blob APIs, plus backend Pytest regression check. |
| **Emil Kowalski Design Engineering** | **PASS** | **PASS** | Applies `ask-sonner` (`<Toaster />` at root with undo action), `emil-design-eng` (tactile `active:scale-[0.98]`, accessible Escape/focus rings, centered modal stacking), `animate` (fast `ease-out` drawer/modal transitions, no animation on keyboard shortcuts), and `break-ui` (`375px` mobile toolbar + long vacancy titles). |

## Project Structure

### Documentation (this feature)

```text
specs/010-cv-template-hidden-vacancies/
├── plan.md                                              # This file (/speckit-plan output)
├── research.md                                          # Phase 0 research & architectural decisions
├── data-model.md                                        # Phase 1 entities & IndexedDB record model
├── quickstart.md                                        # Phase 1 validation & offline test guide
├── contracts/
│   ├── cv-profile-template-contract.md                  # Template guide, copy/download & editor guard contract
│   └── hidden-vacancies-recovery-contract.md            # Hide/undo/restore, Ocultas (N) & Pipeline contract
└── tasks.md                                             # Phase 2 output (/speckit-tasks - not created here)
```

### Source Code (repository root)

```text
frontend/
├── package.json                                         # UPDATED: Add sonner dependency
├── src/
│   ├── App.tsx                                          # UPDATED: Mount <Toaster />, HiddenVacanciesDrawer, safe hide selection, all-hidden empty state
│   ├── types/
│   │   ├── application.ts                               # UPDATED: Add optional hidden_at?: string | null to ApplicationRecord
│   │   └── job.ts                                       # UPDATED: Add hiddenManualCount & onOpenHiddenDrawer to FilterToolbarProps
│   ├── hooks/
│   │   └── useApplications.ts                           # UPDATED: Expose hiddenApplications, hiddenManualCount; preserve fit_score & hidden_at
│   ├── services/
│   │   └── master_profile_template.ts                   # NEW: Canonical 9-section guide specs, annotated YAML, copy & .yaml download helpers
│   └── components/
│       ├── ProfileTemplateModal.tsx                     # NEW: Visual section-by-section structure guide modal (z-[60])
│       ├── HiddenVacanciesDrawer.tsx                    # NEW: In-place search recovery drawer/modal for hidden vacancies
│       ├── MasterProfileEditor.tsx                      # UPDATED: "Plantilla de estructura" viewer & guarded "Cargar plantilla" action
│       ├── ResumeLibraryView.tsx                        # UPDATED: Surface "Plantilla de estructura" button in header & empty state
│       ├── FilterToolbar.tsx                            # UPDATED: Conditional "Ocultas (N)" quick-access pill (shown when N >= 1)
│       ├── VacancyCard.tsx                              # UPDATED: Standardize hide tooltip/label to "Ocultar"
│       ├── VacancyDetailPane.tsx                        # UPDATED: Add "Ocultar" action button in detail action bar
│       ├── VacancyList.tsx                              # UPDATED: Surface all-hidden / mixed empty state recovery CTA
│       └── PipelineView.tsx                             # UPDATED: Dedicated "Ocultas (N)" tab, "Oculta" label, Restore/Status/Delete actions
└── tests/
    ├── App.test.tsx                                     # UPDATED: Test hide+undo toast, "Ocultas (N)" drawer, all-hidden empty state
    ├── hooks/
    │   └── useApplications.test.ts                      # UPDATED: Test hidden_at, hiddenApplications, fit_score preservation & restore
    ├── services/
    │   └── master_profile_template.test.ts              # NEW: Validate annotated YAML passes parseAndValidateYAML & covers all 9 sections
    └── components/
        ├── ProfileTemplateModal.test.tsx                # NEW: Guide rendering, clipboard copy, .yaml download, non-destructive view
        ├── HiddenVacanciesDrawer.test.tsx               # NEW: Metadata display, Restore, status reassignment, Delete, empty state
        ├── MasterProfileEditor.test.tsx                 # UPDATED: Test "Cargar plantilla" overwrite confirmation & cancel safety
        ├── ResumeLibraryView.test.tsx                   # UPDATED: Test 1-click "Plantilla de estructura" discovery
        ├── FilterToolbar.test.tsx                       # UPDATED: Test conditional "Ocultas (N)" visibility (N>=1 vs N=0)
        ├── VacancyCard.test.tsx                         # UPDATED: Verify "Ocultar" standardized label
        ├── VacancyDetailPane.test.tsx                   # UPDATED: Verify "Ocultar" detail action callback
        └── PipelineView.test.tsx                        # UPDATED: Test "Ocultas (N)" tab, SC-005 active counts, "Oculta" label, Restore
```

**Structure Decision**: Purely frontend extension within `frontend/src/` preserving the existing React 19 + Dexie.js local-first architecture. Zero backend files require modification because `MasterProfileSchema` already matches the canonical 9-section template and all application/hidden vacancy records reside exclusively in browser IndexedDB.

---

## Planned Implementation Phases

### Phase 1: Dependencies, Data Model & Canonical Template Service
- Add `sonner` to `frontend/package.json` and mount a single `<Toaster position="bottom-right" richColors />` at the root of `frontend/src/App.tsx` (per `.agents/skills/ask-sonner/SKILL.md`).
- Extend `ApplicationRecord` in `frontend/src/types/application.ts` with `hidden_at?: string | null` and update `FilterToolbarProps` in `frontend/src/types/job.ts` with `hiddenManualCount?: number` and `onOpenHiddenDrawer?: () => void`.
- Update `frontend/src/hooks/useApplications.ts` to accept optional `fitScore` in `setApplicationStatus`, manage `hidden_at` / `applied_at` cleanly across transitions, and derive `hiddenApplications` (sorted newest hidden first) and `hiddenManualCount` alongside `ignoredSet`.
- Create `frontend/src/services/master_profile_template.ts` containing `PROFILE_TEMPLATE_SECTIONS` (all 9 sections of `MasterProfileData`, required/optional field specs, STAR bullet advice, Mexican early-career examples), `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` (verified valid with `parseAndValidateYAML`), `copyProfileTemplateToClipboard()`, and `downloadProfileTemplateYAML()`.

### Phase 2: CV Structure Guide Modal & Safe Editor Integration (`emil-design-eng`)
- Build `frontend/src/components/ProfileTemplateModal.tsx` (`z-[60]`) displaying the section-by-section visual guide from `PROFILE_TEMPLATE_SECTIONS` (clarifying that all 9 root YAML keys remain present even when optional lists use `[]`), `"Obligatoria"` / `"Opcional"` pills, Mexican examples, 1-click **"Copiar plantilla YAML"** (with Sonner toast + inline check state), 1-click **"Descargar .yaml"** (reusing `exportMasterProfileYAML`), conditional **"Usar en el editor"** action, and capture-phase `Escape` handling (`stopImmediatePropagation()`) so closing it never closes an underlying `MasterProfileEditor`.
- Update `frontend/src/components/ResumeLibraryView.tsx` to expose **"Plantilla de estructura"** in both the header action bar (`open-profile-template-header-btn`) and empty state (`open-profile-template-empty-btn`), opening `ProfileTemplateModal` in 1 click without modifying saved profile data.
- Update `frontend/src/components/MasterProfileEditor.tsx` to add **"Plantilla de estructura"** and **"Cargar plantilla"** triggers, plus a guarded overwrite confirmation modal (`template-overwrite-confirm-modal`, with capture-phase `Escape` isolation) whenever `yamlContent.trim().length > 0` before replacing editor text with `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML`.

### Phase 3: Hidden Vacancies Recovery, Terminology Standardization & In-Place Drawer (`ask-sonner`, `emil-design-eng`, `animate`)
- Standardize `"Descartar"` / `"Descartada"` -> `"Ocultar"` / `"Oculta"` / `"Ocultas"` across `VacancyCard.tsx` (adding `aria-label="Ocultar"`) and `PipelineView.tsx`, and add an **"Ocultar"** button (`onHide`) to `VacancyDetailPane.tsx` so users can hide directly from desktop split pane or mobile detail sheet.
- Build `frontend/src/components/HiddenVacanciesDrawer.tsx` (`z-[60]`) rendering compact hidden vacancy metadata (`title`, `company_name`, date hidden via `hidden_at ?? updated_at`, optional `fit_score`, original `direct_url` link) with 1-click **"Restaurar"**, status `<select>` (`Guardada`, `Postulada`, `En Entrevista`, `Rechazada`, `Oculta`), and **"Eliminar"** actions, plus a clean empty state.
- Update `frontend/src/components/FilterToolbar.tsx` to show **"Ocultas (N)"** (`hiddenManualCount >= 1`, hidden when `0`) opening `HiddenVacanciesDrawer` in place.
- Update `frontend/src/components/PipelineView.tsx` to add the **"Ocultas (M)"** filter pill while keeping `Postulaciones (N)` strictly scoped to `status !== "ignored"` (**SC-005**), render compact hidden cards with **"Restaurar"**, status change, and delete controls, and display a clear `"Ocultas"` empty state.
- Update `frontend/src/App.tsx` and `frontend/src/components/VacancyList.tsx` to:
  - Trigger `toast("Vacante ocultada", { description, action: { label: "Deshacer", ... } })` on hide; advance `selectedVacancy` in the desktop split pane (clearing to `null` if none remain) and close `isMobileDrawerOpen` whenever hidden from the mobile detail drawer or when none remain.
  - Gate `App.tsx`'s initial empty state strictly on `vacancies.length === 0 && !isSearching` (instead of `unignoredVacancies.length === 0`) so `VacancyList` mounts and handles both all-hidden (`hasRawVacancies && totalUnignoredCount === 0`) and mixed hidden/applied empty states with **"Ver ocultas (N)"**.
  - Integrate `HiddenVacanciesDrawer` into `isBlockingModalOpen` / `Escape` handling.

### Phase 4: Verification, Stress Testing & Governance (`break-ui`)
- Add and update Vitest tests (`master_profile_template.test.ts`, `ProfileTemplateModal.test.tsx`, `HiddenVacanciesDrawer.test.tsx`, `useApplications.test.ts`, `MasterProfileEditor.test.tsx`, `ResumeLibraryView.test.tsx`, `FilterToolbar.test.tsx`, `VacancyCard.test.tsx`, `VacancyDetailPane.test.tsx`, `PipelineView.test.tsx`, `App.test.tsx`).
- Stress-test `FilterToolbar` (with `"Ocultas (N)"`), `ProfileTemplateModal`, and `HiddenVacanciesDrawer` at `375px` mobile and `1440px` desktop widths with long titles and zero/many items (`break-ui`).
- Run `npx tsc --noEmit`, `npm run build`, `npm test -- --run` in `frontend/`, and `.venv/bin/pytest backend/tests/ -v` offline.
- **Mandatory Maintenance Step**: Update [`GEMINI.md`](file:///Users/yairtejedahotmail.com/projects/mishooJobs/mishooJobs/GEMINI.md) Architectural Decisions & Conventions Log with concise `[010]` entries documenting the canonical YAML profile structure template/modal convention, `sonner` toast undo pattern, and `"Ocultar"`/`"Oculta"`/`"Ocultas"` local hidden-vacancy recovery lifecycle.

---

## Complexity Tracking

> No Constitution violations; table intentionally omitted.
