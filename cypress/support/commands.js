// Custom Cypress commands for the CineBook test suite.
import validBooking from '../fixtures/valid-booking.json';

/** Clear all bookings on the server (test-only endpoint). */
Cypress.Commands.add('resetDb', () => {
  cy.request('POST', '/api/test/reset');
});

/**
 * Fill the booking form on the home page.
 * Starts from a known-valid booking and applies `overrides`, so each test
 * only states the one value it cares about (one-factor-at-a-time).
 * Does NOT submit the form.
 */
Cypress.Commands.add('fillBooking', (overrides = {}) => {
  const b = { ...validBooking, ...overrides };

  ['name', 'email', 'age', 'tickets'].forEach((field) => {
    cy.get(`[data-cy="${field}"]`).clear();
    // cy.type('') is an error in Cypress, so only type non-empty values.
    if (String(b[field]) !== '') {
      cy.get(`[data-cy="${field}"]`).type(String(b[field]));
    }
  });

  if (b.type) cy.get('[data-cy="type"]').select(b.type);
  if (b.day) cy.get(`[data-cy="day-${b.day}"]`).check();
});

/** Create a booking directly through the REST API and yield the response body. */
Cypress.Commands.add('createBookingApi', (overrides = {}) => {
  return cy
    .request('POST', '/api/bookings', { ...validBooking, ...overrides })
    .its('body');
});

/**
 * Drive an existing booking through a list of actions, e.g. ['pay', 'checkin'].
 * Used to put a booking into a given state before testing a transition.
 */
Cypress.Commands.add('applyActions', (id, actions = []) => {
  actions.forEach((action) => {
    cy.request('POST', `/api/bookings/${id}/${action}`).its('status').should('eq', 200);
  });
});
