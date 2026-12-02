# Quickstart Validation Guide: CV Structure Template & Hidden Vacancies Recovery

**Feature**: `010-cv-template-hidden-vacancies`  
**Prerequisites**:
- Node.js 20+ & npm dependencies installed (`cd frontend && npm install`)
- Python 3.12+ virtual environment (`.venv`) for backend suite verification

---

## 1. Automated Verification Commands (100% Offline)

Run all frontend unit/component tests, TypeScript checks, production build, and backend tests offline:

```bash
# Frontend TypeScript check & production bundle
cd frontend
npx tsc --noEmit
npm run build

# Frontend test suite (Vitest + fake-indexeddb)
npm test -- --run
cd ..

# Backend test suite (unchanged baseline verification)
.venv/bin/pytest backend/tests/ -v
```

**Expected Outcome**:
- Zero TypeScript errors (`noImplicitAny: true`).
- Production build succeeds cleanly.
- All frontend Vitest suites pass offline with zero network calls.
- All backend Pytest tests pass.

---

## 2. End-to-End Validation Scenarios

### Scenario A: View, Copy, and Download the Professional Profile Template (US1)
1. Start the frontend (`cd frontend && npm run dev`) and navigate to the **CVs** tab (`ResumeLibraryView`).
2. Click **"Plantilla de estructura"** (`<= 2` clicks per **SC-001**).
3. Verify [ProfileTemplateModal](contracts/cv-profile-template-contract.md) displays all 9 canonical sections (`personal_info`, `about_me`, `tech`, `languages`, `experience`, `projects`, `education`, `certificates`, `logros_academicos`) with required/optional badges, Mexican examples, and Spanish guidance.
4. Click **"Copiar plantilla YAML"** and verify clipboard contents match the annotated YAML template and a confirmation toast appears.
5. Click **"Descargar .yaml"** and verify `plantilla_perfil_maestro.yaml` downloads without modifying `db.master_profile`.
6. Open **"Editar Perfil Maestro"**, click **"Plantilla de estructura"** inside the editor, and verify the existing editor draft remains unchanged while viewing/copying/downloading.

### Scenario B: Load Starter Template Safely into Editor (US2)
1. Open **Perfil** (`MasterProfileEditor`) with existing or modified YAML text in the textarea.
2. Click **"Cargar plantilla"** (or **"Usar en el editor"** from the structure guide).
3. Verify the overwrite confirmation dialog (`¿Reemplazar contenido actual?`) appears.
4. Click **Cancelar** and verify the existing YAML draft is untouched.
5. Re-trigger **"Cargar plantilla"** and confirm replacement.
6. Verify the editor loads the annotated template, displays **"Estructura válida"**, and saves cleanly to IndexedDB (**SC-002**).

### Scenario C: Hide, Undo, Inspect In-Place, and Restore Vacancies (US3 & US4)
1. Run a vacancy search on the **Vacantes** tab (or load streamed results).
2. Click **"Ocultar"** on a vacancy card (or in the detail pane).
3. Verify:
   - The vacancy disappears from the search feed in `<16ms` and split-pane selection safely advances/clears.
   - A Sonner toast (`"Vacante ocultada"`) appears with a **"Deshacer"** button; clicking **"Deshacer"** restores the vacancy immediately.
   - Hiding again updates the `"Ocultas (1)"` button in the search filter bar (hidden when `0`, visible when `>= 1`).
4. Click **"Ocultas (1)"** to open `HiddenVacanciesDrawer` over the active search without losing search results or filters.
5. Verify the entry shows title, company, hidden date, optional match score, and original portal link.
6. Click **"Restaurar"** and verify the vacancy immediately reappears in the active search feed (`<1s`, **SC-004**), and `"Ocultas (1)"` disappears when count returns to `0`.

### Scenario D: Pipeline `"Ocultas"` Tab & Status Reclassification (US3 & SC-005)
1. Hide 1 vacancy from search and save 1 vacancy (`"Guardada"`).
2. Navigate to **Postulaciones** (`PipelineView`).
3. Verify header count reads `Postulaciones (1)` (hidden vacancies excluded per **SC-005**).
4. Click **"Ocultas (1)"** tab and verify the hidden vacancy card renders with `"Oculta"` status option and `"Restaurar"` / `"Eliminar"` actions.
5. Change the hidden vacancy's status dropdown from `"Oculta"` to `"Guardada"` (or `"Postulada"`).
6. Verify it immediately leaves `"Ocultas (0)"` and increments active tracking (`Postulaciones (2)`).

### Scenario E: All Results Hidden Empty State (US4 & FR-011)
1. Hide every visible vacancy in an active search feed.
2. Verify the empty state explains that matching vacancies are hidden and surfaces a direct **"Ver ocultas (N)"** button instead of the initial search prompt.
