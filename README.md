# CineBook × Cypress — testing-tool demo

A small cinema ticket booking web app (**CineBook**) and a Cypress test suite for it.
It's built for the *Learn & Demo a Testing Tool* project. A classmate should be able to
reproduce the whole demo in **under 15 minutes**.

| | |
|---|---|
| **Tool** | [Cypress](https://www.cypress.io/) 16 (MIT licence), end-to-end + API testing |
| **System under test** | CineBook: Node.js server + REST API + HTML/JS front end (no frameworks) |
| **Course techniques** | Equivalence Partitioning, Boundary Value Analysis, Decision Table, State Transition |
| **Tests** | 73 tests in 6 spec files. **2 fail on purpose** (they expose seeded defect BUG-001) |

---

## 1. Requirements

* **Node.js 22, 24 or 26** (`node -v`). Cypress 16 does not support Node 20 or 25.
* About 600 MB of free disk space for the Cypress binary (downloaded once on `npm install`).
* Optional: Google Chrome. Without it Cypress uses its bundled Electron browser.
  Electron still works but is deprecated in Cypress 16.

## 2. Install (≈ 5 min, most of it is the download)

```bash
git clone <your-repo-url> cinebook-cypress
cd cinebook-cypress
npm install          # installs cypress, mochawesome, start-server-and-test
npx cypress verify   # optional: checks that the Cypress binary runs
```

## 3. Run the app

```bash
npm start            # -> CineBook running at http://localhost:3000
```

Open <http://localhost:3000>, book some tickets, then pay, check in or cancel the booking.

## 4. Run the tests

**Interactive (best for the live demo).** Keep `npm start` running, then in a second terminal:

```bash
npm run cy:open      # opens the Cypress App -> E2E Testing -> pick a browser -> click a spec
```

**Headless (one command, starts and stops the server for you):**

```bash
npm test                       # spec reporter in the terminal
npm run test:report            # also writes HTML reports to cypress/reports/
npm run cy:run:chrome          # headless in Chrome (server must already be running)
```

### Expected result (as shipped)

```
  Tests  Passing  Failing
  73     71       2
```

| Failing test | Spec | What it shows |
|---|---|---|
| `TK-06 [BVA] maximum: "10" -> accepted` | `02-validation-ep-bva.cy.js` | The UI refuses 10 tickets |
| `accepts the maximum of 10 tickets (BVA, upper boundary)` | `04-booking-api.cy.js` | The API also refuses 10 tickets (400) |

For each failure Cypress saves a screenshot in `cypress/screenshots/` and prints the
failing assertion and stack trace in the terminal.

## 5. The seeded defect (BUG-001) and how to fix it

| Field | Value |
|---|---|
| **ID** | BUG-001 |
| **Title** | Booking exactly 10 tickets is rejected although the limit is 1–10 |
| **Severity / priority** | Medium / High (group sales lost; label and behaviour contradict each other) |
| **Steps** | Open `/`, fill a valid booking, enter **10** in *Tickets*, click *Book now* |
| **Expected** | Booking created (HTTP 201), total 900.00 EGP |
| **Actual** | Error "You can book 1 to 10 tickets". The API answers 400 |
| **Found by** | BVA test TK-06 (UI) and the API upper-boundary test |
| **Root cause** | `src/rules.js`, tickets check uses `<` instead of `<=` (off-by-one) |

**Fix:** in `src/rules.js`, change

```js
!(tickets >= LIMITS.TICKETS_MIN && tickets < LIMITS.TICKETS_MAX)
```

to

```js
!(tickets >= LIMITS.TICKETS_MIN && tickets <= LIMITS.TICKETS_MAX)
```

Restart `npm start` and re-run the tests: **73 / 73 pass.**
Note that TK-05 (value 9) passed all along. Only a test *on* the boundary finds this bug.

## 6. Project structure

```
cinebook-cypress/
├── server.js                  # HTTP server + REST API (no dependencies)
├── src/rules.js               # business rules shared by server and browser
│                              #   validate() · price() decision table · state machine
├── public/                    # front end: index.html (booking form), booking.html (status)
├── cypress.config.js          # baseUrl, screenshots, retries
└── cypress/
    ├── e2e/
    │   ├── 01-smoke.cy.js                   # main user journey
    │   ├── 02-validation-ep-bva.cy.js       # EP + BVA, data-driven (32 tests)
    │   ├── 03-pricing-decision-table.cy.js  # decision table R1–R12
    │   ├── 04-booking-api.cy.js             # cy.request + state transition table (15 cells)
    │   ├── 05-booking-lifecycle-ui.cy.js    # state machine through the UI
    │   └── 06-network-stubbing.cy.js        # cy.intercept: fake 500, slow server, spy
    ├── fixtures/              # test-design tables (one JSON row = one test)
    └── support/
        ├── commands.js        # cy.resetDb, cy.fillBooking, cy.createBookingApi, cy.applyActions
        └── e2e.js             # resets server data before every test
```

## 7. Test design → course techniques

| Technique | Where | Fixture |
|---|---|---|
| Equivalence Partitioning | Tickets, age, name, email classes (valid, negative, non-numeric, decimal, empty…) | `tickets-ep-bva.json`, `age-ep-bva.json`, `name-ep-bva.json`, `email-ep.json` |
| Boundary Value Analysis | min-1, min, min+1, max-1, max, max+1 for tickets. Boundaries for age, name length and student/senior age | same + `type-age-bva.json` |
| Decision Table | type × day × group → per-ticket price, discount, group discount, total (12 rules) | `pricing-decision-table.json` |
| State Transition | 5 states × 3 actions = 15 cells: valid transitions (200) and invalid ones (409) | `state-transition-table.json` |

Expected values in the fixtures were worked out from the specification, **not** copied
from the code. That's what lets the tests find BUG-001.

### Business rules (the specification)

* **Tickets** 1–10 · **Age** 1–120 · **Name** 2–30 letters/spaces · valid **email**.
* **Student** tickets: age 16–25 · **Senior** tickets: age 60+.
* Base price 100 EGP (weekday) / 120 EGP (weekend) per ticket.
* Senior 40% off any day. Student 25% off on weekdays only.
* 5+ tickets: extra 10% off the subtotal, except for seniors.
* Booking states: `PENDING → PAID → USED`, `PENDING → CANCELLED`, `PAID → REFUNDED`.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `cy.visit() failed trying to load http://localhost:3000/` | The app isn't running. Start `npm start` first, or use `npm test` |
| `EADDRINUSE :3000` | Another process uses port 3000. Stop it, or run `PORT=3001 npm start` and change `baseUrl` |
| `Cypress verification timed out` | Run `npx cypress verify` again. The first run is slow |
| `The cypress npm package is installed, but the Cypress binary is missing` | `npx cypress install` |
| Node version error on install | Install Node 22 or 24 LTS |
| `npm run test:report` errors on the reporter | Use `npm test`. The HTML reporter is optional and the plain run is enough |
| Linux: missing libraries | See the Linux prerequisites in the Cypress install docs |

## 9. AI use and sources (academic integrity)

* **AI disclosure.** The CineBook app, the Cypress tests, the fixtures and this README were
  drafted with the help of an AI assistant (Claude, by Anthropic). Our group then installed
  the project and ran the full suite on our own computers (73 tests: 71 passing and 2 failing
  because of the planted defect BUG-001). We read the failure messages and screenshots,
  applied the one-character fix, re-ran the suite to get 73 of 73, and reviewed every file.
  Each member can explain every line of code during Q&A.
* The CineBook app and the tests were written for this project. Only the first-test example in
  the quick-start guide is adapted from the official Cypress tutorials (see the references).
* References used:
  * Cypress documentation: <https://docs.cypress.io>
  * Cypress best practices (`data-cy` selectors, test isolation): <https://docs.cypress.io/app/core-concepts/best-practices>
  * `cy.intercept` and `cy.request` API pages on docs.cypress.io
  * The first-test example in the report's quick-start guide is adapted from the official Cypress "Your first test" tutorial (<https://docs.cypress.io>) and uses the Cypress kitchen sink example app (<https://example.cypress.io>)
  * Cypress 16 migration guide (Node versions, removed APIs): <https://docs.cypress.io/app/references/migration-guide>
