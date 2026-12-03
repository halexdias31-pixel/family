/* MONEY IS A PART OF AN AGREEMENT (owner, 3 Dec; facts `site` and `keeper`): every lesson whose money is still written on the lesson itself
   (the old form) has it moved into its `agreement` { set, ...money }, its set the payer and the tutor, never a child (booking.gs
   agreementSet_). Each changed lessons cell is kept whole in a backup tab first and read back; the new cell read back; already moved is
   "nothing to do". The old form still reads (lessonFlatPure_). because: site.holds+keeper */
const MONEY_AGREEMENT_BACKUP = 'backup_money_agreement_3dec';
/* each people row whose lessons cell holds a lesson with money on itself, not on its agreement. */
function moneyAgreementTodo_(rows) {
  return (rows || read(TAB.people).rows).filter(r => lessonsOfRow_(r).some(ls => !ls.agreement && agreementMoney_().some(k => ls[k] !== undefined)));
}
function proofMoneyAgreement_() { const n = moneyAgreementTodo_().length; return n ? n + ' lessons cell(s) still hold money on a lesson, not its agreement' : ''; }
function moneyAgreement3DecRun_() {
  const t = read(TAB.people), todo = moneyAgreementTodo_(t.rows);
  if (!todo.length) return 'nothing to do'; /* the job's own report: nothing left to change. because: should.auto */
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(MONEY_AGREEMENT_BACKUP) || ss.insertSheet(MONEY_AGREEMENT_BACKUP);
  let n = 0;
  todo.forEach(r => {
    const was = S(r.lessons), cell = JSON.parse(was);
    cell.lessons = cell.lessons.map(ls => {
      if (ls.agreement || !agreementMoney_().some(k => ls[k] !== undefined)) return ls;
      const o = Object.assign({}, ls), a = { set: agreementSet_(ls) };
      agreementMoney_().forEach(k => { if (ls[k] !== undefined) { a[k] = ls[k]; delete o[k]; } });
      o.agreement = a; n++;
      return o;
    });
    const now = JSON.stringify(cell);
    bk.appendRow([new Date(), S(r.person_id), was]); /* the backup row: when, whose, the old cell. because: should.safe */
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    if (now.length > LESSONS_CELL_MAX) throw new Error('a lessons cell would be over the size cap - nothing was saved');
    if (!setCell(t, r, 'lessons', now)) throw new Error('the people tab has no lessons column - nothing was saved');
  });
  clearCache();
  if (moneyAgreementTodo_().length) throw new Error('a lessons cell did not read back'); // because: persons (the keeper reads what the job did)
  return n + ' lesson(s) with their money on their agreement (the old cells in ' + MONEY_AGREEMENT_BACKUP + ')';
}
