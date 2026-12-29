/* @family. — js/games.js @lazy (loaded when a game card is first drawn: tools/files-order.js, js/shell.js lazyJs_) GAMES ARE TASKS (owner, 13 Dec: each game its own card under games; bare-bones on the one core). Each a task under
   Task › Game (kinds.json tasks), drawn by the one card_ through its activity's `draw`: Flappy Bird (back from games.js before 1cbc137f,
   one canvas, a tap or the space bar, nothing kept), the owner's own games (each its own card, its file in the owner's Drive: NES by jsnes, Game Boy to DS by EmulatorJS, fetched only
   when played; an Xbox disc linked to its browser port), and chess for four (four armies on the 14 × 14 board in chess.js's pieces, played by the rules round one device). Proven by tools/checks/game-tasks.js and chess-four.js. */

/* ---------- FLAPPY BIRD: the bird falls, a tap flaps; pipes come every FB_.spawn frames; a hit ends the round, a tap starts another. */
const FB_ = { grav: 0.45, flap: -7, gap: 98, pipeW: 42, speed: 2, spawn: 90, w: 300, h: 400, pipeTop: 40, pipeRoom: 110, scoreY: 42 };
let FB_RUN_ = null;
function flappyBoard_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  return '<canvas class="flappy" style="touch-action:none;max-height:none" width="' + FB_.w + '" height="' + FB_.h + '" role="img" aria-label="' + esc(String((x && x.title) || '')) + '"></canvas>';
}
/* ONE ROUND'S STATE, pure (tools/checks/game-tasks.js steps it): a new round, one frame, a flap. */
const fbNew_ = () => ({ y: FB_.h / 2, vy: 0, pipes: [], score: 0, frame: 0, dead: false });
const fbStep_ = (S, rnd) => { if (S.dead) return S; S.frame++; S.vy += FB_.grav; S.y += S.vy;
  if (S.frame % FB_.spawn === 0) S.pipes.push({ x: FB_.w, top: FB_.pipeTop + (rnd == null ? Math.random() : rnd) * (FB_.h - FB_.gap - FB_.pipeRoom), scored: false });
  S.pipes.forEach(p => { p.x -= FB_.speed; if (!p.scored && p.x + FB_.pipeW < 60) { p.scored = true; S.score++; } });
  S.pipes = S.pipes.filter(p => p.x + FB_.pipeW > 0);
  const r = 9, hit = S.pipes.some(p => 60 + r > p.x && 60 - r < p.x + FB_.pipeW && (S.y - r < p.top || S.y + r > p.top + FB_.gap));
  if (hit || S.y + r > FB_.h || S.y - r < 0) S.dead = true; return S; };
const fbFlap_ = S => { S.vy = FB_.flap; return S; };
/* A GAME'S SCORE IN THE PAGE'S OWN TYPE (owner, 14 Dec: every colour and size from the root tokens): bold, the reader's word size times `k`. */
const gameFont_ = (css, k) => { const fs = getComputedStyle(document.documentElement).fontSize; return css.getPropertyValue('--bold').trim() + ' ' + parseFloat(fs) * k + fs.replace(/[\d.]+/, '') + ' ' + css.fontFamily; };
const fbDraw_ = (c, S) => { const x = c.getContext && c.getContext('2d'); if (!x) return; const css = getComputedStyle(c);
  x.fillStyle = css.getPropertyValue('--fill-light'); x.fillRect(0, 0, FB_.w, FB_.h);
  x.fillStyle = css.getPropertyValue('--act'); S.pipes.forEach(p => { x.fillRect(p.x, 0, FB_.pipeW, p.top); x.fillRect(p.x, p.top + FB_.gap, FB_.pipeW, FB_.h); });
  x.fillStyle = css.color; x.beginPath(); x.arc(60, S.y, 9, 0, Math.PI * 2); x.fill();
  x.font = gameFont_(css, 2); x.textAlign = 'center'; x.fillText(String(S.score), FB_.w / 2, FB_.scoreY); };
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
/* THE OWNER'S OWN GAMES (owner, 25 Dec; each its own card, 26 Dec): a task of activity ownGame names in its `file` the owner's own copy in the
   owner's Drive. The card is shared with no one, and the backend (backend/games-drive.gs) refuses every other account, so a guest never
   reaches a byte. The list of the owner's files comes once from the backend; a file small enough is fetched with a tap into memory and
   played here; one too big (a disc image) is linked in the owner's Drive, beside the card's `link`, the browser port that reads it on the device. */
