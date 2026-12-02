# Bug Assessment: CV Section Subtitles and Category Labels Remain in Spanish When Generated in English

- **Slug**: cv-english-subtitles
- **Created**: 2026-12-01T20:54:00-06:00
- **Source**: pasted text (+ attached screenshot)
- **Verdict**: valid
- **Severity**: medium

## Report (verbatim or summarized)

> "Okay, when i generate a cv in English. The subtitles like "Contacto" does not change to english. This happens in all the 3 cv templates"

Attached screenshot (`TechnicalHighDensity` template rendered for an English CV) shows English candidate content (`1 year`, `Spanish / Native`, `English / B1+ Intermediate`, English bullet points) paired with Spanish section subtitles (`CONTACTO`, `HABILIDADES TÉCNICAS`, `IDIOMAS`, `EXPERIENCIA LABORAL`, `PROYECTOS DESTACADOS`, `EDUCACIÓN`, `CERTIFICACIONES`, `LOGROS ACADÉMICOS`) as well as Spanish skill category keys (`Bases de Datos:`, `Herramientas & Cloud:`).

## Symptom

When a user generates a CV with `language: "en"` (via either the vacancy tailoring modal or the role archetype modal), the AI translates the candidate's content into English, but all rendered section headings, continuation headings, inline template labels (such as `Tecnologías:` and `Pág. 2`), and exported ATS/Markdown section headings remain hardcoded in Spanish across all three CV templates (`TechnicalHighDensity`, `ClassicATS`, `ModernExecutive`) and the ATS clipboard exporters. In addition, default skill category keys returned by the backend AI prompt (`Bases de Datos`, `Herramientas & Cloud`) also appear in Spanish.

## Reproduction

1. Open MishooJobs with a populated Master Profile in IndexedDB.
2. Open either `VacancyTailorModal` (`Adaptar CV`) or `RoleArchetypeModal`, toggle the target language selector to English (`language: "en"`), and generate a CV.
3. View the generated CV in `LiveCVViewer` and switch across all three templates:
   - **Alta Densidad (2 col)** (`TechnicalHighDensity`): Section subtitles render as `CONTACTO`, `HABILIDADES TÉCNICAS`, `IDIOMAS`, `EXPERIENCIA LABORAL`, `PROYECTOS DESTACADOS`, `EDUCACIÓN`, `CERTIFICACIONES`, `LOGROS ACADÉMICOS` (plus `Bases de Datos:` / `Herramientas & Cloud:` skill keys and `Pág. 2` on page 2).
   - **Clásico ATS** (`ClassicATS`): Section subtitles render as `RESUMEN PROFESIONAL`, `EXPERIENCIA LABORAL`, `PROYECTOS TÉCNICOS`, `HABILIDADES TÉCNICAS`, `EDUCACIÓN`, `CERTIFICACIONES`, `LOGROS ACADÉMICOS`, `IDIOMAS`, `Tecnologías:`, and `Pág. 2`.
   - **Ejecutivo** (`ModernExecutive`): Section subtitles render as `PERFIL PROFESIONAL`, `TRAYECTORIA PROFESIONAL`, `PROYECTOS & SOLUCIONES TÉCNICAS`, `COMPETENCIAS TÉCNICAS`, `EDUCACIÓN`, `CERTIFICACIONES`, `LOGROS ACADÉMICOS`, `IDIOMAS`, and `Pág. 2`.
4. (Secondary) Click `Copiar Texto ATS` or `Copiar Markdown (GFM)` in `LiveCVViewer`: `exportToPlainATS` and `exportToMarkdown` also emit Spanish section headers (`INFORMACIÓN DE CONTACTO`, `RESUMEN PROFESIONAL`, etc.).

## Suspected Code Paths

