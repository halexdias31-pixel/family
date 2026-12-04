/* MONEY IS A PART OF AN AGREEMENT (owner, 3 Dec; facts `site` and `keeper`): every lesson whose money is still written on the lesson itself
   (the old form) has it moved into its `agreement` { set, ...money }, its set the payer and the tutor, never a child (booking.gs
   agreementSet_). Each changed lessons cell is kept whole in a backup tab first and read back; the new cell read back; already moved is
   "nothing to do". The old form still reads (lessonFlatPure_). because: site.holds+keeper */
/* each people row whose lessons cell holds a lesson with money on itself, not on its agreement. */
function moneyAgreementTodo_(rows) {
  return (rows || read(TAB.people).rows).filter(r => lessonsOfRow_(r).some(ls => !ls.agreement && agreementMoney_().some(k => ls[k] !== undefined)));
}
function proofMoneyAgreement_() { const n = moneyAgreementTodo_().length; return n ? n + ' lessons cell(s) still hold money on a lesson, not its agreement' : ''; }
/* a migrate_ job: each lessons cell with money on a lesson, its money moved onto the agreement. because: should.oneway */
const moneyAgreementJob_ = () => ({ tab: TAB.people, from: t => moneyAgreementTodo_(t.rows), said: l => l.length + ' lessons cell(s) with their money on their agreements',
  to: r => { const cell = JSON.parse(S(r.lessons));
    cell.lessons = cell.lessons.map(ls => {
      if (ls.agreement || !agreementMoney_().some(k => ls[k] !== undefined)) return ls;
      const o = Object.assign({}, ls), a = { set: agreementSet_(ls) };
      agreementMoney_().forEach(k => { if (ls[k] !== undefined) { a[k] = ls[k]; delete o[k]; } });
      o.agreement = a; return o; });
    return { lessons: JSON.stringify(cell) }; } });
