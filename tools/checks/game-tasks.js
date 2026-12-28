/* @family. — tools/checks/game-tasks.js GAMES ARE TASKS (owner, 13 Dec: each game its own card under games). As a guest at Task › Game:
   Flappy Bird, the game console and chess for four are tasks there, drawn by the one card_ (their activity's `draw`, js/games.js); a round of
   Flappy Bird with no flap falls and ends, one flapped every 20 frames is still flying after 60; the console asks for a game file of the
   person's own and fetches nothing until one is chosen; chess for four sets four armies of 16 on the board and a move passes the turn on.
   Planted: the flap does nothing; the turn never passes; the bird's canvas dropped. because: should.once */
'use strict';
const PLANTS = {
  noflap: t => t.replace('const fbFlap_ = S => { S.vy = FB_.flap; return S; };', 'const fbFlap_ = S => S;'),
  noturn: t => t.replace('let s = G.turn; do { s = (s + 1) % 4; } while (G.out[s]); G.turn = s;', 'let s = G.turn;'),
  grass: t => t.replace('S.v *= on ? RACE_.drag : RACE_.grass;', 'S.v *= RACE_.drag;'),
  nosys: t => t.replace('const EMU_SYS_ = SHARED_SETTINGS.games.systems;', "const EMU_SYS_ = Object.assign({}, SHARED_SETTINGS.games.systems, { gba: '' });"),
  owngate: t => t.replace("const emuOwn_ = () => { if (!may_('site')) return [];", 'const emuOwn_ = () => {').replace("if (!x || !may_('site')) return '';", "if (!x) return '';"),
  nopad: t => t.replace("const EMU_PAD_ = { ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', ArrowRight: '→', KeyZ: 'B', KeyX: 'A', ShiftLeft: '◦', Enter: '▸' };", 'const EMU_PAD_ = {};'),
  heading: t => t.replace('a: Math.atan2(b[1] - a[1], b[0] - a[0]),', 'a: 0,'),
  nofetch: t => t.replace('emuPlay_(el, new File(', 'void (el, new File('),
  nocanvas: t => t.replace("return '<canvas class=\"flappy\"", "return '<p class=\"flappy\"'; return '<canvas class=\"flappy\""),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const S0 = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/schema.json'), 'utf8')), ownTasks = S0.kinds.task.items.filter(x => x.activity === 'ownGame');
  const r = await pg.evaluate(own => {
    const xs = stuffTasksBuild_(), games = xs.filter(x => ((TASK_KINDS.activity || {})[x.activity] || {}).group === 'game'), by = a => xs.find(x => x.activity === a);
    EMU_OWN_ = [{ id: 'made-up', name: 'Made-up Game.nes' }]; /* the owner's list as if it were in hand: a guest's card still shows none of it */
    const html = ['flappy', 'chess4'].map(a => (by(a) ? card_(by(a), null, false, xs, xs) : '')).join('\n');
    /* THE OWNER'S OWN GAMES, each its own card (owner, 26 Dec): drawn for a guest, and for the owner with the Drive list in hand */
    const names = own.map(x => ({ id: 'made-up-' + x.id, name: x.ownFile, big: !!x.link }));
    EMU_OWN_ = names; const guestOwn = own.map(x => ownGameBoard_(x)).join('');
    const was = USER; USER = Object.assign({}, USER || {}, { site: true }); EMU_OWN_ = names;
    const ownerOwn = own.map(x => ({ id: x.id, html: ownGameBoard_(x) })); USER = { personId: 'made-up-member', handle: 'made-up' };
    const memberOwn = stuffTasksBuild_().filter(x => x.activity === 'ownGame').map(x => x.id); USER = was;
    let S = fbNew_(); for (let i = 0; i < 200 && !S.dead; i++) fbStep_(S, 0.5); const fell = S.dead;
    S = fbNew_(); for (let i = 0; i < 60; i++) { if (i % 20 === 0) fbFlap_(S); fbStep_(S, 0.5); }
    const G = c4New_(), pieces = G.b.filter(Boolean).length, sides = [0, 1, 2, 3].map(s => G.b.filter(c => c && c.s === s).length);
    c4Tap_(G, 12 * 14 + 5); c4Tap_(G, 10 * 14 + 5);
    const roads = raceRoads_({ pts: [0, 0, 0, 10000, 0, 0], roads: [['Made-up Road', 'residential', 80, 0, 0, [0, 1], 0]] });
    const on = { x: 10, y: 0, a: 0, v: 0, m: 0 }; for (let i = 0; i < 60; i++) raceStep_(on, roads, { up: true });
    const off = { x: 10, y: 500, a: 0, v: 0, m: 0 }; for (let i = 0; i < 60; i++) raceStep_(off, roads, { up: true });
    return { memberOwn, ids: games.map(x => x.id), html, fell, flying: !S.dead, pieces, sides, turn: G.turn, moved: !!G.b[10 * 14 + 5], race: { len: roads.length && roads[0].line[1][0], onM: on.m, onX: on.x, offX: off.x - 10, offM: off.m }, guestOwn, ownerOwn, lib: !!document.querySelector('script[src*="jsnes"], script[src*="emulatorjs"]'), sys: ['a.gb', 'b.GBA', 'c.z64', 'd.nds', 'e.nes', 'f.txt'].map(emuSys_) };
  }, ownTasks);
  /* THE OWNER'S SIGN-IN PLAYS THE FILE (stand-ins: the backend's answer, jsnes and EmulatorJS): a tap on the card's own game fetches that file and starts its emulator */
  r.ownPlay = await pg.evaluate(async own => { const seen = { asked: [], rom: 0, frames: 0, ejs: null }, was = USER, wasApi = api;
    USER = Object.assign({}, USER || {}, { site: true }); HTMLCanvasElement.prototype.getContext = () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => {} });
    window.jsnes = { NES: function () { this.loadROM = s => { seen.rom = s.length; }; this.frame = () => { seen.frames++; }; } };
    URL.createObjectURL = URL.createObjectURL || (() => 'blob:made-up'); EMU_JS_ = Promise.resolve(); window.EmulatorJS = function (at, o) { seen.ejs = o.system + ':' + /^blob:/.test(o.gameUrl); };
    api = b => { seen.asked.push(b.file || 'list'); return Promise.resolve({ success: true, bytes: btoa('NES\x1a'), name: (EMU_OWN_.find(g => g.id === b.file) || {}).name }); };
    const out = {}; for (const x of own.filter(x => !x.link)) { EMU_OWN_ = [{ id: 'made-up-' + x.id, name: x.ownFile }]; seen.rom = 0; seen.frames = 0; seen.ejs = null;
      const box = document.createElement('div'); box.className = 'card'; box.innerHTML = ownGameBoard_(x); document.body.appendChild(box); box.querySelector('.emu-own').click();
      for (let i = 0; i < 50 && !(seen.frames || seen.ejs); i++) await new Promise(ok => setTimeout(ok, 40)); out[x.id] = { asked: seen.asked.slice(-1)[0], rom: seen.rom, frames: seen.frames, ejs: seen.ejs }; box.remove(); }
    USER = was; api = wasApi; return out; }, ownTasks);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noflap', 'noturn', 'grass', 'nocanvas', 'nosys', 'owngate', 'nopad', 'nofetch'];
