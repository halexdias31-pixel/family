/* ONE TASK KIND, TYPED FIELDS (owner, 3 Dec): the owner's todo cell written in the typed fields (js/shared-time.js dkTyped_): repeat, again and
   simple rrules become `every`; a date's time, until and from become `time`; options become `list`; a URL becomes `link`; note, course, before
   and what does not parse join the words, each named in the backup row and the answer. Flattened first (dkFlat_). Backup tab first, read back;
   the cell read back; nothing in the old form is "nothing to do". The old form stays readable for each person (dkEvery_, dkOption_ read it). because: site.holds+persons */
const DK_OLD_FIELDS = ['repeat', 'again', 'options', 'note', 'course', 'until', 'from', 'before', 'steps']; /* because: site.holds+persons (each person's thing, its words and time) */
const dkOldForm_ = g => !!(g && Array.isArray(g.lists) && g.lists.some(L => L && Array.isArray(L.items) && L.items.some(x => x && (DK_OLD_FIELDS.some(f => x[f] != null && x[f] !== '' && !(Array.isArray(x[f]) && !x[f].length)) || /^\d{4}-\d\d-\d\dT/.test(S(x.date)) || dkTypeBad_(x).length)))); /* because: site.holds+persons (each person's thing, its words and time) */
function proofDocketTyped_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return dkOldForm_(g) ? 'a task on the owner\'s Docket is still in the old form' : ''; } /* because: persons (the owner reads what the job did) */
const docketTypedJob_ = () => ownerTodoJob_(got => { if (!dkOldForm_(got)) return null;
  got.lists.forEach(L => { if (L && Array.isArray(L.items)) L.items = dkFlat_(L.items).map(x => (!x || typeof x !== 'object' ? x : dkTyped_(x).task)); }); return got; }); /* a migrate_ job; what stayed words is the old cell beside it in the backup. because: should.oneway */
