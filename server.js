/**
 * CineBook — tiny cinema ticket booking app (System Under Test).
 * Plain Node.js, no runtime dependencies.
 *
 *   npm start            -> http://localhost:3000
 *
 * REST API
 *   POST /api/bookings               create booking   -> 201 | 400
 *   GET  /api/bookings/:id           read booking     -> 200 | 404
 *   POST /api/bookings/:id/:action   pay|cancel|checkin -> 200 | 400 | 404 | 409
 *   POST /api/test/reset             clear all data (test helper)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const Rules = require('./src/rules');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

let bookings = new Map();
let nextId = 1001;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e5) req.destroy();
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  let file;
  if (urlPath === '/') file = path.join(PUBLIC_DIR, 'index.html');
  else if (urlPath === '/rules.js') file = path.join(__dirname, 'src', 'rules.js');
  else file = path.join(PUBLIC_DIR, path.normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));

  if (!file.startsWith(PUBLIC_DIR) && !file.endsWith(path.join('src', 'rules.js'))) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(file, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(content);
  });
}

async function handleApi(req, res, urlPath) {
  // POST /api/test/reset
  if (req.method === 'POST' && urlPath === '/api/test/reset') {
    bookings = new Map();
    nextId = 1001;
    return sendJson(res, 200, { ok: true });
  }

  // POST /api/bookings
  if (req.method === 'POST' && urlPath === '/api/bookings') {
    let body;
    try {
      body = await readBody(req);
    } catch (e) {
      return sendJson(res, 400, { errors: { body: 'Request body must be valid JSON' } });
    }
    const errors = Rules.validate(body);
    if (Object.keys(errors).length > 0) return sendJson(res, 400, { errors });

    const quote = Rules.price(body);
    const booking = {
      id: `BK-${nextId++}`,
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      age: parseInt(body.age, 10),
      tickets: parseInt(body.tickets, 10),
      type: body.type,
      day: body.day,
      ...quote,
      status: 'PENDING',
      history: ['PENDING']
    };
    bookings.set(booking.id, booking);
    return sendJson(res, 201, booking);
  }

  // GET /api/bookings/:id
  let m = urlPath.match(/^\/api\/bookings\/([A-Za-z0-9-]+)$/);
  if (req.method === 'GET' && m) {
    const booking = bookings.get(m[1]);
    if (!booking) return sendJson(res, 404, { error: `Booking ${m[1]} not found` });
    return sendJson(res, 200, booking);
  }

  // POST /api/bookings/:id/:action
  m = urlPath.match(/^\/api\/bookings\/([A-Za-z0-9-]+)\/([a-z]+)$/);
  if (req.method === 'POST' && m) {
    const [, id, action] = m;
    const booking = bookings.get(id);
    if (!booking) return sendJson(res, 404, { error: `Booking ${id} not found` });
    if (!Rules.ACTIONS.includes(action)) {
      return sendJson(res, 400, { error: `Unknown action "${action}"` });
    }
    const to = Rules.next(booking.status, action);
    if (!to) {
      return sendJson(res, 409, {
        error: `Cannot ${action} a booking that is ${booking.status}`,
        status: booking.status
      });
    }
    booking.status = to;
    booking.history.push(to);
    return sendJson(res, 200, booking);
  }

  return sendJson(res, 404, { error: 'Unknown API route' });
}

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  try {
    if (urlPath.startsWith('/api/')) return await handleApi(req, res, urlPath);
    // GET serves pages; HEAD is allowed too, because start-server-and-test (npm test)
    // checks that the server is up with a HEAD request.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      return res.end();
    }
    return serveStatic(req, res, urlPath);
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: 'Internal server error' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`CineBook running at http://localhost:${PORT}`));
}

module.exports = server;
