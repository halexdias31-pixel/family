/* CHESS KEYED AS EVERY TASK, 13 DEC (chess-key-13dec; docs/schema-plan.md step 5): the chess task kept the key it had as a kind of its own
   (`chess:chess`, kinds.json tasks `key`), a detail the schema does not have. Every task's records are keyed by its kind and id
   (js/learn.js learnKeyOf_: `task:chess`), so each tick or note under the old key is moved to that one, nothing else in the row changed and
   nothing lost; then the task's `key` goes. Backup first; a re-run is "nothing to do". Proven on a book() by tools/checks/chess-key.js.
   because: should.once+should.safe */
const CHESS_KEY_OLD_ = 'chess:chess', CHESS_KEY_NEW_ = 'task:chess';
/* pure: the record's new key, or null when it is not under the old one (the old key alone, or followed by its occurrence: @, #, /). */
function chessKeyPure_(k) { const s = S(k); if (s.indexOf(CHESS_KEY_OLD_) !== 0) return null; const rest = s.slice(CHESS_KEY_OLD_.length);
  return rest === '' || /^[@#/]/.test(rest) ? CHESS_KEY_NEW_ + rest : null; }
/* each record known by its own press id, as docket-ids-7dec did. */
const chessKeyRead_ = () => { const t = readKind_('submission'); (t.rows || []).forEach(r => { if (S(r.event_id)) Object.defineProperty(r, 'id', { value: S(r.event_id), enumerable: false, configurable: true }); }); return t; };
const chessKeyRows_ = t => (t.rows || []).filter(r => chessKeyPure_(r.key) !== null);
function chessKeyJob_() {
  return { parts: [{ tab: TAB.submissions, read: chessKeyRead_, from: chessKeyRows_, to: r => ({ key: chessKeyPure_(r.key) }) }],
    said: l => l.length + ' chess record(s) moved from ' + CHESS_KEY_OLD_ + ' to ' + CHESS_KEY_NEW_ + ' (each old key kept in the backup first)' };
}
function proofChessKey_() { clearCache(); const n = chessKeyRows_(chessKeyRead_()).length; return n ? n + ' record(s) still keyed ' + CHESS_KEY_OLD_ : ''; }
