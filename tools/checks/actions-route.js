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
  const kj = require('../lib/kinds-text.js').text(read);
  const gsList = files ? Object.keys(files).filter(f => f.endsWith('.gs')) : fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs')).map(f => 'backend/' + f);
  const jsList = files ? Object.keys(files).filter(f => /^js\/.*\.js$/.test(f)) : fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'kinds.js').map(f => 'js/' + f);
  const gs = gsList.map(read).join('\n');
  let routes = [];
  /* AN OLD NAME FOLDED INTO THE ONE DOOR (kinds.json `item`) reaches its item's handler. */
  try { const P = JSON.parse(kj).posts, I = P.items || {}; routes = P.actions.filter(a => a && (a.handler || (a.item && I[a.item] && I[a.item].handler))); } catch (e) { return ['kinds.json does not parse']; }
  const door = new Set(routes.map(a => a.name));
  const sent = new Set((kj.match(/"(?:action|route)":\s*"[A-Za-z]\w*"/g) || []).map(m => m.replace(/.*"(\w+)"$/, '$1')));
  /* ONE LIST OF ACTIONS (owner, 6 Dec): a kind offers actions only as `actions` [{route, word, when?}], who may take one its route's roles;
     never the old `do` list, never a `who` beside it. */
  let K = {}; try { K = JSON.parse(kj).kinds || {}; } catch (e) { K = {}; }
  Object.keys(K).concat('*').forEach(k => { const x = k === '*' ? { actions: (() => { try { return (JSON.parse(kj).actions || {}).value || []; } catch (e) { return []; } })() } : K[k] || {}; if (x.do) bad.push('the kind ' + k + ' still lists `do`: its actions go in `actions`');
    [].concat(x.actions || []).forEach(a => { if (!a || !a.word || (!a.route && !a.tap)) bad.push('an action of ' + k + ' names no route (or tool) or word'); if (a && a.who) bad.push('an action of ' + k + ' says `who`: its route\'s roles decide'); }); });
  /* NO STRAY BUTTONS: a data-do in js/ is a way round the site (the path, choosing, signing in, the reply) or the kind's action row; the item
     buttons not yet moved into `actions` are named here, and this list may only shrink. */
  const WAYS = new Set(['filter', 'unfilter', 'choose' /* a lettered choice's tap: its letter typed into the answer (js/learn.js learnAnswerPart_), as a keypad's digit is */, 'home' /* the brand pill: the whole path cleared (shell.js) */, 'new-activity' /* Make: what the task just added is (js/sign.js NEW_MAKES_) */, 'sign-digit', 'sign-undigit', 'sign-pin-change', 'signout', 'undo', 'retry', 'reload', 'change', 'card-tool', 'task-print', 'task-sheet', 'task-eink', 'task-epson', 'task-push' /* the Share tool's own choices (task-print: print and post, js/learn.js printPills_; task-sheet: email a sheet, sheetPills_; task-eink: the e-ink screen, einkPills_) */]);
  /* a pill an action's `tap` names is the one row's (view.js ACT_TAP_); `link` opens an address (no post); `allow` is a carer's choice on the
     path about what a child may see, not an action on an item. */
  let EVERY = []; try { EVERY = (JSON.parse(kj).actions || {}).value || []; } catch (e) { EVERY = []; }
  const NOT_YET = new Set(['link', 'allow'].concat([].concat(EVERY, ...Object.values(K).map(x => (x && x.actions) || [])).map(a => a && a.tap).filter(Boolean)));
  jsList.forEach(f => (read(f).match(/\bdo:\s*'[a-z][\w-]*'/g) || []).map(m => m.replace(/.*'([\w-]+)'$/, '$1'))
    .forEach(d => { if (!WAYS.has(d) && !NOT_YET.has(d)) bad.push(f + ': a hand-placed button `' + d + '`: make it one of its kind\'s `actions`'); }));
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
  { what: 'an old do list', files: { 'data/settings/kinds.json': JSON.stringify({ posts: { actions: [] }, kinds: { k: { do: [] } } }) } },
  { what: 'a stray button', files: { 'data/settings/kinds.json': JSON.stringify({ posts: { actions: [] } }), 'js/x.js': "pill_('choice', { do: 'pay-now' })" } },
  { what: 'a handler with no action', files: { 'data/settings/kinds.json': JSON.stringify({ posts: { actions: [] } }), 'backend/a.gs': 'function postLost_(body, action, began) {\n}\n' } }],
  fail: 'route every action to a handler, and every handler from an action', pass: 'every action reaches its handler' };
