/* @family. — tools/checks/eink.js THE E-INK SCREEN, RUN AS THE BACKEND RUNS IT (owner, 8 Dec, queue 5: backend/eink.gs, tools/eink/).
   No network: the Script Properties are a stand-in, the people and items made up. (1) Only the owner syncs a selection. (2) The screen's
   address (`?eink=<key>` on doGet, and the action's op `list`) answers the synced selection's top lines, in the order the site sent, at most
   settings.json eink.lines, under its words and the refresh minutes. (3) A Docket synced whole is planned afresh by the site's own plan
   (js/shared-time.js tickNowNextOf_), not the lines kept at sync. (4) A wrong key (same length) or none is refused; a renewed key retires the
   old one. (5) The firmware's pure part (tools/eink/fit.h) passes its test (g++). (6) The installer page sends Wi-Fi and the screen address in
   order to a pretend board, keeps nothing, and refuses any other address. Each break is
   planted and must be caught. because: owner+should.true */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), FW = path.join(ROOT, 'tools', 'eink');
const NOW = '2026-11-20 10:00';
const ITEMS = [{ id: 'T1', title: 'Mend the gate' }, { id: 'T2', title: 'Water the plants\nin the hall' }, { id: 'T3', title: 'Ring the plumber' }];
function backendFaults(plant) {
  const out = [], props = {}; let uuid = 0;
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    Utilities: { getUuid: () => 'made-up-' + String(++uuid).padStart(28, '0'), formatDate: () => NOW },
    ContentService: { MimeType: { TEXT: 'text' }, createTextOutput: s => ({ text: String(s), setMimeType() { return this; }, getContent() { return this.text; } }) } };
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 10, 20, 10, 0), google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $(`const ppl = [{ person_id: 'POWN', first_name: 'Made', role: 'admin' }, { person_id: 'PTUT', first_name: 'Made', role: 'tutor' }];
    findPerson = (a, id) => ppl.find(p => p.person_id === (id || a)) || null; holdsSite_ = r => !!r && r.person_id === 'POWN';
    taskViewer_ = row => ({ row, id: row ? row.person_id : '', admin: holdsSite_(row), site: holdsSite_(row), child: false });
    docketPlanOf_ = () => ({ items: ${JSON.stringify(ITEMS)}, shared: [] });`);
  if (plant && plant.code) $(plant.code);
  const call = (who, b) => { const r = $('return JSON.stringify(einkAnswer_(' + JSON.stringify(b) + ', taskViewer_(findPerson("", "' + who + '"))));'); try { return JSON.parse(r); } catch (e) { return { threw: r }; } };
  const screen = key => $('return doGet({ parameter: { eink: ' + JSON.stringify(key) + ' } }).getContent();');
  const E = JSON.parse($('return JSON.stringify(SHARED_SETTINGS.eink || null);') || 'null');
  if (!E || !(E.lines > 0) || !(E.refreshMinutes > 0)) { out.push('settings.json eink (lines, refreshMinutes) is not in the backend\'s SHARED_SETTINGS'); return out; }
  const refused = $("return text_('err-eink-key');");

  /* (1) only the owner */
  const lines = Array.from({ length: E.lines + 3 }, (_, i) => 'Question ' + (i + 1) + '  of  the set');
  const no = call('PTUT', { op: 'sync', path: 'type=Questions', words: 'Questions', lines });
  if (!no.error || props.EINK) out.push('one who is not the owner synced the screen: ' + JSON.stringify(no));

  /* (2) the owner syncs a selection; the screen reads its top lines */
  const r = call('POWN', { op: 'sync', path: 'type=Questions&subject=Maths', words: 'Questions › Maths', lines });
  if (!r.success || !r.key) { out.push('the owner\'s sync failed: ' + JSON.stringify(r)); return out; }
  const want = ['eink-list', '= Questions › Maths', '~ ' + E.refreshMinutes].concat(lines.slice(0, E.lines).map(l => '- ' + l.replace(/\s+/g, ' '))).join('\n');
  const got = screen(r.key);
  if (got !== want) out.push('the screen address does not answer the synced selection\'s top ' + E.lines + ' lines: ' + JSON.stringify(got));
  const asAction = call('PTUT', { op: 'list', key: r.key });
  if (asAction.text !== want) out.push('the action\'s op list (anyone with the key) does not answer as the address does: ' + JSON.stringify(asAction));

  /* (3) the Docket whole: the site's plan at this minute */
  call('POWN', { op: 'sync', path: 'type=Docket', words: 'Docket', kind: 'docket', lines: ['Stale line from the sync'] });
  const plan = JSON.parse($('return JSON.stringify(tickNowNextOf_(' + JSON.stringify(ITEMS) + ', ' + JSON.stringify(NOW) + ', []).rows.map(r => r.title));'));
  const dk = screen(r.key);
  if (dk !== ['eink-list', '= Docket', '~ ' + E.refreshMinutes].concat(plan.slice(0, E.lines).map(t => '- ' + t.split('\n')[0])).join('\n') || /Stale/.test(dk) || plan.length < 2)
    out.push('a Docket synced whole is not the site\'s plan now: ' + JSON.stringify(dk) + ' (plan ' + JSON.stringify(plan) + ')');

  /* (4) a wrong key, none, and a renewed one */
  const wrong = r.key.slice(0, -1) + (r.key.slice(-1) === '0' ? '1' : '0');
  if (screen(wrong) !== refused || screen('') !== refused || call('PTUT', { op: 'list', key: wrong }).text) out.push('a wrong key (or none) was answered');
  /* (5) A CARD SENT FROM THE PHONE (owner, 26 Dec: Send > "Send to e-ink"): only the owner makes the send key; the Shortcut's post with it is
     derived by the one mechanism (js/shared-eink.js einkPicOf_) and the screen reads exactly that; a wrong key or a bad PNG keeps nothing. */
  const PNG = require('./eink-look.js').png(120, 90, 6, (x, y) => (y > 30 && y < 50) ? [0, 0, 0, 255] : [255, 255, 255, 255]);
  if (!call('PTUT', { op: 'sendkey' }).error || props.EINK_SEND) out.push('one who is not the owner made the Shortcut\'s send key');
  const sk = call('POWN', { op: 'sendkey' }).send;
  if (!sk) out.push('the owner got no send key'); else {
    if (!call('PTUT', { op: 'pic', key: sk.slice(0, -1) + (sk.slice(-1) === '0' ? '1' : '0'), png: PNG }).error || props.EINK_PIC) out.push('a post with a wrong send key was kept');
    if (!call('PTUT', { op: 'pic', key: sk, png: 'bm90IGEgcG5n' }).error || props.EINK_PIC) out.push('a post that is not a PNG was kept');
    const sent = call('PTUT', { op: 'pic', key: sk, png: PNG, words: 'A card' }), want = require('../../js/shared-eink.js').einkPicOf_(PNG, E) /* the one mechanism, run here on its own */, pic = screen(r.key);
    if (!sent.success || pic !== ['eink-pic', '~ ' + E.refreshMinutes, '* ' + want].join('\n')) out.push('the screen does not show the sent card as the one mechanism derived it: ' + JSON.stringify(sent) + ' ' + String(pic).slice(0, 60));
    if (String(want).length < 6000) out.push('the derived picture is not the panel\'s 5000 bytes: ' + String(want).length + ' base64 characters');
    call('POWN', { op: 'sync', path: 'type=Questions', words: 'Questions', lines: ['A line'] });
    if (screen(r.key).split('\n')[0] !== 'eink-list') out.push('a sync after a sent card does not show the list again'); }
  const nw = call('POWN', { op: 'renew' });
  if (!nw.key || nw.key === r.key || screen(r.key) !== refused || !/^eink-list\n/.test(screen(nw.key))) out.push('a renewed key did not retire the old one');
  return out;
}
/* THE FIRMWARE'S PURE PART: test/fit-test.cpp built with g++ against fit.h (a planted copy when `fit` is given); then fit.h parses the
   backend's own answer (einkText_) as a list. No g++: said, not failed (the runner has it). */
