/* @family. — tools/checks/one-viewer.js ONE PERMISSION RULE FOR WHO SEES WHAT (Mark 2, 38): child, parent, tutor and keeper from their
   relations alone, by roles.js viewerOf_, which the site (js/access.js) and the backend (items.gs, people.gs) both ask; every reply goes out
   through the one net (people.gs viewerNet_) at each door, and nothing else strips a reply by hand. Run in the backend as it runs
   (tools/lib/backend-vm.js): each relation shape is the role it should be, and a child, or one not known to be an adult, is never sent a
   price. Each break is planted and must be caught. because: should.private+keeper */
'use strict';
let B;
const SHAPES = [
  [null, '', false, false],
  [{ keeper: true }, 'admin', true, false],
  [{ teaches: true }, 'tutor', false, false],
  [{ cares: true }, 'family', false, false],
  [{}, 'family', false, false],
  [{ noMoney: true }, 'family', false, true],
  [{ child: true }, 'child', false, true],
  [{ child: true, teaches: true }, 'tutor', false, true]];
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], P = plant || {}, of = P.viewerOf || B.$('viewerOf_');
  SHAPES.forEach(([rel, see, admin, noMoney]) => {
    const v = of(rel), at = JSON.stringify(rel);
    if (v.see !== see) out.push('viewerOf_(' + at + ') is "' + v.see + '", not "' + see + '"');
    if (v.admin !== admin) out.push('viewerOf_(' + at + ') admin is ' + v.admin);
    if (v.noMoney !== noMoney) out.push('viewerOf_(' + at + ')' + (noMoney ? ' may be sent a price' : ' is kept from prices'));
  });
  /* the price fields of a priced kind are withheld from a child by the shared seeHides_ the rule feeds. */
  const hide = { prices: ['rate'], admin: ['note'] }, sh = B.$('seeHides_'), vc = of({ child: true });
  if (sh(hide, vc.admin, vc.noMoney).indexOf('rate') === -1) out.push('seeHides_: a child is sent a price field');
  /* each door goes through the one net, and nothing strips a reply by hand. */
  const src = f => P[f] != null ? P[f] : text(f);
  if (!/^\s*viewerNet_\(obj\);/m.test(src('backend/core.gs'))) out.push('jsonOut: a reply does not go through viewerNet_');
  const dg = src('backend/doget.gs');
  if ((dg.match(/^\s*viewerNet_\((payload|out)\);/mg) || []).length < 2) out.push('doget.gs: a kept or fresh body does not go through viewerNet_');
  ['backend/core.gs', 'backend/doget.gs', 'backend/items.gs'].forEach(f => {
    if (/\bkid(Prices|Names)Off_\(/.test(src(f))) out.push(f + ': strips a reply by hand, not through viewerNet_');
  });
  if (!/viewerOf_\(/.test(src('backend/items.gs'))) out.push('items.gs: an item\'s viewer is not the one rule');
  if (!/viewerOf_\(/.test(src('backend/people.gs').split('function netViewerSet_')[1] || '')) out.push('netViewerSet_: the net\'s viewer is not the one rule');
  if (!/viewerOf_\(/.test(src('js/access.js'))) out.push('js/access.js: the site\'s viewer is not the one rule');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'a child counts as a parent', viewerOf: r => ({ see: r ? (r.keeper ? 'admin' : r.teaches ? 'tutor' : 'family') : '', admin: !!(r && r.keeper), noMoney: !!(r && (r.child || r.noMoney)) }) },
    { what: 'a child may be sent a price', viewerOf: r => ({ see: !r ? '' : r.keeper ? 'admin' : r.teaches ? 'tutor' : r.child ? 'child' : 'family', admin: !!(r && r.keeper), noMoney: !!(r && r.noMoney) }) },
    { what: 'jsonOut skips the net', 'backend/core.gs': 'function jsonOut(obj) { return obj; }' },
    { what: 'a door strips by hand', 'backend/items.gs': 'viewerOf_(x); kidPricesOff_(x);' }],
  fail: 'send every reply through the one net, by the one rule',
  pass: 'child, parent, tutor and keeper each see by one rule'
};
