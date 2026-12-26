/* @family. — tools/one-action-roles.js THE NO-WIDENING CHECK (rule 1.75, owner 22 Nov: queue step 6). The old action names were folded into */
/* kind:verb items, the old names kept as aliases (kinds.json `posts` `item`). Frozen in tools/data/action-roles-before.json is who might call each */
/* name before; this reads who may now, from the generated backend tables themselves (PERMISSIONS, ITEM_PERMISSIONS, postActions_, RUNNABLE), */
/* and fails CI on a name now open to a tier it was not, a name no longer answered, or an item door wider than any old name it stands for. */
'use strict';
const { text, srcFiles, read } = require('../lib/gen.js');

function run() {
  const bad = [], before = read('tools/data/action-roles-before.json'), A = require('../lib/site-data.js').posts();
  const FOLDED = {}; Object.keys(A.items).forEach(kv => { if (A.items[kv].was) FOLDED[A.items[kv].was] = kv; });
  const gs = srcFiles('backend', /\.gs$/).map(f => text(f)).join('\n');
  const table = re => { const m = gs.match(re); if (!m) { bad.push('backend/: no ' + re); return {}; } return new Function('return ' + m[1])(); };
  const P = table(/const PERMISSIONS = (\{[\s\S]*?\n\});/), IP = table(/const ITEM_PERMISSIONS = (\{[\s\S]*?\n\});/);
  /* THE OWNER'S OWN DOORS (owner, 9 Dec: no roles): a door whose handler asks ownerOnly_ first is the owner's alone whatever its tier says;
     an taskSave_ cell kind kept in the site's settings (`in: config`) or saved onto a named person (`whose: who`) changes only rows whose
     made_by or shared_with names the writer (items.gs taskMayChange_), and every such row is the owner's: held as admin's too. */
  const CELL = (gs.match(/const TASK_CELL_KINDS = (\{[^\n]*\});/) || [])[1], cells = CELL ? JSON.parse(CELL) : {};
  const guarded = kv => { const e = A.items[kv] || {}, h = e.handler || e.other, k = kv.split(':')[0];
    if (h === 'taskSave_') { const st = (cells[k] || {}).store || {};
      return (st.in === 'config' && /const SK = taskKind_\('setting'\), mine = row => taskMayChange_\('setting'/.test(gs))
        || (st.whose === 'who' && /return S\(r\[colName_\('madeBy'\)\]\) && taskMayChange_\('person', taskKind_\('person'\), r, v\)/.test(gs)); }
    return !!h && new RegExp('function ' + h + '\\(body, action, began\\) \\{\\n  \\{ const no = ownerOnly_\\(body\\); if \\(no\\) return no; \\}').test(gs); };
  Object.keys(IP).forEach(kv => { if (guarded(kv)) IP[kv] = ['admin']; });
  const names = src => new Set([...((src || '').matchAll(/^\s*'?([\w:]+)'?:/mg))].map(m => m[1]));
  const posted = names((require('../lib/gs-src.js').gsSrc('dopost').match(/function postActions_\(\) \{\s*return \{([\s\S]*?)\};/) || [])[1]);
  const runs = names((require('../lib/gs-src.js').gsSrc('access').match(/const RUNNABLE = \{([\s\S]*?)\};/) || [])[1]);
  const wider = (now, was) => (now || []).filter(r => was.indexOf(r) === -1);
  /* VIDEOS (9 Dec): `videos` was written ["signedIn"], a word no tier is, so nobody could ask; that typo is fixed, and video:fetch is
     open to the signed-in on purpose (the owner: open to all later). This is the one name allowed wider than its frozen tiers. */
  /* THE DOCKET (owner, 1 Dec: everyone has a Docket; 9 Dec: a child's "just like the owner's"): docketImport (docket:fetch) reads and writes the
     asker's own rows alone, so every signed-in account may ask. */
  const MEANT_WIDER = { videos: ['member', 'child', 'admin'], docketImport: ['member', 'child', 'admin'] };
  /* A LIBRARY ROW IS ITS MAKER'S (owner, 9 Dec: made_by decides, never a role): any signed-in person may save or delete one, and the
     one write (taskWrite_) keeps each to the rows whose made_by names them. */
  const MEANT_WIDER_ITEMS = Object.fromEntries(['question', 'content', 'practical'].flatMap(k => [[k + ':save', ['member']], [k + ':delete', ['member']]]));
  /* ANYONE SIGNS UP (owner, 22 Dec): through signUp (tools/checks/sign-up.js); the old `register` stays gone. */
  /* BOOKING IS ADDING A TASK (owner, 9 Dec): `makeLesson` (lesson:make), never called by the site, is gone; a lesson is a task with a time, place and price. */
  const MEANT_GONE = { register: true, makeLesson: true, childAllows: true /* no relations (owner, 9 Dec) */, lessons: true /* a lesson is a task (owner, 13 Dec): no lesson fetch */ };
  let names_ = 0;
  Object.keys(before.actions).forEach(n => {
    names_++;
    const was = before.actions[n];
    if (n.indexOf('?run=') === 0) {
      /* A JOB: still runnable, and still admin's alone (getRun_ asks name and PIN of an admin). */
      if (!runs.has(n.slice(5))) bad.push(n + ': no longer a job');
      return;
    }
    /* AN OLD NAME FOLDED INTO THE ONE DOOR (kinds.json posts.items `was`, 9 Dec) may be gone once the site sends its kind:verb; that door is held to its old tiers. */
    const f = FOLDED[n];
    if (!posted.has(n) && f) { if (!IP[f] && was.length) bad.push(n + ': folded into ' + f + ', which the door does not answer'); const w = wider(IP[f], was.concat(MEANT_WIDER[n] || [])); if (w.length) bad.push('item ' + f + ' (was ' + n + '): open to ' + w.join(', ')); return; }
    if (!posted.has(n) && !MEANT_GONE[n]) bad.push(n + ': no longer answered (postActions_)');
    const w = wider(P[n], was);
    if (w.length) bad.push(n + ': now open to ' + w.join(', ') + ' (was ' + was.join(', ') + ')');
  });
  /* EVERY ITEM DOOR: no wider than it was, and no wider than any old name that is now its alias. */
  Object.keys(before.items).forEach(kv => { const w = wider(IP[kv], before.items[kv].concat(MEANT_WIDER_ITEMS[kv] || [])); if (w.length) bad.push('item ' + kv + ': now open to ' + w.join(', ')); });
  let aliases = 0;
  A.actions.filter(a => a.item).forEach(a => {
    aliases++;
    const was = before.actions[a.name];
    if (!was) { bad.push(a.name + ': an alias with no old tiers'); return; }
    const w = wider(IP[a.item], was);
    if (w.length) bad.push('item ' + a.item + ' (for ' + a.name + '): open to ' + w.join(', ') + ' (was ' + was.join(', ') + ')');
  });
  /* A NEW ITEM DOOR (not before, not an alias's) must be argued for here, not slipped in. */
  const aliased = new Set(A.actions.filter(a => a.item).map(a => a.item));
  const folded = new Set(Object.values(FOLDED));
  /* THE PRIVATE ADDRESS FOR SIRI (owner, 12 Dec; the old docketAddress action's job): address:fetch answers only the asker's own Docket's
     address (post-account.gs postDocketAddressOf_, their own row by the gate's personId), so every signed-in account may ask. */
  /* A FILE ON ONE'S OWN TASK (owner, 13 Dec; post-account.gs postTaskFile_): refused while settings.json taskCreate is off. */
  const MEANT_NEW_ITEMS = { 'address:fetch': true, 'file:save': true, 'parent:save': true, 'photo:fetch': true }; /* photo:fetch: a photo sent only to who may see its card (owner, 26 Dec; backend/photo-drive.gs) */ /* parent:save: a named parent accepts a child's link (owner, 22 Dec) */
  Object.keys(IP).forEach(kv => { if (!before.items[kv] && !aliased.has(kv) && !folded.has(kv) && !MEANT_NEW_ITEMS[kv]) bad.push('item ' + kv + ': new, with no old name it stands for'); });
  return bad;
}
/* A RULE OF tools/ci.js (Mark 2, 39). */
module.exports = { run, fail: 'open no old action name to a tier it was not open to', pass: 'every old action name and item door held to its old tiers' };
