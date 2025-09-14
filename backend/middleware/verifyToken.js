// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

function verifyTokenFromHeader(req) {
  try {
    const header = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
    if (!header) return null;
    const parts = header.split(' ');
    // Accept "Bearer token" or just "token"
    const token = parts.length === 2 ? parts[1] : parts[0];
    if (!token) return null;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Normalize role to lowercase (consistent with your verifyToken.js)
    const role = (payload.role || '').toString().toLowerCase();
    // return minimal user object similar to what your other middleware attaches
    return { id: payload.id, email: payload.email, role, iat: payload.iat, exp: payload.exp };
  } catch (err) {
    // invalid or expired token -> return null (server handles response)
    return null;
  }
}

function requireAdmin(user) {
  return user && user.role === 'admin';
}

function requireRole(user, role) {
  if (!user) return false;
  return user.role === role.toString().toLowerCase();
}

module.exports = { verifyTokenFromHeader, requireAdmin, requireRole };
