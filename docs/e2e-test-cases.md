# BMS E2E field analysis

This is a work in progress, not an inventory of every field. The initial
inspection used BMS 33.0 in the selected development program. Behavior and
available data can differ by program and permissions. Automated scenarios are
organized by feature under `src/tests/germplasm`, `src/tests/lists`,
`src/tests/inventory` and `src/tests/studies`.

## Progress summary

Completed means the listed scenarios have been automated and passed in a
targeted run; it does not mean the whole module is complete. Pending includes
uninspected fields and workflows as well as cases that need suitable fixtures.
No full-suite pass is claimed.

| Module | Automated and passed | Added, pending live verification | Pending or blocked |
|---|---|---|
| Manage Germplasm | Name exact match, GID single and comma-separated values, GID Range; Search by Germplasm UUID with known/unknown text. | Add/open/reset smoke flow for each Search by option. | Location of Origin and Breeding Method Name result behavior was inconsistent during live trials; other name match types, remaining Search by filters, boundaries and other workflows. |
| Manage Germplasm Lists | List-name exact and non-exact matches, Parent Folder apply/reset, add/open/reset for all eight Search by options, browse/cancel, opening available lists, and entry GID, number and designation filters. | None for the listed flows. | Per-option data validation, including Parent Folder matching semantics; non-exact designation matches; browse-all with multiple or empty lists; intermittent Feedback dialog timing. |
| Manage Inventory | Lot ID and GID comma-separated known, absent, mixed and invalid values. | Add/open/reset smoke flow for each Search by option. | Per-option data validation and other inventory workflows. |
| Manage Studies | Study-name exact match, means-filter control/reset, browse without selection. | Add/open/reset smoke flow for each Search by option. | Positive means-data results, per-option data validation, selecting studies and details. |
| Single-Site Analysis | Disabled Continue without a study; selecting a study, reviewing options and returning. | Analysis-name validation, factors, trait/covariate combinations and subsequent workflows; investigate observed HTTP 400. |
| Import Datasets | Initial file-upload screen inspected. | Valid and invalid files and upload workflow; empty submission encountered a CSP violation. No automated cases yet. |
| Manage Samples Lists | Access restriction observed. | Inspection and automation blocked by HTTP 403 for the current account. |
| Multi-Site Analysis; Graphical, Head to Head and Multi-Trait Queries; High Density | None. | Inspect accessible flows and automate positive and negative cases. |
| Manage Ontologies; Manage Crop Settings; Manage Program Settings | None. | Inspect accessible flows and automate positive and negative cases. |
| BrAPI sync | Empty-source Next attempted during inspection. | Determine expected validation and investigate HTTP 403; connection and sync remain untested. |

Across modules, test every encountered comma-separated field with multiple
existing, absent and mixed values, plus invalid input where applicable. Optional
Search by controls vary by field type; the new smoke flows verify that each
available option can be added, opened and reset, but do not claim data-level
validation for every option.
Create/delete tests remain pending and require isolated fixtures, guardrails
and verified cleanup.

### Validation and known instability

- The four list-entry tests, two inventory tests and three Manage Studies tests
  passed in targeted runs. Earlier targeted germplasm and list tests also passed.
- Both Single-Site Analysis tests passed individually. Their latest combined
  run had one setup timeout when navigation returned to My Studies; the failed
  test passed on an isolated rerun.
- The list-name reset test once timed out with the Feedback dialog and passed
  on rerun. Browse-all has only been verified with one nonempty list.
- Live inspection confirmed Starts with, Ends with, Exact Match and Contains
  controls for Name, List Name, Study Name and entry Designation. Entry
  Designation's non-exact positive cases passed; repeated no-match checks for
  the other fields were not reliable in this environment, so their non-exact
  empty-result behavior is not claimed.
- Search by options were enumerated in Manage Germplasm, Germplasm Lists,
  Inventory and Studies. The new add/open/reset tests have not yet been run
  against the app. A later test attempt found the saved sign-in session had
  expired.
- Results depend on the selected program, permissions and fixtures. See the
  detailed sections below and `README.md` for requirements.

## Manage Germplasm: default filters

| Field | Positive case | Negative case | Automated |
|---|---|---|---|
| Name: match type and Search Text | Exact Match with a known name includes the configured GID; reset restores the original result count. | Exact Match with an unknown name shows no records; reset restores the known record. | Yes |
| GID: comma-separated values | One or multiple existing IDs return matching records; existing IDs mixed with absent IDs return only existing records. | One or multiple absent IDs show no records; nonnumeric input, including a nonnumeric item mixed with a numeric ID, disables Apply. | Yes |
| GID Range: From and To | Equal bounds matching a known GID return that record. | A To value below From disables Apply. | Yes |
| Search by: identity text | Germplasm UUID Match Text finds a row using its visible UUID; an unknown value returns no results, and reset restores it. | Empty and malformed values still need validation. | Yes |
| Search by: provenance text | Location of Origin was tried with a visible location and unknown text. | Repeated runs disagreed: one returned the existing results and another showed no records. No data-level assertion is committed until this behavior is stable. Location of Use and study pickers still need validation. | Pending |
| Search by: classification text | Breeding Method Name was tried with a visible method and unknown text. | Repeated runs disagreed on whether unknown text clears the results. Group ID and parent/source filters also need populated fixtures. | Pending |
| Search by: all options | Add, open and reset each available optional filter. | Per-field missing/invalid-value behavior still needs fixtures and targeted validation. | Added; pending run |

Name offers Starts with, Ends with, Exact Match and Contains. Exact Match has
known/unknown result coverage; non-exact matching, blank input and boundary
behavior remain unverified. GID whitespace, duplicates and numeric boundaries
also need inspection. Do not infer expected behavior from a field label.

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

## Running and safety

Follow `README.md` to configure the program URL and a known GID/name pair.
Set `BMS_TEST_UNKNOWN_GID` and `BMS_TEST_UNKNOWN_GID_2` to numeric GIDs absent
from that program (defaults `999999999` and `99999998`). Two existing GIDs on
the first germplasm page and at least one accessible germplasm list are needed
for the new cases; entry-filter scenarios have the fixture requirements above. The suite
is read-only. Write permission was
approved for the selected program, but no create/delete cases have yet been
rebuilt or run. Any future write tests need unique fixtures, explicit target
guardrails and verified cleanup.
