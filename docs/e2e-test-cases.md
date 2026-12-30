# BMS E2E field analysis

This is a work in progress, not an inventory of every field. The initial
inspection used BMS 33.0 in the selected development program. Behavior and
available data can differ by program and permissions. Automated scenarios are
organized by feature under `src/tests/germplasm`, `src/tests/lists`,
`src/tests/inventory`, `src/tests/studies` and `src/tests/crop-administration`.

## Out of scope

Per the user, these flows are not in scope: Study (Single-Site Analysis and
Multi-Site Analysis), Queries (Graphical, Head to Head, Multi-Trait) and
Genotyping (High Density). Rows below for them are historical observations only
and are not pending work. Update this section and the
`bms-application` skill together when scope changes.

## Progress summary

Completed means the listed scenarios have been automated and passed in a
targeted run; it does not mean the whole module is complete. Pending includes
uninspected fields and workflows as well as cases that need suitable fixtures.
No full-suite pass is claimed.

| Module | Automated and passed | Added, pending live verification | Pending or blocked |
|---|---|---|
| Manage Germplasm | Name exact match (including blank and API-observed punctuation), GID single and comma-separated values, inclusive GID Range edges; Search by Germplasm UUID with known, unknown and blank text; merge, coding and inventory-lot dialog checks without submitting. | Add/open/reset smoke flow for each Search by option. | Location of Origin and Breeding Method Name result behavior was inconsistent during live trials; other name match types, remaining Search by filters, boundaries and write workflows. |
| Manage Germplasm Lists | List-name exact and non-exact matches, Parent Folder apply/reset, add/open/reset for all eight Search by options, browse/cancel, opening available lists, and entry GID, number and designation filters. | None for the listed flows. | Per-option data validation, including Parent Folder matching semantics; non-exact designation matches; browse-all with multiple or empty lists; intermittent Feedback dialog timing. |
| Manage Inventory | Lot ID and GID comma-separated known, absent, mixed and invalid values. | Add/open/reset smoke flow for each Search by option. | Per-option data validation and other inventory workflows. |
| Manage Studies | Study-name exact match, means-filter control/reset, browse without selection. | Add/open/reset smoke flow for each Search by option. | Positive means-data results, per-option data validation, selecting studies and details. |
| Single-Site Analysis | Disabled Continue without a study; selecting a study, reviewing options and returning. | Analysis-name validation, factors, trait/covariate combinations and subsequent workflows; investigate observed HTTP 400. |
| Import Datasets | Initial file-upload screen inspected. | Valid and invalid files and upload workflow; empty submission encountered a CSP violation. No automated cases yet. |
| Manage Samples Lists | Access restriction observed. | Inspection and automation blocked by HTTP 403 for the current account. |
| Multi-Site Analysis; Graphical, Head to Head and Multi-Trait Queries; High Density | None. | Inspect accessible flows and automate positive and negative cases. |
| Manage Ontologies | TC001-TC007 on Variables, Properties, Methods and Scales (tabs, filter collapse, default filters, reset all, remove filter, records per page, sort and clear sort) passed in a final full run; TC008 create passed per tab in separate targeted runs. | None. | Edit and delete flows; created `AUTO_*` records are not cleaned up. |
| Manage Crop Settings | TC012 on Locations, Breeding Methods, Germplasm Name Types and Parameters (tabs, filters, reset, remove filter, items per page, sort and clear sort, New dialog open and cancel) passed in targeted runs. | None. | Create, edit and delete flows; Parameters value editing. |
| Manage Program Settings | None. | Inspect accessible flows and automate positive and negative cases. |
| BrAPI sync | Empty-source Next attempted during inspection. | Determine expected validation and investigate HTTP 403; connection and sync remain untested. |

Across modules, test every encountered comma-separated field with multiple
existing, absent and mixed values, plus invalid input where applicable. Optional
Search by controls vary by field type; the new smoke flows verify that each
available option can be added, opened and reset, but do not claim data-level
validation for every option.
Create/delete tests remain pending and require isolated fixtures, guardrails
and verified cleanup.

### Crop Administration test cases

Specs live in `src/tests/crop-administration/`. Run them with
`npm run test:dev -- src/tests/crop-administration`; the create spec
(`*.write.spec.ts`) runs only in the `write` project (`npm run test:write`).

| ID | Module / tab | Scenario | Spec |
|---|---|---|---|
| TC001 | Manage Ontologies | Variables, Properties, Methods and Scales tabs exist | `manage-ontologies/manage-ontologies.spec.ts` |
| TC002 | Ontologies, each tab | Filter table collapses and expands | same |
| TC003 | Ontologies, each tab | Default filters on landing | same |
| TC004 | Ontologies, each tab | Reset all filters | same |
| TC005 | Ontologies, each tab | Remove added filter (cross button) | same |
| TC006 | Ontologies, each tab | Records per page | same |
| TC007 | Ontologies, each tab | Column sort and Clear sort | same |
| TC008 | Ontologies, each tab | Create new record | `manage-ontologies/manage-ontologies.write.spec.ts` |
| TC009-TC011 | Properties, Methods, Scales | TC002-TC008 repeated per tab | covered by the per-tab loops above |
| TC012 | Manage Crop Settings | Tabs; per tab filter table, default filter, reset, remove filter, items per page, sort and Clear sort, New dialog; Name Types column filter; Parameters table | `manage-crop-settings/manage-crop-settings.spec.ts` |

### Validation and known instability

- The four list-entry tests, two inventory tests and three Manage Studies tests
  passed in targeted runs. Earlier targeted germplasm and list tests also passed.
- Both Single-Site Analysis tests passed individually. Their latest combined
  run had one setup timeout when navigation returned to My Studies; the failed
  test passed on an isolated rerun.
- The list-name reset test once timed out with the Feedback dialog and passed
  on rerun. Browse-all has only been verified with one nonempty list.
- Full default-project run on 2026-12-23: Dev, Chromium, four workers; 53 passed,
  13 failed and 4 skipped (32.7 minutes). This was not a full-suite pass, and
  the dedicated `write` project was not run.
