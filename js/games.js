/* @family. — js/games.js GAMES ARE TASKS (owner, 13 Dec: each game its own card under games; bare-bones on the one core). Each a task under
   Task › Game (kinds.json task items), drawn by the one card_ through its activity's `draw`: Flappy Bird (back from games.js before 1cbc137f,
   one canvas, a tap or the space bar, nothing kept), the game console (NES by jsnes, Game Boy to DS by EmulatorJS, fetched only when a game file is chosen; the file is
   the person's own and stays on this device), and chess for four (a stub on chess.js's pieces: four armies on the 14 × 14 board, each move a
   tap and a tap, no rules yet). Proven by tools/checks/game-tasks.js. */

/* ---------- FLAPPY BIRD: the bird falls, a tap flaps; pipes come every FB_.spawn frames; a hit ends the round, a tap starts another. */
const FB_ = { grav: 0.45, flap: -7, gap: 98, pipeW: 42, speed: 2, spawn: 90, w: 300, h: 400 };
let FB_RUN_ = null;
function flappyBoard_() { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  return '<canvas class="flappy" width="' + FB_.w + '" height="' + FB_.h + '" role="img" aria-label="Flappy Bird"></canvas>';
}
/* ONE ROUND'S STATE, pure (tools/checks/game-tasks.js steps it): a new round, one frame, a flap. */
const fbNew_ = () => ({ y: FB_.h / 2, vy: 0, pipes: [], score: 0, frame: 0, dead: false });
const fbStep_ = (S, rnd) => { if (S.dead) return S; S.frame++; S.vy += FB_.grav; S.y += S.vy;
  if (S.frame % FB_.spawn === 0) S.pipes.push({ x: FB_.w, top: 40 + (rnd == null ? Math.random() : rnd) * (FB_.h - FB_.gap - 110), scored: false });
  S.pipes.forEach(p => { p.x -= FB_.speed; if (!p.scored && p.x + FB_.pipeW < 60) { p.scored = true; S.score++; } });
  S.pipes = S.pipes.filter(p => p.x + FB_.pipeW > 0);
  const r = 9, hit = S.pipes.some(p => 60 + r > p.x && 60 - r < p.x + FB_.pipeW && (S.y - r < p.top || S.y + r > p.top + FB_.gap));
  if (hit || S.y + r > FB_.h || S.y - r < 0) S.dead = true; return S; };
const fbFlap_ = S => { S.vy = FB_.flap; return S; };
const fbDraw_ = (c, S) => { const x = c.getContext && c.getContext('2d'); if (!x) return; const css = getComputedStyle(c);
  x.fillStyle = css.getPropertyValue('--fill-light') || '#9cf'; x.fillRect(0, 0, FB_.w, FB_.h);
  x.fillStyle = css.getPropertyValue('--act') || '#3a3'; S.pipes.forEach(p => { x.fillRect(p.x, 0, FB_.pipeW, p.top); x.fillRect(p.x, p.top + FB_.gap, FB_.pipeW, FB_.h); });
  x.fillStyle = css.color || '#000'; x.beginPath(); x.arc(60, S.y, 9, 0, Math.PI * 2); x.fill();
  x.font = '700 32px sans-serif'; x.textAlign = 'center'; x.fillText(String(S.score), FB_.w / 2, 42); };
const fbTap_ = c => { if (!FB_RUN_ || FB_RUN_.c !== c || FB_RUN_.S.dead) { FB_RUN_ = { c, S: fbNew_() };
    const R = FB_RUN_, go = () => { if (FB_RUN_ !== R || !c.isConnected) return; fbStep_(R.S); fbDraw_(c, R.S); if (!R.S.dead) requestAnimationFrame(go); };
    requestAnimationFrame(go); }
  fbFlap_(FB_RUN_.S); };
document.addEventListener('pointerdown', e => { const c = e.target && e.target.closest && e.target.closest('canvas.flappy'); if (c) fbTap_(c); });
document.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'ArrowUp') && FB_RUN_ && FB_RUN_.c.isConnected && !(e.target && e.target.closest && e.target.closest('input, textarea'))) { e.preventDefault(); fbTap_(FB_RUN_.c); } });

