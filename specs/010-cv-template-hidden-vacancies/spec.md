# Feature Specification: Professional Profile Template for AI CVs & Hidden Vacancies Recovery

**Feature Branch**: `010-cv-template-hidden-vacancies`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "In the cv, add a template to know how to structure the professional information for the ai cvs. And add a way to see the vacancies that were hidden"

## Clarifications

### Session 2026-12-01

- Q: How should the professional information template be presented in the interface, and what file format should copying and downloading produce? → A: Visual section-by-section guide in the UI (showing required/optional fields and Mexican examples), with an annotated `.yaml` template (inline Spanish field guidance and Mexican early-career examples) produced on copy and `.yaml` download.
- Q: How should the quick-access control in the search feed open the hidden vacancies list without disrupting the user's current search session? → A: Quick-access control and hide notification open an in-place drawer or modal over the search feed, while the application tracking area also provides the dedicated "Ocultas" view.
- Q: What level of job information should be stored and shown for hidden vacancies from past sessions? → A: Compact summary metadata (title, company, date hidden, match score if available, and original portal link) with Restore, Status Change, and Delete actions.
- Q: When should the hidden-vacancies quick-access control appear in the search view, and which vacancies should its counter represent? → A: Show `"Ocultas (N)"` in the search area whenever at least 1 vacancy is manually hidden locally (`N` = total manually hidden vacancies), and hide the control when `N = 0`.
- Q: How should the hide/discard action and status be labeled across search cards, detail views, and the tracking board so users immediately understand where hidden vacancies go? → A: Standardize everywhere on **"Ocultar"** (action), **"Oculta"** (status option), and **"Ocultas"** (drawer, tab, and counter) (replacing earlier `"Descartar"` / `"Descartada"` labels).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View, Copy, and Download a Professional Information Template for AI CVs (Priority: P1)

As a candidate preparing my career data for AI-tailored CVs, I want to see a clear, structured template inside the CV section showing exactly which sections, fields, and formatting conventions the AI expects, so I can organize my background accurately without guessing or breaking the structure.

**Why this priority**: Candidates cannot get high-quality AI-generated CVs if they do not know how to structure their experience, projects, skills, education, certifications, and academic achievements. Making a reference template immediately discoverable removes onboarding friction and prevents formatting errors.

**Independent Test**: Open the CV section and profile editor, access the professional information structure template, inspect all documented sections and example entries, copy the template to the clipboard, and download a template copy without altering any existing saved profile data.

**Acceptance Scenarios**:

1. **Given** a candidate is in the CV section or master profile editor, **When** they open the option to view the professional information template, **Then** they see a visual section-by-section guide displaying every supported section (personal details, professional summary, categorized technical skills, languages, work/internship experience with impact-oriented achievements, projects, education, certifications, and academic achievements), clearly indicating required vs. optional fields along with brief Mexican early-career examples and field guidance in Spanish.
2. **Given** the candidate is viewing the template, **When** they choose to copy the template, **Then** the full annotated YAML template (with Spanish field guidance comments and Mexican examples) is copied to their clipboard and they receive clear confirmation feedback.
3. **Given** the candidate wants to prepare their information offline before uploading it, **When** they choose to download the template, **Then** a ready-to-edit annotated `.yaml` template file downloads to their device without modifying their currently saved profile.

---

### User Story 2 - Apply Template Structure into the Profile Editor Safely (Priority: P2)

As a candidate who either cleared their profile, uploaded malformed content, or wants a clean starting skeleton inside the editor, I want to insert or reset to the canonical template directly in the editor with protection against accidental data loss, so I can start fresh without losing work unintentionally.

**Why this priority**: While viewing, copying, and downloading cover reference and offline preparation, being able to restore a valid starting structure directly inside the editor saves time when a candidate wants to rebuild their profile from scratch.

**Independent Test**: Open the master profile editor with existing unsaved or saved content, trigger "load template", verify a confirmation prompt warns before replacing existing content, confirm replacement, and verify the editor loads a valid structured profile ready to customize and save.

**Acceptance Scenarios**:

1. **Given** a candidate has existing content in the master profile editor, **When** they choose to load the starter template into the editor, **Then** the system asks for explicit confirmation before overwriting their current content.
2. **Given** the candidate confirms loading the template, **When** the template is inserted into the editor, **Then** all required sections pass validation immediately so the candidate can edit their details and save right away.
3. **Given** the candidate cancels the overwrite confirmation, **When** the prompt closes, **Then** their existing profile content remains completely untouched.

---

### User Story 3 - View and Restore Hidden Vacancies (Priority: P1)