let EMU_OWN_ = null;
/* THE LIST'S OWN STATE (owner, 29 Dec: the card showed nothing at all): asking (`asking`), or what went wrong (`said`), so the card always says
   where it is: the pending outline while asked, one failure tag (store.js failTag_) that retries by itself and on a tap, never a blank. */
const EMU_ASK_ = { asking: false, said: '', at: 0, why: {} };
const emuOwn_ = () => { if (!may_('site')) return [];
  if (!EMU_OWN_ && !EMU_ASK_.asking) { EMU_ASK_.asking = true; EMU_ASK_.said = '';
    api({ action: 'task', what: 'game', door: 'fetch', personId: USER.personId || '' }).then(d => { EMU_ASK_.asking = false;
      if (d && d.success && Array.isArray(d.games)) EMU_OWN_ = d.games; else { EMU_ASK_.said = String((d && (d.why || d.error)) || 'no answer'); emuAgain_(); } paint(); })
      .catch(e => { EMU_ASK_.asking = false; EMU_ASK_.said = String((e && e.message) || e || 'no connection'); emuAgain_(); paint(); }); }
  return EMU_OWN_ || []; };
const emuAgain_ = () => { clearTimeout(EMU_ASK_.at); EMU_ASK_.at = setTimeout(() => { if (!EMU_OWN_ && EMU_ASK_.said) { EMU_ASK_.said = ''; paint(); } }, STORE_.retryMs); };
/* THE NES'S OWN BUTTONS ON THE GLASS (a phone has no keys): each pressed and let go as its key would be (EMU_KEYS_'s codes). */
const EMU_PAD_ = { ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', ArrowRight: '→', KeyZ: 'B', KeyX: 'A', ShiftLeft: '◦', Enter: '▸' };
function ownGameBoard_(x) {
  if (!x || !may_('site')) return '';
  const file = String(x.ownFile || ''), g = emuOwn_().filter(f => String(f.name) === file)[0], title = String(x.title || '');
  if (!g) { if (EMU_ASK_.said) return failTag_('own-games-again', say_({ w: 'own-game-failed', vars: { why: EMU_ASK_.said } }));
    if (!EMU_OWN_) return pending_(2);
    return failTag_('own-games-again', say_({ w: 'own-game-missing', vars: { file } })); } /* the list came, without this file: its name is said, to fix in Drive */
  if (g.big) return pill_('line', { text: say_({ w: 'own-game-big', vars: { file: String(g.name) } }) })
    + pill_('row', { html: pill_('go', { attrs: { href: driveOpen_(g.id), target: '_blank', rel: 'noopener' }, text: String(g.name) }) }); /* the player is the card's own `link` */
  const why = EMU_ASK_.why[g.id];
  return (why ? failTag_('own-games-again', say_({ w: 'own-game-failed', vars: { why } })) : '')
    + pill_('row', { html: pill_('choice', { attrs: { class: 'emu-own' }, data: { id: g.id }, text: title }) })
    + '<canvas class="emu" style="touch-action:none;max-height:none" width="256" height="240" role="img" aria-label="' + esc(title) + '"></canvas><div class="emu-host"></div>'
    + (emuSys_(g.name) !== 'nes' ? '' : pill_('row', { html: Object.keys(EMU_PAD_).map(k => pill_('choice', { attrs: { class: 'emu-pad' }, data: { key: k }, text: EMU_PAD_[k] })).join('') }));
}
const emuLib_ = () => (window.jsnes ? Promise.resolve(window.jsnes) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = EMU_LIB_; s.onload = () => ok(window.jsnes); s.onerror = no; document.head.appendChild(s); }));
document.addEventListener('click', e => { const el = e.target && e.target.closest && e.target.closest('.emu-own'), g = el && (EMU_OWN_ || []).filter(f => f.id === el.dataset.id)[0]; if (!g || !may_('site')) return;
  delete EMU_ASK_.why[g.id];
  api({ action: 'task', what: 'game', door: 'fetch', personId: USER.personId || '', file: g.id }).then(d => { if (!d || !d.success || !d.bytes) { EMU_ASK_.why[g.id] = String((d && (d.why || d.error)) || 'no answer'); paint(); return; }
    const raw = atob(d.bytes), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
    emuPlay_(el, new File([u8], String(d.name || g.name))); }).catch(e => { EMU_ASK_.why[g.id] = String((e && e.message) || e || 'no connection'); paint(); }); });
