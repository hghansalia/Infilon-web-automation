# TenForce Incident Management - Playwright (TypeScript) automation

End-to-end UI automation for the Incident Management module (Case 2), using the Page Object Model.

## Run the tests

Requirements: Node.js 18+, git, and Google Chrome (or let Playwright download Chromium).

```bash
git clone <repository-url>
cd tenforce-incident-automation
npm install
npx playwright install chromium      # or skip it and set PW_CHANNEL=chrome in .env to use the installed Chrome
cp .env.example .env                 # Windows Command Prompt: copy .env.example .env  - then fill in the values
npm run typecheck                    # TypeScript check
npm run test:headed                  # run all tests with a visible browser (recommended)
npm test                             # run all tests headless
npm run test:smoke                   # only the required scenario (@smoke, TC-001)
npm run report                       # open the HTML report
```

Environment variables (in `.env`, never committed): `BASE_URL`, `APP_USERNAME`, `APP_PASSWORD`,
`CANDIDATE_NAME` (used as the incident title), optional `PW_CHANNEL`.

The test site is shared and sometimes slow or unavailable; if a run fails while logging in or navigating, run it again.
A styled overview of the setup, the tests and the verification steps is in `docs/Automation_Report.html` (open it in a browser).

## How the results are verified, step by step

1. `npm run typecheck` - no TypeScript errors.
2. `npm run test:headed` - watch the login, the form being filled, "Create & open", the marker on the map, "Submit for
   validation" and the list filter happen in the browser.
3. The console ends with `3 passed`; a failure prints the failing step, the expected and the received value.
4. `npm run report` - each test is shown as named steps; failing tests keep a screenshot and a trace.
5. Cross-check in the application: *Incident reports* list, show the filter row, filter by your name with the funnel icon -
   the TC-001 incident is listed with its number and status "Incident Validation", and opening it shows the marker on the
   site layout map.
6. Cleanup check: the TC-003 incident is not in the list and TC-002 left nothing behind; only the TC-001 incident remains.
7. Change an expected value (for example the expected status in TC-001) and re-run: the test fails with a clear message,
   which shows the assertions are real.

## Framework choice

Playwright with TypeScript (agreed with the reviewer as an alternative to Selenium). Reasons: built-in
auto-waiting removes most explicit waits and flakiness; role/label/placeholder locators encourage robust,
accessible selectors instead of brittle XPath; one tool provides runner, assertions, reports, traces and video;
TypeScript gives compile-time checking of page objects and test data; runs from the command line and in CI.

## Architecture

`pages/` holds one page object per screen (`LoginPage`, `WelcomePage`, `IncidentCreateForm`, `IncidentReportPage`,
`IncidentListPage`) behind a small `BasePage`. Page objects own all locators and expose business actions
(`login`, `fillAndCreateAndOpen`, `submitForValidation`, `filterByTitle`) and meaningful assertions
(`expectStatus`, `expectIncidentListed`). Specs contain no locators.

`fixtures/index.ts` extends Playwright's `test` so page objects are injected into tests, and provides a `signIn`
helper. `utils/testData.ts` builds test data (title from `CANDIDATE_NAME`, location "Production", faker
description) and reads credentials from the environment. Tests use `test.step` for readable reports; failures
retain a screenshot and a trace under `reports/` (video is opt-in with `PW_VIDEO=1`, it needs ffmpeg).

## Test automation strategy

**What is automated and why.** Only stable, repeatable, high-value flows are automated, at UI level, because the
module's value is its workflow and the application exposes no API for tests:

| Test | Purpose | Tag |
|---|---|---|
| TC-001 | The required scenario end to end: create, set location on the map, submit for validation, find it in the list | `@smoke` |
| TC-002 | Negative: the form cannot be submitted while mandatory fields are missing, and nothing is created | `@regression` |
| TC-003 | Data lifecycle: an incident can be created and then deleted, and it disappears from the list | `@regression` |

Kept manual: exploratory testing, visual checks, add-ons and role-based visibility (these need Validator /
Investigator / Verifier accounts), and one-off investigations. They are covered in the Case 1 document (submitted separately).

