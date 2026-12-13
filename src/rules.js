/**
 * CineBook business rules — shared by the server (Node) and the browser.
 *
 * Contains:
 *   1. validate(booking)   – field and cross-field validation rules (EP / BVA target)
 *   2. price(booking)      – pricing decision table
 *   3. TRANSITIONS / next  – booking life-cycle state machine
 *
 * NOTE FOR THE DEMO: this file contains ONE seeded defect (search for "DEFECT").
 * The Cypress boundary-value tests are designed to reveal it.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Rules = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LIMITS = Object.freeze({
    NAME_MIN: 2,
    NAME_MAX: 30,
    AGE_MIN: 1,
    AGE_MAX: 120,
    TICKETS_MIN: 1,
    TICKETS_MAX: 10,
    STUDENT_AGE_MIN: 16,
    STUDENT_AGE_MAX: 25,
    SENIOR_AGE_MIN: 60,
    GROUP_MIN_TICKETS: 5
  });

  const BASE_PRICE = Object.freeze({ weekday: 100, weekend: 120 }); // EGP per ticket
  const TYPES = ['regular', 'student', 'senior'];
  const DAYS = ['weekday', 'weekend'];

  const NAME_RE = /^[A-Za-z][A-Za-z ]*$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const INT_RE = /^-?\d+$/;

  function toInt(value) {
    const s = String(value === undefined || value === null ? '' : value).trim();
    return INT_RE.test(s) ? parseInt(s, 10) : NaN;
  }

  /**
   * Validate a booking request.
   * @param {object} b  { name, email, age, tickets, type, day }
   * @returns {object}  map of field -> error message (empty object = valid)
   */
  function validate(b) {
    const errors = {};
    b = b || {};

    // --- name: letters and spaces, 2..30 characters after trimming
    const name = String(b.name || '').trim();
    if (name.length === 0) {
      errors.name = 'Name is required';
    } else if (name.length < LIMITS.NAME_MIN || name.length > LIMITS.NAME_MAX) {
      errors.name = `Name must be ${LIMITS.NAME_MIN}-${LIMITS.NAME_MAX} characters`;
    } else if (!NAME_RE.test(name)) {
      errors.name = 'Name may contain letters and spaces only';
    }

    // --- email
    const email = String(b.email || '').trim();
    if (email.length === 0) {
      errors.email = 'Email is required';
    } else if (!EMAIL_RE.test(email)) {
      errors.email = 'Email address is not valid';
    }

    // --- age: whole number 1..120
    const age = toInt(b.age);
    if (Number.isNaN(age)) {
      errors.age = 'Age must be a whole number';
    } else if (age < LIMITS.AGE_MIN || age > LIMITS.AGE_MAX) {
      errors.age = `Age must be between ${LIMITS.AGE_MIN} and ${LIMITS.AGE_MAX}`;
    }

    // --- tickets: whole number 1..10
    const tickets = toInt(b.tickets);
    if (Number.isNaN(tickets)) {
      errors.tickets = 'Tickets must be a whole number';
    } else if (!(tickets >= LIMITS.TICKETS_MIN && tickets < LIMITS.TICKETS_MAX)) {
      // DEFECT (seeded on purpose): the upper bound should be inclusive (<=).
      // A customer cannot book exactly 10 tickets although the spec allows 1..10.
      errors.tickets = `You can book ${LIMITS.TICKETS_MIN} to ${LIMITS.TICKETS_MAX} tickets`;
    }

    // --- type and day: closed lists
    if (!TYPES.includes(b.type)) {
      errors.type = 'Choose a ticket type';
    }
    if (!DAYS.includes(b.day)) {
      errors.day = 'Choose weekday or weekend';
    }

    // --- cross-field rules (only when age and type are individually valid)
    if (!errors.age && !errors.type) {
      if (b.type === 'student' && (age < LIMITS.STUDENT_AGE_MIN || age > LIMITS.STUDENT_AGE_MAX)) {
        errors.type = `Student tickets are for ages ${LIMITS.STUDENT_AGE_MIN}-${LIMITS.STUDENT_AGE_MAX}`;
      }
      if (b.type === 'senior' && age < LIMITS.SENIOR_AGE_MIN) {
        errors.type = `Senior tickets are for ages ${LIMITS.SENIOR_AGE_MIN}+`;
      }
    }

    return errors;
  }

  /**
   * Pricing decision table.
   *
   *  Conditions                 | Actions
   *  ---------------------------+------------------------------------------
   *  day = weekday / weekend    | base price 100 / 120 EGP per ticket
   *  type = senior              | 40 % off (any day)
   *  type = student & weekday   | 25 % off
   *  type = student & weekend   | no discount
   *  tickets >= 5 & not senior  | extra 10 % group discount on the subtotal
   *
   * @returns {{perTicket:number, discountPct:number, groupDiscount:boolean, total:number}}
   */
  function price(b) {
    const tickets = toInt(b.tickets);
    const perTicket = BASE_PRICE[b.day];

    let discountPct = 0;
    if (b.type === 'senior') discountPct = 40;
    else if (b.type === 'student' && b.day === 'weekday') discountPct = 25;

    let total = perTicket * tickets * (1 - discountPct / 100);

    const groupDiscount = tickets >= LIMITS.GROUP_MIN_TICKETS && b.type !== 'senior';
    if (groupDiscount) total = total * 0.9;

    total = Math.round(total * 100) / 100;
    return { perTicket, discountPct, groupDiscount, total };
  }

  /**
   * Booking life cycle (state machine).
   *
   *   PENDING --pay-----> PAID --checkin--> USED
   *      |                  |
   *    cancel             cancel
   *      v                  v
   *   CANCELLED          REFUNDED
   */
  const TRANSITIONS = Object.freeze({
    PENDING: { pay: 'PAID', cancel: 'CANCELLED' },
    PAID: { cancel: 'REFUNDED', checkin: 'USED' },
    CANCELLED: {},
    REFUNDED: {},
    USED: {}
  });
  const ACTIONS = ['pay', 'cancel', 'checkin'];

  /** @returns {string|null} next state, or null if the action is not allowed */
  function next(state, action) {
    const row = TRANSITIONS[state];
    return row && row[action] ? row[action] : null;
  }

  return { LIMITS, BASE_PRICE, TYPES, DAYS, TRANSITIONS, ACTIONS, validate, price, next };
});
