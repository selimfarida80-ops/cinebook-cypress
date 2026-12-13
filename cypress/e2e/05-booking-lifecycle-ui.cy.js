/// <reference types="cypress" />
// 05 — Booking life cycle through the UI (State Transition Testing, valid paths).
//
// Set-up is done through the API (fast and reliable); the behaviour under test is done
// through the UI. For each state, only the buttons for allowed transitions are enabled.

const expectButtons = (enabled) => {
  ['pay', 'checkin', 'cancel'].forEach((action) => {
    cy.get(`[data-cy="btn-${action}"]`).should(enabled.includes(action) ? 'be.enabled' : 'be.disabled');
  });
};

describe('Booking life cycle (UI)', () => {
  it('happy path: PENDING -> PAID -> USED', () => {
    cy.createBookingApi().then(({ id }) => {
      cy.visit(`/booking.html?id=${id}`);

      cy.get('[data-cy="status"]').should('have.text', 'PENDING');
      expectButtons(['pay', 'cancel']);

      cy.get('[data-cy="btn-pay"]').click();
      cy.get('[data-cy="status"]').should('have.text', 'PAID');
      cy.get('[data-cy="message"]').should('have.text', 'Booking paid.');
      expectButtons(['checkin', 'cancel']);

      cy.get('[data-cy="btn-checkin"]').click();
      cy.get('[data-cy="status"]').should('have.text', 'USED');
      expectButtons([]); // final state: nothing allowed
      cy.get('[data-cy="detail-history"]').should('have.text', 'PENDING → PAID → USED');
    });
  });

  it('cancel before paying: PENDING -> CANCELLED', () => {
    cy.createBookingApi().then(({ id }) => {
      cy.visit(`/booking.html?id=${id}`);
      cy.get('[data-cy="btn-cancel"]').click();
      cy.get('[data-cy="status"]').should('have.text', 'CANCELLED');
      expectButtons([]);
    });
  });

  it('cancel after paying: PENDING -> PAID -> REFUNDED', () => {
    cy.createBookingApi().then(({ id }) => {
      cy.applyActions(id, ['pay']); // jump straight to PAID via the API
      cy.visit(`/booking.html?id=${id}`);
      cy.get('[data-cy="status"]').should('have.text', 'PAID');
      cy.get('[data-cy="btn-cancel"]').click();
      cy.get('[data-cy="status"]').should('have.text', 'REFUNDED');
      expectButtons([]);
    });
  });

  it('shows an error when the booking ID does not exist', () => {
    cy.visit('/booking.html');
    cy.get('[data-cy="lookup-id"]').type('BK-4040');
    cy.get('[data-cy="lookup-submit"]').click();
    cy.get('[data-cy="message"]').should('be.visible').and('contain', 'BK-4040 not found');
    cy.get('[data-cy="details"]').should('not.be.visible');
  });
});
