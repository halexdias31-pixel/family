/* @family. — tools/drive-papers.js PAPERS SOMEONE UPLOADED TO A FOLDER, read into the same papers pipeline as a board's own (owner, 6 Dec).
   node tools/drive-papers.js <listing.json> <pdf-dir>
   listing.json: [{ name, file }] -- each uploaded file's own name and the local PDF it was downloaded to (relative to <pdf-dir>).
   Each name is read by data/settings/sources.json (kind drive) (patterns only, never code); what a name leaves out (paper, role,
   month) is read from the PDF's cover. The paper id is the one a board crawl would give; a held id wins over the name's month.
   Out: each PDF in .cache/papers as <paper_id>.pdf / .ms.pdf (where tools/gen/paper-pdfs.js reads it, so nothing is fetched), its
   paper-level facts (code, spec, tier, series, date, time, total, calculator rule, inserts) in .cache/papers/<paper_id>.facts.json,
   and data/settings/curriculum/england/drive.json (git-ignored: it names local files) that chainOf adds to the chain like crawled.json.
   No folder or file id is ever written into the repository. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), CACHE = path.join(ROOT, '.cache', 'papers');
const { MONTHS } = require('./lib/board-papers.js'), EXTRACT = require('./lib/extract.js');

const cover = file => require('./lib/pdf-text.js').pdftotext(file, ['-l', '2'], { quiet: true });

/* HELD PAPER IDS: those any question already carries (data/questions.json) */
function heldIds() {
  const f = path.join(ROOT, 'data/questions.json'); if (!fs.existsSync(f)) return new Set();
  /* a paper held under a resource id is still held: its questions' own ids name it (Q-1MA1-2406-1H-3a -> P-1MA1-2406-1H); inactive rows do not hold it */
  const { paperOfRow } = require('./gen/paper-pdfs.js');
  return new Set(JSON.parse(fs.readFileSync(f, 'utf8')).filter(r => r.active !== 'False').map(paperOfRow).filter(p => /^P-/.test(String(p || ''))));
}

function read(src, name, pdf, held) {
  const g = Object.assign({}, ...src.names.map(re => { const m = new RegExp(re, 'i').exec(name); return m ? Object.fromEntries(Object.entries(m.groups).filter(([, v]) => v)) : null; }).filter(Boolean).slice(0, 1));
  const t = pdf ? cover(pdf) : '', facts = EXTRACT.paperFacts(t);
  const sat = /^(\w+)\s+(\d{4})$/.exec(facts.series || ''); if (sat) { facts.month = sat[1]; facts.yyyy = sat[2]; }
  const role = src.roles[String(g.role || (/mark scheme|marking guidance/i.test(t) ? 'ms' : '')).toUpperCase()] || (g.role ? null : 'qp');
  const code = String(g.code || (src.board && src.code) || facts.spec || src.code || '').toUpperCase(); /* a board's own drive source names its code (ENEM); a cover's spec would be read wrong */
  let paper = String(g.paper || '').toUpperCase();
  if (!paper && facts.paper) paper = /\d$/.test(facts.paper) && facts.tier ? facts.paper + facts.tier[0].toUpperCase() : facts.paper;
  const yy = g.yy || String(g.yyyy || '').slice(2) || String(facts.yyyy || '').slice(2);
  const named = g.mm || src.mm || MONTHS[String(g.month || facts.month || '').toUpperCase().slice(0, 3)];
  const satM = MONTHS[String(facts.month || '').toUpperCase().slice(0, 3)];
  if (!role || !code || !paper || !yy || !named) return { name, why: 'name and cover say too little' + (t.trim() ? '' : ' (no text layer: a scan?)') };
  const pre = 'P-' + (src.board ? src.board + '-' : '') + code + '-' + yy;
  /* a June series is held as 05 or 06 (Paper 1 sat in May): the held one wins; a new paper takes the month it was sat, from its cover */
  const tries = [named].concat(named === '06' ? ['05'] : named === '05' ? ['06'] : []).map(m => pre + m + '-' + paper);
  const paper_id = tries.find(id => held.has(id)) || (satM && (satM === named || (named === '06' && satM === '05')) ? pre + satM + '-' + paper : tries[0]);
  delete facts.month; delete facts.yyyy;
  return { name, paper_id, role, facts: Object.assign({ spec: code, tier: facts.tier || require('./lib/one-settings.js').tierByLetter('GCSE')[paper.slice(-1)] }, facts), scanned: pdf ? !t.trim() : undefined };
}

function main() {
  const [listF, dir] = process.argv.slice(2);
  const layout = require('./lib/sources.js').load().drive(), held = heldIds();
  const list = listF ? JSON.parse(fs.readFileSync(listF, 'utf8')) : [];
  const out = [], seen = new Map();
  for (const x of list) {
    const pdf = dir && x.file ? path.resolve(dir, x.file) : null, have = pdf && fs.existsSync(pdf) ? pdf : null;
    const r = layout.sources.map(s => read(s, x.name, have, held)).find(r => r.paper_id) || { name: x.name, why: 'no source reads it' };
    if (!r.paper_id) { console.log('skip  ' + x.name + ': ' + r.why); continue; }
    const k = r.paper_id + '|' + r.role; if (seen.has(k)) { console.log('dup   ' + x.name + ' = ' + seen.get(k)); continue; } seen.set(k, x.name);
    console.log(r.role + '    ' + r.paper_id + '  <- ' + x.name + (r.scanned ? '  (no text layer: read from the image)' : ''));
    if (have) {
      fs.mkdirSync(CACHE, { recursive: true });
      const to = path.join(CACHE, r.paper_id + (r.role === 'ms' ? '.ms' : '') + '.pdf');
      fs.copyFileSync(have, to);
      if (r.role === 'qp') fs.writeFileSync(path.join(CACHE, r.paper_id + '.facts.json'), JSON.stringify(r.facts, null, 1));
      out.push({ paper_id: r.paper_id, role: r.role, url: 'file://' + to, source: 'drive', name: x.name });
    }
  }
  const ids = new Set(out.map(x => x.paper_id));
  ids.forEach(id => { if (!out.some(x => x.paper_id === id && x.role === 'ms')) console.log('no mark scheme: ' + id); });
  if (dir) fs.writeFileSync(path.join(ROOT, 'data/settings/curriculum/england/drive.json'), JSON.stringify({ papers: out }, null, 1));
}
if (require.main === module) main();
module.exports = { read };
