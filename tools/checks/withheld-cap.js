/* @family. — tools/checks/withheld-cap.js NO MORE QUESTIONS WITHHELD FOR A CAUSE THAN TODAY (1 Jan: 410 live questions withheld as flattened
   maths, js/shared-lost.js flatMaths_ `~flat`): each cause's count of the active questions whose Ledger words say it (data/machine/has.json,
   `?cards=has`, read by tools/ledger-cards.sh) is held under its cap in tools/question-health.json `withheld`, which may only go down: above
   it fails. Counted only where the Ledger's word fields are (the deploy, pages.yml, after the build); made-up rows always. A RISE NEVER BLOCKS
   A DEPLOY (1 Jan: those rows are withheld anyway): there `--body <file>` writes what rose and the run files one `withheld-rise` issue. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
/* EACH CAUSE'S TOKEN (js/shared-lost.js lostTokens_) */
const TOKEN = { flat: '~flat', flatkey: '~flatkey' };
const count = (has, rows, off) => { const on = new Set(rows.filter(r => r && r.kind === 'question' && String(r.active) !== 'False').map(r => r.row_id)), n = {};
  Object.keys(TOKEN).forEach(c => { n[c] = off === c ? 0 : Object.keys(has).filter(id => on.has(id) && String(has[id]).split(/\s+/).indexOf(TOKEN[c]) !== -1).length; }); return n; };
function run(read, tracked, plant) {
  const off = plant && plant.off, out = [];
  /* MADE-UP ROWS: an active question said flattened counts; a retired one, or a sound one, does not */
  const m = count({ a: 'html ~flat ~flatkey', b: 'html ~flat ~flatkey', c: 'html' }, [{ row_id: 'a', kind: 'question' }, { row_id: 'b', kind: 'question', active: 'False' }, { row_id: 'c', kind: 'question' }], off);
  Object.keys(TOKEN).forEach(c => { if (m[c] !== 1) out.push(c + ': a made-up withheld question counted ' + m[c] + ' times, not once'); });
  /* A KEY FLATTENED (js/shared-lost.js keyFlat_): an answer holding a tall bracket's pieces is, an accept list spelling "12m2" on purpose is not */
  const L = require('../../js/shared-lost.js'), kf = off === 'flatkey' ? () => false : L.keyFlat_;
  if (!kf({ answer: 'tan \u239b\u239c 12 (3.6) \u239e\u239f = \u22120.686' })) out.push('a key holding a bracket\'s pieces is not seen as flattened');
  if (kf({ answer: '12 m\u00b2', accept: '12m2 | 12 m^2' })) out.push('an accept list spelling 12m2 is taken as a flattened key');
  if (L.lostTokens_({ html: '<p>Work out x.</p>', answer: 'x2 = 4' }).indexOf('~flatkey') === -1 && off !== 'flatkey') out.push('a flattened key is not said (`~flatkey`)');
  if (off || out.length) return out;
  const ROOT = process.env.LIB_ROOT || path.join(__dirname, '../..'), hf = path.join(ROOT, 'data/machine/has.json');
  if (!fs.existsSync(hf)) return out;
  const all = JSON.parse(read('data/questions.json')), n = count(JSON.parse(fs.readFileSync(hf, 'utf8')), Array.isArray(all) ? all : all.rows || []),
    cap = JSON.parse(read('tools/question-health.json')).withheld || {};
  Object.keys(TOKEN).forEach(c => { console.log('withheld-cap: ' + c + ' ' + n[c] + ' of ' + cap[c] + ' allowed');
    if (cap[c] == null) return; /* (a cause not yet counted live: its first deploy's count becomes its cap) */
    if (!(n[c] <= cap[c])) out.push(c + ': ' + n[c] + ' questions withheld, above the ' + cap[c] + ' allowed'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'a question withheld as flattened maths not counted', off: 'flat' }, { what: 'a flattened key not seen', off: 'flatkey' }],
  fail: 'more questions withheld for a cause than tools/question-health.json allows', pass: 'questions withheld only go down, cause by cause' };
if (require.main === module) { const f = run(p => fs.readFileSync(path.join(process.env.LIB_ROOT || path.join(__dirname, '../..'), p), 'utf8')), bi = process.argv.indexOf('--body');
  if (bi > 0) { fs.writeFileSync(process.argv[bi + 1], f.length ? 'More questions withheld than tools/question-health.json `withheld` allows (tools/checks/withheld-cap.js):\n\n' + f.map(x => '- ' + x).join('\n') + '\n' : ''); process.exit(0); }
  f.forEach(x => console.error(x)); process.exit(f.length ? 1 : 0); }