- TC007 failed again: fixed-position reorder left one entry instead of two.
  The free-text matrix found that blank Germplasm UUID returned zero rows,
  Group ID letters/special characters returned HTTP 400, Group ID digits did
  not produce the expected no-match result, and External Reference Source
  letters also did not produce the expected no-match result. The API-response
  fixture recorded the Group ID HTTP 400 responses.
- Four Germplasm setup/filter cases (default search, unknown GID, nonnumeric
  GID and multiple absent GIDs) timed out during setup/navigation. Inventory
  Lot ID timed out during filtering and Inventory GID timed out in setup.
  These outcomes need isolated reruns before attributing them to application
  behavior.
- The list-browser case expected the selected `demo import` list but the
  active tab showed `demo-1`; this is an observed list-selection/assertion
  mismatch requiring investigation. The TC020 Actions-menu, TC026 merge
  dialog, TC030 coding dialog and no-study Single-Site Analysis cases reported
  Playwright artifact/trace ENOENT errors during teardown, so their assertions
  are not established as the cause of those failures.
- The add/open/reset Search by smoke tests passed in this full run for
  Germplasm, Inventory, Germplasm Lists and Studies. This confirms control
  interaction only, not field-specific result behavior.
- Live inspection confirmed Starts with, Ends with, Exact Match and Contains
  controls for Name, List Name, Study Name and entry Designation. Entry
  Designation's non-exact positive cases passed; repeated no-match checks for
  the other fields were not reliable in this environment, so their non-exact
  empty-result behavior is not claimed.
- Results depend on the selected program, permissions and fixtures. See the
  detailed sections below and `README.md` for requirements.

## Manage Germplasm: default filters

| Field | Positive case | Negative case | Automated |
|---|---|---|---|
| Name: match type and Search Text | Exact Match with a known name includes the configured GID; an empty Exact Match leaves the result set unfiltered. Reset restores the original result count. | Exact Match with an unknown name shows no records; reset restores the known record. A punctuation-bearing API name can be searched exactly. | Yes |
| GID: comma-separated values | One or multiple existing IDs return matching records; existing IDs mixed with absent IDs return only existing records. | One or multiple absent IDs show no records; nonnumeric input, including a nonnumeric item mixed with a numeric ID, disables Apply. | Yes |
| GID Range: From and To | Equal bounds matching a known GID return that record; either open bound includes a known GID at the corresponding edge. | A To value below From disables Apply. | Yes |
| Search by: free-text inputs | Every Search by option exposing Match Text or Search Text is submitted with letters, digits and special characters (expect a successful no-match search), plus spaces and an empty value (expect the original results). UUID also has a known-value check. | Malformed-value behavior and reliable positive fixtures for most fields remain unverified. | Added; Dev run exposed Group ID failures |
| Search by: provenance text | Location of Origin was tried with a visible location and unknown text. | Repeated runs disagreed: one returned the existing results and another showed no records. No data-level assertion is committed until this behavior is stable. Location of Use and study pickers still need validation. | Pending |
| Search by: classification text | Breeding Method Name was tried with a visible method and unknown text. | Repeated runs disagreed on whether unknown text clears the results. Group ID and parent/source filters also need populated fixtures. | Pending |
| Search by: all options | Add, open and reset each available optional filter. | Picker, date, range, checkbox, radio and other non-text controls still need field-specific value validation. | Passed, control/reset only |

Name offers Starts with, Ends with, Exact Match and Contains. Known-name
matching passed for each mode and an unknown exact name returned no results.
On 2026-12-23 in Dev, an empty Exact Match left the results unfiltered, and an
API-observed punctuation-bearing name was found with Exact Match. GID whitespace,
duplicates and numeric boundaries still need inspection. Do not infer expected
behavior from a field label.

The Search by menu includes Germplasm UUID, GID Range, Group ID, Sample ID,
Germplasm List, Stock ID, Location of Origin, Location of Use, Study of Use,
Study of Origin, Study of Lot Use, Study of Lot Origin, Reference, Breeding
Method Name, Creation Date, Cross-Female Parent Name, Cross-Male Parent Name,
Group Source Name, Immediate Source Name, With Inventory Only, With
Observations Only, With Sample Only, With Analyzed Data Only, In Program List
Only, Include Group Members, Include Pedigree, Attributes, Name Types,
External Reference Source and External Reference ID.

The inspected controls include text inputs, a date input, a numeric GID range,
pickers, checkboxes and pedigree radio/numeric controls. Include Pedigree had
Apply disabled before a selection; several text filters had Apply enabled when
blank. These are control-state observations, not proof that blank submission
or query results are correct. Germplasm UUID has a positive/negative Match Text
check that derives a known value from a visible result row. Live trials of
Location of Origin and Breeding Method Name produced inconsistent result
behavior, so those checks remain pending rather than adding flaky assertions.
Field-specific checks remain pending for the other optional filters; the
current first-page data has no populated Group ID, Creation Date or parent/source
values to use as fixtures.

On 2026-12-23, the free-text input matrix ran in Dev (BMS 33.0). Group ID
returned HTTP 400 for letters and special characters; a numeric query returned
HTTP 200 but left all 52 results visible instead of producing no matches.
These cases fail the new assertions. Other text-filter results remain dependent
on the selected program and need their own positive-value fixtures.

### Dev fixture and API observations

The test setup no longer assumes a fixed program, GID, or germplasm name.
Unless `BMS_TEST_CROP` or `BMS_TEST_PROGRAM` is configured, it chooses crop and
program values from `GET /bmsapi/crop/list`, `GET /bmsapi/programs`, and
`GET /bmsapi/my-program-usage/last`. It then derives known germplasm fixtures
from the default `GET /bmsapi/crops/{crop}/germplasm/search` response. The
Home mapping test also checks the study/list UI against the corresponding
responses and checks module names against `GET /bmsapi/tools`. An automatic
test fixture records every BMS API response and fails on non-success HTTP
status.

