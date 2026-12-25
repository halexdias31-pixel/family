/* @family. — tools/checks/gen-solve.js EVERY GENERATED QUESTION WORKED OUT AGAIN, BY CODE THAT IS NOT THE GENERATOR'S (owner, 25 Dec: "the
   owner must almost never meet an error; never a wrong score"). The questions as tools/lib/qgen.js emit makes them (every one, every set) go
   to tools/gen-solve.py, which reads only their words and works each answer out again in exact fractions with its own solvers, then reads
   the words for an unfilled slot, a plural after 1, float noise, a number lost before its unit, a key that lost its number, a planted wrong
   answer that is one of the key's own forms, the same words twice in one set, and a word twice running ("it and and", 25 Dec). Any disagreement is a fault: fixed in the template or
   the generator, never here. A floor on how many it works out (SOLVED) keeps it looking as the questions grow.
   Planted: a key one more than its answer; a key that lost its number (the 1 of 1p dropped, 25 Dec); a planted wrong answer that is the
   key; a set showing one question twice; the solvers working nothing out. because: owner (never a wrong score; every fault a permanent check) */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const SOLVED = 4400;   /* worked out on 25 Dec: 4578 of 6322 typed questions (the rest are words a reader judges: phonics, reading, names) */
let MADE = null;
function made() {
  if (MADE) return MADE;
  const E = require('../lib/qgen.js').emit(), out = [];
  E.rows.filter(r => r.kind === 'question').forEach(r => { const w = E.words[r.row_id] || {};
    out.push({ id: r.row_id, set: r.paper_id, at: r.answer_type, html: String(w.html || '').replace(/<!--fig-->/, ''), accept: w.accept, draw: w.draw_answer, scheme: w.scheme_points, wrong: E.wrongs[r.row_id], words_lang: w.words_lang }); });
  return (MADE = out);
}
const PLANTS = {
  off: qs => { const q = qs.find(x => /^Q-GEN-cuboid-/.test(x.id)); q.accept = String(+q.accept.split(' ')[0] + 1) + ' cm³'; },
  lost: qs => { const q = qs.find(x => /^Q-GEN-change-from-/.test(x.id)); q.accept = 'p | 1'; },
  wrong: qs => { const q = qs.find(x => x.wrong != null && x.accept); q.wrong = q.accept.split('|')[0].trim(); },
  twice: qs => { const i = qs.findIndex(x => /^Q-GEN-area-rect-/.test(x.id)); qs.splice(i + 1, 0, Object.assign({}, qs[i], { id: qs[i].id + '-again' })); },
  blind: qs => { qs.forEach(x => { x.html = '<p>?</p>'; }); },
  twiceWord: qs => { const q = qs.find(x => /^Q-GEN-cuboid-/.test(x.id)); q.html = q.html.replace(/<p>/, '<p>Distinguish between it and and the term. '); },
};
function faults(plant) {
  let qs; try { qs = made().map(q => Object.assign({}, q)); } catch (e) { return ['the generated questions could not be made: ' + e.message]; }
  if (plant) PLANTS[plant](qs);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gen-solve-')), inF = path.join(dir, 'in.json'), outF = path.join(dir, 'out.json');
  try {
    fs.writeFileSync(inF, JSON.stringify(qs));
    const r = spawnSync('python3', ['-I', path.join(ROOT, 'tools/gen-solve.py'), inF, outF], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (r.status !== 0) return ['tools/gen-solve.py failed: ' + String(r.stderr || r.error || '').slice(-400)];
    const o = JSON.parse(fs.readFileSync(outF, 'utf8')), out = [], solved = o.counts.ok || 0;
    if (solved < SOLVED) out.push('only ' + solved + ' generated questions worked out again (at least ' + SOLVED + '): a solver stopped reading its questions');
    const by = {}; o.faults.forEach(f => { const t = f.id.replace(/-[0-9a-f]{8}-.*$/, ''); (by[t] = by[t] || []).push(f); });
    Object.keys(by).sort().forEach(t => { const f = by[t][0]; out.push(t + ': ' + by[t].length + ' question(s), e.g. ' + f.id + ' — ' + f.why + ' — "' + f.words + '"' + (f.key ? ' key "' + f.key + '"' : '')); });
    if (!plant) console.log('gen-solve: ' + qs.length + ' generated questions; ' + solved + ' worked out again and agreeing, ' + (o.counts.unsolved || 0) + ' words a reader judges; ' + o.faults.length + ' fault(s)');
    return out;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
module.exports = { fail: 'a generated question\'s answer, worked out again apart, is not its key (or its words are not whole)', pass: 'every generated question worked out again agrees with its key, and its words are whole',
  run: (read, tracked, plant) => faults(plant && plant.p),
  breaks: [{ what: 'a key one more than its answer', p: 'off' }, { what: 'a key that lost its number (1p as p)', p: 'lost' }, { what: 'a planted wrong answer that is the key', p: 'wrong' },
    { what: 'one question twice in a set', p: 'twice' }, { what: 'the solvers working nothing out', p: 'blind' }, { what: 'a word twice running ("it and and the term")', p: 'twiceWord' }] };
if (require.main === module) { const f = faults(process.argv[2] || null); f.forEach(x => console.log('  ' + x)); process.exit(f.length ? 1 : 0); }
