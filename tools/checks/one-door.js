/* @family. — tools/checks/one-door.js ONE BACKEND DOOR (owner, 9 Dec): every write and read of an item goes through the `item` action (door
   <verb>, item <kind>), gated in one place (tasksWrite_: the kind:verb's tiers, a child never spends money; kinds.json `posts` `items`). A post
   action of its own is an old name kept as a thin alias (`item`: kind:verb, the same handler and tiers) or one of the few that stand before
   signing in, named here; this list may only shrink. A new feature is a kinds.json `items` row, never a new action. */
'use strict';
/* OUTSIDE THE DOOR: the door asks for a signed-in person, and these are asked before one is (signing in, a new account, a page's error
   report, the machine's and the papers' own keyed imports). */
const OUTSIDE = new Set(['item', 'task', 'verifyLogin', 'signUp' /* anyone signs up (owner, 22 Dec) */, 'signOut' /* ends the session its own token names (30 Dec) */, 'clientError', 'libImportMachine', 'papersDrive']);
function run(text, tracked, plant) {
  const kj = plant ? plant.files['data/settings/kinds.json'] : require('../lib/kinds-text.js').text(text), bad = [];
  let P; try { P = JSON.parse(kj).posts; } catch (e) { return ['kinds.json does not parse']; }
  const I = P.items || {};
  (P.actions || []).filter(a => a && !a.run && !a.client).forEach(a => {
    if (a.item) { if (!I[a.item] || !I[a.item].handler) bad.push(a.name + ': an alias of ' + a.item + ', which the door does not answer'); if (a.handler || a.roles !== undefined) bad.push(a.name + ': an alias keeps no handler or tiers of its own'); return; }
    if (!OUTSIDE.has(a.name)) bad.push(a.name + ': a post action that bypasses the one door: make it a kinds.json posts.items kind:verb (an old name: `item`)');
  });
  Object.keys(I).forEach(kv => { if (!/^\w+:\w+$/.test(kv)) bad.push('posts.items ' + kv + ': not kind:verb'); });
  return bad;
}
const KJ = (actions, items) => JSON.stringify({ posts: { actions, items: items || {} } });
module.exports = { run, breaks: [
  { what: 'a new post action beside the door', files: { 'data/settings/kinds.json': KJ([{ name: 'payNow', handler: 'postPayNow_', roles: 'signedIn' }]) } },
  { what: 'an alias of a door nobody answers', files: { 'data/settings/kinds.json': KJ([{ name: 'payNow', item: 'pay:save' }]) } },
  { what: 'an alias with a handler of its own', files: { 'data/settings/kinds.json': KJ([{ name: 'payNow', item: 'pay:save', handler: 'postPayNow_' }], { 'pay:save': { roles: 'signedIn', handler: 'postPayNow_' } }) } }],
  fail: 'send every post action through the one item door', pass: 'every post action is the one door, an alias of it, or signs in' };