The 2026-12-22 dev inspection observed crop list strings; program records with
`name`, `crop`, and `uniqueID`; module records with `name`,
`nameTranslationKey`, and `children`; and Germplasm records with `gid`,
`germplasmUUID`, `names`, and `germplasmPreferredName`. In the selected
program the `names` field populated the table while `germplasmPreferredName`
was empty, so a preferred-name assertion alone is insufficient. Unknown numeric GIDs are
generated from observed result GIDs instead of using fixed fixture IDs;
timestamp-sized values were rejected by the dev API with HTTP 400. Home My
Studies returned an empty array in the
selected program, while My Lists returned one record whose name appeared in
the UI. The program API returned more crop-matching records than the dropdown
initially rendered, so the test validates the displayed subset against the API
and selects an API-backed option rather than assuming the dropdown is fully
loaded. These shapes and data are environment- and account-dependent; this is
not a review of every endpoint or response body in every module workflow.

TC026 (Merge Germplasm), TC030 (Code Germplasm), and TC031 (Create Inventory
Lots) have executable read-only dialog checks and skipped write-test
placeholders. The requested flows and expected outcomes are recorded below;
the write tests still need safe fixtures, detailed values, and a repeatable
data-handling strategy. TC040–TC042 were left out as requested.

### Requested Germplasm write flows

The following steps and outcomes were supplied by the user on 2026-12-23.
On that date, read-only Dev checks opened and cancelled each dialog: merge
exposed four transfer options and warned that non-target records are deleted;
coding exposed three levels and two naming methods; lot creation exposed
deposit and transaction-confirmation controls. No operation was submitted,
and the requested saved outcomes have not been verified.

| Case | Prerequisites and steps | Expected outcome | Status |
|---|---|---|---|
| TC026: Merge Germplasm | Select multiple entries in Manage Germplasm, choose Actions > Merge germplasm, choose a target GID, select the required record transfers, confirm, enter the requested details and confirm again. | The selected entries are merged into the target GID and the selected records are transferred. Exact retained and transferred fields need confirmation. | Dialog check passed; merge and transfer verification skipped. |
| TC030: Code Germplasm | Select an entry, choose Actions > Code germplasm, choose a coding level and naming convention method, and confirm. | A code is added for the selected entry. The expected code format and where to verify it need confirmation. | Dialog check passed; code application and saved-result verification skipped. |
| TC031: Create Inventory Lots, transaction checked | Select an entry, choose Actions > Create inventory lots, complete the required values, check the transaction option and confirm. | Lot details are updated and the transaction status is complete. | Dialog check passed; lot creation and status verification skipped. |
| TC031: Create Inventory Lots, transaction unchecked | Repeat with the transaction option unchecked. | Lot details are updated and the transaction status is pending. | Dialog check passed; lot creation and status verification skipped. |

The read-only checks require two distinct visible records for the merge
dialog and one visible record for each other dialog. They check the target
prompt and passport, attribute, name-type and file transfer controls; the
CODE1, CODE2 and CODE3 and automatic/manual naming controls; and the lot
stock ID, units, deposit and transaction-confirmation controls. Each dialog
is cancelled. These checks do not select transfer options, apply codes, save
lots, or assert transaction statuses.

Missing-selection and invalid-value validation, the final merge confirmation,
and transaction status display are not yet tested. Safe write fixtures,
transfer-data expectations, valid lot inputs and a repeatable approach for
resulting records remain open.

The user authorized Dev writes and later requested random GIDs without
post-merge cleanup. The merge dialog states that non-target records are
deleted as part of the merge. Safe record selection and repeatability therefore
remain unresolved; do not merge arbitrary existing records. Validate the
applicable fields, status display and negative cases before enabling writes.

### Submitted-case discrepancies and status

| Case(s) | Review comment | Status |
|---|---|---|
| TC001–TC006, TC008 | Empty builder, show/hide, multi-entry drag, select all, action menu, duplicate removal and selected-entry removal passed with temporary, unsaved builder entries. | Passed |
| TC007 | Beginning and end reordering preserved both entries. Selecting the first of two entries and moving it to position 2 twice left only one entry in the temporary builder. No list was saved. Preserve the failing assertion for investigation. | Suspected defect, reproduced |
| TC009–TC014 | Collapse/expand, defaults, filter removal and reset passed. Every available Search by option was added, opened and reset; field-specific result behavior is not covered by that control check. Name matching, punctuation search, blank Name/UUID values, mixed valid/absent GIDs, nonnumeric GID rejection, equal/reversed bounds and inclusive open GID-range edges passed in targeted Dev runs on 2026-12-23. Other optional-filter result behavior remains pending where fixtures are missing or observations are inconsistent. | Partial |
| TC015–TC019 | Default page size, API-matched header and footer pagination, page-size change, selecting all pages, and combined-filter Browse All passed. Navigation requires more than one page of records. | Passed with fixture |
| TC020 | All 11 requested menu labels were visible in the selected dev program. | Passed |
| TC021–TC022 | A disposable Program list was created, verified with its description and parent folder, extended with a second API-selected entry, checked for both entries, then deleted and verified absent. Empty name disables Save; description alone does not enable it; 50- and 51-character names both leave Save enabled. The 51-character value was not submitted in the latest boundary check; a prior over-limit submission received HTTP 400. Additional metadata and negative cases remain open. | Partial; suspected validation discrepancy |
| TC023–TC024 | Both dialogs opened and each downloaded a nonempty `.xlsx` template with an Excel ZIP signature. No-file validation passed. The supplied recording shows the new-record path through inventory details, review, confirmation, optional list creation, and opening the resulting GID. Automated persistence/update verification and cleanup are still pending; the Dev UI-driven save path has not yet been reproduced successfully. | Partial; write flow unresolved |
| TC025 | Interpreted as deleting a germplasm record (not deleting a germplasm list). Must target only a disposable test record and verify it is absent after deletion. | Pending guarded write test |
| TC026 | The target-selection prompt and four transfer controls were checked without submitting. Transfer assertions, disposable fixtures and cleanup remain open. | Dialog passed; write test pending |
| TC027 | Export of a selected API record to CSV with GID passed without saving a preset. One four-worker run timed out on the export page; a standalone retry passed. Other formats, fields and preset saving remain untested. | Partial |
| TC028–TC029 | Group/ungroup change records; require disposable fixtures and checks for group membership before and after the action. | Pending guarded write tests |
| TC030–TC031 | Coding and lot dialogs were checked without submitting. Both transaction outcomes, resulting values, disposable fixtures and cleanup remain open. | Dialogs passed; write tests pending |
| TC032, TC039 | Visible table headers were checked in the chooser and column-name search filtered the options. Search responds to keyboard input; Playwright `fill` alone did not trigger it. | Passed |
| TC033 | The UUID column was enabled, applied, checked against the API response, and restored. | Passed |
| TC034–TC038 | GID, Name and UUID links opened details for an API-selected record; GID, UUID and preferred name in basic details matched the details API, and Lots inventory, breeding location and breeding method were also checked. Other basic-information field assertions remain pending. | Partial |

