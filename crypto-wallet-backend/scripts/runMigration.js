// Migration runner for Supabase Postgres
// Usage:
//   node scripts/runMigration.js "postgres://user:pass@host:5432/db"
// or set env SUPABASE_DB_URL and run without args

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const connStr = process.argv[2] || process.env.SUPABASE_DB_URL;
  if (!connStr) {
    console.error('Missing connection string. Pass as argument or set SUPABASE_DB_URL');
    process.exit(1);
  }

  const sqlPath = path.resolve(__dirname, 'migrate.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('Migration file not found at:', sqlPath);
    process.exit(1);
  }

  const sql = fs.readFileSync(sqlPath, 'utf8');

  const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

  console.log('Connecting to database...');
  try {
    await client.connect();
    console.log('Connected. Running migration...');

    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');

    console.log('✅ Migration completed successfully');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    try { await client.query('ROLLBACK'); } catch (e) {}
    process.exit(1);
  } finally {
    await client.end();
  }
})();
