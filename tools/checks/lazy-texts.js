/* @family. — tools/checks/lazy-texts.js THE FIRST LOAD HOLDS NO CHAPTER, AND THE TAP-WORK LIMITS ARE NEVER RAISED (owner: a limit is never
   raised; 26 Dec: ~5,100 collection and writing records raised them, Task 210000 -> 380000): the boot files (data/q/index.json `slim`) hold
   each collection and each writing beyond the Bible as one stand-in only (tools/split-library.js index.lazy), never one of its records nor a
   chapter's words; tools/checks/tap-work.js's limits stay at most the ones cut at source; and every record that wears a picture (its `image`,
   the one card's picture rule) carries its licence and file page in its words. Planted: a raised limit, a chapter body in the first load, a
   picture without its licence. because: should.now */
'use strict';
const CEIL = { Task: 210000, Read: 10000, TaskAsked: 500000, ReadAsked: 310000 };
function faults(read, tracked, plant) {
  const out = [], J = f => JSON.parse(read(f));
  /* the limits */
  let tw = read('tools/checks/tap-work.js'); if (plant === 'raised') tw = tw.replace('Task: 210000,', 'Task: 380000,');
  const m = /const AGAIN_MAX = (\{[^}]*\})/.exec(tw); let A = {}; try { A = Function('return ' + (m && m[1]))(); } catch (e) { out.push('tools/checks/tap-work.js: AGAIN_MAX unreadable'); }
  Object.keys(CEIL).forEach(k => { if (!(A[k] <= CEIL[k])) out.push('tap-work ' + k + ' limit ' + A[k] + ' is over ' + CEIL[k] + ': cut the work at source, never raise the limit'); });
  /* the boot files */
  let ix; try { ix = J('data/q/index.json'); } catch (e) { return out.concat(['data/q/index.json not built (node tools/build.js --fast)']); }
  const L = ix.lazy || {}, at = new Set(Object.keys(L).map(k => L[k].at.join('\u0001')));
  if (!Object.keys(L).length) out.push('data/q/index.json names no lazy group: every collection and writing would come at the first load');
  Object.keys(ix.slim || {}).forEach(n => { let rs; try { rs = J(ix.slim[n]); } catch (e) { return; }
    if (plant === 'body' && n === 'texts') rs = rs.concat([{ _in: 'apocrypha-1', row_id: '1', name: 'Tobit 1', writing: 'Apocrypha', lib_has: 'text', text: 'Tobit 1:1 ...' }]);
    rs.forEach(r => { const id = n + ' ' + (r._in || '') + '#' + r.row_id;
      if (r._text != null || r.text != null || r.words != null) out.push(id + ': a chapter\'s words in the first load (they are its words file\'s, fetched when its card opens)');
      if (!r._lazy && (at.has('writing\u0001' + r.writing) || at.has('genre\u0001' + r.genre))) out.push(id + ': a record of a lazy group in the first load (only its stand-in belongs there)'); }); });
  /* a picture worn only with its licence */
  Object.keys(L).forEach(k => { let d; try { d = J(L[k].file); } catch (e) { return out.push(L[k].file + ' not built'); }
    (d.rows || []).filter(r => r.image).forEach(r => { let w = {}; try { w = J(d.gen[r._in]); } catch (e) { /* none */ }
      let t = String(((w || {})[r.row_id] || {}).text || ''); if (plant === 'nolicence') t = t.replace(/^Picture: .*$/m, '');
      if (!/^Picture: https:\/\/upload\.wikimedia\.org\/\S+ \(.+; https:\/\/commons\.wikimedia\.org\/wiki\/File:\S+\)$/m.test(t)) out.push(k + ' ' + r.row_id + ': wears a picture with no licence line'); }); });
  return out;
}
module.exports = { fail: 'a chapter or a lazy group\'s record in the first load, a tap-work limit raised, or a picture without its licence',
  pass: 'the first load holds one stand-in a group, the tap-work limits are as cut, every picture has its licence',
  run: (read, tracked, b) => faults(read, tracked, b && b.p),
  breaks: [{ what: 'a raised tap-work budget', p: 'raised' }, { what: 'a chapter body in the first load', p: 'body' }, { what: 'a picture without a licence', p: 'nolicence' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const o = faults(read, []); o.forEach(x => console.error('lazy-texts: ' + x));
  const missed = module.exports.breaks.filter(b => faults(read, [], b.p).length <= o.length).map(b => b.what);
  missed.forEach(m => console.error('lazy-texts: planted break not caught: ' + m));
  console.log('lazy-texts: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