### Germplasm import sample and recorded path

Evidence: the user-shared filled `GermplasmImportTemplate_maize` workbook and
the user-shared “import germplasm” recording. The recording does not identify
its date or application version; treat these as observed steps, not universal
requirements.

The workbook contains `Observation`, `Passport`, `Attributes`, and `Other
Codes` worksheets. The `Observation` sheet has columns for entry number,
multiple names, preferred name type, entry code, location, reference, creation
date, breeding method, two progenitors, attributes, storage location, units,
amount, stock ID, and PUI. The example row includes values for names, location,
reference, date, method, progenitors, and a descriptor. Its storage-location
and unit codes are examples only; confirm codes exist in the selected crop.
Passport and Attributes contain variable metadata, and Other Codes lists
controlled codes. Preserve the template worksheets and headers.

The recording follows this UI path:

1. Open Actions > Import germplasm, choose the workbook, and select Next.
2. Review basic details and mappings (breeding method, germplasm location,
   creation date, and reference); choose whether progenitor links use GID or
   GUID, then continue.
3. In the Inventory step, leave Create inventory lots enabled, enter a valid
   stock-ID prefix and amount, choose whether to confirm the transaction, and
   continue. The recording's prefix example satisfies the displayed rule:
   2–15 alphanumeric characters, ending in a letter.
4. Review the imported row and match summary, select Save, and confirm the
   import.
5. A follow-on list/folder dialog appears. The recording creates a list with
   name, description, and notes, saves it, then opens the imported record by
   its GID.

For automation, use unique names, references, notes, and stock prefixes.
Exercise both requested variants: importing without lot details and importing
with lot details. For the no-lot variant, uncheck **Create inventory lots**,
dismiss the optional list/folder dialog without creating or changing a list,
verify the imported values in Manage Germplasm, and remove the disposable
Germplasm record. For the with-lot variant, the user authorized retaining a
uniquely named disposable Germplasm record and lot in Dev; verify the values
and report the generated name, GID, and stock-ID prefix so the fixture is
identifiable. Do not delete the lot. The successful GID navigation in the
supplied recording is evidence of an observed UI result, not a current
automated persistence pass. Both guarded variants are presently skipped
because the current Dev save/confirm interaction has not produced a verifiable
saved result.

On 2026-12-22 in BMS 33.0 dev, the new read-only workflow spec ran with
four Chromium workers: 11 tests passed and the TC007 test failed as described
above. Subsequent targeted runs covered the additional scenarios described in
the table. After renewing sign-in, targeted four-worker runs passed five
workflow tests and five existing filter tests, plus six detail tests; an
export timed out concurrently and passed on retry. These outcomes apply only
to the selected program and account; the complete supplied scenario set has
not been executed. The import/update write variants are implemented but
skipped; Save/Confirm has not yet produced a verifiable import result.

On 2026-12-23, a read-only list-dialog check confirmed an empty name disables
Save, a description alone does not enable it, and both 50- and 51-character
names leave Save enabled. The 51-character value was not submitted.
The import template read-only checks passed. The first generated workbook
reached Review, but the no-lot save did not advance to a verifiable result.
The user then supplied a recording showing the lot-details and post-import
list-dialog steps. The no-lot and with-lot variants, update flow, persistence
assertions, and verified cleanup remain pending.
Four-worker checks passed for all optional filter controls and
three GID negative/mixed cases. Both template and no-file tests passed together,
and the API-backed basic details test passed. TC007 again reduced two temporary
builder entries to one when moving to position 2. A 51-character list name
remained submittable despite the stated 50-character limit; the boundary test
failed without submitting it. In another four-worker run, both template checks
timed out although they had passed in the earlier two-worker run; concurrent
timing remains to be investigated.
The two template checks and the expanded details check passed together on a
subsequent three-worker retry.

## Manage Germplasm Lists

| Field / control | Positive case | Negative case | Automated |
|---|---|---|---|
| List Name: match type and Search Text | Exact Match finds an existing list; Starts with, Ends with and Contains match a known list. | An unknown exact name shows no records; reset restores the original list. | Yes |
| Parent Folder: Contains Text | Apply the parent folder value from an existing list and verify the filter state. | Matching/no-match result behavior remains unverified; reset restores the list. | Control flow and reset; result validation pending |
| Browse for lists | Opens the folder browser. | Ok is disabled without a selection; Cancel returns to the list. | Yes |
| Browse folders and list details | Expand accessible folders, open each germplasm list separately, and check its name, entry count and entry table. | An empty browser is reported without attempting to select a list. | Yes |
| Entry GID: comma-separated values | One or multiple existing GIDs return matching entries; mixed existing and absent GIDs retain the matches. | One or multiple absent GIDs return no entries; a nonnumeric item disables Apply; reset restores the list. | Yes |
| Entry number: Contains Text | Search for an existing entry number. | Unknown text returns no entries; reset restores the list. | Yes |
| Entry designation: match type and Search Text | Exact Match finds an existing designation. | Unknown exact text returns no entries; reset restores the list. | Yes |
| Search by | Assert all eight documented optional filters are available; add, open and reset each available option. | Per-field data and invalid-input behavior remains to be validated. | Yes |

