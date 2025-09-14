// backend/routes/eventsRoutes.js
const eventController = require('../controllers/eventController');
const participantController = require('../controllers/participantController');
const { verifyTokenFromHeader, requireAdmin } = require('../middleware/authMiddleware');

module.exports = async function eventsRouter(req, res, path, method, parseBody) {
  try {
    // Helpers
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    // --- GET /api/events (public list) ---
    if (path === '/api/events' && method === 'GET') {
      const out = await eventController.listEvents();
      return send(out.status || 200, out.body || out);
    }

    // --- GET /api/events/:id (public detail) ---
    if (path.match(/^\/api\/events\/\d+$/) && method === 'GET') {
      const id = parseInt(path.split('/')[3], 10);
      const out = await eventController.getEvent(id);
      return send(out.status || 200, out.body || out);
    }

    // --- GET /api/events/mine (organizer view; auth required) ---
    if (path === '/api/events/mine' && method === 'GET') {
      const user = verifyTokenFromHeader(req);
      if (!user) return send(401, { message: 'Session expired — please log in again.' });
      const out = await eventController.getEventsByUser(user); // expected controller to handle admin/organizer logic
      return send(out.status || 200, out.body || out);
    }

    // --- POST /api/events (create) - organizer required ---
    if (path === '/api/events' && method === 'POST') {
      const user = verifyTokenFromHeader(req);
      if (!user) return send(401, { message: 'Session expired — please log in again.' });
      // require organizer role (or admin) — eventController should validate but we keep simple check
      if (!(user.role === 'organizer' || user.role === 'admin')) {
        return send(403, { message: 'Forbidden: organizer only' });
      }
      const body = await parseBody(req);
      const out = await eventController.createEvent(body, user);
      return send(out.status || 201, out.body || out);
    }

    // --- DELETE /api/events/:id (admin OR organizer who owns it) ---
    if (path.match(/^\/api\/events\/\d+$/) && method === 'DELETE') {
      const user = verifyTokenFromHeader(req);
      if (!user) return send(401, { message: 'Session expired — please log in again.' });
      const id = parseInt(path.split('/')[3], 10);

      // Let controller decide who can delete; we supply user
      const out = await eventController.deleteEvent(id, user);
      // Controller should return proper status (403/404/200)
      return send(out.status || 200, out.body || out);
    }
// register
if (path.match(/^\/api\/events\/\d+\/register$/) && method === 'POST') {
  const user = verifyTokenFromHeader(req);
  if (!user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Authentication required' }));
    return true;
  }
  try {
    const eventId = parseInt(path.split('/')[3], 10);
    const out = await participantController.registerUserToEvent({ eventId, user });
    res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out.body || out));
  } catch (err) {
    console.error('register route error:', err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Server error' }));
  }
  return true;
}

// unregister
if (path.match(/^\/api\/events\/\d+\/unregister$/) && method === 'POST') {
  const user = verifyTokenFromHeader(req);
  if (!user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Authentication required' }));
    return true;
  }
  try {
    const eventId = parseInt(path.split('/')[3], 10);
    const out = await participantController.unregisterUserFromEvent({ eventId, user });
    res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out.body || out));
  } catch (err) {
    console.error('unregister route error:', err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Server error' }));
  }
  return true;
}

    // NOT handled by this router
    return false;
  } catch (err) {
    console.error('eventsRoutes error:', err);
    try {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Server error' }));
    } catch (e) {}
    return true;
  }
};