Object.assign(DO_, { 'own-games-again': () => { clearTimeout(EMU_ASK_.at); EMU_ASK_.why = {}; EMU_ASK_.said = ''; EMU_OWN_ = null; paint(); } });
/* ONE FILE PLAYED, whether chosen on this device or the owner's own: an .nes file by jsnes, any other by EmulatorJS. */
function emuPlay_(b, file) {
  if (emuSys_(file.name) !== 'nes') { emuOther_(b, file); return; }
  const c = b.closest('.card') && b.closest('.card').querySelector('canvas.emu'), rd = new FileReader(); if (!c) return;
  rd.onload = () => emuLib_().then(J => { const x = c.getContext('2d'), img = x.createImageData(NES_.w, NES_.h);
    const nes = new J.NES({ onFrame: buf => { for (let i = 0; i < buf.length; i++) { const p = buf[i]; NES_.shifts.forEach((b, k) => { img.data[i * 4 + k] = (p >> b) & NES_.byte; }); img.data[i * 4 + 3] = NES_.byte; } x.putImageData(img, 0, 0); } });
    nes.loadROM(String(rd.result)); const R = EMU_ = { nes, c }; const go = () => { if (EMU_ !== R || !c.isConnected) return; nes.frame(); requestAnimationFrame(go); }; requestAnimationFrame(go); }).catch(() => {});
  rd.readAsBinaryString(file); }
/* THE OTHER SYSTEMS (owner, 13 Dec: back as the older site had them): Game Boy and Color, Advance, N64 and DS, by EmulatorJS (GPL-3.0) and its
   cores, pinned, fetched only when such a file is chosen; the file is the person's own, read on this device and never sent. Its own keys play it. */
const EMU_SYS_ = SHARED_SETTINGS.games.systems; /* each file ending's system, said once (settings.json games) */
const EMU_CORE_ = { gb: 'gambatte', gba: 'mgba', n64: 'mupen64plus_next', nds: 'melonds' };
const EMU_JS_SRC_ = { ver: '4.2.3', cdn: 'https://cdn.jsdelivr.net/npm/', src: ['storage.js', 'gamepad.js', 'nipplejs.js', 'shaders.js', 'GameManager.js', 'compression.js', 'emulator.js'] };
const EMU_VER_ = EMU_JS_SRC_.ver, EMU_CDN_ = EMU_JS_SRC_.cdn, EMU_SRC_ = EMU_JS_SRC_.src;
const emuSys_ = name => EMU_SYS_[String(name || '').toLowerCase().replace(/^.*\./, '')] || '';
const emuScript_ = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
let EMU_JS_ = null;
const emuJs_ = () => EMU_JS_ || (EMU_JS_ = EMU_SRC_.reduce((p, f) => p.then(() => emuScript_(EMU_CDN_ + '@emulatorjs/emulatorjs@' + EMU_VER_ + '/data/src/' + f)), Promise.resolve()).catch(e => { EMU_JS_ = null; throw e; }));
function emuOther_(b, file) {
  const card = b.closest('.card'), host = card && card.querySelector('.emu-host'), sys = emuSys_(file.name), core = EMU_CORE_[sys]; if (!host || !core) return;
  EMU_ = null; const url = URL.createObjectURL(file);
  emuJs_().then(() => { const pkg = EMU_CDN_ + '@emulatorjs/core-' + core + '@' + EMU_VER_ + '/'; host.id = 'emu-host';
    new window.EmulatorJS('#emu-host', { gameUrl: url, system: core, dataPath: EMU_CDN_ + '@emulatorjs/emulatorjs@' + EMU_VER_ + '/data/', startOnLoad: true, disableLocalStorage: true,
      filePaths: { [core + '.json']: pkg + 'reports/' + core + '.json', [core + '-wasm.data']: pkg + core + '-wasm.data', [core + '-legacy-wasm.data']: pkg + core + '-legacy-wasm.data' } }); }).catch(() => {});
}
const emuKey_ = (down, code) => { const k = EMU_KEYS_[code]; if (k == null || !EMU_ || !EMU_.c.isConnected) return false; EMU_.nes[down ? 'buttonDown' : 'buttonUp'](1, k); return true; };
const EMU_PRESS_ = { pointerdown: true, pointerup: false, pointercancel: false, pointerleave: false }; /* a pad button pressed, or let go */
Object.keys(EMU_PRESS_).forEach(t => document.addEventListener(t, e => { const el = e.target && e.target.closest && e.target.closest('.emu-pad'); if (el && emuKey_(EMU_PRESS_[t], el.dataset.key)) e.preventDefault(); }, true));
['keydown', 'keyup'].forEach(t => document.addEventListener(t, e => { const k = EMU_KEYS_[e.code]; if (k == null || !EMU_ || !EMU_.c.isConnected) return; e.preventDefault(); EMU_.nes[t === 'keydown' ? 'buttonDown' : 'buttonUp'](1, k); }));