Search by offers Parent Folder, Description, List Owner, List Type, Locked,
Number Of Entries Range, Notes and List Date. The inspected controls include
text, selection, Yes/No, numeric-range and date inputs. Their result semantics
and validation rules still need field-level tests.
The tests dismiss the Feedback dialog without submitting it and block its
external survey page. The browse-all flow was verified with one nonempty list;
multiple-list and empty-list environments still need verification.
The feedback dialog can intermittently delay the list-name reset test; an
isolated rerun passed, but the timing issue is not fully resolved.
Entry-filter scenarios select a list with at least two entries from the first
search page; the multi-GID case also requires two distinct GIDs on that list's
first page.

### Planned list workflow cases (SharePoint workbook)

Source: `BMS_v33_Manage_Germplasm_Lists_Test_Cases.xlsx` (41 cases, all
"Not Run" in the workbook). They are registered as `test.fixme` placeholders in
`src/tests/lists/manage-germplasm-lists/germplasm-list-workflows.spec.ts`, with
the workbook steps and expected results as annotations. No selectors or
assertions are implemented, and none of this behavior is verified. Most cases
write data and need isolated fixtures and the dev-only write guard.

| Workflow | Cases | Type | Status |
|---|---|---|---|
| Import List & Update | 4 | Write (import) | Planned |
| Reorder Entries | 3 | Write | Planned |
| Remove Entries | 4 | Write | Planned |
| Add Entries | 4 | Write | Planned |
| Add to Another List | 4 | Write | Planned |
| Delete List | 4 | Write (delete) | Planned |
| Clone List | 4 | Write | Planned |
| Move to Folder | 4 | Write | Planned |
| Export Data & Labels | 5 | Read-only export | Planned; automate first |
| Coefficient of Parentage | 5 | Read-only calculation | Planned; needs known reference pedigrees |

Case IDs repeat per workflow, so titles are prefixed with the workflow name.

## Manage Inventory

| Field | Positive case | Negative case | Automated |
|---|---|---|---|
| Lot ID: comma-separated values | Two existing lot IDs return only their lots; adding absent IDs retains the matches. | Two absent IDs return no lots; a nonnumeric item disables Apply. | Yes |
| GID: comma-separated values | Two GIDs with active lots return matching lots; adding absent IDs retains the matches. | Two absent IDs return no lots; a nonnumeric item disables Apply. | Yes |

These scenarios require two distinct active lot IDs and two distinct GIDs on
the first inventory page. The configured unknown numeric values must also be
absent as inventory lot IDs, not just as germplasm GIDs.

The Search by menu also exposes Lot UID, Stock ID, GID, Germplasm List, Study
of Use, Study of Origin, Group ID, Designation, Storage Location, Units,
Actual Balance, Available, Reserved, Total Withdrawals, Pending Deposits,
Notes, Username, Creation Date, Last Deposit Date, Last Withdrawal Date,
Source Lot UID, Source Stock ID and Attributes. All optional filters have an
add/open/reset smoke flow; value matching, validation and fixture requirements
remain unverified.

## Manage Studies

| Field / control | Positive case | Negative case | Automated |
|---|---|---|---|
| Study Name: match type and Search Text | Exact Match finds an existing study. | An unknown exact name shows no records; reset restores the original study. | Yes |
| With Means Data Only | Apply the checkbox and reset it. | Results with and without means data require suitable fixtures. | Control state and reset only |
| Browse for studies | Browse opens; Cancel returns to search. | Open without a study shows "Please choose a study." | Yes |
| Search by | Add, open and reset each available optional filter. | Per-field data and invalid-input behavior remains to be validated. | Added; pending run |

These tests require at least one study on the first search page. The inspected
program returned no results with the means-only filter, so a positive means
match has not been verified. Study Name exposes Starts with, Ends with, Exact
Match and Contains; only Exact Match result behavior is covered. Search by
offers Study Type, Locked, Created By, Date, Parent Folder, Objective, Study
Settings, Environment Details and Environment Conditions. Their data
validation, the study browser's selections and study details remain pending.

### Planned study management cases (SharePoint workbook)

Source: `BMS_v33_Study_Management_Test_Cases.xlsx` (41 cases, all "Not Run"
in the workbook). They are registered as `test.fixme` placeholders in
`src/tests/studies/manage-studies/study-lifecycle.spec.ts`, with steps and
expected results as annotations. Nothing is implemented or verified. Case IDs
include one `BMS-ST-005` and otherwise `TC_001`-`TC_041`.

| Area | Cases | Notes |
|---|---|---|
| Create study (required fields, duplicate name, cancel) | TC_001-TC_005 | Write; needs dev guard and cleanup |
| Planning settings, locked study | TC_005-TC_007 | Locked-study fixture required |
| Data collection and observation setup | TC_008-TC_010 | Needs study with variables and plots |
| Lock, close, delete lifecycle | TC_011-TC_020 | Write; role and permission fixtures |
| Germplasm entries | TC_021-TC_024 | Write |
| Factors and levels | TC_025-TC_028 | Write |
| Environments | TC_029-TC_032 | Write |
| Design and plot generation | TC_033-TC_036 | Write |
| Observation entry and export | TC_037-TC_041 | Write plus export check |

Single-Site and Multi-Site Analysis remain out of scope; none of these cases
should be extended into them.

## Single-Site Analysis

| Field / control | Positive case | Negative case | Automated |
|---|---|---|---|
| Study selection | Select a study with traits; review options and return to the selected study. | Continue is disabled without a study; cancelling Browse leaves it disabled. | Yes |
| Analysis name | A default name is present on the options screen. | Empty, invalid and boundary names still need inspection. | Default only |
| Environment, design, row and column factors, germplasm | Choose valid options for a suitable dataset. | Missing and incompatible options need validation. | No |

