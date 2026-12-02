# Data Model: Professional Profile Template & Hidden Vacancies Recovery

**Feature**: `010-cv-template-hidden-vacancies`  
**Date**: 2026-12-01  
**Scope**: Client-side TypeScript types, template guide metadata, and Dexie.js (`mishoojobs_local_db` v2) records. Zero backend PostgreSQL schema changes.

---

## 1. Professional Information Template Entities

### 1.1 `ProfileTemplateFieldSpec`
Describes an individual field inside a canonical `MasterProfileData` section for visual rendering in `ProfileTemplateModal`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `key` | `string` | Yes | Exact YAML key name (e.g., `full_name`, `highlights`, `gpa`). |
| `label` | `string` | Yes | Human-readable Spanish field label. |
| `required` | `boolean` | Yes | Whether the field is required (`Obligatorio`) or optional (`Opcional`). |
| `guidance` | `string` | Yes | Concise Mexican Spanish instruction on expected format/content. |
| `example` | `string` | Yes | Realistic Mexican early-career example value. |

### 1.2 `ProfileTemplateSectionSpec`
Describes one of the 9 canonical root sections of `MasterProfileData`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `keyof MasterProfileData` | Yes | Exact YAML root key (`personal_info`, `about_me`, `tech`, `languages`, `experience`, `projects`, `education`, `certificates`, `logros_academicos`). |
| `title` | `string` | Yes | Spanish section heading (e.g., `"Información Personal"`, `"Experiencia Laboral y Prácticas"`). |
| `required` | `boolean` | Yes | Whether the section/entries are required (`Obligatoria`) vs. optional content (`Opcional`, e.g., `certificates: []`, `logros_academicos: []`). Note: `parseAndValidateYAML` still requires all 9 root YAML keys to exist (empty lists `[]` are valid). |
| `summary` | `string` | Yes | Spanish explanation of how AI CV generation uses this section. |
| `tip` | `string \| undefined` | No | Optional best-practice callout (e.g., STAR action-result formula for `highlights`, or completeness rule requiring >= 1 `experience` or `projects`). |
| `fields` | `ProfileTemplateFieldSpec[]` | Yes | Ordered field specifications documented under this section. |
| `yamlSnippet` | `string` | Yes | Clean, indented YAML snippet illustrating the section syntax. |

### 1.3 Canonical Annotated YAML Blueprint (`ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML`)
- Stored as a constant string in `frontend/src/services/master_profile_template.ts`.
- Contains all 9 canonical sections with inline `#` Spanish field comments and Mexican early-career examples.
- **Validation invariant**: `parseAndValidateYAML(ANNOTATED_MASTER_PROFILE_TEMPLATE_YAML).valid === true` and `MasterProfileSchema.model_validate(parsed)` succeeds on the backend.

---

## 2. Hidden Vacancy Entities (`frontend/src/types/application.ts` & Dexie `db.applications`)

### 2.1 `ApplicationStatus` (Unchanged Internal Enum, Standardized UI Labels)

| Internal Value | UI Label (Mexican Spanish) | Included in `APPLIED_STATUSES` | Included in Active Pipeline Count | Included in `"Ocultas"` View |
|---|---|---|---|---|
| `"saved"` | `"Guardada"` / `"Guardadas"` | No | Yes | No |
| `"applied"` | `"Postulada"` / `"Postuladas"` | Yes | Yes | No |
| `"interviewing"` | `"En Entrevista"` | Yes | Yes | No |
| `"rejected"` | `"Rechazada"` / `"Rechazadas"` | Yes | Yes | No |
| `"offer"` | `"Oferta"` | Yes | Yes | No |
| `"ignored"` | `"Oculta"` / `"Ocultas"` | No | **No** | **Yes** |
| `"new"` | — | No | Yes (legacy fallback) | No |

### 2.2 `ApplicationRecord` (Extended with Optional `hidden_at`)
Stored locally in Dexie table `applications` (`vacancy_fingerprint, status, updated_at`). No Dexie version bump is needed because `hidden_at` is an unindexed optional property.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `vacancy_fingerprint` | `string` | Yes (PK) | Canonical SHA-256 vacancy identifier shared across merged portals. |
| `title` | `string` | Yes | Vacancy title for compact display in Pipeline / `"Ocultas"`. |
| `company_name` | `string` | Yes | Company name for compact display. |
| `status` | `ApplicationStatus` | Yes | Current tracking state (`"ignored"` when hidden via `"Ocultar"`). |
| `direct_url` | `string` | Yes | Primary external job link (empty string if unavailable). |
| `fit_score` | `number \| undefined` | No | Cached heuristic/AI match percentage (`0–100`) if available when hidden/saved. |
| `notes` | `string \| undefined` | No | Optional user notes. |
| `applied_at` | `string \| null \| undefined` | No | ISO 8601 timestamp when marked `"applied"`. Preserved across subsequent active stage transitions (e.g., `"applied"` -> `"interviewing"`). |
| `hidden_at` | `string \| null \| undefined` | No | ISO 8601 timestamp when marked `"ignored"` (`"Oculta"`). Falls back to `updated_at` for legacy records created prior to `010`. |
| `updated_at` | `string` | Yes | ISO 8601 timestamp of last status/record update. |

### 2.3 State Transitions for Hidden Vacancies

```text
[Not Tracked] ──(click "Ocultar" / set status "ignored")──▶ [status: "ignored", hidden_at: now]
                                                                 │
   ┌──(click "Restaurar" / "Deshacer" / "Eliminar")──────────────┤
   ▼                                                             │
[Removed from db.applications]                                   │
(Eligible in live search immediately;                            │
 absent from active pipeline stages)                             │
                                                                 ▼
   └──(select "Guardada" | "Postulada" | "En Entrevista" | "Rechazada")──▶ [status: target, hidden_at: null]
                                                                            (Moves immediately out of "Ocultas"
                                                                             into active pipeline stage;
                                                                             retains fit_score & sets applied_at if "applied")
```

### 2.4 Derived Hook Collections (`useApplications`)

- `ignoredSet: Set<string>` — fingerprints where `status === "ignored"` (used by `App.tsx` to exclude manually hidden vacancies from `unignoredVacancies`).
- `hiddenApplications: ApplicationRecord[]` — records where `status === "ignored"`, sorted descending by `hidden_at ?? updated_at`.
- `hiddenManualCount: number` — `hiddenApplications.length`, driving the `"Ocultas (N)"` quick-access pill visibility (`N >= 1`) and Pipeline `"Ocultas (N)"` tab counter.
- `activeApplicationsCount: number` — `applications.filter((a) => a.status !== "ignored").length`, preserving **SC-005** so active tracking totals exclude hidden vacancies.
