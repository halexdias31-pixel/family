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
  nosys: t => t.replace("gba: 'gba', z64", "z64"),
  nocanvas: t => t.replace("return '<canvas class=\"flappy\"", "return '<p class=\"flappy\"'; return '<canvas class=\"flappy\""),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_(), games = xs.filter(x => ((TASK_KINDS.activity || {})[x.activity] || {}).group === 'game'), by = a => xs.find(x => x.activity === a);
    const html = ['flappy', 'emulator', 'chess4'].map(a => (by(a) ? card_(by(a), null, false, xs, xs) : '')).join('\n');
    let S = fbNew_(); for (let i = 0; i < 200 && !S.dead; i++) fbStep_(S, 0.5); const fell = S.dead;
    S = fbNew_(); for (let i = 0; i < 60; i++) { if (i % 20 === 0) fbFlap_(S); fbStep_(S, 0.5); }
    const G = c4New_(), pieces = G.b.filter(Boolean).length, sides = [0, 1, 2, 3].map(s => G.b.filter(c => c && c.s === s).length);
    c4Tap_(G, 12 * 14 + 5); c4Tap_(G, 10 * 14 + 5);
    const roads = raceRoads_({ pts: [0, 0, 0, 10000, 0, 0], roads: [['Made-up Road', 'residential', 80, 0, 0, [0, 1], 0]] });
    const on = { x: 10, y: 0, a: 0, v: 0, m: 0 }; for (let i = 0; i < 60; i++) raceStep_(on, roads, { up: true });
    const off = { x: 10, y: 500, a: 0, v: 0, m: 0 }; for (let i = 0; i < 60; i++) raceStep_(off, roads, { up: true });
    return { ids: games.map(x => x.id), html, fell, flying: !S.dead, pieces, sides, turn: G.turn, moved: !!G.b[10 * 14 + 5], race: { len: roads.length && roads[0].line[1][0], onM: on.m, onX: on.x, offX: off.x - 10, offM: off.m }, lib: !!document.querySelector('script[src*="jsnes"], script[src*="emulatorjs"]'), sys: ['a.gb', 'b.GBA', 'c.z64', 'd.nds', 'e.nes', 'f.txt'].map(emuSys_), accept: EMU_ACCEPT_ };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noflap', 'noturn', 'grass', 'nocanvas', 'nosys'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  ['flappy-bird', 'game-console', 'chess-four', 'racer'].forEach(id => { if (g.ids.indexOf(id) === -1) out.push('no ' + id + ' task under Task › Game for a guest (' + g.ids.join() + ')'); });
  if (!/<canvas class="flappy"/.test(g.html)) out.push('Flappy Bird is not drawn through the one card_ with its canvas');
  if (!/emu-file/.test(g.html) || !/<canvas class="emu"/.test(g.html)) out.push('the game console does not ask for a game file');
  if (g.race.len !== 1000) out.push('the racer does not read a map\'s roads in metres: ' + JSON.stringify(g.race));
  if (!(g.race.onM > 50) || !(g.race.offX < g.race.onX - 10) || g.race.offM) out.push('the racer\'s car does not drive on the road and slow off it: ' + JSON.stringify(g.race));
  if (/geolocation/.test(read('js/games.js'))) out.push('a game asks where the player is (owner, 13 Dec: public maps only, no location)');
  if (g.sys.join() !== 'gb,gba,n64,nds,nes,') out.push('the console does not know a game file\'s system by its name: ' + g.sys.join());
  if (!/\.gba/.test(g.accept) || !/\.nds/.test(g.accept)) out.push('the console does not take Game Boy Advance or DS files');
  if (g.lib) out.push('the console fetched its engine before a game file was chosen');
  if (!g.fell) out.push('a Flappy Bird round with no flap never ends');
  if (!g.flying) out.push('a Flappy Bird round flapped every 20 frames does not stay up');
  if (g.pieces !== 64 || g.sides.some(n => n !== 16)) out.push('chess for four does not set four armies of 16: ' + JSON.stringify(g.sides));
  if (!g.moved || g.turn !== 1) out.push('a move in chess for four does not pass the turn on (turn ' + g.turn + ', moved ' + g.moved + ')');
  return out;
}
module.exports = {
  fail: 'a game is not its own task under Task › Game',
  pass: 'Flappy Bird, the game console and chess for four are tasks under Task › Game drawn by card_; the bird falls and flaps; four armies, the turn passes',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the flap does nothing', p: 'noflap' }, { what: 'the turn never passes', p: 'noturn' }, { what: 'the bird\'s canvas dropped', p: 'nocanvas' }, { what: 'the car never slows off the road', p: 'grass' }, { what: 'Game Boy Advance files not known', p: 'nosys' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('game-tasks: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('game-tasks: a planted break was not caught');
  console.log('game-tasks: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
