/* Booking form page logic. Uses window.Rules (src/rules.js). */
(function () {
  'use strict';

  const form = document.getElementById('booking-form');
  const FIELDS = ['name', 'email', 'age', 'tickets', 'type', 'day'];
  const $ = (sel) => document.querySelector(sel);

  function readForm() {
    // Use form.elements[...] — form.name would return the <form>'s own name attribute.
    const f = form.elements;
    const day = form.querySelector('input[name="day"]:checked');
    return {
      name: f.namedItem('name').value,
      email: f.namedItem('email').value,
      age: f.namedItem('age').value,
      tickets: f.namedItem('tickets').value,
      type: f.namedItem('type').value,
      day: day ? day.value : ''
    };
  }

  function showErrors(errors) {
    FIELDS.forEach((f) => {
      const el = $(`[data-cy="error-${f}"]`);
      el.textContent = errors[f] || '';
      const input = form.querySelector(`[name="${f}"]`);
      if (input) input.classList.toggle('invalid', Boolean(errors[f]));
    });
  }

  function money(n) {
    return `${n.toFixed(2)} EGP`;
  }

  function updateQuote() {
    const b = readForm();
    const errors = Rules.validate(b);
    const priceable = !errors.tickets && !errors.type && !errors.day && !errors.age;
    if (!priceable) {
      $('[data-cy="price-per-ticket"]').textContent = '—';
      $('[data-cy="price-discount"]').textContent = '—';
      $('[data-cy="price-group"]').textContent = '—';
      $('[data-cy="price-total"]').textContent = '—';
      return;
    }
    const q = Rules.price(b);
    $('[data-cy="price-per-ticket"]').textContent = money(q.perTicket);
    $('[data-cy="price-discount"]').textContent = `${q.discountPct}%`;
    $('[data-cy="price-group"]').textContent = q.groupDiscount ? 'Yes (10%)' : 'No';
    $('[data-cy="price-total"]').textContent = money(q.total);
  }

  form.addEventListener('input', updateQuote);
  form.addEventListener('change', updateQuote);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const serverError = $('[data-cy="server-error"]');
    serverError.hidden = true;

    const booking = readForm();
    const errors = Rules.validate(booking);
    showErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const btn = $('[data-cy="submit"]');
    btn.disabled = true;
    btn.textContent = 'Booking…';
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
      if (res.status === 201) {
        const created = await res.json();
        window.location.href = `/booking.html?id=${encodeURIComponent(created.id)}&new=1`;
        return;
      }
      if (res.status === 400) {
        const body = await res.json();
        showErrors(body.errors || {});
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      serverError.textContent = 'Sorry, the booking service is unavailable. Please try again.';
      serverError.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Book now';
    }
  });
})();
