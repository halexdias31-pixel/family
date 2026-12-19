/* NOTES IN THE STORE (owner, 15 Dec: "yeah, sure to number 3"): every row of the old claude_notes tab copied into the store as a claude_note
   (its columns its details, its note_id its id), read back and proven; schema.json ledger.moved lists claude_note, so every read and write of
   the notes is the store's from then on. The tab itself is kept (never deleted: the owner's data); a re-run finds every id already held. because: should.once+site.holds */
const CLAUDE_NOTES_TAB_ = 'claude_notes';
const claudeNotesCell_ = v => (v instanceof Date ? v.toISOString() : S(v).trim());
function claudeNotesHeld_() { clearCache(); return new Set(readKind_('claude_note').rows.map(r => S(r.note_id))); }
/* the old tab's rows with an id not yet in the store. */
function claudeNotesLeft_(t) { const held = claudeNotesHeld_(); return (t.rows || []).filter(r => S(r.note_id) && !held.has(S(r.note_id))); }
function claudeNotesMake_(t, r) {
  const d = {};
  (t.headers || []).forEach(h => { const v = claudeNotesCell_(r[h]); if (h && v) d[h] = v; });
  addRow(readKind_('claude_note'), d);
  return '';
}
function proofClaudeNotes_() { const n = claudeNotesLeft_(inboxTabsRead_(CLAUDE_NOTES_TAB_)).length; return n ? n + ' claude_notes row(s) not in the store' : ''; }
const claudeNotesJob_ = () => ({ parts: [{ tab: CLAUDE_NOTES_TAB_, read: () => inboxTabsRead_(CLAUDE_NOTES_TAB_), from: claudeNotesLeft_, make: r => claudeNotesMake_(inboxTabsRead_(CLAUDE_NOTES_TAB_), r) }],
  said: list => list.length + ' note(s) copied into the store (the tab kept)' });