/* ---------- THE GAME CONSOLE: a game file the person owns (an .nes file), played by jsnes (Apache-2.0), fetched only when one is chosen.
   Nothing is sent anywhere: the file is read on this device. Arrows move, X and Z are A and B, Enter is Start, Shift is Select. */
const EMU_LIB_ = 'https://cdn.jsdelivr.net/npm/jsnes@2.1.0/dist/jsnes.min.js';
const EMU_KEYS_ = { ArrowUp: 4, ArrowDown: 5, ArrowLeft: 6, ArrowRight: 7, KeyX: 0, KeyZ: 1, ShiftLeft: 2, ShiftRight: 2, Enter: 3 };
let EMU_ = null;
function emulatorBoard_(x) {
  return pill_('form', { html: [pill_('typed', { attrs: { type: 'file', class: 'emu-file', accept: EMU_ACCEPT_, 'aria-label': String((x && x.title) || '') } })] })
    + '<canvas class="emu" width="256" height="240" role="img" aria-label="' + esc(String((x && x.title) || '')) + '"></canvas><div class="emu-host"></div>';
}
const emuLib_ = () => (window.jsnes ? Promise.resolve(window.jsnes) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = EMU_LIB_; s.onload = () => ok(window.jsnes); s.onerror = no; document.head.appendChild(s); }));
document.addEventListener('change', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('emu-file') || !b.files || !b.files[0]) return;
  if (emuSys_(b.files[0].name) !== 'nes') { emuOther_(b); return; }
  const c = b.closest('.card') && b.closest('.card').querySelector('canvas.emu'), rd = new FileReader(); if (!c) return;
  rd.onload = () => emuLib_().then(J => { const x = c.getContext('2d'), img = x.createImageData(256, 240);
    const nes = new J.NES({ onFrame: buf => { for (let i = 0; i < buf.length; i++) { const p = buf[i]; img.data[i * 4] = p & 255; img.data[i * 4 + 1] = (p >> 8) & 255; img.data[i * 4 + 2] = (p >> 16) & 255; img.data[i * 4 + 3] = 255; } x.putImageData(img, 0, 0); } });
    nes.loadROM(String(rd.result)); const R = EMU_ = { nes, c }; const go = () => { if (EMU_ !== R || !c.isConnected) return; nes.frame(); requestAnimationFrame(go); }; requestAnimationFrame(go); }).catch(() => {});
  rd.readAsBinaryString(b.files[0]); });
/* THE OTHER SYSTEMS (owner, 13 Dec: back as the older site had them): Game Boy and Color, Advance, N64 and DS, by EmulatorJS (GPL-3.0) and its
   cores, pinned, fetched only when such a file is chosen; the file is the person's own, read on this device and never sent. Its own keys play it. */
const EMU_SYS_ = { nes: 'nes', gb: 'gb', gbc: 'gb', gba: 'gba', z64: 'n64', n64: 'n64', v64: 'n64', nds: 'nds' };
const EMU_ACCEPT_ = Object.keys(EMU_SYS_).map(e => '.' + e).join(',');
const EMU_CORE_ = { gb: 'gambatte', gba: 'mgba', n64: 'mupen64plus_next', nds: 'melonds' };
const EMU_VER_ = '4.2.3', EMU_CDN_ = 'https://cdn.jsdelivr.net/npm/', EMU_SRC_ = ['storage.js', 'gamepad.js', 'nipplejs.js', 'shaders.js', 'GameManager.js', 'compression.js', 'emulator.js'];
const emuSys_ = name => EMU_SYS_[String(name || '').toLowerCase().replace(/^.*\./, '')] || '';
const emuScript_ = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
let EMU_JS_ = null;
const emuJs_ = () => EMU_JS_ || (EMU_JS_ = EMU_SRC_.reduce((p, f) => p.then(() => emuScript_(EMU_CDN_ + '@emulatorjs/emulatorjs@' + EMU_VER_ + '/data/src/' + f)), Promise.resolve()).catch(e => { EMU_JS_ = null; throw e; }));
function emuOther_(b) {
  const card = b.closest('.card'), host = card && card.querySelector('.emu-host'), sys = emuSys_(b.files[0].name), core = EMU_CORE_[sys]; if (!host || !core) return;
  EMU_ = null; const url = URL.createObjectURL(b.files[0]);
  emuJs_().then(() => { const pkg = EMU_CDN_ + '@emulatorjs/core-' + core + '@' + EMU_VER_ + '/'; host.id = 'emu-host';
    new window.EmulatorJS('#emu-host', { gameUrl: url, system: core, dataPath: EMU_CDN_ + '@emulatorjs/emulatorjs@' + EMU_VER_ + '/data/', startOnLoad: true, disableLocalStorage: true,
      filePaths: { [core + '.json']: pkg + 'reports/' + core + '.json', [core + '-wasm.data']: pkg + core + '-wasm.data', [core + '-legacy-wasm.data']: pkg + core + '-legacy-wasm.data' } }); }).catch(() => {});
}
['keydown', 'keyup'].forEach(t => document.addEventListener(t, e => { const k = EMU_KEYS_[e.code]; if (k == null || !EMU_ || !EMU_.c.isConnected) return; e.preventDefault(); EMU_.nes[t === 'keydown' ? 'buttonDown' : 'buttonUp'](1, k); }));