- `frontend/src/components/templates/TechnicalHighDensity.tsx:11-27,184,202,214,259,277,305-309,452,475` — `TemplateProps` has no `language` prop; `SECTION_CONTINUED_LABELS`, `Pág. 2`, and all left/right section headings are hardcoded Spanish string literals.
- `frontend/src/components/templates/ClassicATS.tsx:10-16,124,171,185-189,236,264,332,352,369` — `SECTION_CONTINUED_LABELS`, `Pág. 2`, `Tecnologías:`, and all section headings are hardcoded Spanish string literals.
- `frontend/src/components/templates/ModernExecutive.tsx:10-15,164,204,228,242-245,337,353,424,448,470` — `SECTION_CONTINUED_LABELS`, `Pág. 2`, and all section headings are hardcoded Spanish string literals.
- `frontend/src/components/LiveCVViewer.tsx:136-142,438-454` — Loads `GeneratedResumeRecord` (which already stores `language: "es" | "en"` per `frontend/src/types/resume.ts:66`), but does not pass `resume.language` into `templateProps` or into `exportToPlainATS` / `exportToMarkdown`.
- `frontend/src/services/ats_exporter.ts:8-229` — `exportToPlainATS` and `exportToMarkdown` accept only `GeneratedCVContent` (no `language` parameter) and hardcode Spanish section headings, `Ubicación:`, `Tecnologías:`, and `Enlace`.
- `backend/src/mishoojobs/services/agy_ai_client.py:237-242,305-310` — `TAILORED_CV_PROMPT_TEMPLATE` and `ROLE_CV_PROMPT_TEMPLATE` hardcode `"Bases de Datos"` and `"Herramientas & Cloud"` (and `"Ene 2024 - Presente"`) in the JSON schema example without instructing the model to translate `skills_categorized` keys into `{language_label}`.

## Root Cause Hypothesis

The CV data model (`GeneratedResumeRecord.language` in `frontend/src/types/resume.ts:66`) already records whether a resume was generated in `"es"` or `"en"`, and the generation modals pass `language` to the backend, but internationalization stops at the AI-generated JSON fields. Neither `LiveCVViewer` nor `TemplateProps` forwards `resume.language` to the three CV template components or to `ats_exporter.ts`, and all three templates plus both exporters embed hardcoded Spanish string literals for section headings, continuation labels, `Pág. 2` page indicators, and inline labels (`Tecnologías:`). Additionally, the backend AI prompt templates in `agy_ai_client.py` hardcode Spanish category names (`"Bases de Datos"`, `"Herramientas & Cloud"`) in the example schema without directing the model to localize skill category labels when generating in English. Confidence: high.

## Proposed Remediation

**Preferred**: Introduce a centralized CV localization dictionary (e.g., `frontend/src/services/cv_labels.ts` keyed by `"es" | "en"`) and thread `language?: "es" | "en"` (defaulting to `"es"` for backward compatibility) through `TemplateProps`, `LiveCVViewer`, all three CV templates, and `ats_exporter.ts`:
1. **Shared CV Labels Map (`frontend/src/services/cv_labels.ts`)**: Define `CVLocaleLabels` for `"es"` and `"en"` covering every template heading (`Contacto` / `Contact`, `Resumen Profesional` / `Professional Summary`, `Perfil Profesional` / `Professional Profile`, `Habilidades Técnicas` / `Technical Skills`, `Competencias Técnicas` / `Technical Competencies`, `Idiomas` / `Languages`, `Experiencia Laboral` / `Work Experience`, `Trayectoria Profesional` / `Professional Experience`, `Proyectos Destacados` / `Featured Projects`, `Proyectos Técnicos` / `Technical Projects`, `Proyectos & Soluciones Técnicas` / `Projects & Technical Solutions`, `Educación` / `Education`, `Certificaciones` / `Certifications`, `Logros Académicos` / `Academic Achievements`), continuation headings `(cont.)`, inline labels (`Tecnologías:` / `Technologies:`, `Pág. 2` / `Page 2`, `Ubicación:` / `Location:`, `Enlace` / `Link`), and a helper `localizeSkillCategory(category, language)` that maps known Spanish keys (`"Bases de Datos"` → `"Databases"`, `"Herramientas & Cloud"` → `"Tools & Cloud"`, etc.) when `language === "en"` so previously generated English CVs in IndexedDB also render cleanly without regeneration.
2. **Forward `resume.language` in `LiveCVViewer`**: Add `language?: "es" | "en"` to `TemplateProps` (`TechnicalHighDensity.tsx`), pass `language: resume.language` in `LiveCVViewer.tsx:438-446`, and pass `resume.language` to `exportToPlainATS(hydratedContent, resume.language)` and `exportToMarkdown(hydratedContent, resume.language)` in `LiveCVViewer.tsx:139-141`.
3. **Update all 3 Templates & ATS Exporter**: Replace hardcoded Spanish strings in `TechnicalHighDensity.tsx`, `ClassicATS.tsx`, `ModernExecutive.tsx`, and `ats_exporter.ts` with lookups from the shared labels helper.
4. **Update Backend AI Prompts (`agy_ai_client.py`)**: Instruct the model in `TAILORED_CV_PROMPT_TEMPLATE` and `ROLE_CV_PROMPT_TEMPLATE` to translate `skills_categorized` keys and date periods (e.g., `Presente` vs `Present`) into `{language_label}` when generating in English.

