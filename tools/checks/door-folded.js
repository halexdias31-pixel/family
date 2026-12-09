/* @family. — tools/checks/door-folded.js AN OLD NAME STILL REACHES THE ONE DOOR (9 Dec): a page from before, or a save waiting in its outbox,
   sent under an old action name (kinds.json posts.items `was`) is read by the backend as its kind:verb (dopost.gs postRun_, doorFolded_ from
   tools/permissions.js) before the gate, so it goes through the same gate and is not lost. Planted: the translation gone, or a `was` lost. */
'use strict';
const vm = require('vm');
function run(text, tracked, plant) {
  const read = f => (plant && plant.files[f] != null ? plant.files[f] : text(f)), bad = [];
  const I = JSON.parse(read('data/settings/kinds.json')).posts.items, F = {};
  Object.keys(I).forEach(kv => { if (I[kv].was) F[I[kv].was] = kv; });
  ['submitAnswer', 'changePin', 'docketImport', 'lessons'].forEach(n => { if (!F[n]) bad.push('kinds.json: no item says it `was` ' + n); });
  const gen = (read('backend/dopost-gen-actions.gs').match(/function doorFolded_\(\) \{[\s\S]*?\n\}/) || [''])[0];
  const m = read('backend/dopost.gs').match(/function postRun_\(body, action, began\) \{\n([\s\S]*?)\n  const denied = accessDenied\(action, body\);/);
  if (!m || !/doorFolded_/.test(m[1])) { bad.push('backend/dopost.gs: postRun_ does not read an old name as its door before the gate'); return bad; }
  const box = { S: String, Object };
  vm.runInNewContext((plant ? 'function doorFolded_() { return ' + JSON.stringify(F) + '; }' : gen) + '\nfunction t(body, action) {\n' + m[1] + '\nreturn [body, action]; }\nthis.t = t;', box);
  Object.keys(F).forEach(n => { const [b, a] = box.t({ action: n, x: 1 }, n); if (a !== 'item' || b.item + ':' + b.door !== F[n] || b.x !== 1) bad.push('the backend answers ' + n + ' as ' + a); });
  if (box.t({ action: 'item' }, 'item')[1] !== 'item') bad.push('the door itself is rewritten');
  return bad;
}
module.exports = { run, breaks: [
  { what: 'the backend refuses an old name', files: { 'backend/dopost.gs': 'function postRun_(body, action, began) {\n  /* nothing */\n  const denied = accessDenied(action, body);' } },
  { what: 'an old name lost from kinds.json', files: { 'data/settings/kinds.json': JSON.stringify({ posts: { items: { 'pin:save': { was: 'changePin' } } } }) } }],
  fail: 'read an old action name as its door before the gate', pass: 'a save under an old name reaches the one door' };