/* ---------- CHESS FOR FOUR (owner, 25 Dec: built, playable on one device): the 14 × 14 board less its four 3 × 3 corners, four armies on
   chess.js's pieces and its one board (boardDraw_), played in turn round the board (south, west, north, east). Each piece moves as in chess,
   its pawns forward from its own side (one or two from the start, taking diagonally forward), made a queen on its eighth rank (the board's
   middle, as four-player chess is played). A move that leaves one's own king attacked by any side still playing is refused. A side with no
   legal move on its turn is out (checkmate, or stalemate); a side whose king is taken is out; its pieces leave the board. The last side left
   wins; a tap on the finished board starts again. No castling and no en passant. Black and white as the site is: each army its own ink and rim.
   Proven by tools/checks/chess-four.js. */
/* THE CONSOLE'S SCREEN: jsnes's frame size and each pixel's red, green and blue bits (its word: blue high, red low), one byte each */
const NES_ = { w: 256, h: 240, byte: 255, shifts: [0, 8, 16] };
/* CHESS FOR FOUR: the board's side; the corners cut away are three squares deep; each side's name (a word), its forward step [rows, files], the row or
   file its pawns start on and the one they are made queens on (its eighth rank), its ink and its rim */
const C4_BOARD_ = { n: 14, cut: 3, sides: ['white', 'black', 'light-grey', 'dark-grey'], why: { mate: 'chess4-mate', stale: 'chess4-stalemate', taken: 'chess4-king' }, fwd: [[-1, 0], [0, 1], [1, 0], [0, -1]], pawn: [12, 1, 1, 12], queen: [6, 7, 7, 6], ink: ['var(--light)', 'var(--dark)', 'color-mix(in srgb, var(--dark) 30%, var(--light))', 'color-mix(in srgb, var(--dark) 65%, var(--light))'], rim: ['dark', 'light', 'dark', 'light'] };
const C4_N = C4_BOARD_.n, C4_SIDES = C4_BOARD_.sides, c4Side_ = s => text_('side-' + C4_SIDES[s]); /* each a words key side-<side> (settings.json words, every language; tools/checks/spoken-words.js) */
const c4On_ = i => { const f = i % C4_N, r = Math.floor(i / C4_N), c = C4_BOARD_.cut; return i >= 0 && i < C4_N * C4_N && !((f < c || f >= C4_N - c) && (r < c || r >= C4_N - c)); };
const c4At_ = (r, f) => (r < 0 || f < 0 || r >= C4_N || f >= C4_N ? -1 : r * C4_N + f);
function c4New_() { const b = Array(C4_N * C4_N).fill(null), back = 'rnbkqbnr'.split(''), put = (sq, p, s) => { b[sq] = { p, s }; };
  back.forEach((p, k) => { put((C4_N - 1) * C4_N + 3 + k, p, 0); put((C4_N - 2) * C4_N + 3 + k, 'p', 0); put(0 * C4_N + 3 + k, p, 2); put(1 * C4_N + 3 + k, 'p', 2);
    put((3 + k) * C4_N + 0, p, 1); put((3 + k) * C4_N + 1, 'p', 1); put((3 + k) * C4_N + C4_N - 1, p, 3); put((3 + k) * C4_N + C4_N - 2, 'p', 3); });
  return { b, turn: 0, pick: -1, out: [false, false, false, false], last: null, win: -1, said: '' }; }
let C4_ = null;
const C4_STEPS_ = { n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], k: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] };
const C4_RAYS_ = { r: C4_STEPS_.k.slice(0, 4), b: C4_STEPS_.k.slice(4), q: C4_STEPS_.k };
/* EVERY SQUARE A PIECE ON `i` REACHES (its own side's pieces block it; another side's may be taken), the rules of check aside */
function c4Reach_(G, i) { const c = G.b[i]; if (!c) return []; const r = Math.floor(i / C4_N), f = i % C4_N, out = [], s = c.s;
  const at = (dr, df) => { const j = c4At_(r + dr, f + df); return j >= 0 && c4On_(j) ? j : -1; };
  if (c.p === 'p') { const [dr, df] = C4_BOARD_.fwd[s], one = at(dr, df), home = (dr ? r : f) === C4_BOARD_.pawn[s];
    if (one >= 0 && !G.b[one]) { out.push(one); const two = at(2 * dr, 2 * df); if (home && two >= 0 && !G.b[two]) out.push(two); }
    [[dr || 1, df || 1], [dr || -1, df || -1]].forEach(([a, d]) => { const j = at(a, d); if (j >= 0 && G.b[j] && G.b[j].s !== s) out.push(j); }); }
  else if (C4_STEPS_[c.p]) C4_STEPS_[c.p].forEach(([a, d]) => { const j = at(a, d); if (j >= 0 && (!G.b[j] || G.b[j].s !== s)) out.push(j); });
  else C4_RAYS_[c.p].forEach(([a, d]) => { for (let k = 1; ; k++) { const j = at(a * k, d * k); if (j < 0) break; if (G.b[j]) { if (G.b[j].s !== s) out.push(j); break; } out.push(j); } });
  return out; }
