/* @family. — tools/checks/import-cost.js A PAPERS PACK COSTS ITS OWN ROWS, NOT THE LEDGER'S (29 Dec: the papers run's packs, 50-90 rows each,
   took 100-360 s at the machine door: every questions book indexed whole, each held row read with a call of its own, each row's pictures
   looked up alone, and every minted card in every book read for a mirror the pack never makes; 14 packs a run, 151 waiting). The one applier
   (backend/library-drive.gs libPackApply_) run in the vm on a pack of held rows that says nothing of the public file: it looks for its own
   ids only, reads its held rows in one call a run of neighbours, stores every row's pictures in one go, and reads neither the public file
   nor the minted cards. Planted: the whole Ledger indexed; a call a row; a picture call a row; the mirror's reads asked. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), VM = require(path.join(ROOT, 'tools/lib/backend-vm.js'));
const N = 60, CHANGED = 40; /* (a pack's rows, as the papers run sends them, most of them new words; LIB_ROWS_PER_LOCK at a time under the lock) */
function faults(read, plant) {
  let src = read('backend/library-drive.gs');
  if (plant === 'whole') src = src.replace("libWhere_(def, '', null, true, own ? ids : undefined)", "libWhere_(def, '', null, true)");
  if (plant === 'back') src = src.replace('const have = libRowIn_(cellsBack.get(w));', 'const have = libRowIn_(w.sh.getRange(w.row, 1, 1, 3 + LIB_PARTS).getValues()[0]);');
  if (plant === 'each') src = src.replace('if (!th) prevCells = cellsOf[one.id];', 'if (!th) prevCells = where.sheets[row.key].getRange(row.row, 1, 1, 3 + LIB_PARTS).getValues()[0];');
  if (plant === 'figs') src = src.replace('const json = jsons[i];', 'const json = figsOut_(JSON.stringify(next));');
  if (plant === 'write') src = src.replace('libRunsOf_(writes.slice(i, i + LIB_ROWS_PER_LOCK).filter(w => !w.th))', 'writes.slice(i, i + LIB_ROWS_PER_LOCK).filter(w => !w.th).map(w => [w])');
  if (plant === 'twice' || plant === 'whole') src = src.replace('function libWhereKept_(def, ids) {', 'function libWhereKept_(def, ids) { return null;');
  if (plant === 'mirror') src = src.replace("if (!(parsed.declared[key] > 0)) return; /*", "if (false) return; /*");
  const B = VM.load({ at: true, src: { 'library-drive.gs': src }, google: { Utilities: { computeDigest: () => [1, 2], base64Encode: x => String(x.length), DigestAlgorithm: {}, Charset: {} } } });
  let r;
  try { r = JSON.parse(B.$(`(() => {
    const n = ${N}, W = 3 + LIB_PARTS, v = [['id']], c = { whole: 0, where: 0, reads: 0, writes: 0, figs: 0, pub: 0, minted: 0 };
    for (let i = 0; i < n; i++) { const json = JSON.stringify({ html: '<p>q' + i + '</p>' }); v.push(libRowOut_({ id: 'Q-X-' + i, json: json, sum: libSum_(json) })); }
    const sh = { getRange: (row, col, nr, nc) => ({ getValues: () => { c.reads++; return v.slice(row - 1, row - 1 + nr).map(x => x.concat(new Array(W).fill('')).slice(0, nc)); },
      setValues: rows => { c.writes++; rows.forEach((x, k) => { v[row - 1 + k] = x; }); } }), getLastRow: () => v.length, getMaxRows: () => v.length + 100 };
    libWhere_ = (def, gen, cache, fresh, ids) => { c.where++; if (!ids) c.whole++; const at = {}; v.forEach((x, i) => { const id = i && libCellIn_(x[0]); if (id && (!ids || ids.indexOf(id) >= 0)) at[id] = { key: 'h', row: i + 1, own: true }; }); return { at: at, sheets: { h: sh }, shelves: [{ key: 'h', sh: sh }] }; };
    libShelfFor_ = () => ({ key: 'h', sh: sh });
    figsOutMany_ = list => { c.figs++; return list.map(String); };
    libPublicIds_ = () => { c.pub++; return {}; }; libMachineCards_ = () => { c.minted++; return []; }; libEachRow_ = () => { c.minted++; };
    libSelfTest_ = () => null; SpreadsheetApp = { flush: () => {} };
    const plan = []; for (let i = 0; i < n; i++) plan.push({ id: 'Q-X-' + i, set: { html: i < ${CHANGED} ? '<p>new</p>' : '<p>q' + i + '</p>' } });
    libMachineHeld_(plan.map(o => ({ id: o.id }))); /* (the door's never-worse lookup first, as postLibImportMachine_ asks it) */
    const out = libPackApply_({ plan: { questions: plan }, cards: {}, declared: {}, n: n }, {}, f => f());
    return JSON.stringify(Object.assign(c, { perLock: LIB_ROWS_PER_LOCK, counts: out.counts, error: out.error || '' })); })()`)); } catch (e) { return ['the applier would not run in the vm: ' + e.message]; }
  const out = [], q = (r.counts || {}).questions || {};
  if (r.error) out.push('the pack was refused: ' + r.error);
  if (q.same !== N - CHANGED || q.replaced !== CHANGED) out.push('the pack did not apply as it should (' + JSON.stringify(q) + ')');
  if (r.whole) out.push('a pack of ' + N + ' rows indexed every questions book whole');
  /* (one read of the held rows, one read back of the rows written; a write a lock's share of the rows) */
  if (r.writes > Math.ceil(CHANGED / r.perLock)) out.push(CHANGED + ' rows written in ' + r.writes + ' calls, not one a run of neighbours');
  if (r.where > 1) out.push('the pack\'s rows were looked up ' + r.where + ' times (the door, then the import), not once');
  if (r.reads > 3) out.push('a pack of ' + N + ' held rows took ' + r.reads + ' reads, not one a run of neighbours');
  if (r.figs > 1) out.push('its rows\' pictures were stored in ' + r.figs + ' calls, not one');
  if (r.pub || r.minted) out.push('a pack that says nothing of the public file read it (' + r.pub + ') or every minted card (' + r.minted + ') for a mirror it never makes');
  return out;
}
module.exports = { fail: 'a papers pack costs the whole Ledger', pass: 'a papers pack looks for its own rows only, in one read a run, writes and reads back in runs, its pictures in one go, no mirror read',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the whole Ledger indexed', p: 'whole' }, { what: 'a read a row', p: 'each' }, { what: 'a picture call a row', p: 'figs' }, { what: 'the mirror\'s reads asked', p: 'mirror' }, { what: 'the rows looked up twice', p: 'twice' }, { what: 'a write a row', p: 'write' }, { what: 'a read back a row', p: 'back' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read);
  f.forEach(x => console.error('import-cost: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  missed.forEach(w => console.error('import-cost: a planted break was not caught: ' + w));
  console.log('import-cost: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass + '; ' + module.exports.breaks.length + ' planted breaks caught')); process.exit(f.length || missed.length ? 1 : 0); }
