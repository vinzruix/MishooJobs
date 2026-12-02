# Contract: Hidden Vacancies Recovery & Terminology Standardization

**Feature**: `010-cv-template-hidden-vacancies`  
**Scope**: `frontend/src/types/application.ts`, `frontend/src/hooks/useApplications.ts`, `frontend/src/components/VacancyCard.tsx`, `frontend/src/components/VacancyDetailPane.tsx`, `frontend/src/components/VacancyList.tsx`, `frontend/src/components/FilterToolbar.tsx`, `frontend/src/components/PipelineView.tsx`, `frontend/src/components/HiddenVacanciesDrawer.tsx`, `frontend/src/App.tsx`

---

## 1. Standardized Mexican Spanish Terminology (`FR-012`)

Every user-facing occurrence of legacy `"Descartar"` / `"Descartada"` MUST be replaced:
- **Hide Action Button / Tooltip / `aria-label`**: `"Ocultar"` / `"Ocultar de futuros resultados"` (`VacancyCard.tsx` with `aria-label="Ocultar"`, `VacancyDetailPane.tsx`).
- **Hidden Status Option**: `"Oculta"` (`<option value="ignored">Oculta</option>` in `PipelineView.tsx`, `HiddenVacanciesDrawer.tsx`).
- **Hidden Collection / Tab / Drawer / Counter**: `"Ocultas"` / `"Ocultas (N)"`.
- Internal `ApplicationStatus` enum value remains `"ignored"` in IndexedDB for backward compatibility.

---

## 2. Immediate Hide Feedback, Undo & Safe Selection (`FR-010`, Edge Case 2)

1. **Hiding from Card or Detail Pane**:
   - Clicking `"Ocultar"` calls `onHide` / `onDiscard` -> `setApplicationStatus(vacancy, "ignored", "", currentFitScore)`.
   - Sets `hidden_at = now` and preserves `fit_score` (`fitScore ?? vacancy.heuristic_fit_score ?? existing?.fit_score`) and `applied_at` across transitions.
   - Optimistic state update removes the vacancy from `displayedVacancies` in `< 16ms`.
   - If the hidden vacancy was currently `selectedVacancy`:
     - Desktop split pane auto-selects the next available vacancy in `displayedVacancies` (or clears to `null` if none remain).
     - Mobile detail drawer closes cleanly if no vacancies remain (or when hidden directly from the mobile detail drawer).
   - Displays a Sonner toast (`"Vacante ocultada"`) with a `"Deshacer"` action button that invokes `removeApplication(vacancy.fingerprint)` to restore it immediately.

---

## 3. Search View `"Ocultas (N)"` Quick-Access & In-Place Drawer (`FR-010`, `FR-011`)

1. **Quick-Access Button (`FilterToolbar.tsx`)**:
   - Receives `hiddenManualCount: number` and `onOpenHiddenDrawer?: () => void`.
   - MUST render `"Ocultas (N)"` (`data-testid="open-hidden-vacancies-btn"`) whenever `hiddenManualCount >= 1`.
   - MUST NOT render when `hiddenManualCount === 0`.
2. **In-Place Recovery Drawer / Modal (`HiddenVacanciesDrawer.tsx`)**:
   ```ts
   interface HiddenVacanciesDrawerProps {
     isOpen: boolean;
     hiddenApplications: ApplicationRecord[];
     onClose: () => void;
     onRestore: (fingerprint: string) => void;
     onUpdateStatus: (record: ApplicationRecord, newStatus: ApplicationStatus) => void;
     onRemove: (fingerprint: string) => void;
   }
   ```
   - Opens over the active search view without altering `vacancies`, `filters`, or `currentQuery`.
   - Displays each hidden vacancy (`status === "ignored"`): `title`, `company_name`, formatted date hidden (`hidden_at ?? updated_at`), optional `fit_score` badge, and external `direct_url` link (if present).
   - Provides per-item actions:
     - `"Restaurar"` (`data-testid="restore-hidden-btn-<fingerprint>"`): calls `onRestore(fingerprint)` -> removes record from `db.applications`, restores eligibility in live search immediately (`< 1s`), and triggers a Sonner toast (`"Vacante restaurada"`).
     - Status `<select>` (`saved`, `applied`, `interviewing`, `rejected`, `ignored`) to move directly into an active pipeline stage.
     - `"Eliminar"` button (`Trash2`) to permanently delete the local record.
   - Displays a clear empty state if all hidden vacancies are restored/deleted while the drawer is open.
   - Closes on `Escape` key (integrated into `App.tsx` `isBlockingModalOpen` / `onCloseModal`).
3. **Empty Search Feed Distinction (`App.tsx` / `VacancyList.tsx`)**:
   - `App.tsx` gates its initial `"Empieza tu búsqueda de empleo en México"` empty state strictly on `vacancies.length === 0 && !isSearching` (NOT `unignoredVacancies.length === 0`) so `VacancyList` stays mounted when raw results exist.
   - `VacancyList` receives `hasRawVacancies` (`vacancies.length > 0`), `hiddenManualCount`, and `onOpenHiddenDrawer`.
   - If `hasRawVacancies && totalUnignoredCount === 0` (all search results were manually hidden via `"Ocultar"`), `VacancyList` renders a dedicated empty state explaining that all matching vacancies from this search are currently hidden and offering a 1-click **"Ver ocultas (N)"** button.
   - If `hideApplied && hiddenCount > 0` hides all remaining unignored results, keep the applied-hidden empty state with **"Mostrar vacantes postuladas (N)"** (and surface **"Ver ocultas (N)"** as a secondary recovery link when `hiddenManualCount > 0`).

---

## 4. Application Tracking `"Ocultas"` Tab (`PipelineView.tsx`, `FR-007`..`FR-009`)

- Active pipeline header count `Postulaciones (N)` MUST count only `status !== "ignored"` (**SC-005**).
- Filter pill bar includes `"Ocultas (M)"` (`data-testid="pipeline-tab-ignored"`) after `"Rechazadas"`, showing the accurate count of `status === "ignored"` records.
- Selecting `"Ocultas"`:
  - Renders hidden vacancy cards showing `title`, `company_name`, `"Oculta el <fecha>"` (`hidden_at ?? updated_at`), optional `fit_score`, optional `direct_url` link, `"Restaurar"` button, status `<select>` (with `"Oculta"` for `"ignored"`), and `"Eliminar"` button.
  - When `M === 0`, renders a clear Mexican Spanish empty state explaining that vacancies hidden with `"Ocultar"` appear here.
- Changing status from `"ignored"` to `"saved"`, `"applied"`, `"interviewing"`, or `"rejected"` removes the entry from `"Ocultas"` immediately and moves it to the selected active stage while preserving `fit_score`.
