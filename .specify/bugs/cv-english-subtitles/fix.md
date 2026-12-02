# Bug Fix: Localize CV Section Subtitles, Continuation Labels, Exporters, and AI Skill Categories for English CVs

- **Slug**: cv-english-subtitles
- **Fixed**: 2026-12-01T20:59:15-06:00
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

Introduced a shared CV localization helper (`frontend/src/services/cv_labels.ts`) and threaded `resume.language` (`"es" | "en"`) from `LiveCVViewer` into all three CV templates (`TechnicalHighDensity`, `ClassicATS`, `ModernExecutive`) and both clipboard exporters (`exportToPlainATS`, `exportToMarkdown`). Also updated `agy_ai_client.py` CV generation prompts to instruct the AI to localize `skills_categorized` keys and period strings into the target language, while preserving backward-compatible translation of legacy Spanish skill category keys (`"Bases de Datos"`, `"Herramientas & Cloud"`) on the client.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `frontend/src/services/cv_labels.ts` | added | Centralized `"es"` / `"en"` CV section headings, continuation suffix, inline labels, and `localizeSkillCategory()` helper. |
| `frontend/src/components/templates/TechnicalHighDensity.tsx` | modified | Added optional `language` prop (`"es"` default) to `TemplateProps`, added `language` to `depsKey`, and replaced hardcoded Spanish headings, `Pág. 2`, continuation labels, and skill category display with `getCVLabels` / `localizeSkillCategory`. |
| `frontend/src/components/templates/ClassicATS.tsx` | modified | Consumed `language` prop, added `language` to `depsKey`, and localized section headings, `Tecnologías:`, `Pág. 2`, continuation labels, and skill categories. |
| `frontend/src/components/templates/ModernExecutive.tsx` | modified | Consumed `language` prop, added `language` to `depsKey`, and localized section headings, `Pág. 2`, continuation labels, and skill categories. |
| `frontend/src/components/LiveCVViewer.tsx` | modified | Forwarded `resume.language` to `templateProps` and to `exportToPlainATS` / `exportToMarkdown`. |
| `frontend/src/services/ats_exporter.ts` | modified | Added optional `language: CVLanguage = "es"` parameter to `exportToPlainATS` and `exportToMarkdown` using `getCVLabels` and `localizeSkillCategory`. |
| `backend/src/mishoojobs/services/agy_ai_client.py` | modified | Updated Rule 6 in `TAILORED_CV_PROMPT_TEMPLATE` and `ROLE_CV_PROMPT_TEMPLATE` to require target-language `skills_categorized` keys and periods. |
| `frontend/tests/components/LiveCVViewer.test.tsx` | added tests | Verified English headings/categories across all 3 templates and English Page 2 / `(cont.)` headers. |
| `frontend/tests/services/ats_exporter.test.ts` | added test | Verified English plain-ATS and Markdown export headers and localized skill categories. |
| `backend/tests/test_cv_service.py` | added test | Verified English tailored and role CV prompts instruct `skills_categorized` key localization. |

## Diff Highlights

- `frontend/src/components/LiveCVViewer.tsx`: Passes `language: resume.language` in `templateProps` and into `exportToPlainATS(hydratedContent, resume.language)` / `exportToMarkdown(hydratedContent, resume.language)`.
- `frontend/src/services/cv_labels.ts`: Maps all template/exporter headings for `"es"` and `"en"` and normalizes known Spanish keys (`"Bases de Datos"` → `"Databases"`, `"Herramientas & Cloud"` → `"Tools & Cloud"`, etc.) via `localizeSkillCategory`.
- `backend/src/mishoojobs/services/agy_ai_client.py`: Rule 6 in both CV prompt templates now specifies: `Redacta TODO el contenido en ese idioma, incluyendo las claves de skills_categorized (por ejemplo, en inglés usa 'Databases' y 'Tools & Cloud' en lugar de 'Bases de Datos' y 'Herramientas & Cloud') y los periodos (ej. 'Present' en inglés, 'Presente' en español).`

## Tests Added or Updated

- `frontend/tests/components/LiveCVViewer.test.tsx::renders English section headings and localized skill categories across all 3 templates when language is 'en'` — Verifies all 3 templates render English headings and localized skill category labels (`Databases:`, `Tools & Cloud:`) with zero Spanish subtitles.
- `frontend/tests/components/LiveCVViewer.test.tsx::renders Page 2 indicator and continuation labels in English when an English CV spans 2 pages` — Verifies `Page 2` and `Work Experience (cont.)` on 2-page English CVs.
- `frontend/tests/services/ats_exporter.test.ts::formats plain ATS text and Markdown in English when language is 'en'` — Verifies `exportToPlainATS` and `exportToMarkdown` emit English headings and localized categories.
- `backend/tests/test_cv_service.py::test_agy_ai_client_english_prompt_instructs_skill_category_localization` — Verifies English prompt instructions for both tailored and role CV generation.

## Local Verification

- Commands run: `cd frontend && npm test -- --run && npx tsc --noEmit` → exit 0, 29 test files passed, 208 tests passed, zero TypeScript errors.
- Commands run: `.venv/bin/pytest backend/tests/test_cv_service.py -v` → exit 0, 12 passed.
- Commands run: `.venv/bin/pytest backend/tests/ -q` → 68 passed.

## Deviations from Assessment

None.

## Follow-ups

- Run `/speckit-bug-test slug=cv-english-subtitles` to perform final verification.
