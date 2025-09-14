// backend/controllers/registrationController.js
const db = require('../db');

async function registerForEvent(body, user) {
  const { event_id, notes } = body;
  if (!event_id) return { status: 400, body: { msg: 'event_id required' } };

  try {
    const { rows } = await db.query(
      `INSERT INTO registrations (user_id, event_id, notes)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id, event_id) DO UPDATE
         SET status='confirmed', notes=EXCLUDED.notes
       RETURNING *`,
      [user.id, event_id, notes || null]
    );
    return { status: 200, body: rows[0] };
  } catch (err) {
    console.error(err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

async function listRegistrationsForEvent(params) {
  const event_id = params.eventId;
  try {
    const { rows } = await db.query(
      `SELECT r.id, r.status, r.registered_at, r.notes,
              u.id as user_id, u.name, u.email
       FROM registrations r
       JOIN users u ON r.user_id = u.id
       WHERE r.event_id=$1`,
      [event_id]
    );
    return { status: 200, body: rows };
  } catch (err) {
    console.error(err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

module.exports = { registerForEvent, listRegistrationsForEvent };
