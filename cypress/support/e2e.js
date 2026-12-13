// Loaded automatically before every spec file (see supportFile in cypress.config.js).
import './commands';

// Start every test from a clean, known state: an empty booking store on the server.
beforeEach(() => {
  cy.resetDb();
});
