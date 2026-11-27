const db = require('../../../database/db');
const auditService = require('../../audit/services/audit.service');

// The homepage layout has a fixed number of slots (3 date nodes, 7 gallery tiles), so the editable
// content is validated to fit those slots exactly. FAQs are a free-length list.
const FEST_TEXT_KEYS = [
  'name', 'year', 'host', 'city', 'tagline_lead', 'tagline_accent', 'dates_range', 'month',
  'headline_line1', 'headline_line2', 'description', 'opening_label', 'location_label'
];
const GALLERY_AREAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const bad = (message) => ({ statusCode: 400, message });

const text = (v, label, max = 600) => {
  const s = String(v ?? '').trim();
  if (!s) throw bad(`${label} is required`);
  if (s.length > max) throw bad(`${label} is too long (max ${max} characters)`);
  return s;
};

const url = (v, label) => {
  const s = text(v, label, 2000);
  if (!/^(https?:\/\/|\/)/i.test(s)) throw bad(`${label} must be an http(s) URL or a site path starting with /`);
  return s;
};

const iso = (v, label) => {
  const s = text(v, label, 40);
  if (Number.isNaN(new Date(s).getTime())) throw bad(`${label} must be a valid date and time`);
  return s;
};

const validators = {
  fest(v) {
    if (!v || typeof v !== 'object') throw bad('fest must be an object');
    const out = {};
    for (const k of FEST_TEXT_KEYS) out[k] = text(v[k], k, k === 'description' ? 1500 : 200);
    out.startsAt = iso(v.startsAt, 'startsAt');
    out.endsAt = iso(v.endsAt, 'endsAt');
    if (new Date(out.endsAt) < new Date(out.startsAt)) throw bad('endsAt must be after startsAt');
    if (!Array.isArray(v.facts) || v.facts.length < 1 || v.facts.length > 6) throw bad('facts must list 1 to 6 items');
    out.facts = v.facts.map((f, i) => ({ big: text(f.big, `facts[${i}].big`, 30), small: text(f.small, `facts[${i}].small`, 60) }));
    return out;
  },
  days(v) {
    if (!Array.isArray(v) || v.length !== 3) throw bad('days must contain exactly 3 days (the page layout has 3 slots)');
    return v.map((d, i) => ({
      day: text(d.day, `days[${i}].day`, 4),
      date: text(d.date, `days[${i}].date`, 4),
      month: text(d.month, `days[${i}].month`, 20),
      weekday: text(d.weekday, `days[${i}].weekday`, 20),
      iso: text(d.iso, `days[${i}].iso`, 10)
    }));
  },
  gallery(v) {
    if (!Array.isArray(v) || v.length !== GALLERY_AREAS.length) throw bad(`gallery must contain exactly ${GALLERY_AREAS.length} images (one per grid tile)`);
    const seen = new Set();
    return v.map((g, i) => {
      if (!GALLERY_AREAS.includes(g.area) || seen.has(g.area)) throw bad('Each gallery tile needs a unique area a–g');
      seen.add(g.area);
      if (!['photo', 'art'].includes(g.kind)) throw bad(`gallery[${i}].kind must be photo or art`);
      return { src: url(g.src, `gallery[${i}].src`), title: text(g.title, `gallery[${i}].title`, 80), note: text(g.note, `gallery[${i}].note`, 120), kind: g.kind, area: g.area };
    });
  },
  faqs(v) {
    if (!Array.isArray(v) || v.length < 1 || v.length > 20) throw bad('faqs must contain 1 to 20 questions');
    return v.map((f, i) => ({ q: text(f.q, `faqs[${i}].q`, 300), a: text(f.a, `faqs[${i}].a`, 2000) }));
  }
};

class HomeService {
  async getAll() {
    if (db.isMemoryMode) return {};
    const res = await db.query('SELECT key, value FROM home_content');
    return Object.fromEntries(res.rows.map((r) => [r.key, r.value]));
  }

  async set(key, value, userId, ipAddress) {
    if (!validators[key]) throw { statusCode: 404, message: `Unknown homepage section "${key}"` };
    if (db.isMemoryMode) throw { statusCode: 501, message: 'Homepage editing requires PostgreSQL' };
    const clean = validators[key](value);
    await db.query(
      `INSERT INTO home_content (key, value, updated_at) VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, JSON.stringify(clean)]
    );
    await auditService.recordLog({ userId, action: 'UPDATE_HOME_CONTENT', entity: 'HOME_CONTENT', entityId: 0, details: { key }, ipAddress });
    return clean;
  }
}

module.exports = new HomeService();
