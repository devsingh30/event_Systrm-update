// backend/controllers/adminController.js
const db = require('../db'); // adjust path if your db helper is different

async function deleteUser(req, res) {
  const id = Number(req.params.id);
  if (!id || Number.isNaN(id)) return res.status(400).json({ msg: 'Invalid user id' });

  try {
    // Prevent admin from deleting themselves accidentally
    if (req.user && req.user.id === id) return res.status(400).json({ msg: 'Cannot delete yourself' });

    await db.query('BEGIN');

    // If your schema has dependent tables, delete dependent rows first.
    // Adjust these table names to match your schema. Examples:
    // await db.query('DELETE FROM registrations WHERE user_id = $1', [id]);
    // await db.query('DELETE FROM comments WHERE user_id = $1', [id]);

    // Delete the user
    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id, email', [id]);

    await db.query('COMMIT');

    if (result.rowCount === 0) return res.status(404).json({ msg: 'User not found' });
    return res.json({ msg: 'User deleted', id: result.rows[0].id, email: result.rows[0].email });
  } catch (err) {
    try { await db.query('ROLLBACK'); } catch(e){ /* ignore rollback error */ }
    console.error('deleteUser error:', err);
    // If it’s a FK violation, the error.message often contains 'violates foreign key constraint'
    return res.status(500).json({ msg: 'Delete failed', error: err.message });
  }
}

module.exports = { deleteUser };
