/* @family. — tools/checks/stand-in-words.js THE STAND-IN BACKEND ANSWERS EVERY WORD A ROW SAYS IT HAS (sweep 51531215812): the local
   build's sweep and checks answer a library `get` from tools/lib/site-browser.js wordsFrom. A drawing row (anim) shares its chapter's id
   and names no lib_has; it once replaced the chapter's words with none, so the page (js/learn.js: words that never came are no answer)
   dropped the card and its topic left the path. Run as CI runs (the rows as the repository has them, no private words): every field a
   row's lib_has names is in the answer for its id (a lib_pending row aside: none, as the Ledger answers it). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
function run(text, tracked, plant) {
  const L = require('../lib/lib-full.js'), D = L.defs(), wordsFrom = plant && plant.wordsFrom || require('../lib/site-browser.js').wordsFrom, bad = [];
  const files = plant && plant.rows ? plant.rows : Object.fromEntries(L.NAMES().map(n => { try { return [n, JSON.parse(fs.readFileSync(path.join(ROOT, D.files[n].file), 'utf8'))]; } catch (e) { return [n, []]; } }));
  Object.entries(files).forEach(([n, rs]) => { const d = D.files[n]; if (!d) return; const W = wordsFrom(d, rs, L.idOf);
    (Array.isArray(rs) ? rs : []).forEach(r => { const id = L.idOf(d, r); if (!id || r.lib_has == null || /^true$/i.test(String(r.lib_pending || '').trim())) return; /* a pending row is answered with none, as the Ledger does (pending-card) */ const got = W.get(d.prefix + ':' + id) || {};
      const lost = String(r.lib_has).split(/\s+/).filter(f => f && d.private.indexOf(f) !== -1 && !(f in got));
      if (lost.length && bad.length < 20) bad.push(d.prefix + ':' + id + ' in ' + d.file + ': the stand-in answers without ' + lost.join(', ')); }); });
  return bad;
}
/* THE OLD FAULT, PLANTED: a later row's words replace an earlier's under the same id */
const overwrite = (d, rs, idOf) => { const m = new Map(); rs.forEach(r => { const id = idOf(d, r); if (!id) return; const w = {};
  (r.lib_has != null ? String(r.lib_has).split(/\s+/) : d.private.filter(f => r[f] != null && r[f] !== '')).filter(f => d.private.indexOf(f) !== -1).forEach(f => { w[f] = 'x'; }); m.set(d.prefix + ':' + id, w); }); return m; };
module.exports = { run, breaks: [{ what: 'a drawing row\'s no words replacing its chapter\'s', wordsFrom: overwrite, rows: { textbooks: [
    { book_id: 'TB-X', chapter: 1, title: 'A chapter', lib_has: 'words points' },
    { book_id: 'TB-X', chapter: 1, anim: 'sax', title: 'A drawing', html: '<svg></svg>' }] } }],
  fail: 'the stand-in backend must answer every word a row says it has', pass: 'the stand-in backend answers every word each row has' };