function firmwareFaults(plant) {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'eink-fit-')), out = [];
  try {
    fs.mkdirSync(path.join(T, 'test'));
    let fit = fs.readFileSync(path.join(FW, 'fit.h'), 'utf8');
    if (plant && plant.fit) fit = fit.replace(plant.fit[0], plant.fit[1]);
    fs.writeFileSync(path.join(T, 'fit.h'), fit);
    fs.copyFileSync(path.join(FW, 'test', 'fit-test.cpp'), path.join(T, 'test', 'fit-test.cpp'));
    const cc = spawnSync('g++', ['-std=c++17', '-Wall', '-o', path.join(T, 'fit-test'), path.join(T, 'test', 'fit-test.cpp')], { encoding: 'utf8' });
    if (cc.error) { console.log('eink: no g++ here, the firmware test not run'); return out; }
    if (cc.status !== 0) { out.push('tools/eink/test/fit-test.cpp does not build: ' + (cc.stderr || '').slice(0, 300)); return out; }
    const run = spawnSync(path.join(T, 'fit-test'), [], { encoding: 'utf8' });
    if (run.status !== 0) out.push('the firmware test failed: ' + (run.stdout || '').trim().split('\n').slice(0, 3).join(' / '));
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
  return out;
}
/* THE INSTALLER PAGE (tools/eink/test/install-test.js: jsdom, a pretend board and a pretend esptool-js), on a copy of its files when planted. */
function installerFaults(plant) {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'eink-install-'));
  try {
    ['install.html', 'install.js', 'eink.bin', 'eink.md5'].forEach(f => fs.copyFileSync(path.join(FW, f), path.join(T, f)));
    if (plant && plant.js) fs.writeFileSync(path.join(T, 'install.js'), fs.readFileSync(path.join(T, 'install.js'), 'utf8').replace(plant.js[0], plant.js[1]));
    const r = spawnSync(process.execPath, [path.join(FW, 'test', 'install-test.js')], { encoding: 'utf8', env: Object.assign({}, process.env, { EINK_DIR: T }), timeout: 120000 });
    return r.status === 0 ? [] : ['the installer page test failed: ' + ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(0, 4).join(' / ')];
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
}
/* a plant breaks one part; only that part is run again for it */
const faults = p => (!p || p.code ? backendFaults(p) : []).concat(!p || p.fit ? firmwareFaults(p) : [], !p || p.js ? installerFaults(p) : []);
module.exports = {
  fail: 'the e-ink screen does not show what the owner synced, answers a wrong key, or its firmware test fails',
  pass: 'only the owner syncs; the address answers the selection\'s top lines (a Docket by the site\'s plan now); a wrong or renewed-away key refused; fit.h tested',
  run: (t, tr, p) => faults(p),
  breaks: [
    { what: 'any key answered', code: "docketSame_ = () => true;" },
    { what: 'the sent picture kept as posted, not derived', code: "einkPicAnswer_ = eval('(' + String(einkPicAnswer_).replace('bits = einkPicOf_(png)', 'bits = png') + ')');" },
    { what: 'a Docket shown as the lines kept at sync', code: "einkLinesPure_ = eval('(' + String(einkLinesPure_).replace(\"einkPlanKind_(src.kind) && plan\", 'false') + ')');" },
    { what: 'no cap on the lines sent', code: "einkText_ = eval('(' + String(einkText_).replace('.slice(0, Number(E.lines))', '') + ')'); einkSyncPure_ = eval('(' + String(einkSyncPure_).replace('.slice(0, Number(EINK_().lines))', '') + ')');" },
    { what: 'anyone may sync', code: "einkAnswer_ = eval('(' + String(einkAnswer_).replace(\"if (!v.site) return\", 'if (false) return') + ')');" },
    { what: 'the firmware takes any minutes (no clamp)', fit: ['out.minutes = m < SLEEP_MIN ? SLEEP_MIN : m > SLEEP_MAX ? SLEEP_MAX : m;', 'out.minutes = m;'] },
    { what: 'the installer sends the old Docket address', js: ["[?&]eink=[^&\\s]+/", "[?&](eink|docket)=[^&\\s]+/"] },
    { what: 'the installer keeps the password field filled', js: ["$('pass').value = '';", ""] },
    { what: 'the firmware reads another answer as a list', fit: ['if (line != HEAD) return false;', 'if (false) return false;'] },
  ],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('eink: ' + x));
  const missed = module.exports.breaks.filter(b => !faults(b).length); missed.forEach(b => console.error('eink: a planted break was not caught: ' + b.what));
  console.log('eink: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
