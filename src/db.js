import pg from 'pg';

const cs = process.env.DATABASE_URL;
const local = !cs || /localhost|127\.0\.0\.1/.test(cs);
const pool = new pg.Pool({
  connectionString: cs,
  ssl: local ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
});

// ALWAYS pass user input through params ($1, $2 ...). Never put it directly inside text.
export async function query(text, params = []) {
  const r = await pool.query(text, params);
  return r.rows;
}