/// <reference types="cypress" />
// 01 — Smoke test: the main user journey works end to end.

describe('CineBook smoke test', () => {
  it('loads the booking page', () => {
    cy.visit('/');
    cy.title().should('contain', 'CineBook');
    cy.get('[data-cy="booking-form"]').should('be.visible');
    cy.get('[data-cy="price-total"]').should('have.text', '—');
  });

  it('books 2 regular weekday tickets and lands on the booking page', () => {
    cy.visit('/');
    cy.fillBooking(); // the valid baseline booking from fixtures/valid-booking.json

    cy.get('[data-cy="price-total"]').should('have.text', '200.00 EGP');
    cy.get('[data-cy="submit"]').click();

    cy.location('pathname').should('eq', '/booking.html');
    cy.get('[data-cy="created-banner"]').should('be.visible');
    cy.get('[data-cy="booking-id"]').should('have.text', 'BK-1001');
    cy.get('[data-cy="status"]').should('have.text', 'PENDING');
    cy.get('[data-cy="detail-total"]').should('have.text', '200.00 EGP');
  });
});
