// backend/scripts/create_user.js
const bcrypt = require('bcryptjs');
const prompt = require('prompt-sync')({ sigint: true });
const pool = require('../db'); // make sure db.js exports a Pool

function normalizeRole(input) {
  if (!input) return null;
  const lower = input.trim().toLowerCase();
  if (lower === 'admin') return 'Admin';
  if (lower === 'organizer') return 'Organizer';
  if (lower === 'participant') return 'Participant';
  return null;
}

async function run() {
  try {
    console.log("=== Create New User ===");

    const name = prompt('Name: ').trim();
    const email = prompt('Email: ').trim();
    const password = prompt('Password: ', { echo: '*' }).trim();
    const roleInput = prompt('Role (Admin / Organizer / Participant): ').trim();

    if (!name || !email || !password || !roleInput) {
      console.log('❌ All fields are required.');
      process.exit(1);
    }

    const role = normalizeRole(roleInput);
    if (!role) {
      console.log('❌ Invalid role. Must be Admin, Organizer, or Participant.');
      process.exit(1);
    }

    // check duplicate email
    const { rows: existing } = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.length) {
      console.log('❌ A user with that email already exists.');
      process.exit(1);
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const query = `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, email, role
    `;
    const { rows } = await pool.query(query, [name, email, hash, role]);

    console.log('✅ User created successfully:');
    console.log(rows[0]);

    process.exit(0);
  } catch (err) {
    console.error('❌ Error creating user:', err.message || err);
    process.exit(1);
  }
}

run();
