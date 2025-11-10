// Rename the default admin user to "Fintech Admin"
const { pool, query } = require('../database/connection');

(async () => {
  try {
    const targetEmail = process.env.ADMIN_EMAIL || 'admin@g2.com';
    const newName = process.env.ADMIN_NEW_NAME || 'Fintech Admin';

    // Ensure connection works
    await pool.query('SELECT 1');

    const result = await query(
      'UPDATE users SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE email = $2 AND role = \u0027Admin\u0027 RETURNING id, name, email, role',
      [newName, targetEmail]
    );

    if (result.rowCount === 0) {
      console.log(`No admin user found with email: ${targetEmail}. Trying by role...`);
      const byRole = await query(
        'UPDATE users SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE role = \u0027Admin\u0027 RETURNING id, name, email, role',
        [newName]
      );
      if (byRole.rowCount === 0) {
        console.log('No admin users found to update.');
      } else {
        console.log(`Updated ${byRole.rowCount} admin user(s) to name: ${newName}`);
        console.table(byRole.rows);
      }
    } else {
      console.log(`Updated admin user name to: ${newName}`);
      console.table(result.rows);
    }
  } catch (err) {
    console.error('Rename admin failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
})();


