/* @family. — tools/gen/council-pages.js A SHAPE OF tools/gen.js: a register of every council's own page for a service (a CSV), each page read
   as text; every pair of dates written close together is a range, a range whose start falls in a slot's window is that slot (the longest per
   council); per year and slot the most common start and end across councils win, a year kept only when `min` councils agree. A page that does
   not answer is skipped; when the register does not answer the kept file stands. The card gives the register (`url`), the `service` (LGSL),
   the `countries` (GSS letters), `min` and the `slots` (from MM-DD, to MM-DD, fewest days, most days). the term dates most places in one law say. because: persons+world:gov-uk */
'use strict';
const MONTHS = require('../lib/month-names.js').map(m => m.slice(0, 3).toLowerCase());
/* THE BREAKS IN ORDER (settings calendar.breaks) and the window each one's first day falls in, MM-DD to MM-DD; the fewest and most days it spans. */
let SLOTS = [];
const iso = d => d.toISOString().slice(0, 10), md = d => iso(d).slice(5);
const DATE_RE = /(?:(20\d\d)\s*(?:-|–|to|\/)\s*(?:20)?(\d\d)\b)|(?:\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:,?\s+(20\d\d))?)/gi;
function text_(html) {
  return html.replace(new RegExp(require('../lib/patterns.js').SCRIPT_STYLE_BLOCK.source, 'gi'), ' ').replace(/<[^>]+>/g, ' ').replace(new RegExp(require('../lib/patterns.js').NBSP_ENTITY.source, 'g'), ' ').replace(/&ndash;|&#8211;/g, '–')
    .replace(/&amp;/g, '&').replace(/\s+/g, ' ');
}
/* EVERY DATE ON A PAGE, its year from the page's own year words (an academic-year heading, or the last date that named a year). */
function dates_(t) {
  const out = []; let ay = null, m;
  DATE_RE.lastIndex = 0;
  while ((m = DATE_RE.exec(t))) {
    if (m[1]) { if ((+m[2] - +m[1].slice(2) + 100) % 100 === 1) ay = +m[1]; continue; }
    const mo = MONTHS.indexOf(m[4].toLowerCase()), day = +m[3];
    let y = m[5] ? +m[5] : null;
    if (y) ay = mo >= 8 ? y : y - 1;
    else if (ay != null) y = mo >= 8 ? ay : ay + 1;
    if (y == null) continue;
    const d = new Date(Date.UTC(y, mo, day));
    if (d.getUTCDate() !== day) continue;
    out.push({ d: d, at: m.index, end: m.index + m[0].length, ay: mo >= 8 ? y : y - 1 });
  }
  return out;
}
/* A COUNCIL'S BREAKS: { ay: [ [from, to] per slot ] } from date pairs within a short gap. */
function breaks_(t) {
  const ds = dates_(t), got = {};
  for (let i = 0; i + 1 < ds.length; i++) {
    const a = ds[i], b = ds[i + 1];
    if (b.at - a.end > 30) continue;
    let e = b.d; if (e < a.d) e = new Date(Date.UTC(e.getUTCFullYear() + 1, e.getUTCMonth(), e.getUTCDate()));
    const days = (e - a.d) / 864e5;
    SLOTS.forEach(([lo, hi, min, max], k) => {
      if (md(a.d) < lo || md(a.d) > hi || days < min || days > max) return;
      const y = (got[a.ay] = got[a.ay] || []), old = y[k];
      if (!old || days > (old[1] - old[0]) / 864e5) y[k] = [a.d, e];
    });
  }
  return got;
}
/* THE SATURDAY BEFORE / THE SUNDAY AFTER: a published break runs on its weekdays; the site's break runs from the day after the last school day. */
const add = (d, n) => new Date(d.getTime() + n * 864e5);
const weekend = d => d.getUTCDay() === 0 || d.getUTCDay() === 6;
function widen_([a, b]) { while (weekend(add(a, -1))) a = add(a, -1); while (weekend(add(b, 1))) b = add(b, 1); return [iso(a), iso(b)]; }
const mode_ = xs => { const c = {}; xs.forEach(x => { c[x] = (c[x] || 0) + 1; }); const best = Object.keys(c).sort((p, q) => c[q] - c[p] || (p < q ? -1 : 1))[0]; return best ? { v: best, n: c[best] } : null; };
async function get_(url, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (term-dates reader)' } }); return r.ok ? await r.text() : ''; }
  catch (e) { return ''; } finally { clearTimeout(t); }
}
async function shape(c, old) {
  SLOTS = c.slots.map(s => [s.from, s.to, s.fewest, s.most]); const REGISTER = c.url, LGSL = c.service, COUNTRIES = c.countries, MIN_ = c.min;
  old = old || { countries: {} };
  const csv = await get_(REGISTER, 60000);
  if (!csv) { console.warn('::warning::term-dates: the GOV.UK council register did not answer; the kept dates stand'); return old; }
  const rows = csv.split('\n').map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '')));
  const out = { countries: {}, ...old, source: REGISTER + ' (LGSL ' + LGSL + '), each council\'s own page; the most common date per boundary', countries: {} };
  for (const cc of COUNTRIES) {
    const pages = rows.filter(r => r[3] === LGSL && String(r[1]).startsWith(cc) && /^https?:/.test(r[5])).map(r => r[5]);
    const per = []; let i = 0;
    await Promise.all(Array.from({ length: 12 }, async () => { while (i < pages.length) { const u = pages[i++]; const h = await get_(u, 20000); if (h) per.push(breaks_(text_(h))); } }));
    const years = {};
    per.forEach(g => Object.keys(g).forEach(ay => SLOTS.forEach((s, k) => {
      if (!g[ay][k]) return; const w = widen_(g[ay][k]), y = (years[ay] = years[ay] || SLOTS.map(() => ({ from: [], to: [] })));
      y[k].from.push(w[0]); y[k].to.push(w[1]);
    })));
    const kept = {};
    Object.keys(years).forEach(ay => {
      const b = years[ay].map(s => [mode_(s.from), mode_(s.to)]);
      if (b.every(([f, t]) => f && t && f.n >= MIN_ && t.n >= MIN_)) kept[ay] = b.map(([f, t]) => [f.v, t.v]);
    });
    if (!Object.keys(kept).length) console.warn('::warning::term-dates: no academic year for ' + cc + ' had ' + MIN_ + ' councils agreeing (' + per.length + ' of ' + pages.length + ' pages read); the kept dates stand');
    const was = (old.countries || {})[cc] || { years: {} }; /* the kept years, not the emptied `out` (6 Dec: years dropped run to run) */
    out.countries[cc] = Object.keys(kept).length ? { years: { ...was.years, ...kept } } : was;
    console.log('term-dates: ' + cc + ' ' + per.length + '/' + pages.length + ' council pages read; years ' + Object.keys(kept).join(', '));
  }
  return out;
}
module.exports = shape;
module.exports.breaks_ = breaks_; module.exports.text_ = text_;
module.exports.slots = s => { SLOTS = s; };
