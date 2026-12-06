/* THE OWNER'S ONE DIVINE LITURGY, 6 DEC (owner-liturgy-6dec): one migrate_ job on his todo cell alone, backup first. His Docket had "Divine
   Liturgy" twice (his own weekly item, and wk4-liturgy, every 21 parts, from week-schedule-4dec); he said delete one, keep the other. The one
   kept is the one that truly comes back once a week in his day of parts (every_ is 7 days of parts, 21 at cycleHours 8): his own item when it
   is weekly, else wk4-liturgy; every other "Divine Liturgy" goes. Titles matched on their first line, trimmed, case and spaces aside; one left
   is "nothing to do"; none weekly stops with nothing changed. Proven on a book() by tools/checks/owner-liturgy.js. because: owner+should.once */
const OWNER_LITURGY_ = { title: 'Divine Liturgy', wk4: 'wk4-liturgy' };
const ownerLiturgyAll_ = got => ownerTaxDocsAll_(got).filter(a => a.x && ownerCarHead_(a.x.title) === ownerCarHead_(OWNER_LITURGY_.title));
/* weekly: comes back every 7 days of the cell's parts (tickCycleSet_ reads its cycle; every_ reads every, repeat, again and rrule). */
const ownerLiturgyWeekly_ = (got, x) => { tickCycleSet_(got); return every_(x) === 7 * TICK_CYCLE.length; };
/* pure: the cell changed, or null when already so. */
function ownerLiturgyPure_(got) {
  if (!ownerTaxDocsAll_(got).length) throw new Error('the owner\'s todo has no list - nothing changed');
  const lit = ownerLiturgyAll_(got);
  if (lit.length < 2) return null;
  const wk = a => ownerLiturgyWeekly_(got, a.x);
  const keep = lit.find(a => wk(a) && S(a.x.id) !== OWNER_LITURGY_.wk4) || lit.find(wk);
  if (!keep) throw new Error('no "Divine Liturgy" on the owner\'s Docket repeats weekly - nothing changed');
  lit.filter(a => a !== keep).forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1));
  return got;
}
const ownerLiturgyDone_ = got => ownerTaxDocsAll_(got).length > 0 && ownerLiturgyAll_(got).length === 1;
function proofOwnerLiturgy_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerLiturgyDone_(g) ? '' : 'the owner\'s Docket does not hold exactly one "Divine Liturgy"'; }
const ownerLiturgyJob_ = () => Object.assign(ownerTodoJob_(got => ownerLiturgyPure_(got)), { said: l => l.length + ' todo cell changed (one "Divine Liturgy" kept, the weekly one; the duplicate deleted)' });
