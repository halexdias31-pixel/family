/* @family. — tools/checks/adult-money.js NO PRICE TO ONE NOT KNOWN TO BE AN ADULT (owner, 4 Dec; facts `persons`: a child is under the age
   the law where they are sets; `keeper`: no child is in the set of money). Whose age is unknown is kept out of money's set until known to be an
   adult: a date of birth at or over that age, or answering for the site, teaching, looking after a child (a carer: the adults the law names), or paying in an agreement (provenAdultPure_). One who
   signed up as learning is kept a child by the fact `said_child` (register) until a date of birth says otherwise (relOfRow_). Run in the
   backend as it runs (tools/lib/backend-vm.js), every person shape below: none without proven adulthood is ever sent a price
   (moneyBarred_ → kidPricesOff_, itemHidden_, agreementSet_). Each break is planted and must be caught. because: keeper+persons */
'use strict';
let B;
const { PEOPLE } = require('../fixtures/made-up.js');
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], proven = plant && plant.proven || B.$('provenAdultPure_');
  if (proven({}) || proven({ child: true, adultAge: true }) || !proven({ adultAge: true }) || !proven({ payer: true }) || !proven({ teaches: true }) || !proven({ cares: true }))
    out.push('provenAdultPure_: an unknown age or a child counts as an adult, or a known adult does not');
  const rel = plant && plant.rel != null ? plant.rel : text('backend/access-job-relations3Dec.gs');
  if (!/age !== null \? age < adultAge_\(row\.country\) : norm\(row && row\.said_child\) === 'yes'/.test(rel)) out.push('relOfRow_: said_child does not make one a child while no birth date is given');
  if (!/moneyUnproven_\(\)/.test(rel)) out.push('relations-same-3dec: the proof does not refuse one in a set of money not known to be an adult');
  const ppl = plant && plant.people != null ? plant.people : text('backend/people.gs');
  if (!/if \(!netViewerNoMoney_\(\) \|\| !obj/.test(ppl)) out.push('kidPricesOff_: a reply to one not known to be an adult keeps its prices');
  if (!/function netViewerNoMoney_\(\) \{ return !NET_VIEWER_ \|\|/.test(ppl)) out.push('netViewerNoMoney_: a reply to one signed out keeps its prices');
  if (!/if \(!row\) return \{[^}]*noMoney: true/.test(plant && plant.items != null ? plant.items : text('backend/items.gs'))) out.push('itemViewer_: an item\'s prices reach one signed out');
  if (!/seeHides_\(\(spec\.see \|\| \{\}\)\.hide, itemSees_\(v\)\.admin, itemSees_\(v\)\.noMoney\)/.test(plant && plant.items != null ? plant.items : text('backend/items.gs'))) out.push('itemHidden_: an item\'s prices reach one not known to be an adult');
  if (!/moneyBarred_\(p\)/.test((plant && plant.booking != null ? plant.booking : text('backend/booking.gs')).split('const agreementSet_ =')[1] || '')) out.push('agreementSet_: one not known to be an adult is put in the set of money');
  if (plant && plant.proven) return out;
  /* each person shape, run: barred exactly when not known to be an adult. */
  const got = B.$(`(() => { const ps = ${JSON.stringify(PEOPLE)}, bad = [];
    allLessons_ = () => read().rows.map(r => JSON.parse(r.lessons).lessons.map(ls => ({ ls }))).flat(); findPerson = (e, id) => (ps.find(p => p[1].person_id === id) || [])[1] || null; acceptedParents = () => []; acceptedChildren = id => id === 'P9' ? [{ person_id: 'P4' }] : [];
    read = () => ({ rows: [{ person_id: 'PAY', lessons: JSON.stringify({ lessons: ps.filter(p => p[2]).map(p => ({ payerId: p[1].person_id })) }) }] });
    ps.forEach(p => { if (moneyBarred_(p[1]) === p[3]) bad.push(p[0] + (p[3] ? ': kept from money' : ': may be sent a price')); });
    return bad; })()`);
  return out.concat(got.map(x => 'moneyBarred_: ' + x));
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'unknown age counts as adult', proven: f => !f.child },
    { what: 'a carer is not known to be an adult', proven: f => !!f && !f.child && (f.adultAge === true || !!f.keeper || !!f.teaches || !!f.payer) },
    { what: 'said_child ignored', rel: 'moneyUnproven_()' },
    { what: 'proof ignores money', rel: "age !== null ? age < adultAge_(row.country) : norm(row && row.said_child) === 'yes'" },
    { what: 'replies stripped only for children', people: 'if (!netViewerIsChild_() || !obj' },
    { what: 'replies to a signed-out viewer keep prices', people: 'function netViewerNoMoney_() { return !!(NET_VIEWER_ && (NET_VIEWER_.child || NET_VIEWER_.noMoney)); } if (!netViewerNoMoney_() || !obj' },
    { what: 'items to a signed-out viewer keep prices', items: "if (!row) return { row: null, child: false }; seeHides_((spec.see || {}).hide, v.admin, v.child || v.noMoney)" },
    { what: 'items stripped only for children', items: 'seeHides_((spec.see || {}).hide, v.admin, v.child)' },
    { what: 'agreement set lets unproven in', booking: 'const agreementSet_ = isChild_(p)' }],
  fail: 'keep everyone not known to be an adult out of money\'s set',
  pass: 'no person without proven adulthood is sent a price'
};
