/* @family. — tools/paper-parse.js THE REPEATABLE PARSER (L5/L11 stage 4, owner 30 Nov: "never hand-typed; existing question IDs reproduced
   exactly"). A board paper's PDF (found by tools/country-papers.js, data/settings/curriculum/<country>/chain.json) is read as text
   (pdftotext -layout) and split at its own question numbers, whatever the board (owner, 30 Nov: a board is data only; the structure is
   read from the paper). Each part's id is its printed label without spaces or brackets (see LABEL). The words stay in data-private (never in git: they are the board's); this tool keeps nothing outside the cache.
   node tools/paper-parse.js <paper_id> [...]  → each paper's ids, and how they compare with data/questions.json (same / new / missing).
   PDFs are kept in .cache/papers/ (git-ignored). */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache', 'papers');

function fetchTo(url, file) {
  if (fs.existsSync(file)) return Promise.resolve(file);
  return new Promise((ok, bad) => {
    const go = (u, n) => https.get(u, { headers: { 'User-Agent': 'family-papers/1' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && n < 5) { res.resume(); return go(new URL(res.headers.location, u).href, n + 1); }
      if (res.statusCode !== 200) { res.resume(); return bad(new Error(res.statusCode + ' ' + u)); }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const w = fs.createWriteStream(file + '.part'); res.pipe(w); w.on('finish', () => { fs.renameSync(file + '.part', file); ok(file); });
    }).on('error', bad);
    go(url, 0);
  });
}
const letter = n => String.fromCharCode(96 + n);

/* THE PAPER'S OWN NUMBERING, read from the paper, never per board: a label at a line's start in any of the forms papers print it --
   "0 1 . 1" (AQA science), "1 (a)" / "1 (a) (i)" (maths, OCR, Pearson), "1" alone -- and its id is the label as printed with the spaces
   and brackets taken out ("0 1 . 1" → 011, "1 (a)" → 1a), the one rule every imported paper's ids already follow */
const LABEL = /^\s{0,3}(\d\s?\d?(?:\s\.\s\d(?:\s\.\s\d)?)?)((?:\s*\([a-z]{1,4}\))*)(?=\s{2,}\S|\s+[A-Z(]|\s*$)/;
function parts(text, paperId) {
  const base = 'Q-' + paperId.replace(/^P-/, '') + '-', out = [];
  let cur = null, last = 0;
  text.split('\n').forEach(line => {
    const m = LABEL.exec(line);
    if (m) {
      const num = m[1].replace(/\s/g, ''), q = +num.split('.')[0], sub = m[2].replace(/[\s()]/g, '');
      /* a number counts when it is the next question or a part of the current one (page numbers and totals are not) */
      if (q >= 1 && (q === last || q === last + 1) && (sub || /\./.test(num) || q === last + 1)) {
        last = q;
        cur = { q: String(q), part: num.replace(/^\d+/, '') + sub, id: base + num.replace(/\./g, '') + sub, text: line.slice(m[0].length) };
        out.push(cur); return;
      }
    }
    /* a part printed on its own, "(b)" or "(ii)", belongs to the question above: a letter is its next part, a roman numeral a part of that */
    const k = cur && /^\s{0,14}((?:\([a-z]{1,4}\)\s*)+)(?=\s*\S|\s*$)/.exec(line);
    if (k) {
      const toks = k[1].match(/[a-z]+/g), roman = t => /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/.test(t);
      const num = cur.id.slice(base.length).replace(/[a-z]+$/, '').replace(/^S-/, ''), lettr = (cur.id.slice(base.length).match(/\d([a-z]?)/g) || []).length ? (/\d([a-h])(?:[ivx]*)$/.exec(cur.id) || [])[1] || '' : '';
      let sub;
      if (toks.length > 1 || !roman(toks[0]) || !lettr) sub = toks.join('');
      else sub = lettr + toks[0];
      const numOnly = cur.id.slice(base.length).match(/^\d+/)[0];
      cur = { q: cur.q, part: sub, id: base + numOnly + sub, text: line.slice(k[0].length) };
      out.push(cur); return;
    }
    if (cur) cur.text += '\n' + line;
  });
  /* a question number before its parts is a stem: kept apart (S-), since where its words sit varies by transcriber */
  return out.map(x => (!x.part && out.some(y => y.q === x.q && y.part) ? Object.assign(x, { id: 'S-' + x.id }) : x))
    .filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
}

async function main() {
  const countries = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/countries.json'), 'utf8'));
  const chain = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/curriculum/england/chain.json'), 'utf8'));
  const known = {};
  /* our answerable parts per paper (a stem holds no answer: where a transcriber put a stem's words varies, so stems are counted apart) */
  for (const l of fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n')) { const m = /"row_id":"((?:S-)?Q-[^"]*)","paper_id":"(P-[^"]*)"/.exec(l); if (m && !/"kind":"preamble"/.test(l)) (known[m[2]] = known[m[2]] || new Set()).add(m[1]); }
  let all = [0, 0, 0];
  for (const pid of process.argv.slice(2)) {
    const qp = chain.papers.find(x => x.paper_id === pid && x.role === 'qp');
    if (!qp) { console.log(pid + ': not among the public papers'); continue; }
    const file = await fetchTo(qp.url, path.join(CACHE, pid + '.pdf'));
    const text = execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const got = parts(text, pid).filter(x => !x.id.startsWith('S-')), ids = new Set(got.map(x => x.id)), have = known[pid] || new Set();
    const same = [...ids].filter(x => have.has(x)), fresh = [...ids].filter(x => !have.has(x)), miss = [...have].filter(x => !ids.has(x));
    all[0] += same.length; all[1] += fresh.length; all[2] += miss.length;
    console.log(pid + ': ' + ids.size + ' parts read; ' + same.length + ' match our ids, ' + fresh.length + ' new' + (fresh.length ? ' (' + fresh.slice(0, 6).join(' ') + ')' : '') + ', ' + miss.length + ' of ours not read' + (miss.length ? ' (' + miss.slice(0, 6).join(' ') + ')' : ''));
  }
  console.log('paper-parse: ' + all[0] + ' ids reproduced, ' + all[1] + ' new, ' + all[2] + ' not read');
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { parts };
