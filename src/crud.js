import { query } from './db.js';

// Table/column names come ONLY from this whitelist (never from the request); all values go through $n params.
export const safeUrl = (v) => /^https?:\/\//i.test(v) || /^\/(?!\/)/.test(v) || /^#[\w-]*$/.test(v);

const S = (max, req) => ({ t: 's', max, req });
const SORT = { t: 'i', min: 0, max: 9999, def: 0 };
const HIDDEN = { t: 'b' };

export const RESOURCES = {
  testimonials: { table: 'testimonials', order: 'sort_order, id DESC', fields: {
    name: S(100, 1), role_en: S(100), role_am: S(100), quote_en: S(1000, 1), quote_am: S(1000),
    rating: { t: 'i', min: 1, max: 5, def: 5 }, image_url: { t: 'u', max: 500 }, sort_order: SORT, hidden: HIDDEN } },
  faqs: { table: 'faqs', order: 'sort_order, id', fields: {
    q_en: S(255, 1), a_en: S(2000, 1), q_am: S(255), a_am: S(2000), keywords: S(255), sort_order: SORT, hidden: HIDDEN } },
  projects: { table: 'projects', order: 'sort_order, id DESC', fields: {
    title_en: S(160, 1), title_am: S(160), desc_en: S(500), desc_am: S(500), tags: S(255),
    image_url: { t: 'u', max: 500 }, link_url: { t: 'u', max: 500 }, sort_order: SORT, hidden: HIDDEN } },
  knowledge: { table: 'knowledge', order: 'sort_order, id', fields: { title: S(160, 1), content: S(3000, 1), sort_order: SORT } },
  contacts: { table: 'contacts', order: 'id DESC', readonly: true, fields: {} },
};

export const getResource = (name) => (Object.prototype.hasOwnProperty.call(RESOURCES, name) ? RESOURCES[name] : null);

export function clean(r, body) {
  const out = {};
  for (const [k, f] of Object.entries(r.fields)) {
    let v = body?.[k];
    if (f.t === 'b') {
      out[k] = v === true || v === 'true';
      continue;
    }
    if (f.t === 'i') {
      v = v === undefined || v === '' || v === null ? f.def : Number(v);
      if (!Number.isInteger(v) || v < f.min || v > f.max) return { error: `${k} is invalid` };
      out[k] = v;
      continue;
    }
    v = v == null ? '' : String(v).trim();
    if (f.req && !v) return { error: `${k} is required` };
    if (v.length > f.max) return { error: `${k} is too long (max ${f.max})` };
    if (f.t === 'u' && v && !safeUrl(v)) return { error: `${k} must be an http(s) link` };
    out[k] = v;
  }
  return { values: out };
}

export const listRows = (r) => query(`SELECT * FROM ${r.table} ORDER BY ${r.order}`);

export async function insertRow(r, v) {
  const cols = Object.keys(v);
  const rows = await query(`INSERT INTO ${r.table} (${cols.join(',')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`, Object.values(v));
  return rows[0];
}

export async function updateRow(r, id, v) {
  const cols = Object.keys(v);
  const rows = await query(`UPDATE ${r.table} SET ${cols.map((c, i) => `${c}=$${i + 1}`).join(',')} WHERE id=$${cols.length + 1} RETURNING *`, [...Object.values(v), id]);
  return rows[0];
}

export const deleteRow = (r, id) => query(`DELETE FROM ${r.table} WHERE id=$1`, [id]);