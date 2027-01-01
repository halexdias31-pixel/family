/* @family. — tools/checks/posts.js POSTS ARE TASKS, FOUND THROUGH THE FINDER (owner, 26 Dec: "you create a task, but it's basically a post. So
   you can post a picture, and then when people want to see that post or see the feed of the post, they navigate to it through the Finder...
   derived"). (1) THE PAGE (a guest's made-up page, tools/lib/site-browser.js): a public post the backend sends (payload `postTasks`) is a task
   among the tasks, read through the kind's own `with.lists` (no js file reads the list by name: no feed list); its picture is asked of the
   backend (photo:fetch), never Drive's address; and under Task the step "Picture" (schema.json task image `pictured`) is offered only where the
   cards in view differ on it. (2) THE ONE STORE PATH (backend/post-account.gs postTaskFile_ on stand-ins): a picture on the task just added is
   kept in the site's Drive folder by its hash (the same picture twice is one file), only an image is taken, and the task's `image` is that
   file. (3) WHO POSTS PUBLICLY (backend/get-posts.gs getPosts_ on stand-ins): anyone's picture task is public (owner, 26 Dec: "Anyone",
   "Every picture task"); a deleted one, a walk's made-up account's and the viewer's own are not sent.
   Planted: a feed list read by name; the picture kept by its own name (outside the hash path); a picture task kept from public (an age gate). because: owner+should.private */
