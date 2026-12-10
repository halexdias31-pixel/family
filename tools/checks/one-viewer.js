/* @family. — tools/checks/one-viewer.js ONE PERMISSION RULE FOR WHO SEES WHAT (Mark 2, 38; owner, 9 Dec: no roles, every account the
   same): the site's viewer (js/access.js viewerPart_) is the owner, else a member (anyone signed in), else nobody (a guest), never a
   relation; every reply goes out through the one net (people.gs viewerNet_) at each door, and nothing else strips a reply by hand.
   Prices are hidden from nobody (owner, 9 Dec). Each break is planted and must be caught. because: should.private+owner */
'use strict';
const vm = require('vm');
let B;
/* [the user, the part they are]: a child, a carer and a teacher are each a member. */
const SHAPES = [[null, ''], [{ owner: true }, 'admin'], [{}, 'member'], [{ child: true }, 'member'], [{ teaches: true }, 'member'], [{ cares: true }, 'member']];
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], P = plant || {};
  const src = f => P[f] != null ? P[f] : text(f);
  const line = (/^const viewerPart_ = [^\n]*$/m.exec(src('js/access.js')) || [''])[0];
  if (!line) out.push('js/access.js: no viewerPart_, the site\'s one viewer');
  else {
    const c = vm.createContext({ may_: (w, u) => (w === 'owner' || w === 'admin' ? !!(u && u.owner) : !!u) });
    let of = null;
    try { vm.runInContext(line.replace(/^const /, 'var '), c); of = c.viewerPart_; } catch (e) { out.push('viewerPart_ does not run: ' + e.message); }
    if (of) SHAPES.forEach(([u, part]) => { const got = of(u); if (got !== part) out.push('viewerPart_(' + JSON.stringify(u) + ') is "' + got + '", not "' + part + '"'); });
    if (/teaches|child|cares|grownUp|staff/.test(line)) out.push('js/access.js: viewerPart_ asks a relation or a role');
  }
  /* the admin fields of a kind are withheld from all but the owner by the shared seeHides_; no price field is. */
  const hide = { prices: ['rate'], admin: ['note'] }, sh = B.$('seeHides_');
  if (sh(hide, false).indexOf('note') === -1) out.push('seeHides_: one not the owner is sent an admin field');
  if (sh(hide, false).indexOf('rate') !== -1) out.push('seeHides_: a price is hidden (owner, 9 Dec: prices are hidden from nobody)');
  /* each door goes through the one net, and nothing strips a reply by hand. */
  if (!/^\s*viewerNet_\(obj\);/m.test(src('backend/core.gs'))) out.push('jsonOut: a reply does not go through viewerNet_');
  const dg = src('backend/doget.gs');
  if ((dg.match(/^\s*viewerNet_\((payload|out)\);/mg) || []).length < 2) out.push('doget.gs: a kept or fresh body does not go through viewerNet_');
  ['backend/core.gs', 'backend/doget.gs', 'backend/items.gs'].forEach(f => {
    if (/\bkidNamesOff_\(/.test(src(f))) out.push(f + ': strips a reply by hand, not through viewerNet_');
  });
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'a teacher is a part again', 'js/access.js': "const viewerPart_ = (u = USER) => !u ? '' : u.owner ? 'admin' : u.teaches ? 'tutor' : 'member';" },
    { what: 'jsonOut skips the net', 'backend/core.gs': 'function jsonOut(obj) { return obj; }' },
    { what: 'a door strips by hand', 'backend/items.gs': 'kidNamesOff_(x);' }],
  fail: 'send every reply through the one net, by the one rule',
  pass: 'the owner, a member and a guest each see by one rule'
};
