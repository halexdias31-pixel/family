/* THE OWNER'S WORD (owner, 6 Dec: "keeper" becomes "owner" everywhere; the admin rank stays its own). Two stored values said it: role cells
   holding the old fact word "keeper" (people.gs reads it as the admin role meanwhile, ROLE_FACT_WAS_), and the owner's todo cell's `cycle` id
   'keeper' (js/shared-time.js reads it meanwhile). One migrate_ job (access-migrate.gs) rewrites both on the people rows: backup, read back,
   write, read back; every other word of a role cell kept as written. tools/checks/owner-words.js proves it on a book() of the live shape. */
const roleCellHasKeeper_ = r => S(r && r.role).split(/[,\n]/).some(x => norm(x) === 'keeper');
const todoOf_ = r => { try { return JSON.parse(S(r && r.todo)); } catch (e) { return null; } };
const cycleKeeper_ = r => { const g = todoOf_(r); return !!(g && typeof g === 'object' && g.cycle === 'keeper'); };
const ownerWordsRows_ = rows => rows.filter(r => roleCellHasKeeper_(r) || cycleKeeper_(r));
function proofOwnerWords_() { const n = ownerWordsRows_(readKind_('person').rows).length; return n ? n + ' row(s) still say the old word' : ''; }
const ownerWordsJob_ = () => ({ tab: TAB.people, from: t => ownerWordsRows_(t.rows),
  to: row => { const o = {};
    if (roleCellHasKeeper_(row)) o.role = S(row.role).replace(/(^|[,\n]\s*)keeper(?=\s*(?:[,\n]|$))/gi, (m, a) => a + 'owner');
    if (cycleKeeper_(row)) o.todo = JSON.stringify(Object.assign(todoOf_(row), { cycle: 'owner' }));
    return o; },
  said: l => l.length + ' row(s) now say the owner\'s word' }); // because: persons (the owner reads what the job did)
