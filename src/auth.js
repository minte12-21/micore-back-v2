import crypto from 'crypto';
import { promisify } from 'util';
import { query } from './db.js';

const scrypt = promisify(crypto.scrypt);
const secret = () => process.env.ADMIN_SECRET || 'dev-secret-change-me';
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('hex');
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const norm = (u) => String(u).trim().toLowerCase();

// ---------- saved account (database) ----------
let ready;
function ensureTable() {
  ready ||= (async () => {
    await query(`CREATE TABLE IF NOT EXISTS admin_account (
      id int PRIMARY KEY,
      username text NOT NULL,
      password_hash text NOT NULL
    )`);
    // blocks Supabase's public API from reading this table
    await query('ALTER TABLE admin_account ENABLE ROW LEVEL SECURITY');
  })().catch((e) => { ready = undefined; throw e; });
  return ready;
}

async function getAccount() {
  if (!process.env.DATABASE_URL) return null;
  await ensureTable();
  const rows = await query('SELECT username, password_hash FROM admin_account WHERE id = 1');
  return rows[0] || null;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(String(password), salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

async function passwordMatches(password, stored) {
  const [salt, hex] = stored.split(':');
  const key = await scrypt(String(password), salt, 64);
  return crypto.timingSafeEqual(key, Buffer.from(hex, 'hex'));
}

// ---------- token (stops working when the password changes) ----------
const stampOf = (account) => (account ? account.password_hash : process.env.ADMIN_PASSWORD || '');

function makeToken(account) {
  const exp = String(Date.now() + 7 * 24 * 3600 * 1000);
  return `${exp}.${sign(`${exp}.${stampOf(account)}`)}`;
}

function verifyToken(t, account) {
  const [exp, sig] = String(t).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return same(sig, sign(`${exp}.${stampOf(account)}`));
}

// database account first; .env values are used until you change them
async function checkLogin(account, username, password) {
  if (account) {
    const passOk = await passwordMatches(password, account.password_hash);
    return same(norm(username), norm(account.username)) && passOk;
  }
  const realPass = process.env.ADMIN_PASSWORD;
  if (!realPass) return false;
  const userOk = same(norm(username), norm(process.env.ADMIN_USERNAME || 'admin'));
  return same(password, realPass) && userOk;
}

export async function requireAdmin(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return res.status(401).json({ error: 'Unauthorized' });
  try {
    if (!verifyToken(m[1], await getAccount())) return res.status(401).json({ error: 'Unauthorized' });
    next();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
}

// ---------- route handlers ----------
export async function login(req, res) {
  try {
    const account = await getAccount();
    const ok = await checkLogin(account, req.body?.username || '', req.body?.password || '');
    if (!ok) return res.status(401).json({ error: 'Wrong username or password' });
    res.json({ token: makeToken(account) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
}

export async function readAccount(_req, res) {
  try {
    const account = await getAccount();
    res.json({ username: account?.username || process.env.ADMIN_USERNAME || 'admin' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
}

export async function changeAccount(req, res) {
  const username = String(req.body?.username || '').trim();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (username.length < 3) return res.status(400).json({ error: 'Username needs at least 3 characters' });
  if (newPassword && newPassword.length < 8) return res.status(400).json({ error: 'New password needs at least 8 characters' });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: 'Database is not configured' });
  try {
    const account = await getAccount();
    const currentUser = account?.username || process.env.ADMIN_USERNAME || 'admin';
    if (!(await checkLogin(account, currentUser, currentPassword))) {
      return res.status(400).json({ error: 'Current password is wrong' });
    }
    const password_hash = await hashPassword(newPassword || currentPassword);
    await query(
      `INSERT INTO admin_account (id, username, password_hash) VALUES (1, $1, $2)
       ON CONFLICT (id) DO UPDATE SET username = $1, password_hash = $2`,
      [username, password_hash]
    );
    res.json({ token: makeToken({ password_hash }) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database error' });
  }
}