The study fixture must be directly under a folder in Studies and have traits
that enable Continue; configure the folder and study as described in the README.
No analysis was submitted or downloaded. A 400 response was observed while
loading options; its effect needs further investigation.

## Import Datasets

The importer requests an Excel file with columns that map to TRIAL_INSTANCE,
PLOT_NO, ENTRY_NO and GID. Submitting without a file produced no visible
validation in this environment, and the browser reported a content-security
policy violation blocking an inline event handler. Valid and invalid file flows
remain unverified.

## Manage Samples Lists

Opening this module returned Access Denied (HTTP 403) for the current account;
inspection and tests require appropriate permissions.

## Other modules

The sidebar exposes Multi-Site Analysis, Manage
Graphical Queries, Head to Head Query, Multi-Trait Query, High
Density, Manage Ontologies, Manage Crop Settings, BrAPI sync and Manage Program
Settings. Access and their nested dialogs, forms and field-level positive and
negative cases have **not** yet been comprehensively inspected or automated.

The BrAPI source screen showed a BrAPI Base URL field. Clicking Next without
a source returned a generic server error with HTTP 403 in this environment;
the intended validation and a working source have not been established. No
connection or synchronization was attempted.

## Manage Program Settings (Program Administration)

Source: user-supplied test cases TC001–TC006. Automated in
`src/tests/program/program-settings/program-settings.spec.ts` (IDs `PROG-ADMIN-TC001`–`TC006`).
Status: **written, not yet run**; selectors are unverified guesses.

| ID | Tab | Scenario | Expected | Automation |
|---|---|---|---|---|
| TC001 | Basic details | Default tab holds current program info; fields editable and updates persist | Lands on Basic details with current values | Partial: asserts Crop is populated; edit/save not covered |
| TC002 | Basic details | Delete + confirm removes program | Program gone from programs API and UI | `test.fixme`: destructive, needs isolated fixture and authorization |
| TC003 | Members | Members with program access are listed | Members visible | Asserts heading and a row |
| TC004 | Members | Show all available users | All available users visible | Asserts a row after the click |
| TC005 | Locations | Favourite locations by default; expand/collapse, filters, reset all, clear filter, sort | Table behaves like other filter tables | Partial: asserts rows only; filter/sort flows not covered |
| TC006 | Breeding Methods | Same checks as Locations | Same as TC005 | Partial: asserts rows only |

Open items: confirm real selectors, define TC005/TC006 filter and sort
assertions, and provide a disposable program for TC002.

## Top links: Add Program, Site Admin, My Program, Fieldmap Manager

Source: user-supplied cases (the untitled Fieldmap search row is numbered
TC007 here, shifting the remaining Fieldmap cases). Automated in
`src/tests/navigation/top-links/top-links.spec.ts` (`TOPLINKS-TC001`–`TC009`).
Status: **written, not yet run**; selectors are unverified guesses.

| ID | Scenario | Automation |
|---|---|---|
| TC001 | Add a Program (DBS & DSS, then other locations) shows in list and programs API | `test.fixme`: write, needs authorization |
| TC002 | Site Admin filter table expands/collapses | Toggle clicked twice; no state assertion yet |
| TC003 | Add User with roles/status | `test.fixme`: write |
| TC004 | Create Role with permissions | `test.fixme`: write |
| TC005 | Edit Role | `test.fixme`: write |
| TC006 | My Program lands on program home with studies | Asserts a row |
| TC007 | Fieldmap Manager location search | Asserts a result row |
| TC008 | Add field prompts to pin location on map | `test.fixme`: write |
| TC009 | Study instances and pending instances visible | Asserts "pending" text |

## Test-by-test coverage audit

The following inventory follows the Chromium default project's Playwright
`--list` order and reviews the assertions in each of its 70 discovered tests.
This was a source-coverage review, not a live execution; use the progress and
validation notes above for recorded run results. The 70 include four skipped
write placeholders. Authentication setup is infrastructure, not a BMS workflow
assertion. The six `*.write.spec.ts` cases are listed separately because the
default projects exclude them and the dedicated `write` project is opt-in.
"Not covered" means the test contains no assertion for that behavior; it does
not imply the application fails it.

### Default project: germplasm filters