/* THE OWNER'S GAMES ARE REFUSED BY THE BACKEND to anyone else (backend/games-drive.gs postGames_ run on stand-ins): a tutor's request and a
   guest's are refused before Drive is touched; the owner's lists. And no game file is ever in the repository (so never on the Pages site). */
function ownBackend_(read, plant) {
  const vm = require('vm'), out = [];
  let gs = read('backend/games-drive.gs'); if (plant === 'noowner') gs = gs.replace('{ const no = ownerOnly_(body); if (no) return no; }', '');
  const own = (read('backend/post-learning.gs').match(/^function ownerOnly_\(body\) \{.*\}$/m) || [''])[0], touched = [];
  const file = { getId: () => 'made-up', getName: () => 'Made-up Game.nes', getOwner: () => ({ getEmail: () => 'me@example.com' }), isTrashed: () => false, getSize: () => 9, getBlob: () => ({ getBytes: () => [1] }) };
  const C = { SHARED_SETTINGS: (o => Object.keys(o).reduce((a, k) => Object.assign(a, { [k]: o[k] && o[k].value !== undefined ? o[k].value : o[k] }), {}))(JSON.parse(read('data/settings/settings.json'))), /* each setting's `value`, as the build makes it */ S: v => (v == null ? '' : String(v)), jsonOut: o => o, jsonTry_: f => f(),
    refuse_: (w, why) => ({ error: w, why }), findPerson: (a, id) => (id ? { id } : null), holdsSite_: p => !!(p && p.id === 'owner'),
    Session: { getEffectiveUser: () => ({ getEmail: () => 'me@example.com' }) }, Utilities: { base64Encode: () => 'AQ==' },
    DriveApp: { searchFiles: () => { touched.push('search'); let n = 1; return { hasNext: () => n-- > 0, next: () => file }; }, getFileById: () => { touched.push('file'); return file; } } };
  vm.createContext(C); vm.runInContext(own + '\n' + gs + '\nthis.postGames_ = postGames_;', C);
  [{ personId: 'tutor' }, {}, { personId: 'tutor', file: 'made-up' }].forEach(b => { const r = C.postGames_(b); if (!r || r.success || r.games || r.bytes) out.push('the backend gave the owner\'s games to ' + (b.personId || 'a guest') + ': ' + JSON.stringify(r)); });
  if (touched.length) out.push('the backend walked Drive for an account that is not the owner\'s');
  const ok = C.postGames_({ personId: 'owner' }); if (!ok || !ok.games || ok.games.length !== 1) out.push('the owner is not listed the games in their own Drive: ' + JSON.stringify(ok));
  return out;
}
/* THE CAR STARTS ALONG ITS ROAD (live walk, 28 Dec): js/games.js's racer, pure, on a made-up road running north, driven 60 steps */
function raceUp_(read, plant) { const vm = require('vm'), C = {}, g = (PLANTS[plant] || (t => t))(read('js/games.js'));
  vm.createContext(C); vm.runInContext(['const RACE_ =', 'const raceRoads_ =', 'const raceOnRoad_ =', 'const raceStep_ =', 'const raceStart_ ='].map(h => { const a = g.indexOf(h), e = [g.indexOf('\nconst ', a + 1), g.indexOf('\n/*', a), g.indexOf('\nfunction ', a)].filter(i => i > 0); return g.slice(a, Math.min(...e)); }).join('\n')
    + "\nconst d = raceRoads_({ pts: [0, 0, 0, 0, 10000, 0], roads: [['Made-up Lane', 'residential', 80, 0, 0, [0, 1], 0]] }), car = raceStart_(d); for (let i = 0; i < 60; i++) raceStep_(car, d, { up: true }); this.m = car.m;", C); return C.m; }
