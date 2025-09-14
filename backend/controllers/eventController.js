// backend/controllers/eventController.js
const db = require('../db');

/**
 * listEvents()
 * Public view: returns all events with creator name and participant count.
 */
async function listEvents() {
  try {
    const { rows } = await db.query(
      `SELECT e.*, u.name as creator_name,
        (SELECT COUNT(*) FROM registrations r WHERE r.event_id = e.id) as participant_count
       FROM events e
       LEFT JOIN users u ON e.created_by = u.id
       ORDER BY e.id DESC`
    );

    // ensure each event has organizer_id for compatibility with other code
    const normalized = rows.map(r => ({ ...r, organizer_id: r.organizer_id || r.created_by }));
    return { status: 200, body: normalized };
  } catch (err) {
    console.error('listEvents error', err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

/**
 * listEventsForOrganizer(user)
 * Returns events created by a specific organizer.
 */
async function listEventsForOrganizer(user) {
  if (!user || !user.id) {
    return { status: 400, body: { msg: 'User required' } };
  }

  try {
    const { rows } = await db.query(
      `SELECT id, title, description, location, start_time, end_time, created_by
       FROM events
       WHERE created_by = $1
       ORDER BY COALESCE(start_time, now()) DESC`,
      [user.id]
    );

    const normalized = rows.map(r => ({ ...r, organizer_id: r.organizer_id || r.created_by }));
    return { status: 200, body: normalized };
  } catch (err) {
    console.error('listEventsForOrganizer error', err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

/**
 * getEvent({ id })
 * Get a single event by id.
 */
async function getEvent({ id }) {
  try {
    const { rows } = await db.query('SELECT * FROM events WHERE id=$1', [id]);
    if (!rows[0]) return { status: 404, body: { msg: 'Not found' } };

    // normalize: if table doesn't have organizer_id, map created_by -> organizer_id
    const ev = { ...rows[0] };
    if (!('organizer_id' in ev)) ev.organizer_id = ev.created_by;

    return { status: 200, body: ev };
  } catch (err) {
    console.error('getEvent error', err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

/**
 * createEvent(body, user)
 */
async function createEvent(body, user) {
  const { title, description, location } = body || {};
  let start_time = body?.start_time || body?.date || null;
  const end_time = body?.end_time || null;
  const max_participants = body?.max_participants != null ? parseInt(body.max_participants, 10) : null;

  console.log('createEvent called. body=', body, 'user=', user?.id ? { id: user.id, role: user.role } : user);

  if (!title) return { status: 400, body: { msg: 'Title required' } };

  // Normalize start_time if a date string was provided
  if (start_time) {
    try {
      const dt = new Date(start_time);
      if (!isNaN(dt.getTime())) start_time = dt.toISOString();
      else start_time = null;
    } catch (e) {
      start_time = null;
    }
  }

  const fullInsertQuery = `
    INSERT INTO events (title, description, location, start_time, end_time, max_participants, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
  `;
  const fullParams = [title, description || null, location || null, start_time, end_time || null, max_participants, user.id];

  try {
    const { rows } = await db.query(fullInsertQuery, fullParams);
    console.log('createEvent: full insert succeeded, id=', rows[0].id);
    const ev = rows[0];
    if (!('organizer_id' in ev)) ev.organizer_id = ev.created_by;
    return { status: 200, body: ev };
  } catch (err) {
    console.error('createEvent error on full insert:', err && err.message ? err.message : err);

    // If missing-column error (Postgres code 42703), try fallback minimal insert
    if (err && err.code === '42703') {
      console.log('createEvent: detected missing column(s) in events table, trying fallback minimal insert.');

      const fallbackQuery = `
        INSERT INTO events (title, description, location, created_by)
        VALUES ($1,$2,$3,$4)
        RETURNING *
      `;
      const fallbackParams = [title, description || null, location || null, user.id];

      try {
        const { rows } = await db.query(fallbackQuery, fallbackParams);
        console.log('createEvent: fallback insert succeeded, id=', rows[0].id);
        const ev = rows[0];
        if (!('organizer_id' in ev)) ev.organizer_id = ev.created_by;
        return { status: 200, body: ev };
      } catch (err2) {
        console.error('createEvent fallback error:', err2);
        return { status: 500, body: { msg: 'Server error (fallback)', error: err2.message } };
      }
    }

    return { status: 500, body: { msg: 'Server error', error: err.message || err } };
  }
}

/**
 * registerForEvent({ eventId, userId })
 */
async function registerForEvent({ eventId, userId }) {
  if (!eventId || !userId) return { status: 400, body: { msg: 'eventId and userId required' } };

  try {
    // ensure event exists and read max_participants if present
    const { rows: evRows } = await db.query('SELECT id, max_participants, created_by FROM events WHERE id=$1', [eventId]);
    if (!evRows[0]) return { status: 404, body: { msg: 'Event not found' } };

    const event = evRows[0];

    // check duplicate registration
    const { rows: dup } = await db.query('SELECT id FROM registrations WHERE event_id=$1 AND user_id=$2', [eventId, userId]);
    if (dup.length) return { status: 400, body: { msg: 'Already registered' } };

    // enforce max_participants if column exists and is a number
    if (typeof event.max_participants === 'number') {
      const { rows: countRows } = await db.query('SELECT COUNT(*)::int AS cnt FROM registrations WHERE event_id=$1', [eventId]);
      const cnt = countRows[0] ? Number(countRows[0].cnt) : 0;
      if (event.max_participants != null && cnt >= event.max_participants) {
        return { status: 400, body: { msg: 'Event full' } };
      }
    }

    // insert registration
    const insertQ = `INSERT INTO registrations (user_id, event_id, status, registered_at)
                     VALUES ($1,$2,$3,NOW()) RETURNING id, user_id, event_id, status, registered_at`;
    const { rows: newReg } = await db.query(insertQ, [userId, eventId, 'registered']);
    return { status: 200, body: { msg: 'Registered', registration: newReg[0] } };
  } catch (err) {
    console.error('registerForEvent error', err);
    return { status: 500, body: { msg: 'Server error', error: err.message } };
  }
}

/**
 * unregisterFromEvent({ eventId, userId })
 */
async function unregisterFromEvent({ eventId, userId }) {
  if (!eventId || !userId) return { status: 400, body: { msg: 'eventId and userId required' } };

  try {
    // find registration
    const { rows: reg } = await db.query('SELECT id FROM registrations WHERE event_id=$1 AND user_id=$2', [eventId, userId]);
    if (!reg[0]) return { status: 404, body: { msg: 'Registration not found' } };

    // delete (or optionally update status to 'cancelled')
    await db.query('DELETE FROM registrations WHERE id=$1', [reg[0].id]);
    return { status: 200, body: { msg: 'Unregistered' } };
  } catch (err) {
    console.error('unregisterFromEvent error', err);
    return { status: 500, body: { msg: 'Server error', error: err.message } };
  }
}

/**
 * deleteEvent (admin or owner)
 */
async function deleteEvent({ id }) {
  try {
    await db.query('DELETE FROM events WHERE id=$1', [id]);
    return { status: 200, body: { msg: 'Deleted' } };
  } catch (err) {
    console.error('deleteEvent error', err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

module.exports = {
  listEvents,
  listEventsForOrganizer,
  getEvent,
  createEvent,
  deleteEvent,
  registerForEvent,
  unregisterFromEvent
};
