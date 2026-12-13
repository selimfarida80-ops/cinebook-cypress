/// <reference types="cypress" />
// 03 — Pricing rules tested with a Decision Table.
//
// Conditions: ticket type (regular / student / senior) x day (weekday / weekend)
//             x group (tickets >= 5: no / yes)  => 3 x 2 x 2 = 12 rules (R1..R12)
// Actions:    price per ticket, discount %, group discount, total
//
// Each column (rule) of the table is a row in fixtures/pricing-decision-table.json.
// The expected totals were calculated by hand from the specification, NOT from the code.

import rules from '../fixtures/pricing-decision-table.json';

describe('Pricing decision table', () => {
  rules.forEach((r) => {
    const title = `${r.rule}: ${r.type}, ${r.day}, ${r.tickets} tickets (group=${r.group ? 'Y' : 'N'}) -> ${r.expected.total}`;

    it(title, () => {
      cy.visit('/');
      cy.fillBooking({ type: r.type, age: r.age, day: r.day, tickets: r.tickets });

      // 1) The live quote in the UI shows every action of the rule.
      cy.get('[data-cy="price-per-ticket"]').should('have.text', r.expected.perTicket);
      cy.get('[data-cy="price-discount"]').should('have.text', r.expected.discount);
      cy.get('[data-cy="price-group"]').should('have.text', r.expected.group);
      cy.get('[data-cy="price-total"]').should('have.text', r.expected.total);

      // 2) The server charges the same amount it quoted (UI and API agree).
      cy.intercept('POST', '/api/bookings').as('create');
      cy.get('[data-cy="submit"]').click();
      cy.wait('@create').then(({ response }) => {
        expect(response.statusCode).to.eq(201);
        expect(response.body.total).to.eq(r.expected.totalNumber);
      });
    });
  });
});
