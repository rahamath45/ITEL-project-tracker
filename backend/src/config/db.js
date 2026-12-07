const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: process.env.PGDATABASE || 'hashtic_board',
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

async function runSqlFile(filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  await pool.query(sql);
}

function resolveDatabaseDir() {
  const candidates = [
    process.env.SQL_DIR,
    path.resolve(__dirname, '../../database'),
    path.resolve(__dirname, '../../../database'),
  ].filter(Boolean);

  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'schema.sql'))) {
      return dir;
    }
  }
  throw new Error('Could not locate database/schema.sql');
}

async function initDatabase() {
  const dbDir = resolveDatabaseDir();
  const schemaPath = path.join(dbDir, 'schema.sql');
  const seedPath = path.join(dbDir, 'seed.sql');

  await runSqlFile(schemaPath);
  await runSqlFile(seedPath);
  console.log('PostgreSQL schema & seed verified.');
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  initDatabase,
};
