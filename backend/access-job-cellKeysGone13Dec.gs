/* THE READING PLANS' LAST KEYS GONE, 13 DEC (cell-keys-gone-13dec): reading stops cycling (owner, 11 Dec) and nothing reads them now, so the
   owner's todo cell loses its top-level keys named in CELL_KEYS_GONE_ (the reading plans and their tracks). One migrate_ job on his todo cell
   alone, backup first; written through the one cell path, so his docket header row (store-docket.gs) loses them too. Every list and task is
   left as it was; a re-run is "nothing to do". Proven on a book() by tools/checks/cell-keys-gone.js; tools/checks/no-select.js keeps any
   reader of them out. because: should.once+should.safe */
const CELL_KEYS_GONE_ = ['plans', 'tracks'];
/* pure: the cell without those keys, or null when it has none. */
function cellKeysGonePure_(got) {
  const has = CELL_KEYS_GONE_.filter(k => Object.prototype.hasOwnProperty.call(got, k));
  if (!has.length) return null;
  has.forEach(k => { delete got[k]; });
  return got;
}
function proofCellKeysGone_() { const g = ownerCell_();
  if (!g || typeof g !== 'object') return 'the owner\'s todo cell was not read';
  const left = CELL_KEYS_GONE_.filter(k => Object.prototype.hasOwnProperty.call(g, k));
  return left.length ? 'the owner\'s todo cell still holds ' + left.join(', ') : ''; }
const cellKeysGoneJob_ = () => Object.assign(ownerTodoJob_(got => cellKeysGonePure_(got)), { said: l => l.length + ' todo cell changed (' + CELL_KEYS_GONE_.join(', ') + ' removed)' });
