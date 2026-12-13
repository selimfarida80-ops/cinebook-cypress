/// <reference types="cypress" />
// 02 — Data-driven input validation tests (UI).
//
// Course techniques: Equivalence Partitioning (EP) and Boundary Value Analysis (BVA).
// Every row of each fixture file becomes one test. The fixtures hold the test design
// (class, value, expected result); this spec only holds the steps.
//
// Expected result for each row:
//   valid   -> the form is accepted and the server creates the booking (HTTP 201)
//   invalid -> no request is sent and the field shows the exact error message

import tickets from '../fixtures/tickets-ep-bva.json';
import ages from '../fixtures/age-ep-bva.json';
import names from '../fixtures/name-ep-bva.json';
import emails from '../fixtures/email-ep.json';
import typeAge from '../fixtures/type-age-bva.json';

/** Submit the form and check the outcome for one test-design row. */
function submitAndCheck(row, errorField) {
  cy.intercept('POST', '/api/bookings').as('create');
  cy.get('[data-cy="submit"]').click();

  if (row.valid) {
    // Accepted: the request is sent and the server answers 201 Created.
    cy.wait('@create').its('response.statusCode').should('eq', 201);
    cy.get('[data-cy="status"]').should('have.text', 'PENDING');
  } else {
    // Rejected: the right message is shown next to the right field...
    cy.get(`[data-cy="error-${errorField}"]`).should('have.text', row.error);
    // ...and the form did not send anything to the server.
    cy.get('@create.all').should('have.length', 0);
    cy.location('pathname').should('eq', '/');
  }
}

/** Generate one `it` per fixture row for a single field. */
function dataDriven(title, rows, field) {
  describe(title, () => {
    beforeEach(() => cy.visit('/'));

    rows.forEach((row) => {
      const label = `${row.id} [${row.technique}] ${row.class}: "${row.value}" -> ${row.valid ? 'accepted' : 'rejected'}`;
      it(label, () => {
        cy.fillBooking({ [field]: row.value });
        submitAndCheck(row, field);
      });
    });
  });
}

describe('Booking form validation (EP + BVA)', () => {
  dataDriven('Tickets: whole number 1..10', tickets, 'tickets');
  dataDriven('Age: whole number 1..120', ages, 'age');
  dataDriven('Name: letters/spaces, 2..30 chars', names, 'name');
  dataDriven('Email: format', emails, 'email');

  describe('Ticket type vs age (cross-field boundaries)', () => {
    beforeEach(() => cy.visit('/'));

    typeAge.forEach((row) => {
      it(`${row.id} [${row.technique}] ${row.class} -> ${row.valid ? 'accepted' : 'rejected'}`, () => {
        cy.fillBooking({ type: row.type, age: row.age });
        submitAndCheck(row, 'type');
      });
    });
  });
});
