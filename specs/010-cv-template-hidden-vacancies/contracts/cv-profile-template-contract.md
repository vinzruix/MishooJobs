# Contract: Professional Profile Template for AI CVs

**Feature**: `010-cv-template-hidden-vacancies`  
**Scope**: `frontend/src/services/master_profile_template.ts`, `frontend/src/services/master_profile_service.ts`, `frontend/src/components/ProfileTemplateModal.tsx`, `frontend/src/components/MasterProfileEditor.tsx`, `frontend/src/components/ResumeLibraryView.tsx`

---

## 1. Template Service Contract (`master_profile_template.ts`)

### Exports
- `PROFILE_TEMPLATE_SECTIONS: ProfileTemplateSectionSpec[]`
  - MUST cover all 9 canonical sections of `MasterProfileData` in order:
    `personal_info`, `about_me`, `tech`, `languages`, `experience`, `projects`, `education`, `certificates`, `logros_academicos`.
  - MUST indicate `required` vs. optional status per section and per field.
  - MUST include Mexican Spanish guidance and realistic Mexican early-career examples (e.g., *Becario*, *Prácticas Profesionales*, MX phone `+52 ...`, UNAM/IPN/Tec examples, STAR impact bullets).
- `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML: string`
  - MUST include inline Spanish `#` comments documenting every section and field.
  - MUST validate cleanly via `parseAndValidateYAML(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML).valid === true`.
- `copyProfileTemplateToClipboard(): Promise<boolean>`
  - Copies `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` using `navigator.clipboard.writeText`.
- `downloadProfileTemplateYAML(filename?: string): void`
  - Downloads `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` via client-side `Blob` with default filename `"plantilla_perfil_maestro.yaml"`.

---

## 2. Visual Guide Modal Contract (`ProfileTemplateModal.tsx`)

### Props
```ts
interface ProfileTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyToEditor?: (yamlContent: string) => void;
}
```

### Behavior & UI Requirements
1. **Stacking & Isolation**:
   - Uses `z-[60]` so it opens cleanly above `MasterProfileEditor` (`z-50`) as well as from `ResumeLibraryView`.
   - Opening, browsing, copying, or downloading inside `ProfileTemplateModal` MUST NOT modify `db.master_profile` or any unsaved draft in `MasterProfileEditor`.
   - Pressing `Escape` closes `ProfileTemplateModal` without closing an underlying `MasterProfileEditor` modal.
2. **Section-by-Section Visual Guide**:
   - Renders every entry in `PROFILE_TEMPLATE_SECTIONS` with clear section title, YAML key badge, `"Obligatoria"` / `"Opcional"` indicator, Spanish description, STAR/completeness tip where applicable, and field table/list showing required vs. optional fields and Mexican examples.
3. **Actions**:
   - `"Copiar plantilla YAML"` (`data-testid="copy-template-yaml-btn"`): copies `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML`, updates button state (`"Copiado"`) and triggers a Sonner toast confirmation.
   - `"Descargar .yaml"` (`data-testid="download-template-yaml-btn"`): triggers client-side `.yaml` download (`plantilla_perfil_maestro.yaml`).
   - Conditional `"Usar en el editor"` (`data-testid="apply-template-to-editor-btn"`): rendered only when `onApplyToEditor` is provided (from `MasterProfileEditor`).

---

## 3. Discoverability & Safe Editor Insertion

1. **CV Library (`ResumeLibraryView.tsx`)**:
   - Header action bar AND empty state MUST surface a `"Plantilla de estructura"` button (`data-testid="open-profile-template-btn"`) so users reach the guide in 1 click from `"CVs"`.
2. **Master Profile Editor (`MasterProfileEditor.tsx`)**:
   - Header/side-panel MUST include:
     - `"Plantilla de estructura"` button (`data-testid="editor-view-template-btn"`) opening `ProfileTemplateModal` with `onApplyToEditor`.
     - `"Cargar plantilla"` button (`data-testid="editor-load-template-btn"`) to insert `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML` into the editor.
   - **Overwrite Guard (`FR-005`)**:
     - If `yamlContent.trim().length > 0`, clicking `"Cargar plantilla"` (or `"Usar en el editor"` from the guide) MUST open a confirmation dialog (`data-testid="template-overwrite-confirm-modal"`) warning that current editor content will be replaced.
     - Confirming replaces `yamlContent` with `ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML`, re-runs `parseAndValidateYAML` (resulting in `Estructura válida`), and leaves `db.master_profile` untouched until the user explicitly clicks `"Guardar Perfil Maestro"`.
     - Canceling closes the confirmation dialog with `yamlContent` completely untouched.
