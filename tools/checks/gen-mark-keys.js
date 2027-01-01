/* @family. — tools/checks/gen-mark-keys.js A GENERATED QUESTION IS MARKED FROM ITS HELD KEYS, NEVER WAITING ON A READ OF THE SITE (live 1 Jan:
   every guest answer to a set not yet kept waited ~40 s and was never marked, "…" for ever: Apps Script's fetches of the site and of GitHub
   each timed out at ~9.5 s, and the set was read twice). Run in the backend as it runs (tools/lib/backend-vm.js), marksOf_ for an answer
   whose row carries its words (as every phone's does, js/learn.js learnRowOf_) and whose keys the backend holds (gen-keys.gs): it is marked,
   and the site is never fetched. Planted: the keys-first path gone (the site read first, as before); every question of a kind that may be drawn sent to the site (#3736's slip). because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const PM = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'post-marks.gs'), 'utf8');
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  B.$('this.FETCHED = []'); B.$('fetchSiteThenRaw_ = p => { FETCHED.push(p); return { got: null, said: ["timed out"] }; }');
  B.$('urlFetch_ = u => { FETCHED.push(u); throw new Error("timed out"); }');
  B.$('genKeysOf_ = p => (p === "P-FAM-GEN-madeup" ? { "Q-GEN-madeup-1": { answer: "<b>suas</b>", accept: "suas" } } : {})');
  B.$('marksDefOf_ = () => ({ key: "answer", form: { drawn: "draw_answer" } })');   /* (as the question kind's own: every question may be drawn, settings.json) */ B.$('markOne_ = (x, g) => ({ ok: g === x.accept })');
  let m; try { m = B.$('marksOf_')([{ id: 'q:Q-GEN-madeup-1', answer: 'suas', verdict: 'sent', row: { row_id: 'Q-GEN-madeup-1', paper_id: 'P-FAM-GEN-madeup', html: '<p>Qual palavra vem antes de “sedes”: suas ou sua?</p>' } }], []); } catch (e) { return ['marksOf_ threw: ' + e.message]; }
  const r = Object.values(m || {})[0];
  if (!r || r.ok !== true) out.push('backend/post-marks.gs marksOf_: a generated question whose keys are held and whose words came in its row is not marked (' + JSON.stringify(m) + ')');
  const f = B.$('FETCHED').slice(); if (f.length) out.push('backend/post-marks.gs marksOf_: the site was read to mark it (' + f.join(', ') + '): a slow or failing read leaves the answer unmarked');
  return out;
}
const BREAKS = [{ what: 'the site read first, as before', src: () => ({ 'post-marks.gs': PM().replace("if (!gen[pid].every(sentWords)) return;", 'return;') }) },
  { what: 'every question of a kind that may be drawn read from the site (#3736: no question was marked from its keys)', src: () => ({ 'post-marks.gs': PM().replace("kOf(id) && !(drawnF(id) && kOf(id)[drawnF(id)])", 'kOf(id) && !drawnF(id)') }) }];
module.exports = { fail: 'a generated question waits on a read of the site to be marked', pass: 'a generated question is marked from its held keys',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('gen-mark-keys: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('gen-mark-keys: planted break not caught: ' + b.what));
  console.log('gen-mark-keys: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
