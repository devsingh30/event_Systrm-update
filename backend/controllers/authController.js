// backend/controllers/authController.js
const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// --- REGISTER ---
async function register(body) {
  try {
    const { name, email, password, role } = body;
    if (!email || !password) {
      return { status: 400, body: { message: 'Email and password required' } };
    }

    const hashed = await bcrypt.hash(password, 10);

    const { rows } = await db.query(
      `INSERT INTO users (name, email, password, role, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, name, email, role`,
      [name || null, email, hashed, (role || 'participant').toLowerCase()]
    );

    return { status: 201, body: rows[0] };
  } catch (err) {
    console.error('Register error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

// --- LOGIN ---
async function login(body) {
  try {
    const { email, password } = body;
    if (!email || !password) {
      return { status: 400, body: { message: 'Email and password required' } };
    }

    const { rows } = await db.query(
      `SELECT id, name, email, password, role FROM users WHERE email=$1 LIMIT 1`,
      [email]
    );

    if (rows.length === 0) {
      return { status: 400, body: { message: 'Invalid credentials' } };
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return { status: 400, body: { message: 'Invalid credentials' } };
    }

    // Normalize role to lowercase before embedding into token
    const payload = { id: user.id, email: user.email, role: (user.role || '').toString().toLowerCase() };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });

    return { status: 200, body: { token, user: payload } };
  } catch (err) {
    console.error('Login error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

// --- ADMIN: List all users ---
async function listUsers() {
  try {
    const { rows } = await db.query(
      `SELECT id, name, email, role, created_at FROM users ORDER BY id ASC`
    );
    return { status: 200, body: { users: rows } };
  } catch (err) {
    console.error('listUsers error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

// --- ADMIN: Promote user (change role) ---
async function promoteUser({ userId, role }) {
  try {
    if (!userId || !role) {
      return { status: 400, body: { message: 'userId and role are required' } };
    }

    const normalized = role.toString().toLowerCase();
    const { rows } = await db.query(
      `UPDATE users SET role=$1 WHERE id=$2 RETURNING id, name, email, role`,
      [normalized, userId]
    );

    if (rows.length === 0) {
      return { status: 404, body: { message: 'User not found' } };
    }

    return { status: 200, body: rows[0] };
  } catch (err) {
    console.error('promoteUser error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

// --- ADMIN: Delete user ---
async function deleteUser(targetUserId) {
  // server.js already checks requireAdmin(user) before calling this function,
  // so here we just perform the DB deletion safely.
  try {
    const id = Number(targetUserId);
    if (!id || Number.isNaN(id)) return { status: 400, body: { message: 'Invalid user id' } };

    // IMPORTANT: we don't have access to req.user here since server.js already
    // invoked verification; caller should prevent self deletion. If you want
    // extra protection here, pass requesterId into this function.

    // Start transaction
    await db.query('BEGIN');

    // Delete dependent rows first (adjust table names to your schema).
    // Examples: registrations, event_participants, comments, etc.
    // Comment/uncomment lines depending on your DB schema:
    try {
      await db.query('DELETE FROM registrations WHERE user_id = $1', [id]);
    } catch (e) {
      // If table doesn't exist or no rows, ignore and continue
    }

    // Finally delete user
    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, email', [id]);

    await db.query('COMMIT');

    if (result.rowCount === 0) {
      return { status: 404, body: { message: 'User not found' } };
    }

    return { status: 200, body: { message: 'User deleted', id: result.rows[0].id, email: result.rows[0].email } };
  } catch (err) {
    try { await db.query('ROLLBACK'); } catch(e) { /* ignore rollback failure */ }
    console.error('deleteUser error:', err);
    // If it's a foreign key violation, err.message will usually contain that text.
    return { status: 500, body: { message: 'Delete failed', error: err.message } };
  }
}

module.exports = {
  register,
  login,
  listUsers,
  promoteUser,
  deleteUser
};