const c4King_ = (G, s) => G.b.findIndex(c => c && c.s === s && c.p === 'k');
/* SIDE `s`'s KING ATTACKED by any side still playing */
const c4Checked_ = (G, s) => { const k = c4King_(G, s); return k >= 0 && G.b.some((c, i) => c && c.s !== s && !G.out[c.s] && c4Reach_(G, i).indexOf(k) !== -1); };
/* ONE MOVE PLAYED ON A COPY (a pawn on its eighth rank made a queen) */
const c4Play_ = (G, from, to) => { const b = G.b.slice(), c = b[from], r = Math.floor(to / C4_N), f = to % C4_N, [dr] = C4_BOARD_.fwd[c.s];
  b[to] = c.p === 'p' && (dr ? r : f) === C4_BOARD_.queen[c.s] ? { p: 'q', s: c.s } : c; b[from] = null; return Object.assign({}, G, { b }); };
/* THE LEGAL MOVES OF THE PIECE ON `i`: those that leave its own king unattacked */
const c4Legal_ = (G, i) => (G.b[i] ? c4Reach_(G, i).filter(j => !c4Checked_(c4Play_(G, i, j), G.b[i].s)) : []);
const c4CanMove_ = (G, s) => G.b.some((c, i) => c && c.s === s && c4Legal_(G, i).length);
/* A SIDE GOES OUT: its pieces leave the board */
const c4Out_ = (G, s, why) => { G.out[s] = true; G.b = G.b.map(c => (c && c.s === s ? null : c)); G.said = (G.said ? G.said + ' ' : '') + text_('chess4-out', { side: c4Side_(s), why: text_(C4_BOARD_.why[why]) }); };
/* THE TURN PASSES to the next side still playing; one that cannot move there is out (checkmate or stalemate), and so on round; one left wins */
function c4Next_(G) { for (let k = 0; k < 4; k++) { const left = [0, 1, 2, 3].filter(s => !G.out[s]); if (left.length < 2) { G.win = left[0]; return G; }
    let s = G.turn; do { s = (s + 1) % 4; } while (G.out[s]); G.turn = s;
    if (c4CanMove_(G, s)) return G; c4Out_(G, s, c4Checked_(G, s) ? 'mate' : 'stale'); }
  return G; }
/* A TAP: a finished game starts again; a piece of the side to move is picked; a picked piece goes to a square it may legally reach (a king
   taken puts its side out); anything else lets the pick go. */
const c4Tap_ = (G, i) => { if (G.win >= 0) return c4New_(); if (!c4On_(i)) return G; const c = G.b[i];
  if (G.pick >= 0 && c4Legal_(G, G.pick).indexOf(i) !== -1) { const took = c; G.said = ''; G.b = c4Play_(G, G.pick, i).b; G.last = { from: G.pick, to: i }; G.pick = -1;
    if (took && took.p === 'k') c4Out_(G, took.s, 'taken'); c4Next_(G); }
  else G.pick = c && c.s === G.turn && i !== G.pick ? i : -1; return G; };
/* WHAT THE BOARD SAYS: who is out, whose turn, check; or who won */
const c4Say_ = G => (G.said ? G.said + ' ' : '') + (G.win >= 0 ? text_('chess4-win', { side: c4Side_(G.win) })
  : text_(c4Checked_(G, G.turn) ? 'chess-check' : 'chess-to-move', { side: c4Side_(G.turn) }));
