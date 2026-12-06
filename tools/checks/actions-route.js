/* @family. — tools/checks/actions-route.js EVERY ACTION REACHES ITS HANDLER, AND EVERY HANDLER HAS ITS ACTION (6 Dec: the Paid tick and the intro
   video had handlers and no door). (1) Each action the site sends (kinds.json `"action": "<name>"`, js/ `action: '<name>'`) is a posts.actions
   entry with a handler. (2) Each `"handler": "<fn>"` in kinds.json is a function backend/*.gs declares. (3) Each door handler,
   `function post<Name>_(body, action, began)`, is named by kinds.json or called by another backend function. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  const read = f => files ? (files[f] || '') : fs.readFileSync(path.join(ROOT, f), 'utf8');
  const kj = read('data/settings/kinds.json');
  const gsList = files ? Object.keys(files).filter(f => f.endsWith('.gs')) : fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).map(f => 'backend/' + f);
  const jsList = files ? Object.keys(files).filter(f => /^js\/.*\.js$/.test(f)) : fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'kinds.js').map(f => 'js/' + f);
  const gs = gsList.map(read).join('\n');
  let routes = [];
  try { routes = JSON.parse(kj).posts.actions.filter(a => a && a.handler); } catch (e) { return ['kinds.json does not parse']; }
  const door = new Set(routes.map(a => a.name));
  const sent = new Set((kj.match(/"action":\s*"[A-Za-z]\w*"/g) || []).map(m => m.replace(/.*"(\w+)"$/, '$1')));
  jsList.forEach(f => (read(f).match(/\baction:\s*'[A-Za-z]\w*'/g) || []).forEach(m => sent.add(m.replace(/.*'(\w+)'$/, '$1'))));
  sent.forEach(a => { if (!door.has(a)) bad.push('the action ' + a + ' is sent but posts.actions has no handler for it'); });
  (kj.match(/"handler":\s*"[\w$]+"/g) || []).map(m => m.replace(/.*"([\w$]+)"$/, '$1'))
    .forEach(h => { if (!new RegExp('^function ' + h.replace(/\$/g, '\\$') + '\\(', 'm').test(gs)) bad.push('kinds.json names the handler ' + h + ' but no backend file declares it'); });
  (gs.match(/^function post[A-Z]\w*_\(body, action, began\)/gm) || []).map(m => m.replace(/^function (\w+)\(.*/, '$1')).forEach(h => {
    if (kj.indexOf('"' + h + '"') >= 0) return;
    const calls = (gs.match(new RegExp('(?<![\\w$])' + h + '(?![\\w$])', 'g')) || []).length;
    if (calls < 2) bad.push('the handler ' + h + ' has no action: add it to kinds.json posts.actions');
  });
  return bad;
}
const KJ = a => JSON.stringify({ posts: { actions: a }, x: [{ action: 'paid' }] });
module.exports = { run, breaks: [
  { what: 'an action with no door', files: { 'data/settings/kinds.json': KJ([]), 'backend/a.gs': '' } },
  { what: 'a handler no file declares', files: { 'data/settings/kinds.json': KJ([{ name: 'paid', handler: 'postGone_' }]), 'backend/a.gs': '' } },
  { what: 'a handler with no action', files: { 'data/settings/kinds.json': JSON.stringify({ posts: { actions: [] } }), 'backend/a.gs': 'function postLost_(body, action, began) {\n}\n' } }],
  fail: 'route every action to a handler, and every handler from an action', pass: 'every action reaches its handler' };
