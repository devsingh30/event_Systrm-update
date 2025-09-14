// backend/routes/organizerRoutes.js
const organizerController = require('../controllers/organizerController');
const eventController = require('../controllers/eventController');
const { verifyTokenFromHeader, requireRole } = require('../middleware/authMiddleware');

function isOrganizer(user) {
  if (!user || !user.role) return false;
  return String(user.role).toLowerCase() === 'organizer';
}

async function organizerRouter(req, res, path, method, parseBody) {
  // allow preflight through if server did not handle it earlier
  if (method === 'OPTIONS') {
    return false; // let server.js handle CORS preflight
  }

  // only protect routes inside this router — verify token once
  const user = verifyTokenFromHeader(req);
  if (!user || !isOrganizer(user)) {
    // We respond here because these are organizer-only routes
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Unauthorized or not organizer' }));
    return true; // handled (denied)
  }

  try {
    // Organizer profile create
    if (path === '/api/organizers/profile' && method === 'POST') {
      const body = await parseBody(req);
      const out = await organizerController.createOrganizerProfile(body, user);
      res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return true;
    }

    // Organizer profile get
    if (path === '/api/organizers/profile' && method === 'GET') {
      const out = await organizerController.getOrganizerProfile(user);
      res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return true;
    }

    // Organizer: list own events (explicit)
    if (path === '/api/events/mine' && method === 'GET') {
      const out = await eventController.listEventsForOrganizer(user);
      res.writeHead(out.status || 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return true;
    }

    // Organizer: create event (POST /api/events)
    if (path === '/api/events' && method === 'POST') {
      const body = await parseBody(req);
      const out = await eventController.createEvent(body, user);
      res.writeHead(out.status || 201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(out.body));
      return true;
    }

    // no matching route in organizerRouter
    return false;
  } catch (err) {
    console.error('organizerRouter error', err);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Server error', error: err.message }));
    return true;
  }
}

module.exports = organizerRouter;