/* EACH ARMY ITS OWN INK, BLACK AND WHITE (the site's look): white, black, and two greys mixed from them, each with its rim */
const C4_INK = s => '--pc: ' + C4_BOARD_.ink[s] + '; --rim: var(--' + C4_BOARD_.rim[s] + ')';
/* the one board (js/chess.js boardDraw_): the same squares and glyphs as two-player chess; the picked piece's moves, the last move and a king in check marked as there */
function chess4Board_() { const G = C4_ = C4_ || c4New_(), can = G.pick >= 0 ? c4Legal_(G, G.pick) : [], chk = [0, 1, 2, 3].filter(s => !G.out[s] && c4Checked_(G, s)).map(s => c4King_(G, s));
  const cells = G.b.map((c, i) => (!c4On_(i) ? { off: true } : { i, act: 'chess4-sq', label: c ? chOf_(C4_SIDES[c.s], c.p) : text_('square-empty'),
    cls: ['sq', (i % C4_N + Math.floor(i / C4_N)) % 2 ? 'dk' : 'lt'].concat(i === G.pick ? ['pick'] : [], can.indexOf(i) !== -1 ? [c ? 'take' : 'can'] : [], G.last && (i === G.last.from || i === G.last.to) ? ['last'] : [], chk.indexOf(i) !== -1 ? ['chk'] : []),
    glyph: c ? CH_GLYPH[c.p] : '', ink: c ? C4_INK(c.s) : '' }));
  return boardDraw_(C4_N, cells, text_('chess-four-board'), G.win >= 0 ? ' is-over' : '') + '<p class="chess-say" aria-live="polite">' + c4Say_(G) + '</p>'; }
Object.assign(DO_, { 'chess4-sq': el => { C4_ = c4Tap_(C4_ = C4_ || c4New_(), Number(el.dataset.sq)); paint(); } });

/* ---------- THE HOMETOWN RACER (owner, 13 Dec: back from the older site, bare-bones): a car driven round a real town's streets, seen from
   above. The maps are public OpenStreetMap data (data/race-maps/, ODbL, LICENSE.md), one file per town, listed in index.json; a place is
   chosen from that list, never from where the player is (no location asked or kept). Arrows steer and drive; off the road the car slows. Its
   one number is the metres driven on the road this round; nothing is kept. */
const RACE_ = { w: 320, h: 320, scale: 1.5, accel: 0.12, drag: 0.98, grass: 0.9, turn: 0.05, top: 6, carW: 6, carH: 3 };
let RACE_RUN_ = null, RACE_LIST_ = null;
const RACE3D_ = { src: 'games/racer3d.js', at: '' }; /* the 3D engine's file, and whether it is asked, in or failed */
function racerBoard_(x) {
  const places = RACE_LIST_ || [];
  if (!RACE_LIST_) { RACE_LIST_ = []; get_('data/race-maps/index.json').then(L => { RACE_LIST_ = Array.isArray(L) ? L : []; paint(); }); }
  const pick = pill_('row', { html: places.map((p, i) => pill_('choice', { attrs: { class: 'race-place' }, data: { i }, on: !!(RACE_RUN_ && RACE_RUN_.i === i), text: String(p.place || '') })).join('') });
  /* IN 3D WHERE THE BROWSER CAN (owner, 29 Dec: "we already had one before"): the older site's WebGL racer (games/racer3d.js, fetched only
     when this card is drawn): the street seen from behind the car, its buildings, a lap of gates; pedals for a phone, arrows and WASD for keys.
     Drawn here as markup, so a repaint keeps the canvas it draws on. Until it is in, the pending outline; it failing, or no WebGL, the top-down racer. */
  if (typeof R3D_ !== 'object' && RACE3D_.at === '') { RACE3D_.at = 'asking'; const s = document.createElement('script'); s.src = RACE3D_.src;
    s.onload = () => { RACE3D_.at = typeof R3D_ === 'object' ? 'in' : 'failed'; paint(); }; s.onerror = () => { RACE3D_.at = 'failed'; paint(); }; document.head.appendChild(s); }
  if (RACE3D_.at === 'asking') return pick + pending_(2);
  if (typeof R3D_ === 'object' && R3D_.can()) { if (RACE_RUN_ && RACE_RUN_.gl) R3D_.still();
    const pad = (k, t) => '<button type="button" class="race-pad" data-pad="' + k + '" aria-label="' + esc(say_({ w: 'race-' + k })) + '">' + t + '</button>';
    return pick + '<div class="race-box"><canvas class="race-gl" style="touch-action:none;max-height:none" width="640" height="480" role="img" aria-label="' + esc(String((x && x.title) || '')) + '"></canvas>'
      + '<p class="race-hud"><b data-hud="mph"></b> <span data-hud="road"></span> <span data-hud="gate"></span> <span data-hud="time"></span></p>'
      + pill_('row', { html: pad('left', '\u25c0') + pad('right', '\u25b6') + pad('brake', say_({ w: 'race-brake' })) + pad('go', say_({ w: 'race-go' })) }) + '</div>'; }
  return pick
    + '<canvas class="race" style="touch-action:none;max-height:none" width="' + RACE_.w + '" height="' + RACE_.h + '" tabindex="0" role="img" aria-label="' + esc(String((x && x.title) || '')) + '"></canvas>';
}
/* A MAP'S ROADS, pure: the file's points (decimetres east, north) joined by each road's indices, in metres. */
const raceRoads_ = map => { const P = (map && map.pts) || []; return ((map && map.roads) || []).map(r => ({ w: Math.max(3, (r[2] || 60) / 10), line: (r[5] || []).map(i => [P[3 * i] / 10, P[3 * i + 1] / 10]) })).filter(r => r.line.length > 1); };
/* ON THE ROAD, pure: within half a road's width of one of its segments. */
const raceOnRoad_ = (roads, x, y) => roads.some(r => r.line.some((a, k) => { const b = r.line[k + 1]; if (!b) return false;
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)), ex = a[0] + t * dx - x, ey = a[1] + t * dy - y;
  return ex * ex + ey * ey <= (r.w / 2) * (r.w / 2); }));
