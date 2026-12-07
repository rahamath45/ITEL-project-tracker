const { initDatabase, pool } = require('./db');

(async () => {
  try {
    await initDatabase();
    console.log('Database initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize database:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
