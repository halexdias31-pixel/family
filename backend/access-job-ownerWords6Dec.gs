/* THE OWNER'S WORD (owner, 6 Dec: "keeper" becomes "owner" everywhere; the admin rank stays its own): the one stored value that said it, his
   todo cell's `cycle` id 'keeper' (the pointer to SHARED_SETTINGS.ownerDay.bounds), is written 'owner'. Nothing else in the Ledger held the
   word: role cells are unread since relations-same-3dec, and notices keep the words they were sent in. A migrate_ job (access-migrate.gs):
   backup, read back, write, read back; js/shared-time.js reads the old id until this is proven. tools/checks/owner-words.js proves it on book(). */
function proofOwnerWords_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && g.cycle === 'keeper' ? 'the owner\'s day parts still point at the old word' : ''; }
const ownerWordsJob_ = () => Object.assign(ownerTodoJob_(got => (got.cycle === 'keeper' ? Object.assign(got, { cycle: 'owner' }) : null)),
  { said: () => 'his day parts now point at the owner setting by its new word' }); // because: persons (the owner reads what the job did)