/* THE CAR'S START, pure (live walk, 28 Dec: it faced east whatever the road, so a held finger drove it straight off): the first road's first point, facing along it. */
const raceStart_ = roads => { const [a, b] = roads[0].line; return { x: a[0], y: a[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]), v: 0, m: 0 }; };
/* ONE STEP OF THE CAR, pure: keys held { up, down, left, right }; on the road it keeps its speed, off it slows; the metres on road counted. */
const raceStep_ = (S, roads, keys) => { if (keys.up) S.v = Math.min(RACE_.top, S.v + RACE_.accel); if (keys.down) S.v = Math.max(-RACE_.top / 2, S.v - RACE_.accel);
  if (keys.left) S.a += RACE_.turn * Math.sign(S.v || 1); if (keys.right) S.a -= RACE_.turn * Math.sign(S.v || 1);
  S.x += Math.cos(S.a) * S.v; S.y += Math.sin(S.a) * S.v; const on = raceOnRoad_(roads, S.x, S.y); S.v *= on ? RACE_.drag : RACE_.grass; if (on) S.m += Math.abs(S.v); return S; };
const raceDraw_ = (c, R) => { const x = c.getContext && c.getContext('2d'); if (!x) return; const css = getComputedStyle(c), k = RACE_.scale, S = R.S;
  x.fillStyle = css.getPropertyValue('--fill-light'); x.fillRect(0, 0, RACE_.w, RACE_.h); x.save(); x.translate(RACE_.w / 2, RACE_.h / 2); x.scale(k, -k); x.translate(-S.x, -S.y);
  x.strokeStyle = css.getPropertyValue('--fill-dark'); x.lineCap = 'round';
  R.roads.forEach(r => { x.lineWidth = r.w; x.beginPath(); r.line.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); });
  x.translate(S.x, S.y); x.rotate(S.a); x.fillStyle = css.getPropertyValue('--act'); x.fillRect(-RACE_.carW / 2, -RACE_.carH / 2, RACE_.carW, RACE_.carH); x.restore();
  x.fillStyle = css.color; x.font = gameFont_(css, 1); x.fillText(Math.round(S.m) + ' m', 8, 24); };
const RACE_KEYS_ = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }, RACE_HELD_ = {};
['keydown', 'keyup'].forEach(t => document.addEventListener(t, e => { const k = RACE_KEYS_[e.key]; if (!k || !RACE_RUN_ || !RACE_RUN_.c.isConnected) return; e.preventDefault(); RACE_HELD_[k] = t === 'keydown'; }));
/* A FINGER DRIVES (live walk, iPhone 13, 26 Dec: arrows only, so a phone could not play): held on the map the car goes; left or right of its
   middle third it turns that way; let go, it coasts. tools/checks/game-width.js */
const raceTouch_ = e => { const c = e.target && e.target.closest && e.target.closest('canvas.race'); if (!c || !RACE_RUN_ || RACE_RUN_.c !== c) return; e.preventDefault();
  if (e.type === 'pointerup' || e.type === 'pointercancel') { RACE_HELD_.up = RACE_HELD_.left = RACE_HELD_.right = false; return; }
  if (e.type === 'pointermove' && !e.buttons && e.pointerType === 'mouse') return;
  const r = c.getBoundingClientRect(), f = (e.clientX - r.left) / (r.width || 1); RACE_HELD_.up = true; RACE_HELD_.left = f < 1 / 3; RACE_HELD_.right = f > 2 / 3; };
