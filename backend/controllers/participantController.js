// backend/controllers/participantController.js
const db = require('../db');

/**
 * registerParticipant(body, user)
 * - stores optional participant profile (bio, phone)
 */
async function registerParticipant(body, user) {
  const { bio, phone } = body || {};
  try {
    const { rows } = await db.query(
      `INSERT INTO participants (user_id, bio, phone)
       VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE SET bio=EXCLUDED.bio, phone=EXCLUDED.phone
       RETURNING *`,
      [user.id, bio || null, phone || null]
    );
    return { status: 200, body: rows[0] };
  } catch (err) {
    console.error('registerParticipant error', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

/**
 * listParticipantsForEvent({ eventId })
 */
async function listParticipantsForEvent({ eventId }) {
  try {
    const { rows } = await db.query(
      `SELECT p.*, u.name, u.email
       FROM registrations r
       JOIN users u ON r.user_id = u.id
       LEFT JOIN participants p ON p.user_id = u.id
       WHERE r.event_id = $1`,
      [eventId]
    );
    return { status: 200, body: rows };
  } catch (err) {
    console.error('listParticipantsForEvent error', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

async function getParticipantEvents({ userId }) {
  try {
    // Registered events for the user
    const regQ = `
      SELECT e.id, e.title, e.description, e.location, e.start_time, e.end_time,
             r.registered_at,
             'Registered'::text AS status
      FROM registrations r
      JOIN events e ON e.id = r.event_id
      WHERE r.user_id = $1
      ORDER BY e.start_time ASC
    `;
    const regRes = await db.query(regQ, [userId]);

    // Available events (not registered by user)
    const availQ = `
      SELECT e.id, e.title, e.description, e.location, e.start_time, e.end_time,
             'Available'::text AS status
      FROM events e
      WHERE e.id NOT IN (SELECT event_id FROM registrations WHERE user_id = $1)
        AND (e.end_time IS NULL OR e.end_time >= now())
      ORDER BY e.start_time ASC
    `;
    const availRes = await db.query(availQ, [userId]);

    return { status: 200, body: { registered: regRes.rows, available: availRes.rows } };
  } catch (err) {
    console.error('getParticipantEvents error', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}


async function registerUserToEvent({ eventId, user }) {
  try {
    const userId = user?.id;
    if (!userId) return { status: 401, body: { message: 'Authentication required' } };

    // Check event exists
    const evRes = await db.query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (evRes.rowCount === 0) return { status: 404, body: { message: 'Event not found' } };
    const ev = evRes.rows[0];

    // Check already registered
    const already = await db.query('SELECT * FROM registrations WHERE event_id = $1 AND user_id = $2', [eventId, userId]);
    if (already.rowCount > 0) return { status: 400, body: { message: 'Already registered' } };

    // Check max participants (if configured)
    if (ev.max_participants) {
      const countRes = await db.query('SELECT COUNT(*)::int FROM registrations WHERE event_id = $1', [eventId]);
      const count = parseInt(countRes.rows[0].count, 10);
      if (count >= Number(ev.max_participants)) {
        return { status: 400, body: { message: 'Event is full' } };
      }
    }

    // Insert registration
    await db.query('INSERT INTO registrations (event_id, user_id, registered_at) VALUES ($1, $2, NOW())', [eventId, userId]);

    return { status: 200, body: { success: true, message: 'Event registered successfully' } };
  } catch (err) {
    console.error('participantController.registerUserToEvent error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}


async function unregisterUserFromEvent({ eventId, user }) {
  try {
    const userId = user?.id;
    if (!userId) return { status: 401, body: { message: 'Authentication required' } };

    const del = await db.query('DELETE FROM registrations WHERE event_id = $1 AND user_id = $2 RETURNING *', [eventId, userId]);
    if (del.rowCount === 0) return { status: 400, body: { message: 'Not registered' } };

    return { status: 200, body: { success: true, message: 'You have unregistered from the event' } };
  } catch (err) {
    console.error('participantController.unregisterUserFromEvent error:', err);
    return { status: 500, body: { message: 'Server error' } };
  }
}

module.exports = {
  registerParticipant,
  listParticipantsForEvent,
  getParticipantEvents,
  registerUserToEvent,
  unregisterUserFromEvent,
};