'use strict';
const vm = require('vm');
const PLANTS = {
  feed: t => t.replace('function pictureSay_(x) {', 'const postsFeed_ = () => DATA.postTasks;\nfunction pictureSay_(x) {'),
  name: t => t.replace("name = hash + (ext ? '.' + ext.toLowerCase() : '')", "name = S(body.name) || 'file'"),
  private: t => t.replace("&& !sweepMadeUp_(r))", "&& !sweepMadeUp_(r) && relationsOf_(r).adultAge)"),
};
const ID = '1PoStPiCtUrEaaaaaaaaaaaaaaaaaaaa1', PIC = 'https://' + 'drive.google.com/file/d/' + ID + '/view';
async function page() {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 4000 });
  try { return await pg.evaluate(async ([id, pic]) => { const asked = [], was = api;
      api = b => { if (b && b.what === 'photo') { asked.push(b.file); return Promise.resolve({ success: true, src: 'data:image/png;base64,iVBORw0KGgo=' }); } return was(b); }; // eslint-disable-line no-global-assign
      const g = TASK_KINDS.schema.guest, post = { id: 'P9:t1', task_id: 'P9:t1', title: 'Made-up post', image: pic, made_by: 'P9', shared_with: [g] }, plain = { id: 'P9:t2', task_id: 'P9:t2', title: 'Made-up plain', made_by: 'P9', shared_with: [g] };
      const stepOn = rows => { DATA.postTasks = rows; if (typeof STUFF_V_ === 'number') STUFF_V_++; DETAIL_PAINT_++; const all = stuffTasksBuild_(), tasks = all.filter(x => x.kind === 'task');
        STUFF.filters = [{ detail: 'type', value: kindSay_({ kind: 'task' }) }]; const steps = [].concat(...nextSteps(tasks.filter(x => /^Made-up/.test(x.title)))).map(c => c.step.detail); /* the Finder's one row over the posts in view */ STUFF.filters = []; return { n: tasks.filter(x => /^Made-up/.test(x.title)).length, steps, tasks }; };
      const mixed = stepOn([post, plain]), x = mixed.tasks.find(t => t.title === 'Made-up post');
      const first = x ? card_(x) : ''; await new Promise(r => setTimeout(r, 300)); const then = x ? card_(x) : '';
      const alike = stepOn([plain, Object.assign({}, plain, { id: 'P9:t3', task_id: 'P9:t3', title: 'Made-up plain 2' })]);
      return { n: mixed.n, say: x ? pictureSay_(x).say || '' : '', none: pictureSay_({ title: 'a' }).say || '', mixed: mixed.steps, alike: alike.steps, html: first + then, asked, drawn: then.indexOf('data:image/png') !== -1 };
    }, [ID, PIC]);
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
/* (2) the file door on stand-ins */
function door(read, plant) {
  const out = [], made = [], P = plant === 'name' ? PLANTS.name : (t => t), src = read('backend/post-account.gs');
  const grab = n => (src.match(new RegExp('^function ' + n + '\\([\\s\\S]*?\\n\\}\\n', 'm')) || src.match(new RegExp('^const ' + n + ' = .*$', 'm')) || [''])[0];
  const fns = ['postTaskFile_', 'taskPicturePut_', 'TASK_PIC_URL_', 'docketOneWriter_' /* the one Docket writer it saves through */].map(grab);
  if (fns.some(f => !f)) return ['the file door or its picture path is missing (backend/post-account.gs postTaskFile_, taskPicturePut_)'];
  let cell = { lists: [{ name: 'Docket', tasks: [{ id: 'a', title: 'My post' }] }] }, saved = null;
  const box = { DRIVE_FILE_URL_: (read('backend/videos-drive.gs').match(/DRIVE_FILE_URL_ = '([^']+)'/) || [])[1], S: v => (v == null ? '' : String(v)), TAG_MAX: 200, TASK_FILE_MAX_B64: 1e6, DOCKET_CELL_MAX: 1e6, pidOf_: r => r.person_id, FOLDERS_: { taskFiles: 'Task files' },
    findPerson: (n, id) => (id === 'P1' ? { person_id: 'P1' } : null), refuse_: (k, why) => ({ error: k, why }), text_: k => k,
    Utilities: { newBlob: (d, m, n) => ({ n, m }), base64Decode: s => Array.from(Buffer.from(s, 'base64')) }, figsHash_: b64 => require('crypto').createHash('sha256').update(b64).digest('hex'),
    propFolder_: () => ({ getFilesByName: n => { const f = made.find(m => m.n === n); let d = !f; return { hasNext: () => !d, next: () => { d = true; return { getId: () => f.id }; } }; },
      createFile: b => { const f = { n: b.n, id: 'NEWFILE' + made.length }; made.push(f); return { getId: () => f.id }; } }),
    docketPlanOf_: () => { const c = JSON.parse(JSON.stringify(cell)); return { got: c, tasks: c.lists[0].tasks }; },
    taskTidy_: s => s, postSavePerson_: (p, f, c) => { saved = c; cell = JSON.parse(c); return { getContent: () => '{"success":true}' }; } };
  box.SHARED_SETTINGS = { taskCreate: { on: true } }; Object.assign(box, { WRITE_LOCK_DEPTH_: 0, withWriteLock_: f => f(), clearCache() {} });
  vm.runInNewContext(fns.map(P).join('\n') + '\nthis.go = b => postTaskFile_(b);', box);
  const body = (data, mime, name) => ({ personId: 'P1', edit: 'My post', data, mime, name });
  const a = box.go(body('aGVsbG8=', 'image/jpeg', 'IMG_1.jpg')), b = box.go(body('aGVsbG8=', 'image/jpeg', 'IMG_2.jpg'));
  const hash = require('crypto').createHash('sha256').update('aGVsbG8=').digest('hex');
  if (!a || !a.success) out.push('a picture on the task just added is not kept: ' + JSON.stringify(a));
  else if (!made.length || made[0].n !== hash + '.jpg') out.push('the picture is not kept by its hash in the site\'s Drive folder (kept as ' + (made[0] && made[0].n) + ')');
  if (made.length !== 1 || (b && b.file) !== (a && a.file)) out.push('the same picture sent twice is not the one Drive file (' + made.length + ' made)');
  if (!saved || !String((JSON.parse(saved).lists[0].tasks[0] || {}).image || '').endsWith('/file/d/' + (a && a.file) + '/view')) out.push('the task\'s image is not the kept file');
  const n = made.length, t = box.go(body('aGk=', 'text/plain', 'a.txt'));
  if (!t || !t.error || made.length !== n) out.push('the picture path takes a file that is not an image');
  return out;
}
/* (3) who posts publicly, on stand-ins */
function pub(read, plant) {
  const out = [], P = plant === 'private' ? PLANTS.private : (t => t), src = read('backend/get-posts.gs');
  const fns = ['getPosts_', 'postsPublicPure_'].map(n => (src.match(new RegExp('^function ' + n + '\\([\\s\\S]*?\\n\\}\\n', 'm')) || [''])[0]);
  if (fns.some(f => !f)) return ['no public posts in the payload (backend/get-posts.gs getPosts_)'];
  const pic = 'https://drive.google.com/file/d/FILEPUBLIC0001/view', cell = (id, extra) => JSON.stringify({ lists: [{ tasks: [Object.assign({ id, title: 'T ' + id, image: pic }, extra || {})] }] });
  const people = [{ person_id: 'AD', age: 30, todo: cell('1') }, { person_id: 'CH', age: 12, todo: cell('2') }, { person_id: 'UN', age: null, todo: cell('3') },
    { person_id: 'DL', age: 40, todo: cell('4', { deleted: '2026-12-26' }) }, { person_id: 'SW', age: 30, came_from: 'sweep', todo: cell('5') }, { person_id: 'ME', age: 30, todo: cell('6') },
    { person_id: 'NP', age: 30, todo: JSON.stringify({ lists: [{ tasks: [{ id: '7', title: 'No picture' }] }] }) }];
  const box = { S: v => (v == null ? '' : String(v)), pidOf_: r => r.person_id, colName_: n => ({ cameFrom: 'came_from', madeBy: 'made_by' })[n] || n, SWEEP_CAME: 'sweep', sweepMadeUp_: r => r.came_from === 'sweep' /* backend/people-sweep.gs, its own check: tools/checks/test-accounts-hidden.js */,
    relationsOf_: r => ({ adultAge: r.age !== null && r.age >= 18 }), docketTasksOf_: r => [].concat(...JSON.parse(r.todo).lists.map(l => l.tasks)), TASK_STORE_KINDS: { guest: '$guest' }, DELETED_F: 'deleted' };
  vm.runInNewContext(fns.map(P).join('\n') + '\nthis.run = (me) => { const p = {}; getPosts_(me, people, p); return p.postTasks; };', Object.assign(box, { people }));
  const ids = me => (box.run(me) || []).map(r => r.made_by).sort().join(',');
  if (ids(null) !== 'AD,CH,ME,UN') out.push('a guest is not sent every picture task but the deleted and walk ones (' + ids(null) + ')');
  if (ids({ person_id: 'ME' }) !== 'AD,CH,UN') out.push('a signed-in viewer is not sent everyone else\'s picture tasks (' + ids({ person_id: 'ME' }) + ')');
  const r = (box.run(null) || [])[0] || {};
  if ([].concat(r.shared_with || []).indexOf('$guest') === -1 || r.image !== pic) out.push('a public post is not shared with the guest with its picture: ' + JSON.stringify(r));
  return out;
}
/* (1) no feed list: nothing in js/ reads the posts list by name (the kind's `with.lists` reads it) */
function feed(read, plant) {
  const out = [], fs = require('fs'), path = require('path');
  fs.readdirSync(path.join(__dirname, '../../js')).filter(f => /\.js$/.test(f) && f !== 'settings.js' && f !== 'kinds.js').forEach(f => {
    const t = plant === 'feed' && f === 'shell.js' ? PLANTS.feed(read('js/' + f)) : read('js/' + f);
    if (/DATA\s*(?:\.\s*postTasks\b|\[\s*['"]postTasks['"])/.test(t)) out.push('js/' + f + ' reads the posts list by name: a feed list made by hand');
  });
  const S = JSON.parse(read('data/settings/schema.json'));
  if ((((S.kinds.task || {}).with || {}).lists || []).indexOf('postTasks') === -1) out.push('the task kind does not take the public posts as its rows (schema.json kinds.task with.lists postTasks)');
  return out;
}
function faults(read, plant) {
  if (plant === 'name') return door(read, plant);
  if (plant === 'private') return pub(read, plant);
  if (plant === 'feed') return feed(read, plant);
  const out = feed(read).concat(door(read), pub(read));
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }])[0];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  if (g.n !== 2) out.push('a guest does not see the public posts among the tasks (' + g.n + ' of 2)');
  if (!g.say || g.none) out.push('a task with a picture does not say it has one, or one without does');
  if (g.mixed.indexOf('pictured') === -1) out.push('no Picture step where the tasks in view differ on it (' + g.mixed.join(', ') + ')');
  if (g.alike.indexOf('pictured') !== -1) out.push('a Picture step where no task in view has a picture');
  if ((g.html || '').indexOf('drive.google.com') !== -1) out.push('a post\'s picture is drawn by Drive\'s address');
  if (g.asked.indexOf(ID) === -1 || !g.drawn) out.push('a post\'s picture is not asked of the backend and drawn');
  return out;
}
module.exports = {
  fail: 'posts are not tasks found through the Finder, or a picture leaves the one store path, or a picture task is not public',
  pass: 'a post is a task with a picture, kept in Drive by its hash, public for anyone, found under Task by a derived Picture step',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a feed list read by name', p: 'feed' }, { what: 'the picture kept by its own name', p: 'name' }, { what: 'a picture task kept from public', p: 'private' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page().then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('posts: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('posts: a planted break was not caught');
  console.log('posts: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