/* ---------- CHESS FOR FOUR (a stub, owner 13 Dec: queued): the 14 × 14 board less its four 3 × 3 corners, four armies (red, blue, yellow,
   green) on chess.js's pieces, played in turn round the board; a tap picks one of the side to move, a tap on another square puts it there.
   No rules yet: any square that is on the board. */
const C4_N = 14, C4_SIDES = ['red', 'blue', 'yellow', 'green'];
const c4On_ = i => { const f = i % C4_N, r = Math.floor(i / C4_N); return !((f < 3 || f > 10) && (r < 3 || r > 10)); };
function c4New_() { const b = Array(C4_N * C4_N).fill(null), back = 'rnbkqbnr'.split(''), put = (sq, p, s) => { b[sq] = { p, s }; };
  back.forEach((p, k) => { put(13 * C4_N + 3 + k, p, 0); put(12 * C4_N + 3 + k, 'p', 0); put(0 * C4_N + 3 + k, p, 2); put(1 * C4_N + 3 + k, 'p', 2);
    put((3 + k) * C4_N + 0, p, 1); put((3 + k) * C4_N + 1, 'p', 1); put((3 + k) * C4_N + 13, p, 3); put((3 + k) * C4_N + 12, 'p', 3); });
  return { b, turn: 0, pick: -1 }; }
let C4_ = null;
const C4_GLYPH = [{ k: '\u2654', q: '\u2655', r: '\u2656', b: '\u2657', n: '\u2658', p: '\u2659' }, CH_GLYPH]; /* red and yellow outlined, blue and green filled */
function chess4Board_() { const G = C4_ = C4_ || c4New_(), rows = [];
  for (let r = 0; r < C4_N; r++) rows.push('<tr>' + G.b.slice(r * C4_N, r * C4_N + C4_N).map((c, f) => { const i = r * C4_N + f;
    return '<td>' + (!c4On_(i) ? '' : '<button type="button" data-do="chess4-sq" data-sq="' + i + '"' + (i === G.pick ? ' aria-pressed="true"' : '') + ' aria-label="' + (c ? C4_SIDES[c.s] + ' ' + CH_NAME[c.p] : 'empty') + '">' + (c ? C4_GLYPH[c.s % 2][c.p] : '\u00b7') + '</button>') + '</td>'; }).join('') + '</tr>');
  return '<table class="chess4" aria-label="chess for four">' + rows.join('') + '</table><p class="chess-say" aria-live="polite">' + C4_SIDES[G.turn] + '</p>'; }
const c4Tap_ = (G, i) => { if (!c4On_(i)) return G; const c = G.b[i];
  if (G.pick >= 0 && i !== G.pick && !(c && c.s === G.turn)) { G.b[i] = G.b[G.pick]; G.b[G.pick] = null; G.pick = -1; G.turn = (G.turn + 1) % 4; }
  else G.pick = c && c.s === G.turn && i !== G.pick ? i : -1; return G; };
Object.assign(DO_, { 'chess4-sq': el => { c4Tap_(C4_ = C4_ || c4New_(), Number(el.dataset.sq)); paint(); } });
