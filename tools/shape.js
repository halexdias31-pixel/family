#!/usr/bin/env node
/* @family. — tools/shape.js THE LIVE DATA'S SHAPE, WITH NO PERSON IN IT (owner, 4 Dec: checks passed on made-up fixtures while the live
   site, the real Ledger and its imported papers, showed broken screens). `node tools/shape.js <dir>` writes <dir>/payload.json and
   <dir>/cards.json from what the live backend serves anyone (the guest payload and `?cards=machine`, both public): kinds, facets, papers,
   library cards, counts, exam boards, paper titles, years and topic names kept as they are; every string about a person (any row of a
   person kind, and any name, email, phone, address or free words anywhere) replaced by a fake made from a hash of the real one, the
   same each run. The fixture payload (tools/lib/payload.json) fills what a guest is not sent, so every role still has its rows.
   .github/workflows/shape.yml runs it daily and keeps the files as the `shape` artifact (never in git); checks.yml's real-shape job and
   pages.yml's live look walk the screens on it (tools/lib/site-browser.js reads SITE_PAYLOAD). because: should.once+should.private */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const API = /https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8'))[0];
/* a person's rows: every string in them is theirs */
const PERSON_ROWS = /^(tutors|students|clients|people|everyone|family|claims|reportedItems|myFlags|birthdays|favourites|favLinks|submissions|promotions|spotlight|campaigns|clientClasses|waitlist\w*|posts|boxers|fights)$/;
/* a field that says something of a person wherever it stands */
const PERSON_KEY = /name|email|phone|address|postcode|street|birth|dob|handle|author|headline|subtitle|bio|about|note|comment|message|text|body|answer|pin|token|image|photo|picture|url|lat|lng|title/i;
/* fields that are only ids, kinds or flags: kept so the shapes and links stay */
const KEEP_KEY = /^(id|.*_id|.*Id|ids|kind|type|role|roles|rank|listed|active|pending|status|subject|level|key_stage|exam_board|board|year|month|count|n|at|date|from|to|start|end)$/;
/* the site's own public facts (places it teaches at, its words, rules, terms): kept whole */
const PUBLIC = /^(venues|features|highlights|validations|dropdowns|intervals|closures|terms|words|rules|policy|brand|constants|phoneCodes|profileFields|clientFields|studentFields|profileReadonly|roleAliases|multipliers|waitlistSeat|kinds|facets|exams|specs|questions|textbooks|inserts|manuscripts|figures|timeline|practicals|cheatsheet|facts)$/;
const fake = (k, v) => { const h = crypto.createHash('sha256').update(k + ':' + v).digest('hex').slice(0, 6);
  if (/email/i.test(k)) return 'p' + h + '@example.com';
  if (/phone/i.test(k)) return '07700 9' + parseInt(h, 16).toString().slice(0, 5).padEnd(5, '0');
  if (/image|photo|picture|url/i.test(k)) return '';
  if (/lat|lng/i.test(k)) return v;
  const words = String(v).split(/\s+/).filter(Boolean).length || 1;
  return Array.from({ length: Math.min(words, 12) }, (_, i) => 'Fake' + h.slice(i % 3, i % 3 + 4)).join(' ').slice(0, String(v).length + 8); };
function scrub(v, k, whole) {
  if (Array.isArray(v)) return v.map(x => scrub(x, k, whole));
  if (v && typeof v === 'object') { const o = {}; for (const [kk, x] of Object.entries(v)) o[kk] = scrub(x, kk, whole || PERSON_ROWS.test(kk)); return o; }
  if (typeof v !== 'string' || v === '' || KEEP_KEY.test(k || '')) return v;
  return whole || PERSON_KEY.test(k || '') ? fake(k || '', v) : v;
}
async function get(q) { const r = await fetch(API + q, { redirect: 'follow' }); if (!r.ok) throw new Error(q + ': ' + r.status); return r.json(); }
(async () => {
  const dir = process.argv[2]; if (!dir) { console.error('usage: shape.js <dir>'); process.exit(2); }
  const [guest, cards] = await Promise.all([get('?_=' + Date.now()), get('?cards=machine')]);
  if (!Array.isArray(cards)) throw new Error('cards=machine is not a list');
  const top = {}; for (const [k, v] of Object.entries(guest)) top[k] = PUBLIC.test(k) ? v : scrub(v, k, PERSON_ROWS.test(k));
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/lib/payload.json'), 'utf8'));
  /* the live answer wins where it holds something; the fixture's people and keeper rows fill the rest */
  for (const [k, v] of Object.entries(top)) if (!(Array.isArray(v) && !v.length && Array.isArray(base[k]) && base[k].length) && !PERSON_ROWS.test(k)) base[k] = v;
  /* whose the payload is (familyFor) is the fixture's viewer's, never the guest's: a guest's '' signs a walked role out (js/store.js payloadNotMine_) */
  delete base.familyFor;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'payload.json'), JSON.stringify(base));
  fs.writeFileSync(path.join(dir, 'cards.json'), JSON.stringify(cards));
  console.log('shape: payload ' + Object.keys(base).length + ' keys, ' + cards.length + ' paper cards (people from the fixture, other free words faked)');
})().catch(e => { console.error('shape: ' + e.message); process.exit(1); });
