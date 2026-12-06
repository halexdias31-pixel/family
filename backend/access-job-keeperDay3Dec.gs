/* HIS DAY PARTS ARE THE OWNER SETTING'S (owner, 3 Dec: three equal parts from 05:00, replacing 06:00, 12:00, 18:00): his todo cell's `cycle`
   becomes the id 'owner', a pointer to SHARED_SETTINGS.ownerDay.bounds (derived by tools/owner-day.js), so no bound is stored twice.
   A migrate_ job (access-migrate.gs): backup, read back, write, read back. */
function proofOwnerDay_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && Array.isArray(g.lists) && g.cycle !== 'owner' && g.cycle !== 'keeper' /* its old id, rewritten by owner-words-6dec */ ? 'the owner\'s day parts are not the owner setting\'s' : ''; }
const ownerDayJob_ = () => Object.assign(ownerTodoJob_(got => (Array.isArray(got.lists) && got.cycle !== 'owner' && got.cycle !== 'keeper' ? Object.assign(got, { cycle: 'owner' }) : null)),
  { said: () => 'his day parts now the owner setting\'s' }); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
