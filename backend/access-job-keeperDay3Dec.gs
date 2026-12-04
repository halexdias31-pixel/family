/* HIS DAY PARTS ARE THE KEEPER SETTING'S (owner, 3 Dec: three equal parts from 05:00, replacing 06:00, 12:00, 18:00): his todo cell's `cycle`
   becomes the id 'keeper', a pointer to SHARED_SETTINGS.keeperDay.bounds (derived by tools/keeper-day.js), so no bound is stored twice.
   A migrate_ job (access-migrate.gs): backup, read back, write, read back. */
function proofKeeperDay_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && Array.isArray(g.lists) && g.cycle !== 'keeper' ? 'the owner\'s day parts are not the keeper setting\'s' : ''; }
const keeperDayJob_ = () => Object.assign(ownerTodoJob_(got => (Array.isArray(got.lists) && got.cycle !== 'keeper' ? Object.assign(got, { cycle: 'keeper' }) : null)),
  { said: () => 'his day parts now the keeper setting\'s' }); // because: persons (the keeper reads what the job did; sheet rows count from the header, 1)
