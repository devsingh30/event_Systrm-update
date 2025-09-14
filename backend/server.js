// backend/server.js
const http = require('http');
const qs = require('querystring');
require('dotenv').config();

// route modules (these are your modular routers - they should be functions)
const organizerRouter = require('./routes/organizerRoutes');
const registrationRouter = require('./routes/registrationRoutes');
const adminRouter = require('./routes/adminRoutes'); 
const eventsRouter = require('./routes/eventsRoutes');

const authController = require('./controllers/authController');
const eventController = require('./controllers/eventController');
const participantController = require('./controllers/participantController');

// IMPORTANT: make sure this file exists (see previous message)
// exports: { verifyTokenFromHeader, requireRole, requireAdmin }
const { verifyTokenFromHeader, requireRole, requireAdmin } = require('./middleware/authMiddleware');

// helper: parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); } catch (e) { resolve(qs.parse(body)); }
    });
    req.on('error', reject);
  });
}

// ---- CORS helper ----
function setCorsHeaders(req, res) {
  const allowedFromEnv = process.env.FRONTEND_ORIGIN;
  const origin = allowedFromEnv || req.headers.origin || 'http://localhost:3000';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, X-Request-Id');
}

// main handler
async function handle(req, res) {
  try {
    setCorsHeaders(req, res);
    console.log('<<INCOMING REQ>>', req.method, req.url);
    console.log(' Authorization:', req.headers && (req.headers.authorization || req.headers.Authorization));

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const host = req.headers.host || 'localhost';
    let parsed;
    try {
      parsed = new URL(req.url, `http://${host}`);
    } catch (e) {
      parsed = { pathname: req.url, searchParams: new URLSearchParams() };
    }

    const path = (parsed.pathname || '').replace(/\/+$/, '');
    const method = req.method;

    // Health
    if (path === '' && method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ msg: 'Event Management API (no express)' }));
      return;
    }

    // --- Auth ---
    if (path === '/api/auth/register' && method === 'POST') {
      const body = await parseBody(req);
      const out = await authController.register(body);
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }
    if (path === '/api/auth/login' && method === 'POST') {
      const body = await parseBody(req);
      const out = await authController.login(body);
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }

    // --- Admin ---
    if (path === '/api/admin/users' && method === 'GET') {
      const user = verifyTokenFromHeader(req);
      if (!requireAdmin(user)) {
        res.writeHead(user ? 403 : 401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Access denied — Admins only' }));
        return;
      }
      const out = await authController.listUsers();
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }

    if (path.match(/^\/api\/admin\/users\/\d+\/promote$/) && method === 'POST') {
      const user = verifyTokenFromHeader(req);
      if (!requireAdmin(user)) {
        res.writeHead(user ? 403 : 401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Access denied — Admins only' }));
        return;
      }
      const body = await parseBody(req);
      const targetUserId = parseInt(path.split('/')[4], 10);
      const out = await authController.promoteUser({ userId: targetUserId, role: body.role });
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }

    // --- Admin: Delete a user ---
    if (path.match(/^\/api\/admin\/users\/\d+$/) && method === 'DELETE') {
      const user = verifyTokenFromHeader(req);
      if (!requireAdmin(user)) {
        res.writeHead(user ? 403 : 401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Access denied — Admins only' }));
        return;
      }
      const targetUserId = parseInt(path.split('/')[4], 10);
      const out = await authController.deleteUser(targetUserId);
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }

    // --- Events ---
    if (path === '/api/events' && method === 'GET') {
      const out = await eventController.listEvents();
      res.writeHead(out.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return;
    }

    // --- Participant: get my registered events ---
    if (path === '/api/participant/events' && method === 'GET') {
      try {
        const user = verifyTokenFromHeader(req);
        if (!user) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ message: 'Session expired — please log in again.' }));
          return;
        }

        // call participant controller
        const out = await participantController.getParticipantEvents(user);
        res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(out.body));
        return;
      } catch (err) {
        console.error('Participant route error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'Server error' }));
        return;
      }
    }

    // ... (rest of your existing routes unchanged)
    // If you have other explicit routes, keep them here.

    // --- Extra routers ---
    if (typeof organizerRouter === 'function' && await organizerRouter(req, res, path, method, parseBody)) return;
    if (typeof registrationRouter === 'function' && await registrationRouter(req, res, path, method, parseBody)) return;
    if (typeof adminRouter === 'function' && await adminRouter(req, res, path, method, parseBody)) return;
    if (typeof eventsRouter === 'function' && await eventsRouter(req, res, path, method, parseBody)) return;

    // 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Not Found' }));
  } catch (err) {
    console.error('Handler error:', err);
    try { setCorsHeaders(req, res); } catch (e) {}
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Server error' }));
  }
}

const PORT = process.env.PORT || 5000;
http.createServer((req, res) => {
  handle(req, res).catch(err => {
    console.error(err);
    try { setCorsHeaders(req, res); } catch (e) {}
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Server error' }));
  });
}).listen(PORT, () => console.log('Server running on port', PORT));
