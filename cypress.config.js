const { defineConfig } = require('cypress');

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    fixturesFolder: 'cypress/fixtures',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 6000,
    // Evidence for the report: a screenshot is saved automatically for every failing test.
    screenshotOnRunFailure: true,
    screenshotsFolder: 'cypress/screenshots',
    // Turn on if you want an .mp4 of every spec in `cypress run` (useful for the backup video).
    video: false,
    videosFolder: 'cypress/videos',
    // No retries: we want the seeded defect to fail every time, not be "flaky".
    retries: { runMode: 0, openMode: 0 }
  }
});
