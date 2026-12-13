/// <reference types="cypress" />
// 04 — REST API tests with cy.request (no browser UI involved).
//
// Course technique: State Transition Testing.
// The full state table (5 states x 3 actions = 15 cells) is in
// fixtures/state-transition-table.json. Valid cells must move the booking to the
// next state (HTTP 200); invalid cells must be refused (HTTP 409) and leave the state unchanged.
//
//   PENDING --pay--> PAID --checkin--> USED
//      |              |
//    cancel         cancel
//      v              v
//   CANCELLED      REFUNDED

import stateTable from '../fixtures/state-transition-table.json';

describe('Booking API', () => {
  context('POST /api/bookings', () => {
    it('creates a booking with status PENDING and a server-side price', () => {
      cy.createBookingApi({ tickets: '3' }).then((b) => {
        expect(b.id).to.match(/^BK-\d+$/);
        expect(b.status).to.eq('PENDING');
        expect(b.total).to.eq(300);
        expect(b.history).to.deep.eq(['PENDING']);
      });
    });

    it('rejects invalid data with 400 and a field error map', () => {
      cy.request({
        method: 'POST',
        url: '/api/bookings',
        body: { name: 'X', email: 'bad', age: '0', tickets: '0', type: 'vip', day: 'monday' },
        failOnStatusCode: false
      }).then((res) => {
        expect(res.status).to.eq(400);
        expect(res.body.errors).to.have.all.keys('name', 'email', 'age', 'tickets', 'type', 'day');
      });
    });

    // Same boundary as TK-06 in spec 02, but checked directly on the server.
    // Shows the defect lives in the shared business rules, not only in the browser.
    it('accepts the maximum of 10 tickets (BVA, upper boundary)', () => {
      cy.request({
        method: 'POST',
        url: '/api/bookings',
        body: { name: 'Group Leader', email: 'lead@example.com', age: '40', tickets: '10', type: 'regular', day: 'weekday' },
        failOnStatusCode: false
      }).then((res) => {
        expect(res.status, `status (errors: ${JSON.stringify(res.body.errors)})`).to.eq(201);
        expect(res.body.total).to.eq(900); // 10 x 100 = 1000, minus 10% group discount
      });
    });
  });

  context('GET /api/bookings/:id', () => {
    it('returns 404 for an unknown booking', () => {
      cy.request({ url: '/api/bookings/BK-9999', failOnStatusCode: false }).then((res) => {
        expect(res.status).to.eq(404);
        expect(res.body.error).to.contain('not found');
      });
    });
  });

  context('State transition table (all 15 state/action pairs)', () => {
    stateTable.forEach((cell) => {
      const outcome = cell.expected ? `-> ${cell.expected} (200)` : 'refused (409)';
      it(`${cell.from} + ${cell.action} ${outcome}`, () => {
        cy.createBookingApi().then(({ id }) => {
          cy.applyActions(id, cell.setup); // put the booking into the "from" state

          cy.request({
            method: 'POST',
            url: `/api/bookings/${id}/${cell.action}`,
            failOnStatusCode: false
          }).then((res) => {
            if (cell.expected) {
              expect(res.status).to.eq(200);
              expect(res.body.status).to.eq(cell.expected);
            } else {
              expect(res.status).to.eq(409);
              expect(res.body.error).to.eq(`Cannot ${cell.action} a booking that is ${cell.from}`);
            }
          });

          // The stored state is what the table says it should be.
          cy.request(`/api/bookings/${id}`)
            .its('body.status')
            .should('eq', cell.expected || cell.from);
        });
      });
    });

    it('rejects an unknown action with 400', () => {
      cy.createBookingApi().then(({ id }) => {
        cy.request({ method: 'POST', url: `/api/bookings/${id}/refund`, failOnStatusCode: false })
          .its('status')
          .should('eq', 400);
      });
    });
  });
});