function faults(read, plant, tracked) {
  const out0 = ownBackend_(read, plant);
  const exts = Object.keys(JSON.parse(read('data/settings/settings.json')).games.systems), files = (tracked || []).concat(plant === 'romfile' ? ['data/made-up.nes'] : []);
  files.filter(f => exts.indexOf(String(f).toLowerCase().replace(/^.*\./, '')) !== -1).forEach(f => out0.push('a game file is in the repository (so on the public site): ' + f));
  /* NO GAMES LIST TYPED ANYWHERE (owner, 26 Dec: each game a card, its Finder steps from its details): no game task's title, id or file
     is written in the site's code; the cards come from schema.json alone. And an owner's own game is shared with no one. */
  const schema = JSON.parse(read('data/settings/schema.json')), acts = schema.activities || {}, games = (schema.kinds.task.items || []).filter(x => (acts[x.activity] || {}).group === 'game');
  const code = ['js/games.js', 'js/chess.js', 'js/shell.js', 'js/view.js', 'js/core.js', 'backend/games-drive.gs'].map(f => { let s = read(f); if (plant === 'typedlist' && f === 'js/games.js') s += "\nconst GAMES_ = ['" + games.map(x => x.title).join("', '") + "'];"; return s; }).join('\n');
  games.forEach(x => [x.title, x.ownFile].filter(Boolean).forEach(w => { if (code.indexOf("'" + w + "'") !== -1 || code.indexOf('"' + w + '"') !== -1) out0.push('a game is typed in the code, not drawn from its task: ' + w); }));
  if (!games.some(x => x.activity === 'ownGame')) out0.push('no game of the owner\'s own is its own card');
  games.filter(x => x.activity === 'ownGame').forEach(x => { const sw = plant === 'shared' ? ['$guest'] : [].concat(x.sharedWith || []); if (sw.length) out0.push('the owner\'s own game ' + x.id + ' is shared with ' + sw.join()); if (!x.ownFile) out0.push('the owner\'s own game ' + x.id + ' names no file');
    if ((plant === 'unmade' ? '' : x.madeBy) !== '$site') out0.push('the owner\'s own game ' + x.id + ' is not made by the site\'s account, so every signed-in account is drawn its empty card (live walk, 28 Dec)'); });
  if (!(raceUp_(read, plant) > 50)) out0.push('the racer\'s car does not start facing along its road, so a held finger drives it off');
  if (out0.length || ['noowner', 'romfile', 'typedlist', 'shared', 'unmade', 'heading'].indexOf(plant) !== -1) return out0;
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  ['flappy-bird', 'chess', 'chess-four', 'racer'].forEach(id => { if (g.ids.indexOf(id) === -1) out.push('no ' + id + ' task under Task › Game for a guest (' + g.ids.join() + ')'); });
  if (!/<canvas class="flappy"/.test(g.html)) out.push('Flappy Bird is not drawn through the one card_ with its canvas');
  ['super-mario-bros', 'halo-ce'].forEach(id => { if (g.ids.indexOf(id) !== -1) out.push('a guest is shown the owner\'s own game ' + id); });
  if ((g.memberOwn || []).length) out.push('a signed-in account that is not the owner is drawn the owner\'s own games: ' + g.memberOwn.join());
  if (g.guestOwn) out.push('a guest is drawn the owner\'s own game: ' + g.guestOwn.slice(0, 120));
  (g.ownerOwn || []).forEach(o => { if (!/emu-own|href=/.test(o.html)) out.push('the owner\'s card ' + o.id + ' offers no way to play the game'); });
  const smb = (g.ownerOwn || []).find(o => /emu-own/.test(o.html)); if (!smb || !/emu-pad/.test(smb.html)) out.push('the owner\'s console game has no buttons to press on a phone');
  if (g.race.len !== 1000) out.push('the racer does not read a map\'s roads in metres: ' + JSON.stringify(g.race));
  if (!(g.race.onM > 50) || !(g.race.offX < g.race.onX - 10) || g.race.offM) out.push('the racer\'s car does not drive on the road and slow off it: ' + JSON.stringify(g.race));
  Object.keys(g.ownPlay || {}).forEach(id => { const o = g.ownPlay[id]; if (!/^made-up-/.test(o.asked || '') || !(o.frames || /^\w+:true$/.test(o.ejs || ''))) out.push('a tap on the owner\'s ' + id + ' does not fetch its file and start the emulator: ' + JSON.stringify(o)); });
  if (!Object.keys(g.ownPlay || {}).length) out.push('no owner game was played through a sign-in with stand-ins');
  if (/geolocation/.test(read('js/games.js'))) out.push('a game asks where the player is (owner, 13 Dec: public maps only, no location)');
  if (g.sys.join() !== 'gb,gba,n64,nds,nes,') out.push('the console does not know a game file\'s system by its name: ' + g.sys.join());
  if (g.lib) out.push('the console fetched its engine before a game file was chosen');
  if (!g.fell) out.push('a Flappy Bird round with no flap never ends');
  if (!g.flying) out.push('a Flappy Bird round flapped every 20 frames does not stay up');
  if (g.pieces !== 64 || g.sides.some(n => n !== 16)) out.push('chess for four does not set four armies of 16: ' + JSON.stringify(g.sides));
  if (!g.moved || g.turn !== 1) out.push('a move in chess for four does not pass the turn on (turn ' + g.turn + ', moved ' + g.moved + ')');
  return out;
}
module.exports = {
  fail: 'a game is not its own task under Task › Game',
  pass: 'Flappy Bird, chess for four and the owner\'s own games (each its own card, shared with no one, no list typed) are tasks under Task › Game drawn by card_; the bird falls and flaps; four armies, the turn passes',
  run: (read, tracked, plant) => faults(read, plant && plant.p, tracked),
  breaks: [{ what: 'the flap does nothing', p: 'noflap' }, { what: 'the turn never passes', p: 'noturn' }, { what: 'the bird\'s canvas dropped', p: 'nocanvas' }, { what: 'the car never slows off the road', p: 'grass' }, { what: 'Game Boy Advance files not known', p: 'nosys' }, { what: 'the backend gives the owner\'s games to anyone', p: 'noowner' }, { what: 'a guest\'s card lists the owner\'s games', p: 'owngate' }, { what: 'a game file in the repository', p: 'romfile' }, { what: 'a games list typed in the code', p: 'typedlist' }, { what: 'the owner\'s own game shared with guests', p: 'shared' }, { what: 'the owner\'s own game not the site\'s own', p: 'unmade' }, { what: 'no phone buttons for a console game', p: 'nopad' }, { what: 'the car starts facing east, off its road', p: 'heading' }, { what: 'the owner\'s tap fetches but never plays', p: 'nofetch' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: path.join(__dirname, '../..') }).toString().split('\n').filter(Boolean);
  const f = faults(read, '', tracked); f.forEach(x => console.error('game-tasks: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p, tracked).length > 0); if (!caught) console.error('game-tasks: a planted break was not caught');
  console.log('game-tasks: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
