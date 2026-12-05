/* THE AMOUNTS OFF THE AGREEMENTS (owner, 5 Dec, Mark 2 step 6): an agreement keeps who agreed; its amounts are worked out by the one formula
   when read (post-booking.gs lessonMoneyOf_). Each agreement whose stored amounts are what the formula makes now has them taken off (the
   same numbers come back when read); one whose stored amounts differ is left as it is and named by the proof, for the keeper to decide
   (a family agreed that price). A migrate_ job: backup first; a re-run with nothing equal left is "nothing to do". because: should.once+keeper */
const AGREE_KEYS_ = () => agreementMoney_();
function agreementMoneyPlan_() {
  const lessons = {}; allLessons_().forEach(x => { lessons[S(x.ls.id)] = x.ls; });
  const same = [], differ = [];
  lessonRowsOf_(lessonImg_(), 'agreement').forEach(a => {
    const f = jsonOr_(a.fields, {}), held = AGREE_KEYS_().filter(k => f[k] !== undefined);
    if (!held.length) return;
    const ls = lessons[S(f.lessonId)]; if (!ls) return;
    const plain = Object.assign({}, ls, { agreement: { set: (ls.agreement || {}).set } }), now = lessonMoneyOf_(plain);
    (held.every(k => JSON.stringify(now[k]) === JSON.stringify(f[k])) ? same : differ).push({ a, f, now });
  });
  return { same, differ };
}
function proofAgreementMoney_() { clearCache(); const P = agreementMoneyPlan_();
  return P.same.length ? P.same.length + ' agreement(s) still hold amounts the formula makes' : ''; }
/* the agreements the formula prices differently, said for the keeper (events_log, by the job's own words). */
const agreementMoneyDiffer_ = () => agreementMoneyPlan_().differ.map(x => S(x.a.id) + ': stored ' + AGREE_KEYS_().filter(k => x.f[k] !== undefined).map(k => k + ' ' + JSON.stringify(x.f[k])).join(', ')
  + '; formula ' + AGREE_KEYS_().filter(k => x.now[k] !== undefined).map(k => k + ' ' + JSON.stringify(x.now[k])).join(', '));
const AGREE_PLAN_ = [];
const agreementMoneyJob_ = () => ({ tab: TAB.things, kinds: ['agreement'],
  from: () => { const P = agreementMoneyPlan_(); AGREE_PLAN_.splice(0, AGREE_PLAN_.length, ...P.same);
    /* the differing ones said once in events_log, for the keeper. */
    const props = PropertiesService.getScriptProperties();
    if (P.differ.length && !props.getProperty('AGREE_DIFFER_SAID')) { recordEvent_('job', 'migrate', 'differs', 'agreement-money-5dec', { said: agreementMoneyDiffer_().join(' | ').slice(0, NOTE_MAX) }); props.setProperty('AGREE_DIFFER_SAID', '1'); }
    return AGREE_PLAN_.map(x => x.a); },
  to: r => { const x = AGREE_PLAN_.find(y => y.a === r); if (!x) return {}; const f = Object.assign({}, x.f); AGREE_KEYS_().forEach(k => { delete f[k]; }); return { fields: JSON.stringify(f) }; },
  said: l => { const d = agreementMoneyDiffer_(); return l.length + ' agreement(s) now hold who agreed only' + (d.length ? '; left as agreed, the formula differs: ' + d.join(' | ') : ''); } });