As a candidate browsing job listings, when I hide vacancies from search results (or change a tracked vacancy's status to hidden), I want a dedicated place to inspect all hidden vacancies and restore any of them if I change my mind or hid one by mistake, so no opportunity is permanently lost or unreachable.

**Why this priority**: Currently, once a candidate hides a vacancy (formerly referred to as `"Descartar"` / `"Descartada"`), it vanishes from both the live search results and the application tracking board with no way to recover it. Giving users visibility and reversibility over hidden vacancies restores trust and control.

**Independent Test**: Hide one or more vacancies from search results (or change an application status to `"Oculta"`), open the `"Ocultas"` view, verify the hidden vacancies appear with their key details and count, and restore one vacancy so it becomes visible in active search results again.

**Acceptance Scenarios**:

1. **Given** a candidate has hidden one or more vacancies from search results, **When** they navigate to the application tracking area and select the `"Ocultas"` view, **Then** they see a list of all hidden vacancies showing title, company, date hidden, and original portal link, along with an accurate counter of hidden items.
2. **Given** a candidate is viewing a hidden vacancy, **When** they click `"Restaurar"` (Restore), **Then** the vacancy is removed from the hidden list, remains absent from active pipeline stages unless saved/applied, and becomes eligible to appear in live search results again.
3. **Given** a candidate changes a hidden vacancy's status directly to `"Guardada"` (Saved) or `"Postulada"` (Applied), **When** the status updates, **Then** the vacancy moves immediately out of `"Ocultas"` into the corresponding active tracking category.
4. **Given** the candidate has zero hidden vacancies, **When** they open `"Ocultas"`, **Then** they see a clear empty state explaining that vacancies hidden from search results will appear there.

---

### User Story 4 - Discover Hidden Vacancies Directly from the Search Feed (Priority: P2)

As a candidate actively searching for jobs, I want clear awareness and quick access from the search results area whenever vacancies are currently hidden (whether hidden by me or hidden because I already applied), so I can inspect or unhide them without hunting through menus.

**Why this priority**: Candidates often realize they hid a vacancy while still on the search screen. Providing a subtle, non-intrusive link or indicator from the search area makes recovery effortless while keeping the main feed clean.

**Independent Test**: Hide at least one vacancy while viewing search results, observe the subtle `"Ocultas (N)"` access control, activate it to inspect hidden vacancies in place, and verify both manually hidden vacancies and applied-hidden vacancies can be surfaced cleanly.

**Acceptance Scenarios**:

1. **Given** a candidate hides a vacancy from the live search list, **When** the vacancy disappears from the active feed, **Then** the user sees immediate confirmation (with an option to undo) and a persistent `"Ocultas (N)"` quick-access control in the search area (visible whenever at least 1 vacancy is manually hidden locally, hidden when 0) that opens their hidden vacancies list in an in-place drawer or modal without leaving or resetting their search results.
2. **Given** the candidate has enabled the option to hide applied vacancies in search results, **When** applied vacancies are hidden from the active feed, **Then** the candidate can clearly distinguish between vacancies hidden via the "Ocultar postuladas" toggle (reversible in one click on the filter bar) and vacancies manually hidden via `"Ocultar"` (accessible and restorable from `"Ocultas"`).
3. **Given** all vacancies in the current search results have been hidden, **When** no active cards remain in the feed, **Then** the empty state offers a direct action to view `"Ocultas"` or reset visibility filters.

---

### Edge Cases

- What happens when a candidate restores a vacancy that is not part of the current live search results (e.g., from an earlier search session)? Restoring it removes its hidden flag locally and notifies the candidate that it will appear again in future matching searches, without crashing or showing a broken card.
- What happens when a candidate hides a vacancy while viewing its details in a split pane or mobile drawer? Selection safely advances or clears without leaving stale hidden vacancy details stuck open, and the candidate can still access the hidden list to undo the action.
- What happens when a candidate copies or downloads the CV template while offline? Viewing, copying, and downloading the template work completely offline on the user's device with zero server dependency.
- What happens if a candidate has an existing valid or invalid draft in the profile editor and clicks to view the template? Viewing the template in a non-destructive reference view never alters or invalidates the current editor draft.
- What happens when a candidate permanently deletes a hidden vacancy from their local tracking list? Deleting it removes the record entirely from local tracking (which also clears its hidden flag), behaving consistently with other pipeline deletions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The CV area and master profile editor MUST provide an easily discoverable "Plantilla de estructura" (Structure Template) visual section-by-section guide explaining how to organize professional information for AI-generated CVs.
- **FR-002**: The professional information template MUST document every canonical section supported by AI CV generation: personal information, professional summary, categorized technical skills, languages, work/internship experience (emphasizing action-result/STAR highlights), projects, education, certifications, and academic achievements.
- **FR-003**: Users MUST be able to view the visual guide (including required vs. optional field indicators, realistic Mexican early-career examples, and concise Spanish field guidance) without modifying their saved profile.
- **FR-004**: Users MUST be able to copy the annotated YAML template (with inline Spanish guidance comments and Mexican examples) to their clipboard in one click and download it as a ready-to-edit `.yaml` file directly from their browser without server storage.
- **FR-005**: Users MUST be able to load the starter template into the master profile editor; if the editor already contains modified or existing content, the system MUST require explicit confirmation before overwriting.
- **FR-006**: All candidate profile templates, edits, and hidden vacancy records MUST remain strictly local on the user's device, requiring no account registration and transmitting zero candidate personal data to persistent server storage.
- **FR-007**: The application tracking area MUST include a dedicated filter/view for hidden vacancies (`"Ocultas"`) displaying the accurate count of hidden items alongside active tracking stages without inflating active application counts.
- **FR-008**: Each entry in the `"Ocultas"` view MUST display compact summary metadata—vacancy title, company name, date hidden (if recorded), match score (when available), and direct link to the original job posting (when available)—without persisting full job descriptions locally, alongside actions to restore, change status, or delete.
- **FR-009**: Users MUST be able to restore (`"Restaurar"`) any hidden vacancy in one click so it is no longer excluded from live search results, or reassign it to another tracking status (such as `"Guardada"` or `"Postulada"`).
- **FR-010**: When a candidate hides a vacancy from search results, the system MUST provide clear, immediate feedback (with an undo action) and show an `"Ocultas (N)"` quick-access control in the search area whenever `N >= 1` manually hidden vacancies exist locally (hiding the control when `N = 0`) that opens the hidden vacancies list in an in-place drawer or modal without losing the active search session.
- **FR-011**: When search results yield zero visible vacancies solely because matching vacancies are hidden or filtered as applied, the empty state MUST provide a direct action to view `"Ocultas"` or unhide applied listings.
- **FR-012**: All user-facing labels, guidance, empty states, and confirmations MUST be written in natural Mexican Spanish and standardize the hide/hidden terminology on `"Ocultar"` (action), `"Oculta"` (status option), and `"Ocultas"` (recovery view and counter) across search cards, detail views, and the tracking board.

### Key Entities

- **Professional Information Template**: A read-only reference blueprint defining the required and optional sections, field names, and formatting conventions (such as STAR-style impact bullets and Mexican academic/internship examples) used to feed AI CV generation.
- **Hidden Vacancy Record**: A locally stored vacancy tracking entry whose status (`"Oculta"`) indicates the candidate chose to hide it from search results, preserving compact summary metadata (unique vacancy identifier, title, company, optional match score, direct link, and hidden/updated timestamps) without full job descriptions so it can be reviewed, restored, reclassified, or deleted across sessions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of users opening the CV section or master profile editor can locate, read, copy, or download the professional information structure template in 2 clicks or fewer.
- **SC-002**: Users preparing a new profile using the provided template achieve valid structure recognition on their first save/upload attempt without manual syntax troubleshooting.
- **SC-003**: 100% of vacancies marked as hidden (`"Oculta"`) appear immediately in `"Ocultas"` with an accurate count and can be restored to active eligibility in a single click.
- **SC-004**: Restoring a hidden vacancy that is present in the active search session makes it reappear in the search feed immediately (under 1 second) without requiring a page reload or re-search.
- **SC-005**: Active application tracking metrics (Saved, Applied, Interviewing, Rejected totals) remain unaffected by the number of hidden vacancies.

## Assumptions

- The CV professional information template reflects the existing canonical profile schema already accepted by the profile editor and AI CV generator (rather than inventing an incompatible schema), making it immediately usable for both manual editing and file upload.
- "Hidden vacancies" primarily refers to vacancies that candidates explicitly hide via `"Ocultar"` from search results or mark as `"Oculta"` in tracking (previously invisible everywhere), while vacancies hidden via the `"Ocultar postuladas"` search toggle remain accessible both by toggling that filter off and in the `"Postuladas"` stage of the tracking view.
- All new features preserve the platform's privacy guarantee: no login walls, no server-side candidate tables, and full offline functionality for viewing templates and managing locally hidden vacancies.
- Visual presentation will follow the platform's existing light, minimalist interface patterns and Mexican Spanish localization.
