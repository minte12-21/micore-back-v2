import 'dotenv/config';
import fs from 'fs';
import pg from 'pg';

const cs = process.env.DATABASE_URL;
if (!cs) { console.error('DATABASE_URL is missing in .env'); process.exit(1); }

const client = new pg.Client({ connectionString: cs, ssl: /localhost|127\.0\.0\.1/.test(cs) ? false : { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  console.log('Database ready: tables created and sample data added.');
} catch (e) {
  console.error('Failed:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}