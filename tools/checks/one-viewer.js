/* @family. — tools/checks/one-viewer.js ONE PERMISSION RULE FOR WHO SEES WHAT (Mark 2, 38): child, parent, tutor and owner from their
   relations alone, by roles.js viewerOf_, which the site (js/access.js) and the backend (people.gs) both ask; every reply goes out
   through the one net (people.gs viewerNet_) at each door, and nothing else strips a reply by hand. Run in the backend as it runs
   (tools/lib/backend-vm.js): each relation shape is the role it should be. Prices are hidden from nobody (owner, 9 Dec). Each break is planted and must be caught. because: should.private+owner */
'use strict';
let B;
const SHAPES = [
  [null, '', false],
  [{ owner: true }, 'admin', true],
  [{ teaches: true }, 'tutor', false],
  [{ cares: true }, 'family', false],
  [{}, 'family', false],
  [{ child: true }, 'child', false],
  [{ child: true, teaches: true }, 'tutor', false]];
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], P = plant || {}, of = P.viewerOf || B.$('viewerOf_');
  SHAPES.forEach(([rel, see, admin]) => {
    const v = of(rel), at = JSON.stringify(rel);
    if (v.see !== see) out.push('viewerOf_(' + at + ') is "' + v.see + '", not "' + see + '"');
    if (v.admin !== admin) out.push('viewerOf_(' + at + ') admin is ' + v.admin);
  });
  /* the admin fields of a kind are withheld from all but the admin by the shared seeHides_ the rule feeds; no price field is. */
  const hide = { prices: ['rate'], admin: ['note'] }, sh = B.$('seeHides_'), vc = of({ child: true });
  if (sh(hide, vc.admin).indexOf('note') === -1) out.push('seeHides_: one not the admin is sent an admin field');
  if (sh(hide, vc.admin).indexOf('rate') !== -1) out.push('seeHides_: a price is hidden (owner, 9 Dec: prices are hidden from nobody)');
  /* each door goes through the one net, and nothing strips a reply by hand. */
  const src = f => P[f] != null ? P[f] : text(f);
  if (!/^\s*viewerNet_\(obj\);/m.test(src('backend/core.gs'))) out.push('jsonOut: a reply does not go through viewerNet_');
  const dg = src('backend/doget.gs');
  if ((dg.match(/^\s*viewerNet_\((payload|out)\);/mg) || []).length < 2) out.push('doget.gs: a kept or fresh body does not go through viewerNet_');
  ['backend/core.gs', 'backend/doget.gs', 'backend/items.gs'].forEach(f => {
    if (/\bkidNamesOff_\(/.test(src(f))) out.push(f + ': strips a reply by hand, not through viewerNet_');
  });
  /* items.gs asks no role at all (owner, 9 Dec: every account the same; only an item's set decides), so it has no viewer to check. */
  if (!/viewerOf_\(/.test(src('backend/people.gs').split('function netViewerSet_')[1] || '')) out.push('netViewerSet_: the net\'s viewer is not the one rule');
  if (!/viewerOf_\(/.test(src('js/access.js'))) out.push('js/access.js: the site\'s viewer is not the one rule');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'a child counts as a parent', viewerOf: r => ({ see: r ? (r.owner ? 'admin' : r.teaches ? 'tutor' : 'family') : '', admin: !!(r && r.owner) }) },
    { what: 'jsonOut skips the net', 'backend/core.gs': 'function jsonOut(obj) { return obj; }' },
    { what: 'a door strips by hand', 'backend/items.gs': 'viewerOf_(x); kidNamesOff_(x);' }],
  fail: 'send every reply through the one net, by the one rule',
  pass: 'child, parent, tutor and owner each see by one rule'
};