| # | Test | Positive assertions | Negative assertions and remaining gaps |
|---:|---|---|---|
| 1 | Default search maps an API result to GID and name | First API record's GID link and row name are visible. | No empty/error response assertion. |
| 2 | Name exact known match and reset | Known name finds its GID; reset restores the initial count and default filter. | No invalid-name case in this test. |
| 3 | Name unknown exact match | Unknown name yields no records; reset restores the known GID. | Other name match modes are separate tests. |
| 4 | Empty Name exact match | Empty exact search leaves the API-backed record and initial result count intact. | No invalid whitespace/punctuation case here. |
| 5 | GID known numeric ID | Known GID returns exactly one row with its name. | No invalid or absent GID case here. |
| 6 | GID unknown numeric ID | Absent numeric GID yields no records; reset recovers the known row. | None beyond reset behavior. |
| 7 | GID nonnumeric input | Apply is disabled for nonnumeric input. | No server submission is attempted. |
| 8 | GID multiple existing IDs | Two known GIDs return both rows and a count of two. | No absent values in this test. |
| 9 | GID multiple absent IDs | Two absent IDs yield no records; reset recovers. | None beyond the tested absent-value pair. |
| 10 | GID mixed existing and absent IDs | Known rows remain and count is exactly two when absent IDs are included. | Invalid text is tested separately. |
| 11 | GID numeric plus nonnumeric item | Apply is disabled when a nonnumeric item accompanies a known GID. | No request is submitted. |
| 12 | GID Range equal bounds | Equal From/To for a known GID returns that row. | No boundary overflow case. |
| 13 | GID Range open-bound edges | Known GID is included at either tested edge when the opposite bound is open. | Does not test an empty range or absent edge. |
| 14 | GID Range reversed bounds | Apply is disabled when To is lower than From. | No additional malformed-range cases. |
| 15 | Germplasm UUID known and unknown | Known UUID finds its record; an unknown UUID yields no rows; reset restores the record. | No malformed UUID-format validation. |
| 16 | Empty Germplasm UUID match | Empty match leaves the known result visible and the filter at All; reset is checked. | No whitespace-only UUID case. |
| 17 | Every Search by optional filter opens and resets | Each available option can be added, opened and reset. | Control smoke only; no per-filter result or invalid-value assertions. |
| 18 | Search by free-text input matrix | Text controls are tried with letters, digits, punctuation, spaces and empty input; nonblank submissions assert 2xx/no match, and blank submissions assert unchanged count. | No known-positive fixture for each field. Group ID failures (HTTP 400 for some text and no narrowing for numeric input) are recorded above; other field results remain fixture-dependent. |
| 19 | TC026 merge write placeholder (skipped) | None; body is empty. | No target selection, transfer, save, negative validation or cleanup assertion. Read-only dialog coverage is test 33. |
| 20 | TC030 code write placeholder (skipped) | None; body is empty. | No code applied or verified; no validation/cleanup assertion. Read-only dialog coverage is test 34. |
| 21 | TC031 inventory lot, transaction checked placeholder (skipped) | None; body is empty. | No lot saved and no complete status verified. Read-only dialog coverage is test 35. |
| 22 | TC031 inventory lot, transaction unchecked placeholder (skipped) | None; body is empty. | No lot saved and no pending status verified. Read-only dialog coverage is test 35. |

### Default project: germplasm workflows and home

| # | Test | Positive assertions | Negative assertions and remaining gaps |
|---:|---|---|---|
| 23 | TC001/TC008 empty List Builder, show and hide | Empty count is zero; Actions is disabled; builder can be shown and hidden. | Disabled action is the empty-state guard; no attempt to invoke it. |
| 24 | TC002–TC006 build, select, deduplicate and remove transient entries | Drag adds two entries; Actions appears; menu options, select-all count, duplicate removal and selected-entry removal are checked. | No saved list is created; persistent-list behavior and invalid selections are not covered. |
| 25 | TC007 reorder selected entries | End, beginning and fixed-position moves assert both GIDs and exact order. | Fixed-position move reproduced loss of one item in recorded runs; assertion intentionally remains to expose it. |
| 26 | TC009/TC011/TC012 filter collapse and removal | Default Name/GID states survive collapse/expand; optional UUID filter can be added and removed. | UI state only; no result semantics for removed/default filters. |
| 27 | TC014 Name supported text modes | API-backed known name matches Starts with, Ends with, Exact Match and Contains; reset restores it. | No unknown-name negative for every match mode. |
| 28 | TC014 punctuation-bearing Name | An API-observed name containing punctuation is found with Exact Match. | Requires a punctuation fixture; no invalid input check. |
| 29 | TC013/TC019 combined filters and Browse All | Known GID plus UUID returns the record; Browse All result matches API and filters; reset restores initial total. | No cancel-warning path or empty combined-result case. |
| 30 | TC015–TC017 page size and navigation | Default size, API-matched page one/two, header/footer next/previous, and larger page size are checked. | Requires >20 rows; last-page/empty-page behavior is not covered. |
| 31 | TC018 select all across pages | Selected count equals total and remains selected on page two. | Requires >20 rows; deselect-all and empty result behavior are not covered. |
| 32 | TC020 Actions menu | All 11 requested workflow labels are visible. | Visibility only; no action result asserted by this test. |
| 33 | TC026 merge dialog | With two selected records, target prompt and four transfer controls appear; Cancel closes dialog. | No submit, target-validation, transfer-result or cleanup assertion. |
| 34 | TC030 coding dialog | Code levels and automatic/manual naming controls are present; Cancel closes dialog. | Controls are attached, but values, validation, applying and persisted code are not asserted. |
| 35 | TC031 inventory-lot dialog | Stock prefix, units, deposit, transaction-confirmation controls and explanatory text appear; Cancel closes dialog. | No required-field/invalid-value validation, save or transaction outcome. |
| 36 | TC021 list metadata and name length | Empty name and description-only keep Save disabled; 50-character and 51-character names enable Save. | 51-character value is not submitted; observed limit discrepancy remains. No duplicate-name case. |
| 37 | TC023/TC024 import dialogs | New-import and updates dialogs open separately and can be cancelled. | No malformed workbook or save result assertion. |
| 38 | TC023 new-import template and no-file state | `.xlsx` template downloads with ZIP signature; file input accepts `.xlsx`; Next with no file leaves the dialog open. | No invalid workbook submission in this read-only test. |
| 39 | TC024 updates template and no-file state | `.xlsx` template downloads with ZIP signature; Import is disabled with no file. | No invalid workbook submission in this read-only test. |
| 40 | TC027 selected-record CSV export | A selected API GID is exported as a readable CSV containing GID and one data row. | Other formats, fields, presets and empty selection are not covered. |
| 41 | TC032/TC039 column chooser | Visible headers are checked in the chooser; typing a header narrows visible options. | No no-match search or applying altered columns. |
| 42 | TC033 UUID column and revert | UUID column can be enabled, matches API UUID, and is unchecked again if newly enabled. | No invalid-column configuration case. |
| 43 | TC034/TC035 GID details link | GID opens details; detail API GID, UUID and preferred name are validated against the UI/API-backed result. | No unknown GID/details error path; only these selected detail fields are asserted. |
| 44 | TC034 Name details link | Name link opens details showing the selected GID and name. | No detail API or malformed link negative case. |
| 45 | TC035 UUID details link | UUID column is enabled as needed; UUID link opens details for the record; temporary column change is reverted. | No missing/invalid UUID case. |
| 46 | TC036 Lots inventory details | API-selected record's lot count matches the link and inventory dialog identifies the GID/name. | Requires a record with lots; no zero-lot behavior. |
| 47 | TC037 Breeding Location detail | Linked location value matches API data and opens a dialog with that value. | No missing-location case. |
| 48 | TC038 Breeding Method detail | Linked method value matches API data and opens a dialog with that value. | No missing-method case. |
| 49 | Home and modules map to API | Program selection, Studies/My Lists display and module options are checked against API responses. | No empty/error API mapping assertion; environment-dependent API data is required. |

