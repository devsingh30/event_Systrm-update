// backend/routes/adminRoutes.js
const { verifyTokenFromHeader, requireRole } = require('../middleware/authMiddleware');
const db = require('../db');

async function adminRouter(req, res, path, method, parseBody) {
  const user = verifyTokenFromHeader(req);
  if (!user || !requireRole(user, 'admin')) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Unauthorized (admin only)' }));
    return true;
  }

  // GET /api/admin/users -> list all users
  if (path === '/api/admin/users' && method === 'GET') {
    const { rows } = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY id ASC');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(rows));
    return true;
  }

  // PUT /api/admin/users/:id -> update role
  if (path.startsWith('/api/admin/users/') && method === 'PUT') {
    const id = path.split('/').pop();
    const body = await parseBody(req);
    const { role } = body;
    if (!role) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ msg: 'Role required' }));
      return true;
    }
    await db.query('UPDATE users SET role=$1 WHERE id=$2', [role, id]);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'Role updated' }));
    return true;
  }

  // DELETE /api/admin/users/:id -> delete user
  if (path.startsWith('/api/admin/users/') && method === 'DELETE') {
    const id = path.split('/').pop();
    await db.query('DELETE FROM users WHERE id=$1', [id]);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ msg: 'User deleted' }));
    return true;
  }

  return false;
}

module.exports = adminRouter;
