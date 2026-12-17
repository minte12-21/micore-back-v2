import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { requireAdmin, login, readAccount, changeAccount } from '../auth.js';
import { rateLimit } from '../rateLimit.js';
import { getResource, clean, listRows, insertRow, updateRow, deleteRow } from '../crud.js';

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 1 } }).single('file');

r.post('/login', rateLimit('login', 6, 15 * 60 * 1000), login);
r.get('/account', requireAdmin, readAccount);
r.put('/account', rateLimit('account', 6, 15 * 60 * 1000), requireAdmin, changeAccount);

r.get('/me', requireAdmin, (_req, res) => res.json({ ok: true }));

// ---------- image upload -> Supabase Storage ----------
const TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
r.post('/upload', requireAdmin, (req, res) => {
  upload(req, res, async (err) => {
    if (err) return res.status(400).json({ error: 'Image must be under 3 MB' });
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file' });
    const ext = TYPES[file.mimetype];
    if (!ext) return res.status(400).json({ error: 'Only PNG, JPG or WEBP images are allowed' });
    const buf = file.buffer;
    const ok =
      (ext === 'png' && buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) ||
      (ext === 'jpg' && buf[0] === 0xff && buf[1] === 0xd8) ||
      (ext === 'webp' && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP');
    if (!ok) return res.status(400).json({ error: 'File content does not match its type' });

    const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_BUCKET || 'micore';
    if (!base || !key) return res.status(500).json({ error: 'Image storage is not configured yet. Paste an image link instead.' });
    const name = `${crypto.randomUUID()}.${ext}`;
    try {
      const up = await fetch(`${base}/storage/v1/object/${bucket}/${name}`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': file.mimetype }, body: buf });
      if (!up.ok) return res.status(502).json({ error: 'Upload failed. Check the storage bucket settings.' });
      res.json({ url: `${base}/storage/v1/object/public/${bucket}/${name}` });
    } catch { res.status(502).json({ error: 'Upload failed' }); }
  });
});

// ---------- generic CRUD (testimonials, faqs, projects, knowledge, contacts) ----------
r.get('/:resource', requireAdmin, async (req, res) => {
  const rs = getResource(req.params.resource);
  if (!rs) return res.status(404).json({ error: 'Not found' });
  try { res.json({ items: await listRows(rs) }); } catch { res.status(500).json({ error: 'Database error' }); }
});

r.post('/:resource', requireAdmin, async (req, res) => {
  const rs = getResource(req.params.resource);
  if (!rs || rs.readonly) return res.status(405).json({ error: 'Not allowed' });
  const { values, error } = clean(rs, req.body);
  if (error) return res.status(400).json({ error });
  try { res.json({ item: await insertRow(rs, values) }); } catch { res.status(500).json({ error: 'Database error' }); }
});

const idOf = (s) => (/^\d{1,9}$/.test(s) ? Number(s) : null);

r.put('/:resource/:id', requireAdmin, async (req, res) => {
  const rs = getResource(req.params.resource), id = idOf(req.params.id);
  if (!rs || rs.readonly || !id) return res.status(405).json({ error: 'Not allowed' });
  const { values, error } = clean(rs, req.body);
  if (error) return res.status(400).json({ error });
  try {
    const item = await updateRow(rs, id, values);
    item ? res.json({ item }) : res.status(404).json({ error: 'Not found' });
  } catch { res.status(500).json({ error: 'Database error' }); }
});

r.delete('/:resource/:id', requireAdmin, async (req, res) => {
  const rs = getResource(req.params.resource), id = idOf(req.params.id);
  if (!rs || !id) return res.status(405).json({ error: 'Not allowed' });
  try { await deleteRow(rs, id); res.json({ ok: true }); } catch { res.status(500).json({ error: 'Database error' }); }
});

export default r;