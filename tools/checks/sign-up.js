/* @family. — tools/checks/sign-up.js ANYONE SIGNS UP, ONE WAY FOR EVERYONE (owner, 22 Dec, owner.json "People, sharing and privacy"): on a
   book() in the backend VM, postSignUp_ makes a signed-in account from a first name and a PIN (a weak PIN and a missing name refused); a
   child (birthday under the adult age) who names an existing account's handle is linked to it, one `family` row; an adult naming a parent is
   refused, so is a handle nobody has. The link's only effect: a task the child makes, or one only naming the child, is seen by the parent
   (taskMaySee_), one naming neither is not. js/sign.js sends `new <first name> <PIN> [birthday] [@parent ...]` as signUp. Made-up names only.
   The link waits until the named parent types `accept @child` (postParentAccept_; owner, 22 Dec); no other account can accept it.
   Planted: sign-up refused to all; an adult linked; the parents' sharing gone; a link working unaccepted; anyone accepting. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), V = () => require('../lib/backend-vm.js');
function run(read, tracked, plant) {
  const rd = f => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return plant && plant.file === f ? plant.edit(t) : t; }, src = {}, out = [];
  if (plant) src[plant.file.replace(/^backend\//, '').replace(/^js\//, '../js/')] = rd(plant.file);
  if (!/action: 'signUp', firstName: who, pin, dob: nu\[3\]/.test(rd('js/sign.js'))) out.push('js/sign.js does not send new <name> <PIN> as signUp');
  const bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 12, 12, 0), src, google: { ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => ({ getContent: () => t }) }) }, SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }), getUserProperties: () => ({ getProperty: () => null, getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const H = V().HEAD;
  mk('tasks', [H.tasks, ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', person_id: 'PA', first_name: 'Madeup', handle: 'madeupparent' })]]); mk('events_log', [H.events_log]); mk('items', [H.items]);
  mk('family', [['parent_id', 'child_id']]);
  const up = b => { const r = $('return postSignUp_(' + JSON.stringify(b) + ', "signUp", 0).getContent();'); try { return JSON.parse(r); } catch (e) { return { raw: r }; } };
  const kid = up({ firstName: 'Kiddo', pin: '4831', dob: '2016-03-04', parents: JSON.stringify(['@madeupparent']) });
  if (!kid.success || !kid.personId || !('token' in kid)) out.push('a child cannot sign up: ' + JSON.stringify(kid).slice(0, 200));
  const adult = up({ firstName: 'Grownup', pin: '5927', dob: '1990-01-01' });
  if (!adult.success) out.push('an adult cannot sign up: ' + JSON.stringify(adult).slice(0, 200));
  if (up({ firstName: 'Other', pin: '6182', dob: '1990-01-01', parents: '["@madeupparent"]' }).success) out.push('an adult was linked to a parent');
  if (up({ firstName: 'Lost', pin: '6182', dob: '2016-01-01', parents: '["@nobodyhere"]' }).success) out.push('a child was linked to a handle nobody has');
  if (up({ firstName: 'Weak', pin: '1234' }).success || up({ firstName: '', pin: '6182' }).success) out.push('a weak PIN or no name made an account');
  const links = $('clearCache(); return JSON.stringify(readKind_("family_link").rows.map(r => [r.parent_id, r.child_id]));');
  if (links !== JSON.stringify([['PA', kid.personId]])) out.push('the family links are not the one child to its parent: ' + links);
  const sees = (data, as) => $('clearCache(); const r = readKind_("person").rows.find(x => pidOf_(x) === ' + JSON.stringify(as) + '); return String(taskMaySee_(TASK_STORE_KINDS.kinds.task, ' + JSON.stringify(data) + ', taskViewer_(r)));');
  /* THE PARENT CONFIRMS (owner, 22 Dec): nothing is shared until the named parent accepts; only they can; then it is. */
  if (sees({ title: 'Before', made_by: kid.personId, person_id: [kid.personId] }, 'PA') !== 'false') out.push('the parent sees the child\'s task before accepting the link');
  if ($('clearCache(); return JSON.stringify(parentAsks_(findPerson("", "PA")));') !== JSON.stringify([kid.handle])) out.push('the waiting link is not offered to the parent');
  const acc = (as, child) => { const r = $('clearCache(); return postParentAccept_(' + JSON.stringify({ personId: as, child }) + ', "task", 0).getContent();'); try { return JSON.parse(r); } catch (e) { return { raw: r }; } };
  if (acc(adult.personId, '@' + kid.handle).success) out.push('an account the child did not name accepted the link');
  if (sees({ title: 'Still before', made_by: kid.personId, person_id: [kid.personId] }, 'PA') !== 'false') out.push('another account\'s accept opened the link');
  if (!acc('PA', '@' + kid.handle).success) out.push('the named parent could not accept: ' + JSON.stringify(acc('PA', '@' + kid.handle)));
  if (!/const acc = USER && \/\^accept/.test(rd('js/sign.js'))) out.push('js/sign.js does not send accept @child');
  if (sees({ title: 'Made by the child', made_by: kid.personId, person_id: [kid.personId] }, 'PA') !== 'true') out.push('the parent does not see a task the child made');
  if (sees({ title: 'Given to the child', made_by: 'PX', person_id: [kid.personId] }, 'PA') !== 'true') out.push('the parent does not see a task the child is given');
  if (sees({ title: 'Not theirs', made_by: 'PX', person_id: ['PX'] }, 'PA') !== 'false') out.push('the parent sees a task naming neither');
  if (sees({ title: 'The adult\'s', made_by: adult.personId, person_id: [adult.personId] }, 'PA') !== 'false') out.push('an unlinked account\'s task is shared');
  return out;
}
module.exports = { run, fail: 'anyone cannot sign up the one way, or a child\'s link does more or less than share their tasks with their parents', pass: 'anyone signs up on the Sign in card; a child\'s parents see every task the child makes or is given',
  breaks: [{ what: 'sign-up refused', file: 'backend/post-signin.gs', edit: t => t.replace("if (!first || !/^[0-9]{4}$/.test(pin))", 'if (true)') },
    { what: 'an adult linked', file: 'backend/post-signin.gs', edit: t => t.replace('if (asked.length && !child)', 'if (false)') },
    { what: 'link works unaccepted', file: 'backend/core.gs', edit: t => t.replace('const linkAccepted_ = r => !!S(r && r.accepted_on);', 'const linkAccepted_ = r => true;') },
    { what: 'anyone accepts', file: 'backend/post-signin.gs', edit: t => t.replace('fam.rows.find(r => parentIdOf_(r) === pidOf_(me) && ', 'fam.rows.find(r => ') },
    { what: 'parents\' sharing gone', file: 'backend/items.gs', edit: t => t.replace('&& spec === TASK_STORE_KINDS.kinds.task && v.family.some(', '&& false && v.family.some(') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('sign-up: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]);
  console.log('sign-up: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