**How the tests stay reliable.**
- Page Object Model; specs contain no locators. Locators use the application's own hooks (`data-ft-*`,
  `data-testid`), roles and placeholders, never XPath or generated ids.
- Playwright auto-waiting and web-first assertions; no fixed sleeps. The only explicit wait is for network idle
  where the app ignores clicks until its background requests finish.
- Tests are independent and create their own data. Incidents are identified by their incident number because
  titles are not unique in the shared environment.
- Cleanup: TC-003 deletes the incident it created, TC-002 creates nothing, and TC-001 intentionally leaves its
  incident (the exercise's deliverable).
- Browser alerts and confirmations (validation, delete, close form) are handled with dialog listeners and their
  text is asserted.

**Execution.** Run from the command line (`npm test`, `npm run test:smoke`); one worker, because the environment
is shared; generous timeouts because the environment is sometimes slow. Failures keep a screenshot and a trace
under `reports/`, and an HTML report is generated. The config is CI-ready (headless with a fixed 1920x1080
viewport when `CI` is set, credentials from environment variables).

**Next steps.** Add role-based tests once Validator / Investigator / Verifier accounts are available, extend the
status-flow coverage (validation, investigation, action plan, verification, closing), add a nightly run of the
`@regression` suite, and prepare test data through an API if one becomes available.

## Test implemented

`[TC-001]` log in, open the creation form from the welcome shortcut, create an incident (location Production Area),
"Create & open", set where it occurred (marker on the site layout map), submit for validation, then find it in the
Incident reports list and assert its status.

`[TC-002]` (negative) submit the creation form empty and with only a title; asserts the exact validation alerts
(title, then Type / Description / Date of occurrence / Location), cancels the form (accepting the app's "all changes
will be lost" confirm) and checks that no incident with that title exists. Creates no data.

`[TC-003]` create an incident with a unique title, delete it through "More actions > Delete" (accepting the app's native
confirm and asserting its text), then assert it is gone from the list and that its URL shows "Item is no longer
available". The test cleans up after itself.

## Verified behaviour and findings

- `TC-001` passes end to end against https://qa-test.tenforce.info (headed Chrome, about 1.3 minutes).
- Locators prefer the application's own hooks (`data-ft-field-label`, `data-ft-column-label`, `data-ft-type`,
  `data-testid`) over text or generated ids (`anonymous_element_N` ids change and are never used).
- The incident is created in the **Incident Management - Leuven** workspace (the "Template" workspace is not used).
  The location list contains "Production Area" (the task's "Production").
- "Incident location" is a Leaflet site-layout map inside an iframe. The yellow polygon is the selected location's
  area; the test picks the "Draw a marker" tool and clicks the polygon centre with a real mouse click, then reloads the
  item and checks the marker is still there (it is saved automatically).
- The app ignores clicks on "Submit for validation" until its post-creation background requests finish, so the page
  object waits for the network to be idle before clicking.
- The environment is shared and incident titles are not unique, so the test captures the incident number from the
  opened item and asserts that exact row in the list.
- The list remembers the header filter row visibility and the last filter per user; the page object handles both.
- Validation and delete confirmations are native browser dialogs (`alert` / `confirm`), handled with dialog listeners.
- `TC-001` leaves one real incident behind (titled with `CANDIDATE_NAME`); `TC-002` creates none and `TC-003` deletes its own.
- The site was intermittently slow or unavailable (HTTP 500 / 503, long timeouts) while preparing this; if the run
  fails during login or navigation, re-run it.
- Whether a reporter-only account is required (the task notes say only reporters create incidents) was not needed:
  `sadmin` could create and submit incidents.

## Tools used

- Playwright, TypeScript, dotenv, @faker-js/faker.
- An AI assistant (Claude Code) was used to scaffold the framework, draft the page objects and test, and draft
  the Case 1 document from the supplied solution document. The author reviews and runs the code and is
  responsible for it. Verification: TypeScript typecheck (`npm run typecheck`) and repeated runs of the test against the live
  application, inspecting failures through screenshots and traces and confirming each locator on the real pages.
