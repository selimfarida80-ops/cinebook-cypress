# Live demo script (D2), about 12 minutes

Rehearse this at least twice. Record one full run as the **backup video**
(screen recorder + `video: true` in `cypress.config.js` for the headless part).
Replace "Speaker A–D" with your names. Every member speaks.

## Before the session
- [ ] `npm install` done. `npx cypress verify` passes.
- [ ] `src/rules.js` still has the defect (`tickets < LIMITS.TICKETS_MAX`).
- [ ] Terminal 1: `npm start`. Browser tab open at http://localhost:3000.
- [ ] Editor open on `src/rules.js` and `cypress/e2e/02-validation-ep-bva.cy.js`.
- [ ] Backup video on the desktop. Font size large in the terminal and the editor.

## 1. The system under test (Speaker A, 2 min)
1. Show the booking form. Fill *Mona Hassan, 20, student, weekday, 5 tickets* and point at the
   live price: **337.50 EGP** (25% student + 10% group).
2. Click *Book now* → booking page, status **PENDING**. Click *Pay* → **PAID**.
   Point out that *Pay* is now disabled: the state machine.
3. Say: "Three kinds of logic worth testing: validation rules, a pricing decision table, and a
   life-cycle state machine."

## 2. Setup and writing a test (Speaker B, 3 min)
1. Show `cypress.config.js` (baseUrl) and the folder layout (`e2e`, `fixtures`, `support`).
2. Open `01-smoke.cy.js` and read it out: `cy.visit` → `cy.fillBooking` → `should('have.text')`.
   Explain the `data-cy` selectors and the custom command in `support/commands.js`.
3. Live-write a tiny test at the bottom of `01-smoke.cy.js` (then delete it after):
   ```js
   it('shows the senior discount', () => {
     cy.visit('/');
     cy.fillBooking({ type: 'senior', age: '70' });
     cy.get('[data-cy="price-discount"]').should('have.text', '40%');
   });
   ```

## 3. Running tests in the Cypress App (Speaker C, 3 min)
1. Terminal 2: `npm run cy:open` → E2E Testing → Chrome → `01-smoke.cy.js`.
2. Show the **command log**. Hover a step to **time-travel** to that DOM snapshot. Click a
   step to print it in DevTools.
3. Run `03-pricing-decision-table.cy.js`. Open the fixture side by side: "each column of our
   decision table is one JSON row, which becomes one `it`". All 12 green.
4. Run `06-network-stubbing.cy.js`: we forced the server to return 500 without touching it.

## 4. A failing test and acting on it (Speaker D, 3 min)
1. Run `02-validation-ep-bva.cy.js`. 31 green, **TK-06 red**.
2. Read the failure: *"cy.wait() timed out... No request ever occurred"*. Time-travel to the
   click and show the message "You can book 1 to 10 tickets" while the value is 10.
3. Explain: BVA test at the **max** boundary. TK-05 (9) passed, so only the boundary value
   finds it. Show the bug report (README §5).
4. Open `src/rules.js`, change `<` to `<=`, save, restart the server (Ctrl+C, `npm start`), then
   press **R** in the Cypress App to re-run the spec → **all green**.
5. Terminal: `npm run test:report` → open `cypress/reports/*.html` and show the summary chart.

## 5. Wrap-up (all, 1 min)
Strengths, limits, alternatives (Playwright, Selenium), and when we would or would not use Cypress.
**Reset `src/rules.js` back to `<` after the session.**

## If something goes wrong
* App will not start → `PORT=3001 npm start` and set `baseUrl` to 3001.
* Cypress App will not open → `npm test` (headless) or play the backup video.
