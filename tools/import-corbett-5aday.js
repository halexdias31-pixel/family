/* @family. — tools/import-corbett-5aday.js CORBETTMATHS 5-A-DAY, READ FROM CORBETT'S OWN PAGES (owner queue L5 "5-a-day as worksheet", L12
   nothing hand-built). The source is data: SERIES below names each listing page; every day's sheet and answer sheet is found on those
   pages by the date printed next to the link (never a hand list), and the PDFs go through the one paper reader's cache and fetcher
   (tools/gen/paper-pdfs.js: fetchTo, pdfText, .cache/papers/, git-ignored).

   node tools/import-corbett-5aday.js survey          → tools/data/corbett-5aday.json (every series, day, sheet URL, answers URL)
   node tools/import-corbett-5aday.js fetch [series]  → the sheets and answer sheets into .cache/papers/cbm-5ad/
   node tools/import-corbett-5aday.js emit <out.json> → one set (kind document) per day per series, id P-CBM-5AD-<S>-MMDD, the ids the
                                                        library's Foundation days already use; days already in data/questions.json kept
   node tools/import-corbett-5aday.js apply [series]  → those sets written into data/questions.json
   Idempotent: the manifest is sorted and written only when it changes; emit is a pure function of manifest + library.

   WHAT A MACHINE CANNOT READ HERE (so these sets are worksheets, not split into questions): a 5-a-day sheet prints no question numbers
   (the reader splits at a paper's own numbers), its diagrams are images, and every answer sheet is a scan of handwritten working (no
   text layer; OCR of handwriting is not an answer key). A day's answers are its answer PDF, marked by eye. */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'tools/data/corbett-5aday.json');
const CACHE = path.join(ROOT, '.cache/papers/cbm-5ad');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* THE SOURCE AS DATA: a listing page, the link words that name each series on it, and where its answers are listed. */
const SITE = 'https://corbettmaths.com';
const PAGES = [
  { page: '/5-a-day/gcse/', answers: MONTHS.map(m => `/2016/10/26/${m.toLowerCase()}-answers/`).concat(['/2016/08/31/september-answers/']) },
  { page: '/5-a-day/gcse1/' }, { page: '/5-a-day/further-maths/' }, { page: '/5-a-day/core1/' }, { page: '/5-a-day/primary/' },
];
/* link words → series code, tier, level. A link word not here is reported by survey, never guessed. */
const SERIES = {
  'Numeracy':        { code: 'N',  tier: 'Foundation',      level: 'GCSE', page: '/5-a-day/gcse/' },
  'Foundation':      { code: 'F',  tier: 'Foundation',      level: 'GCSE', page: '/5-a-day/gcse/' },
  'Foundation Plus': { code: 'FP', tier: 'Foundation Plus', level: 'GCSE', page: '/5-a-day/gcse/' },
  'Higher':          { code: 'H',  tier: 'Higher',          level: 'GCSE', page: '/5-a-day/gcse/' },
  'Higher Plus':     { code: 'HP', tier: 'Higher Plus',     level: 'GCSE', page: '/5-a-day/gcse/' },
  'Further Maths':   { code: 'FM', tier: '',                level: 'GCSE', page: '/5-a-day/further-maths/', words: ['Questions', 'Further Maths'], answerWords: ['Answers'] },
  /* the old A*-G series (2013-14): one Answers link per day serves all three of its tiers */
  'A*-G Numeracy':   { code: 'GN', tier: 'Foundation',      level: 'GCSE', page: '/5-a-day/gcse1/', words: ['Numeracy'], answerWords: ['Answers'] },
  'A*-G Foundation': { code: 'GF', tier: 'Foundation',      level: 'GCSE', page: '/5-a-day/gcse1/', words: ['Foundation'], answerWords: ['Answers'] },
  'A*-G Higher':     { code: 'GH', tier: 'Higher',          level: 'GCSE', page: '/5-a-day/gcse1/', words: ['Higher'], answerWords: ['Answers'] },
  'Core 1':          { code: 'C1', tier: '',                level: 'A-Level', page: '/5-a-day/core1/' },
};

