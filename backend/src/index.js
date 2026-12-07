require('dotenv').config();
const app = require('./app');
const { initDatabase } = require('./config/db');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await initDatabase();
  } catch (err) {
    console.error('Database initialization warning:', err.message);
    console.error('Make sure PostgreSQL is running and credentials in backend/.env are valid.');
  }

  app.listen(PORT, () => {
    console.log(`iTEL Project Tracker API running on http://localhost:${PORT}`);
  });
}

startServer();