**Alternatives**:
- *Frontend-only translation without touching `agy_ai_client.py`*: Simpler and avoids prompt changes, relying solely on `localizeSkillCategory` in the templates/exporters. However, if the AI invents an unmapped Spanish category name, it would not be translated; updating both the prompt and adding the frontend mapping covers both new and already-saved CVs.

**Files likely to change**:
- `frontend/src/services/cv_labels.ts` (new shared label/category localization helper)
- `frontend/src/components/LiveCVViewer.tsx`
- `frontend/src/components/templates/TechnicalHighDensity.tsx`
- `frontend/src/components/templates/ClassicATS.tsx`
- `frontend/src/components/templates/ModernExecutive.tsx`
- `frontend/src/services/ats_exporter.ts`
- `backend/src/mishoojobs/services/agy_ai_client.py`
- `frontend/tests/components/LiveCVViewer.test.tsx`
- `frontend/tests/services/ats_exporter.test.ts`
- `backend/tests/test_cv_service.py`

**Tests to add or update**:
- `LiveCVViewer.test.tsx`: Render a `GeneratedResumeRecord` with `language: "en"` across all three templates (`technical_high_density`, `classic_ats`, `modern_executive`), including 2-page continuation headers and `skills_categorized` with `"Bases de Datos"` / `"Herramientas & Cloud"`, asserting English headings and zero Spanish section titles. Verify `language: "es"` preserves existing Spanish headings.
- `ats_exporter.test.ts`: Test `exportToPlainATS(cv, "en")` and `exportToMarkdown(cv, "en")` emit English section headers (`CONTACT INFORMATION`, `WORK EXPERIENCE`, `SKILLS`, etc.), while default/`"es"` preserves Spanish assertions.
- `test_cv_service.py`: Verify English CV prompt construction instructs `skills_categorized` key localization (offline unit test).

## Risks & Considerations

- **Backward compatibility for existing callers/tests**: Defaulting `language` to `"es"` in `TemplateProps`, `exportToPlainATS`, and `exportToMarkdown` ensures all existing Spanish CVs and tests continue working without breaking signatures.
- **Line-wrapping / pagination parity**: English headings (e.g., `WORK EXPERIENCE`, `PROFESSIONAL SUMMARY`, `ACADEMIC ACHIEVEMENTS`) have slightly different character widths than Spanish equivalents; because `useCVPagination` re-measures DOM blocks via `depsKey`, adding `language` to `depsKey` in all three templates ensures pagination recalculates cleanly.
- **Inline edits in `LiveCVViewer`**: Section headings are static (not `contentEditable`), so only display strings change; candidate-edited content in `content` remains untouched.
- **App UI chrome vs. CV document content**: Per `GEMINI.md`, the application UI itself is in Mexican Spanish; toolbar controls (`Volver`, `Descargar PDF`, `Vista 1 página`) and the non-printable `CVPageSheet` screen divider (`Página 2 de 2`) should stay in Spanish, while everything inside the printable CV document (including `Pág. 2` -> `Page 2`) should match `resume.language`.

## Open Questions

- None. (`GeneratedResumeRecord.language` is already typed as `"es" | "en"` and persisted in Dexie.)
