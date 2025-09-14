// backend/controllers/organizerController.js
const db = require('../db');

async function createOrganizerProfile(body, user) {
  const { organization_name, phone, website } = body;
  try {
    const { rows } = await db.query(
      `INSERT INTO organizers (user_id, organization_name, phone, website)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id) DO UPDATE SET
         organization_name = EXCLUDED.organization_name,
         phone = EXCLUDED.phone,
         website = EXCLUDED.website
       RETURNING *`,
      [user.id, organization_name, phone, website]
    );
    return { status: 200, body: rows[0] };
  } catch (err) {
    console.error(err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

async function getOrganizerProfile(user) {
  try {
    const { rows } = await db.query(
      `SELECT * FROM organizers WHERE user_id=$1`,
      [user.id]
    );
    return { status: 200, body: rows[0] || {} };
  } catch (err) {
    console.error(err);
    return { status: 500, body: { msg: 'Server error' } };
  }
}

module.exports = { createOrganizerProfile, getOrganizerProfile };