function get(url, n = 0) {
  return new Promise((ok, bad) => https.get(url, { headers: { 'User-Agent': 'family-papers/1' } }, res => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && n < 5) { res.resume(); return ok(get(new URL(res.headers.location, url).href, n + 1)); }
    if (res.statusCode !== 200) { res.resume(); return bad(new Error(res.statusCode + ' ' + url)); }
    let b = ''; res.setEncoding('utf8'); res.on('data', d => b += d); res.on('end', () => ok(b));
  }).on('error', bad));
}

/* A LISTING READ IN ORDER: a printed date ("1st January", "January 1") sets the day; each PDF link after it belongs to that day. */
/* a month printed whole or cut short ("1st Sept") */
const MON = MONTHS.map(m => m.slice(0, 3) + '(?:' + m.slice(3).split('').map((c, i, a) => a.slice(0, i + 1).join('')).reverse().join('|') + ')?').join('|');
const DATE = new RegExp('(\\d{1,2})(?:st|nd|rd|th)?\\s+(' + MON + ')\\b|\\b(' + MON + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b', 'g');
function readListing(html) {
  const out = [], tok = /<a\s[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>|([^<]+)/g;
  let day = null, m;
  /* every tag but a link goes, so a date the page splits across spans ("1</span><span>8th August") reads whole */
  const body = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<(?!\/?a[\s>])[^>]*>/g, '');
  while ((m = tok.exec(body))) {
    if (m[3]) { let d, last = null; DATE.lastIndex = 0; while ((d = DATE.exec(m[3]))) last = d; if (last) day = mmdd(last); continue; }
    const words = m[2].replace(/<[^>]+>/g, '').replace(/&#8211;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (day) out.push({ day, words, url: m[1].replace(/^http:/, 'https:') });
  }
  return out;
}
function mmdd(d) {
  const month = MONTHS.findIndex(m => m.slice(0, 3) === (d[2] || d[3]).slice(0, 3)) + 1, date = +(d[1] || d[4]);
  return String(month).padStart(2, '0') + String(date).padStart(2, '0');
}
const validDay = k => { const m = +k.slice(0, 2), d = +k.slice(2); return d >= 1 && d <= [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; };

async function survey() {
  const series = {}, unknown = new Set();
  const put = (words, page, day, url, role0) => {
    const hits = Object.entries(SERIES).filter(([n, s]) => s.page === page && ((s.words || [n]).includes(words) || (s.answerWords || []).includes(words)));
    if (!hits.length) { unknown.add(page + ' "' + words + '"'); return; }
    hits.forEach(([n, s]) => one(n, s, day, url, (s.answerWords || []).includes(words) ? 'answers' : role0));
  };
  const one = (words, s, day, url, role) => {
    if (!validDay(day)) return;
    const S = series[s.code] = series[s.code] || { name: words, tier: s.tier, level: s.level, listing: SITE + s.page, days: {} };
    const d = S.days[day] = S.days[day] || {};
    if (!d[role]) d[role] = url;   // the first link printed for a day wins, so a re-run reads the same
  };
  for (const p of PAGES) {
    readListing(await get(SITE + p.page)).forEach(l => put(l.words, p.page, l.day, l.url, 'sheet'));
    for (const a of p.answers || []) {
      let h; try { h = await get(SITE + a); } catch (e) { continue; }
      readListing(h).forEach(l => put(l.words, p.page, l.day, l.url, 'answers'));
    }
  }
  const sorted = {};
  Object.keys(series).sort().forEach(k => { const d = series[k].days; sorted[k] = Object.assign({}, series[k], { days: Object.fromEntries(Object.keys(d).sort().map(x => [x, d[x]])) }); });
  const text = JSON.stringify({ source: 'Corbettmaths 5-a-day (' + SITE + '/5-a-day/), free for educational use', series: sorted }, null, 1) + '\n';
  if (!fs.existsSync(MANIFEST) || fs.readFileSync(MANIFEST, 'utf8') !== text) fs.writeFileSync(MANIFEST, text);
  Object.entries(sorted).forEach(([k, s]) => console.log(k, s.name, Object.keys(s.days).length, 'days,', Object.values(s.days).filter(d => d.answers).length, 'with answers'));
  if (unknown.size) console.log('not a series (ignored):', [...unknown].slice(0, 20).join('; '));
}

async function fetchAll(only) {
  const { fetchTo } = require('./gen/paper-pdfs.js'), man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  for (const [k, s] of Object.entries(man.series)) {
    if (only && only !== k) continue;
    for (const [day, d] of Object.entries(s.days)) for (const role of ['sheet', 'answers']) if (d[role]) {
      try { await fetchTo(d[role], path.join(CACHE, k, day + '-' + role + '.pdf')); } catch (e) { console.log('fetch failed', k, day, role, e.message); }
    }
  }
}

/* ONE SET PER DAY: the ids the library already uses (P-CBM-5AD-F-0601); a day already in the library keeps its row as it is. */
function sets(man, have) {
  const out = [];
  Object.entries(man.series).forEach(([k, s]) => Object.entries(s.days).forEach(([day, d]) => {
    const id = 'P-CBM-5AD-' + k + '-' + day;
    if (have.has(id) || !d.sheet) return;
    const date = (+day.slice(2)) + ' ' + MONTHS[+day.slice(0, 2) - 1];
    out.push(Object.assign({ row_id: 'D-' + id, paper_id: id, kind: 'document', name: '5-a-day ' + s.name + ' — ' + date, subject: 'Maths',
      document_type: 'Question set' }, s.tier ? { tier: s.tier } : {}, { company: 'Corbett Maths', key_stage: s.level === 'A-Level' ? 'KS5' : 'KS4',
      band_type: 'stage', band_value: s.level, level: s.level, active: 'True', printable: 'True', source_url: d.sheet },
      d.answers ? { description: 'Answers (marked by eye): ' + d.answers } : { description: 'No answer sheet published' }));
  }));
  return out;
}
/* APPLY: the day sets of one series (or all) into data/questions.json, after the series' own rows, in day order. A set row is card
   only (name, tags, the two Corbett URLs): nothing private, so it lives in the repository as every set row does. */
function apply(only) {
  const man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')), file = path.join(ROOT, 'data/questions.json');
  const raw = fs.readFileSync(file, 'utf8'), q = JSON.parse(raw);
  const pick = only ? { series: { [only]: man.series[only] } } : man;
  const rows = sets(pick, new Set(q.filter(r => r.kind === 'document').map(r => r.paper_id)));
  if (!rows.length) return console.log('nothing new');
  rows.forEach(r => {
    const pre = r.paper_id.slice(0, -4); let at = -1;
    q.forEach((x, i) => { if (String(x.paper_id || '').startsWith(pre) && String(x.paper_id) < r.paper_id) at = i; });
    if (at < 0) at = q.length - 1;
    q.splice(at + 1, 0, r);
  });
  /* the file's own layout: one row per line */
  fs.writeFileSync(file, '[\n' + q.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
  console.log(rows.length, 'day sets added');
}
function emit(file) {
  const man = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const q = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'));
  const rows = sets(man, new Set(q.filter(r => r.kind === 'document').map(r => r.paper_id)));
  fs.writeFileSync(file, JSON.stringify(rows, null, 1) + '\n');
  console.log(rows.length, 'new day sets →', file);
}

const [cmd, arg] = process.argv.slice(2);
if (require.main === module) {
  ({ survey, fetch: () => fetchAll(arg), apply: () => apply(arg), emit: () => emit(arg || path.join(require('os').tmpdir(), 'cbm-5ad-import.json')) }[cmd] ||
    (() => console.log('usage: node tools/import-corbett-5aday.js survey | fetch [series] | apply [series] | emit <out.json>')))();
}
module.exports = { readListing, sets, MANIFEST };
