// backend/routes/registrationRoutes.js
const { verifyTokenFromHeader, requireRole } = require('../middleware/authMiddleware');
const registrationController = require('../controllers/registrationController');

async function registrationRouter(req, res, path, method, parseBody) {
  const user = verifyTokenFromHeader(req);
  if (!user) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Unauthorized' }));
    return true;
  }

  if (path === '/api/registrations/register' && method === 'POST') {
    const body = await parseBody(req);
    const out = await registrationController.registerForEvent(body, user);
    res.writeHead(out.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out.body));
    return true;
  }

  if (path.startsWith('/api/registrations/event/') && method === 'GET') {
    if (!requireRole(user, 'organizer')) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ msg: 'Forbidden' }));
      return true;
    }
    const eventId = path.split('/').pop();
    const out = await registrationController.listRegistrationsForEvent({ eventId });
    res.writeHead(out.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out.body));
    return true;
  }

  return false;
}

module.exports = registrationRouter;