document.addEventListener('pointerdown', raceTouch_, { passive: false }); document.addEventListener('pointermove', raceTouch_, { passive: false });
document.addEventListener('pointerup', raceTouch_); document.addEventListener('pointercancel', raceTouch_);
/* a place is a choice pill the card's own canvas listens for, like the console's file (no action: nothing is posted). */
document.addEventListener('click', e => { const el = e.target && e.target.closest && e.target.closest('.race-place'); if (!el) return; const i = Number(el.dataset.i), p = (RACE_LIST_ || [])[i], c = el.closest('.card') && el.closest('.card').querySelector('canvas.race'), gl = el.closest('.card') && el.closest('.card').querySelector('canvas.race-gl');
  if (p && gl && typeof R3D_ === 'object') { get_(String(p.file)).then(map => { if (!map || !Array.isArray(map.pts)) return; RACE_RUN_ = { i, gl: true }; R3D_.adopt(map); paint(); }); return; }
  if (!p || !c) return;
  get_(String(p.file)).then(map => { const roads = raceRoads_(map); if (!roads.length) return; const R = RACE_RUN_ = { i, c, roads, S: raceStart_(roads) };
    const go = () => { if (RACE_RUN_ !== R || !c.isConnected) return; raceStep_(R.S, roads, RACE_HELD_); raceDraw_(c, R); requestAnimationFrame(go); }; requestAnimationFrame(go); }); });

/* ---------- IMPOSTER (owner, 21 Dec): the party game passed round one phone. A number of players (3 or more, Write…); one is the imposter,
   chosen at random. Each player in turn taps to see: everyone sees the category, everyone but the imposter the secret word; tap to hide, pass
   on. Then the group talks, votes, and Reveal shows who it was and the word; New round picks a new word and imposter. The words are a data
   file (data/imposter.json); nothing is sent or kept. */
let IMP_ = null, IMP_WORDS_ = null;
const impWords_ = () => IMP_WORDS_ || (IMP_WORDS_ = get_('data/imposter.json').then(L => { if (!L) IMP_WORDS_ = null; return L || []; }));
const impPick_ = a => a[Math.floor(Math.random() * a.length)];
const impNew_ = (n, cats) => { const c = impPick_(cats); return { n, imp: Math.floor(Math.random() * n), cat: c.category, word: impPick_(c.words), at: 0, shown: false, done: false, reveal: false }; };
const impTag_ = (text, d) => pill_('choice', { do: d, text });
function imposterBoard_(x) {
  const G = IMP_, row = h => pill_('row', { html: [].concat(h) });
  const players = row([pill_('typed', { attrs: { class: 'imp-n', inputmode: 'numeric', value: G ? String(G.n) : '' }, label: { w: 'write' }, hint: { w: 'write' } }), pill_('said', { text: { w: 'imp-players' } }), impTag_({ w: 'imp-start' }, 'imp-start')]);
  if (!G) return players;
  const say = t => row(pill_('said', { attrs: { class: ['pill', 'imp-say'] }, text: t }));
  let body;
  if (G.reveal) body = [say({ w: 'imp-was', vars: { n: G.imp + 1 } }), say({ w: 'imp-word', vars: { cat: G.cat, word: G.word } }), row(impTag_({ w: 'imp-again' }, 'imp-start'))];
  else if (G.done) body = [say({ w: 'imp-talk' }), row(impTag_({ w: 'imp-reveal' }, 'imp-reveal'))];
  else if (G.shown) body = [say({ w: 'imp-player', vars: { n: G.at + 1 } }), say({ w: 'imp-cat', vars: { cat: G.cat } }), say(G.at === G.imp ? { w: 'imp-you' } : { w: 'imp-secret', vars: { word: G.word } }), row(impTag_({ w: 'imp-hide' }, 'imp-hide'))];
  else body = [say({ w: 'imp-pass', vars: { n: G.at + 1 } }), row(impTag_({ w: 'imp-see', vars: { n: G.at + 1 } }, 'imp-see'))];
  return [players].concat(body).join('');
}
Object.assign(DO_, {
  'imp-start': el => { const b = document.querySelector('.imp-n'), n = Math.floor(Number(b && b.value) || (IMP_ && IMP_.n) || 4);
    if (n < 3) return; impWords_().then(L => { if (!L.length) return; IMP_ = impNew_(n, L); paint(); }); },
  'imp-see': () => { if (IMP_) { IMP_.shown = true; paint(); } },
  'imp-hide': () => { if (IMP_) { IMP_.shown = false; IMP_.at++; IMP_.done = IMP_.at >= IMP_.n; paint(); } },
  'imp-reveal': () => { if (IMP_) { IMP_.reveal = true; paint(); } },
});
