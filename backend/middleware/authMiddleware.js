// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
require('dotenv').config();

/**
 * verifyTokenFromHeader(req)
 * - Reads Authorization header from raw http request (no Express).
 * - Returns payload object if token valid, otherwise null.
 */
function verifyTokenFromHeader(req) {
  try {
    const auth = req.headers && (req.headers.authorization || req.headers.Authorization);
    if (!auth) return null;

    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return null;

    const token = parts[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Normalize role to lowercase for consistent comparisons
    payload.role = (payload.role || '').toString().toLowerCase();
    return payload;
  } catch (err) {
    // invalid or expired token
    return null;
  }
}

/**
 * requireRole(payload, role)
 * - returns true if payload exists and payload.role matches role (case-insensitive)
 */
function requireRole(payload, role) {
  if (!payload) return false;
  return (payload.role || '').toString().toLowerCase() === role.toString().toLowerCase();
}

/**
 * requireAdmin(payload)
 * - convenience: allow only admin role
 */
function requireAdmin(payload) {
  return requireRole(payload, 'admin');
}

/**
 * requireAny(payload, rolesArray)
 * - return true if payload.role is included in rolesArray (case-insensitive)
 */
function requireAny(payload, rolesArray) {
  if (!payload) return false;
  const role = (payload.role || '').toString().toLowerCase();
  return rolesArray.map(r => r.toString().toLowerCase()).includes(role);
}

/**
 * Express middleware: authMiddleware
 * - Verifies token from Authorization header and attaches payload to req.user
 * - Returns 401 if missing/invalid token
 */
function authMiddleware(req, res, next) {
  const payload = verifyTokenFromHeader(req);
  if (!payload) {
    return res.status(401).json({ msg: 'Invalid or expired token' });
  }
  req.user = payload; // { id, email, role, iat, exp, ... }
  next();
}

/**
 * Express helper middleware factory: requireRoleMiddleware(role)
 * - Use like: router.delete('/x', authMiddleware, requireRoleMiddleware('admin'), handler)
 * - Sends 403 if role mismatch
 */
function requireRoleMiddleware(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ msg: 'No token provided' });
    if (!requireRole(req.user, role)) {
      return res.status(403).json({ msg: `Forbidden: ${role} only` });
    }
    next();
  };
}

/*** Express helper middleware: requireAdminMiddleware*/
function requireAdminMiddleware(req, res, next) {
  if (!req.user) return res.status(401).json({ msg: 'No token provided' });
  if (!requireAdmin(req.user)) return res.status(403).json({ msg: 'Forbidden: admin only' });
  next();
}

module.exports = {
  // token verification for raw HTTP handlers
  verifyTokenFromHeader,
  // role helpers
  requireRole,
  requireAdmin,
  requireAny,
  // express middlewares
  authMiddleware,
  requireRoleMiddleware,
  requireAdminMiddleware,
};
