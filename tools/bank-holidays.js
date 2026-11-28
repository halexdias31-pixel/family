#!/usr/bin/env node
/* @family. — tools/bank-holidays.js BANK HOLIDAYS NEVER RUN OUT (rule 1.39, 1.75, owner 28 Nov: "no sellotape"): data/settings/bank-holidays.json is
   gov.uk's England-and-Wales list, the only source (backend/booking.gs bankHolidays(y) reads it and nothing else). Run: when online it refetches
   https://www.gov.uk/bank-holidays.json and rewrites the file if the list changed (offline or a bad answer: the file is left as it is). Then the
   check: the file's last year must be at least next year, so a missing year fails the build before it is needed, and bankHolidays must have no
   worked-out fallback. --prove breaks the result and shows each break caught; --offline skips the fetch. Fails the build. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const FILE = path.join(ROOT, 'data/settings/bank-holidays.json'), URL = 'https://www.gov.uk/bank-holidays.json', DIV = 'england-and-wales';

async function refresh() {
  if (process.argv.includes('--offline') || typeof fetch !== 'function') return 'offline: left as it is';
  let got;
  try {
    const r = await fetch(URL, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return 'gov.uk said ' + r.status + ': left as it is';
    got = await r.json();
  } catch (e) { return 'not online (' + (e && e.message || e) + '): left as it is'; }
  const ev = got && got[DIV] && Array.isArray(got[DIV].events) ? got[DIV].events : null;
  if (!ev || !ev.length || !ev.every(e => /^\d{4}-\d{2}-\d{2}$/.test(String(e.date)) && String(e.title || '').trim())) return 'gov.uk answer not a list: left as it is';
  const old = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const events = ev.map(e => ({ title: String(e.title), date: String(e.date) })).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  if (JSON.stringify(events) === JSON.stringify(old.events)) return 'up to date';
  const today = new Date().toISOString().slice(0, 10);
  const out = Object.assign({}, old, { fetched: today, events });
  out._about = String(old._about || '').replace(/fetched [^,(]*?\d{4}(?= and stored)/, 'fetched ' + today);
  fs.writeFileSync(FILE, JSON.stringify(out, null, 2) + '\n');
  return 'refreshed (' + events.length + ' days, to ' + events[events.length - 1].date.slice(0, 4) + ')';
}

const RULES = [
  ['the list reaches next year', m => m.last >= m.next],
  ['every day a date and a name', m => m.events.length > 0 && m.events.every(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && String(e.title).trim())],
  ['England and Wales, from gov.uk', m => m.division === DIV && m.source === URL],
  ['bankHolidays(y) reads only the list (no worked-out fallback)', m => /SHARED_SETTINGS\.bankHolidays/.test(m.fn) && !/Rule_|easter|getDay|weekday/i.test(m.fn)],
];
const BREAKS = [
  m => Object.assign({}, m, { last: m.next - 1 }),
  m => Object.assign({}, m, { events: m.events.concat([{ date: '2099-13', title: '' }]) }),
  m => Object.assign({}, m, { division: 'scotland' }),
  m => Object.assign({}, m, { fn: m.fn + ' return got.length ? got : bankHolidaysRule_(y);' }),
];

async function run() {
  const said = await refresh();
  const j = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const gs = fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
  const fm = /function bankHolidays\(y\) \{[\s\S]*?\n\}/.exec(gs);
  const events = Array.isArray(j.events) ? j.events : [];
  const m = { events, division: j.division, source: j.source, fn: fm ? fm[0] : '',
    last: Math.max(0, ...events.map(e => +String(e.date).slice(0, 4))), next: new Date().getFullYear() + 1 };
  const bad = RULES.filter(([, f]) => { try { return !f(m); } catch (e) { return true; } }).map(([n]) => n);
  const missed = BREAKS.map((b, i) => { let ok = true; try { ok = RULES[i][1](b(m)); } catch (e) { ok = false; } return ok ? RULES[i][0] : null; }).filter(Boolean);
  if (missed.length) bad.push('proved by mutation: missed ' + missed.join(', '));
  if (process.argv.includes('--prove')) console.log('  --prove: ' + (missed.length ? 'break(s) missed: ' + missed.join(', ') : 'every break caught (' + BREAKS.length + ')'));
  console.log('bank-holidays: ' + said + '; list to ' + m.last + ', next year ' + m.next + '; ' + RULES.length + ' rules, ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  report('bank-holidays', bad, 'bank holiday rule(s) broken');
  return { n: RULES.length + 1, bad: bad.length };
}
module.exports = { run };
main(module, run);
