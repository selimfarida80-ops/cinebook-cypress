/// <reference types="cypress" />
// 06 — Network control with cy.intercept().
//
// Cypress sits between the browser and the server, so a test can fake server
// failures and slow responses that are hard to produce on demand with a real backend.

describe('Network stubbing with cy.intercept', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.fillBooking();
  });

  it('shows a friendly message when the server returns 500', () => {
    cy.intercept('POST', '/api/bookings', { statusCode: 500, body: { error: 'boom' } }).as('create');

    cy.get('[data-cy="submit"]').click();
    cy.wait('@create');

    cy.get('[data-cy="server-error"]')
      .should('be.visible')
      .and('contain', 'booking service is unavailable');
    cy.location('pathname').should('eq', '/'); // user stays on the form, data not lost
    cy.get('[data-cy="name"]').should('have.value', 'Mona Hassan');
  });

  it('disables the button while the request is in flight (no double booking)', () => {
    cy.intercept('POST', '/api/bookings', (req) => {
      req.reply({ delay: 1500, statusCode: 201, body: { id: 'BK-STUB', status: 'PENDING' } });
    }).as('slowCreate');

    cy.get('[data-cy="submit"]').click();
    cy.get('[data-cy="submit"]').should('be.disabled').and('have.text', 'Booking…');
    cy.wait('@slowCreate');
  });

  it('sends exactly the data the user entered (spying on the request)', () => {
    cy.intercept('POST', '/api/bookings').as('create');
    cy.get('[data-cy="submit"]').click();

    cy.wait('@create').its('request.body').should('deep.equal', {
      name: 'Mona Hassan',
      email: 'mona@example.com',
      age: '30',
      tickets: '2',
      type: 'regular',
      day: 'weekday'
    });
  });
});
