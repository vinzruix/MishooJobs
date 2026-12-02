# Bug Verification: CV Section Subtitles and Category Labels in English CVs

- **Slug**: cv-english-subtitles
- **Tested**: 2026-12-01T21:34:00-06:00
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

Automated reproduction and regression checks confirm that CVs with `language: "en"` now render English section subtitles, Page 2 / `(cont.)` headers, inline labels (`Technologies:`), and localized skill category names (`Databases:`, `Tools & Cloud:`) across all three CV templates (`TechnicalHighDensity`, `ClassicATS`, `ModernExecutive`) as well as plain ATS and Markdown exports, with zero regressions across frontend or backend suites.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix, UI templates & exporters) | `cd frontend && npx vitest run tests/components/LiveCVViewer.test.tsx tests/services/ats_exporter.test.ts` | pass | Automated equivalent of reproduction steps 3–4: rendered `language: "en"` CV from Dexie across all 3 templates, verified 2-page English headers (`Page 2`, `Work Experience (cont.)`), localized skill categories, and English plain-ATS/Markdown exports (17 tests passed). |
| New / updated backend tests | `.venv/bin/pytest backend/tests/test_cv_service.py -v` | pass | Verified English prompt construction instructs `skills_categorized` key localization for both tailored and role CV generation (12 tests passed). |
| Frontend regression suite | `cd frontend && npm test -- --run` | pass | 29 test files, 208 tests passed (Spanish CVs and all existing views unaffected). |
| Backend regression suite | `.venv/bin/pytest backend/tests/ -q` | pass | 68 tests passed offline. |
| Type-check & production build | `cd frontend && npx tsc --noEmit && npm run build` | pass | Zero TypeScript errors; Vite production bundle built cleanly. |
| Live `agy` CLI generation | Live AI subprocess call | skipped | Not run against live `agy` CLI per offline testing policy (`GEMINI.md`); prompt construction verified with mocked `_run_cli_subprocess`. |

## Output Excerpts

```text
# Targeted frontend CV tests
 ✓ tests/services/ats_exporter.test.ts (3 tests) 3ms
 ✓ tests/components/LiveCVViewer.test.tsx (14 tests) 372ms
 Test Files  2 passed (2)
      Tests  17 passed (17)

# Full frontend suite + tsc + vite build
 Test Files  29 passed (29)
      Tests  208 passed (208)
✓ 2255 modules transformed.
✓ built in 1.94s

# Targeted backend CV service tests
12 passed, 1 warning in 0.64s

# Full backend regression suite
68 passed, 1 warning in 10.14s
```

## Residual Risks

- Live `agy` CLI AI responses were mocked in offline backend tests; if the LLM outputs an unexpected custom Spanish skill category key not covered by `SKILL_CATEGORY_EN_MAP` in `frontend/src/services/cv_labels.ts`, that unmapped key would remain verbatim unless regenerated under the updated prompt.
- Browser print-to-PDF layout was not manually inspected in a live browser window, though `LiveCVViewer.test.tsx` verified DOM structure and `Page 2` / `(cont.)` labels under `useCVPagination`.

## Recommendation

Close the bug — verified end-to-end across all three CV templates, ATS/Markdown exporters, TypeScript compilation, production build, and frontend/backend regression suites.
