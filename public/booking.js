/* Booking details page: shows status and drives the state machine. */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const params = new URLSearchParams(window.location.search);
  let current = null;

  function message(text, kind) {
    const el = $('[data-cy="message"]');
    el.textContent = text;
    el.className = `banner ${kind || ''}`;
    el.hidden = !text;
  }

  function render(b) {
    current = b;
    $('[data-cy="details"]').hidden = false;
    $('[data-cy="booking-id"]').textContent = b.id;
    const badge = $('[data-cy="status"]');
    badge.textContent = b.status;
    badge.className = `badge ${b.status.toLowerCase()}`;
    $('[data-cy="detail-name"]').textContent = b.name;
    $('[data-cy="detail-tickets"]').textContent = b.tickets;
    $('[data-cy="detail-type"]').textContent = b.type;
    $('[data-cy="detail-day"]').textContent = b.day;
    $('[data-cy="detail-total"]').textContent = `${b.total.toFixed(2)} EGP`;
    $('[data-cy="detail-history"]').textContent = b.history.join(' → ');

    // Enable only the actions the state machine allows from the current state.
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.disabled = Rules.next(b.status, btn.dataset.action) === null;
    });
  }

  async function load(id) {
    message('');
    $('[data-cy="details"]').hidden = true;
    const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`);
    const body = await res.json();
    if (!res.ok) return message(body.error, 'error');
    render(body);
  }

  async function act(action) {
    const res = await fetch(`/api/bookings/${encodeURIComponent(current.id)}/${action}`, { method: 'POST' });
    const body = await res.json();
    if (!res.ok) return message(body.error, 'error');
    $('[data-cy="created-banner"]').hidden = true;
    message(`Booking ${body.status.toLowerCase()}.`, 'success');
    render(body);
  }

  $('[data-cy="lookup-form"]').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('[data-cy="lookup-id"]').value.trim();
    if (id) {
      history.replaceState(null, '', `?id=${encodeURIComponent(id)}`);
      $('[data-cy="created-banner"]').hidden = true;
      load(id);
    }
  });

  document.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => act(btn.dataset.action));
  });

  if (params.get('id')) {
    $('[data-cy="lookup-id"]').value = params.get('id');
    $('[data-cy="created-banner"]').hidden = params.get('new') !== '1';
    load(params.get('id'));
  }
})();