### Default project: inventory, lists and studies

| # | Test | Positive assertions | Negative assertions and remaining gaps |
|---:|---|---|---|
| 50 | Inventory Lot ID comma-separated values | Two known lots and mixed known/absent values return only known lots. | Two absent values show no records; a nonnumeric item disables Apply; reset restores rows. |
| 51 | Inventory GID comma-separated values | Two known GIDs with active lots and mixed known/absent values return known lots. | Two absent values show no records; nonnumeric item disables Apply; reset restores rows. |
| 52 | Inventory Search by options | Each available optional filter can be added, opened and reset. | No per-field matching or invalid-value assertion. |
| 53 | List Entry GID multiple values | Two known values return only those entries; mixed known/absent values retain known entries. | Two absent values show empty entries; reset restores original count. |
| 54 | List Entry GID single, absent, invalid and reset | Known GID matches; absent GID yields no entries; invalid mixed value disables Apply; reset restores entries. | No malformed whitespace or duplicate-GID behavior. |
| 55 | Entry number match and unknown | Known entry number matches; unknown text yields empty entries; reset restores original count/value. | No match modes beyond the implemented contains behavior. |
| 56 | Designation exact and unknown | Exact known designation matches; unknown text yields empty entries; reset restores the original. | No invalid-format case. |
| 57 | Designation Starts with/Ends with/Contains | Each non-exact mode matches a known designation. | No unknown/no-match checks for these three modes. |
| 58 | List Name exact known | Known name returns its row and is reflected in filter state. | No negative case in this test. |
| 59 | List Name exact unknown | Unknown name yields no rows; reset recovers the known list. | Other negative match modes are not tested. |
| 60 | List Name Starts with/Ends with/Contains | Each mode matches a known list name and reset is applied between modes. | No no-match assertions for these modes. |
| 61 | Parent Folder known value | Existing parent-folder text can be applied and filter state/reset are checked. | Does not assert matching or excluding list rows; semantics remain unverified. |
| 62 | List browser with no selection | Confirm is disabled; Cancel closes browser and returns to list search. | Does not test invalid folder/list data. |
| 63 | Browse available germplasm lists | Names/counts are read; each returned list is opened and tab/count/entry columns are checked, including the empty-entry state when present. | If no lists exist, the test records an info annotation and returns; invalid selection and API failure paths are not covered. |
| 64 | List Search by options | Expected eight filter options are present; each can be added, opened and reset. | No per-filter result or invalid-value assertion. |
| 65 | Study Name known and unknown | Known study exact match; unknown yields no records; reset restores known study. | Other match modes are not asserted. |
| 66 | With Means Data Only apply and reset | Checkbox filter state changes to true and reset returns it to All with known study visible. | Does not assert that returned studies actually have means data; positive data semantics remain unverified. |
| 67 | Study browser without selection | Opening without selection shows validation; browser remains open; Cancel returns to search. | No valid study selection in this test. |
| 68 | Study Search by options | Every available optional filter can be added, opened and reset. | No per-filter result or invalid-value assertion. |

### Default project: single-site analysis

| # | Test | Positive assertions | Negative assertions and remaining gaps |
|---:|---|---|---|
| 69 | Single-site analysis without a study | Browse opens and Cancel returns. | Continue remains disabled before selection and after cancellation. |
| 70 | Single-site analysis with a study | Configured study selection enables Continue; options screen and nonempty default analysis name appear; Back returns to selected study. | No invalid/blank/boundary analysis name, incompatible factors, submission or download assertion. |

### Opt-in write project

These cases are discovered under the dedicated `write` project, not the
default 70-test list. The write project must only be run with the authorized
Dev environment and disposable data. Their discovery here is not evidence that
they have been executed.

| Test | Positive assertions | Negative assertions and status |
|---|---|---|
| TC023/TC024 import and update, without and with inventory lots | Builds workbooks from downloaded templates; checks imported name, UUID, reference, location and method; updates reference/method; expects zero lots in the no-lot case and at least one lot in the with-lot case. No-lot cleanup deletes the disposable record; the authorized with-lot case retains its uniquely named record and lot. | Both variants are intentionally skipped because Dev Save/Confirm has not produced a verifiable saved result. No persistence or update pass is claimed. |
| TC021/TC022 create a Program list, add an entry and delete | Uses a unique list name; checks list parent/description and two entries; deletes the list in `finally`. | No duplicate-name or invalid-metadata write test. Historical targeted result is recorded above; do not infer a current pass from discovery. |
| TC025 delete Germplasm placeholder (skipped) | None; empty body. | No record deletion/absence assertion. |
| TC028/TC029 group and ungroup placeholder (skipped) | None; empty body. | No membership before/after or cleanup assertion. |

## Running and safety

Follow `README.md` to configure the program URL and a known GID/name pair.
Set `BMS_TEST_UNKNOWN_GID` and `BMS_TEST_UNKNOWN_GID_2` to numeric GIDs absent
from that program (defaults `999999999` and `99999998`). Two existing GIDs on
the first germplasm page and at least one accessible germplasm list are needed
for the new cases; entry-filter scenarios have the fixture requirements above.
The default test project is read-only. The opt-in `write` project contains
disposable Program-list and Germplasm import/update tests plus skipped
placeholders. Write permission was approved for the selected Dev program, but
the import/update save has not completed with a verifiable response and the
write project must not be treated as generally validated. Run write cases only
against the authorized Dev environment with unique fixtures, explicit target
guardrails and verified cleanup.
