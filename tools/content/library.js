/* @family. — tools/content/library.js THE LIBRARY'S PRIVATE HALF, ON THIS MACHINE AND IN THE LEDGER (397).
   `node tools/content.js library help` says how; docs/library.md says why. Nothing here writes a word of the library into git. */
const USAGE = `   The repository keeps card metadata; the words, answers and figures are in the Ledger and, here, in data-private/
   (git ignores it). Every row-writing tool still reads and writes whole rows in data/*.json — so:

     node tools/content.js library join          whole rows back into data/*.json, for a tool to edit
     python3 tools/<something>.py            the tool, as it always ran
     node tools/content.js library split         the words back out into data-private/, the metadata left in data/
     node tools/content.js library push          what changed, into the Ledger (an admin's token)

   No token (a Claude session)? \`drive-pack <out.json|dir/> [--ids a,b] [--private <dir>] [--note "…"]\` writes an import file of
   what differs from the Ledger as this machine knows it (the pinned commit and its pushes); upload it to the owner's Drive
   folder family-library-imports, and the owner taps Import library updates on Business (docs/library.md).

   and also: \`seed\` (data-private/ from git history, the pinned commit), \`pull\` (data-private/ from the Ledger) and
   \`status\`. \`split\` and \`join\` take file names (questions textbooks practicals projects inserts); none means all of them.
   \`pull\`/\`push\` need FAMILY_ADMIN_TOKEN (an admin's sign-in token: localStorage \`familyUser\` on the site) and use the
   API address in js/store.js unless FAMILY_API says otherwise. Nothing here ever writes a word of the library into git.
`;
'use strict';
const SD = require('../lib/site-data.js');
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('../lib/lib-full.js');
const SC = require('../lib/library-schema.js');
const IM = require('../lib/import.js');

/* `node tools/content.js library <cmd> [files] [--flags]` — content.js hands its arguments to main(). */
let args = [], cmd = 'status', names = [];

const readRows = name => IM.cards(name);

/* FUNCTION VERIFIED (388), worked out here from the whole row — the site cannot, while the words are in the Ledger. */
let QT = null;
function functionVerified(row) {
  if (!QT) {
    QT = vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(L.ROOT, 'js', 'qtypes.js'), 'utf8')
      + ';this.__fv = r => !qtIncomplete_(r).length && qtMachine_(r);', QT, { filename: 'qtypes.js' });
  }
  try { return QT.__fv(row) ? 'True' : 'False'; } catch (e) { return 'False'; }
}

/* ---------- VALIDATE BEFORE WRITE (R5): a row problem the committed file had not got refuses the split, and nothing is written ---------- */
function splitGate(name, rows, map, before) {
  const def = L.defs().files[name];
  const whole = rows.map(r => {
    if (!r || !Object.prototype.hasOwnProperty.call(r, 'lib_has')) return r;
    const w = Object.assign({}, map[L.idOf(def, r)] || {}, r);
    delete w.lib_has;
    return w;
  });
  SC.refuse(name, whole, before, 'tools/content.js library split ' + name);
  if (name === 'questions') idsForLife(before, rows);
}
/* IDS FOR LIFE (answer-ids): a part id the committed file had and this one drops strands every saved answer on it, so the
   split refuses unless data/settings/question-aliases.json says where its answers land. */
function idsForLife(before, rows) {
  let A = {}, M = {};
  try { const Q = require('../lib/one-settings.js').values().questionAliases || {}; A = Q.aliases || {}; M = Q.papers || {}; } catch (e) { A = {}; }
  /* (a row of a set moved whole: its id under the set's new id, js/qaliases.js qMovedId_) */
  const moved = id => { const m = /^(D-W-|S-Q-|Q-)(.+)$/.exec(id); if (!m) return false; if (m[1] === 'D-W-') return !!M[m[2]]; const i = m[2].lastIndexOf('-'); return i > 0 && !!M[m[2].slice(0, i)]; };
  const now = new Set((rows || []).map(r => r && String(r.row_id || '')));
  const lost = (before || []).map(r => r && String(r.row_id || '')).filter(id => id && !now.has(id) && !A[id] && !moved(id));
  if (lost.length) throw new Error('tools/content.js library split questions: ' + lost.length + ' part id(s) dropped with no alias (' + lost.slice(0, 8).join(', ')
    + '). One item per printed part, ids for life: keep the part, or add it to data/settings/question-aliases.json.');
}

/* ONE ROW SPLIT: its words into `map` (merged over what a metadata row already had there), the metadata row back, with
   lib_has and function_verified worked out. A row with nothing private (already split, a document) comes back as it is. */
function splitRow(name, r, map) {
  const def = L.defs().files[name];
  const id = L.idOf(def, r);
  const c = L.privateOf(def, r);
  if (!c) return { row: r, moved: false };
  if (!id) throw new Error(def.file + ' has a row with private fields and no id: ' + JSON.stringify(r).slice(0, 120));
  /* A METADATA ROW A TOOL WROTE ONE FIELD ONTO keeps the rest of its words: merged, never replaced. A whole row is the truth. */
  const prior = Object.prototype.hasOwnProperty.call(r, 'lib_has') ? (map[id] || {}) : {};
  const both = Object.assign({}, prior, c), whole = {};
  def.private.forEach(f => { if (Object.prototype.hasOwnProperty.call(both, f)) whole[f] = both[f]; });
  map[id] = whole;
  const slim = {};
  /* lib_has and function_verified keep their place in a row that had them (a re-run changes no line it need not) */
  Object.keys(r).forEach(k => { if (!Object.prototype.hasOwnProperty.call(c, k)) slim[k] = r[k]; });
  const hasNow = def.private.filter(f => whole[f] !== undefined && whole[f] !== null && String(whole[f]).trim() !== '');
  /* the same fields in an older order are the same lib_has: the line is left as it was */
  const was = String(r.lib_has || '').split(' ').filter(Boolean);
  slim.lib_has = was.length === hasNow.length && hasNow.every(f => was.includes(f)) ? r.lib_has : hasNow.join(' ');
  if (name === 'questions' && String(r.kind || '').toLowerCase() === 'question') slim.function_verified = functionVerified(Object.assign({}, slim, whole));
  return { row: slim, moved: true };
}

/* ---------- SPLIT: whole rows → metadata in data/, words in data-private/ ---------- */
function split(name) {
  const def = L.defs().files[name];
  const { rows, style } = readRows(name);
  const map = L.readPrivate(name) || {};
  splitGate(name, rows, map, SC.committed(name, map));
  let moved = 0, kept = 0;
  const out = rows.map(r => {
    const one = splitRow(name, r, map);
    if (one.moved) moved++; else if (Object.prototype.hasOwnProperty.call(r, 'lib_has')) kept++;
    return one.row;
  });
  IM.writeWords(name, map);
  /* NOTHING MOVED, NOTHING WRITTEN: a file kept in its own layout (data/inserts.json, 458) is not reflowed for nothing */
  if (moved) IM.writeCards(name, out, style);
  console.log(def.file + ': ' + moved + ' row(s) split, ' + kept + ' already split; data-private/' + name + '.json holds ' + Object.keys(map).length);
}

/* ---------- JOIN: whole rows back into data/, for a tool ---------- */
function join(name) {
  const def = L.defs().files[name];
  /* A CARD WHOSE WORDS ARE NOT HERE (a lib_pending row before `pull`) keeps its `lib_has`: split cannot rebuild it from nothing */
  const { rows: cards, style } = readRows(name);
  const has = new Map(cards.filter(r => r && Object.prototype.hasOwnProperty.call(r, 'lib_has')).map(r => [L.idOf(def, r), r.lib_has]));
  const map = L.readPrivate(name) || {};
  const rows = JSON.parse(L.text(name));
  rows.forEach(r => { const id = L.idOf(def, r); if (has.has(id) && !map[id]) r.lib_has = has.get(id); });
  IM.writeCards(name, rows, style);
  const n = rows.length;
  console.log(def.file + ': ' + n + ' whole row(s). Split it again before committing — check-secrets refuses a file with words in it.');
}

/* ---------- SEED: data-private/ from the pinned commit ---------- */
function seed(name) {
  if (L.readPrivate(name) && !args.includes('--force')) { console.log('data-private/' + name + '.json is already here (--force to replace it)'); return; }
  if (!L.seedFromGit(name)) throw new Error('git could not show ' + L.defs().commit.slice(0, 7) + ':' + L.defs().files[name].file + ' — a shallow clone? `git fetch --unshallow`, or `pull` from the Ledger');
  console.log('data-private/' + name + '.json: ' + Object.keys(L.readPrivate(name)).length + ' item(s) from ' + L.defs().commit.slice(0, 7));
}

/* ---------- PULL AND PUSH: the Ledger, through the admin's own token ---------- */
function api() {
  if (process.env.FAMILY_API) return process.env.FAMILY_API;
  const m = /const API\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(L.ROOT, 'js', 'data.js'), 'utf8'));
  if (!m) throw new Error('no API address in js/store.js — set FAMILY_API');
  return m[1];
}
async function post(body) {
  const token = process.env.FAMILY_ADMIN_TOKEN;
  if (!token) throw new Error('FAMILY_ADMIN_TOKEN is not set — an admin\'s sign-in token (localStorage familyUser.token on the site)');
  const res = await fetch(api(), { method: 'POST', body: JSON.stringify(Object.assign({ token: token }, body)), redirect: 'follow' });
  const t = await res.text();
  let d;
  try { d = JSON.parse(t); } catch (e) { throw new Error('the backend answered ' + res.status + ' with something that is not JSON'); }
  if (d && d.error) throw new Error(d.error);
  return d;
}
async function pull(name) {
  const def = L.defs().files[name];
  const map = {};
  let from = 0, total = Infinity;
  while (from < total) {
    const d = await post({ action: 'item', door: 'export', item: 'library', file: name, from: from, count: 500 });
    total = d.total;
    (d.rows || []).forEach(r => { if (r.id && r.content) map[r.id] = r.content; });
    if (!(d.rows || []).length) break;
    from += 500;
  }
  IM.writeWords(name, map);
  /* WHAT THE LEDGER HOLDS IS NOW KNOWN, so `push` and `drive-pack` send only what changes after this. */
  const sent = readSent();
  sent[name] = {};
  Object.keys(map).forEach(id => { sent[name][id] = JSON.stringify(map[id]); });
  fs.writeFileSync(SENT, JSON.stringify(sent));
  console.log('data-private/' + name + '.json: ' + Object.keys(map).length + ' item(s) from the Ledger (' + def.tab + ')');
}
/* WHAT WAS LAST PULLED OR PUSHED, so `push` and `drive-pack` send only what changed here. */
const SENT = path.join(L.PRIVATE_DIR, '.pushed.json');
const readSent = () => { try { return JSON.parse(fs.readFileSync(SENT, 'utf8')); } catch (e) { return {}; } };
/* ONE PACK AT MOST THIS MANY ROWS — backend/library.gs LIB_IMPORT_MAX, which libPackCheck_ holds every pack to. */
const PACK_MAX = 300;

/* ---------- THE ONE PACK MAKER (unify K, 21 Nov): `push` posts its packs to `libImport`, `drive-pack` writes them for the owner's
   Drive; the backend checks and applies both the same way (backend/library-drive.gs libPackCheck_, libPackApply_). ---------- */
/* THE LEDGER AS THIS MACHINE KNOWS IT: the pinned commit, with what this machine last pushed on top. */
function baseOf(name) {
  const map = L.pinnedMap(name) || {}, sent = readSent();
  Object.keys(sent[name] || {}).forEach(id => { try { map[id] = JSON.parse(sent[name][id]); } catch (e) {} });
  return map;
}
/* ONE FILE'S ROWS for a pack: the whole private half, and null for a field the base had and this has not (so merging is replacing);
   an id the base has not got carries its public card (`cards`). The topic card is lean (rule 1.80): a fat one refuses the lot. */
function rowsOf(name, now, base, pick) {
  const def = L.defs().files[name];
  const slots = (SD.kinds()[def.kind] || {}).card || {};
  const refuse = (slots.slots || {}).refuse || [];
  const fat = refuse.length ? pick.filter(id => String(now[id].points || '').split('|').some(t => refuse.some(h => new RegExp('^\\s*' + h + '\\b', 'i').test(t)))) : [];
  if (fat.length) throw new Error(name + ': ' + fat.length + ' card(s) break the topic card (' + refuse.join(', ') + '): ' + fat.slice(0, 5).join(', ') + ' — nothing written');
  const rows = pick.map(id => {
    const one = { id: id };
    def.private.forEach(f => { if (Object.prototype.hasOwnProperty.call(now[id], f)) one[f] = now[id][f]; else if (base[id] && Object.prototype.hasOwnProperty.call(base[id], f)) one[f] = null; });
    return one;
  });
  const pub = readRows(name).rows, fresh = pick.filter(id => !base[id]);
  const cards = {};
  if (fresh.length) pub.forEach(r => {
    const id = L.idOf(def, r);
    if (fresh.indexOf(id) === -1) return;
    const c = {};
    Object.keys(r).forEach(k => { if (def.private.indexOf(k) === -1) c[k] = r[k]; });
    cards[id] = c;
  });
  return { rows: rows, cards: cards, fresh: fresh.length, n: new Set(pub.map(r => L.idOf(def, r)).filter(Boolean)).size };
}
/* THE PACKS: {name: rowsOf(...)} cut into version-1 packs of at most PACK_MAX rows. `public` says how many ids each public file held
   here, so the backend empties nothing while the live site lags this repository (libMayEmpty_). */
function packsOf(parts, note) {
  const packs = [];
  let pack = null, room = 0;
  Object.keys(parts).forEach(name => {
    const p = parts[name];
    p.rows.forEach(row => {
      if (!room) { pack = { version: 1, made: new Date().toISOString(), note: note || '', files: {}, cards: {}, public: {} }; packs.push(pack); room = PACK_MAX; }
      (pack.files[name] = pack.files[name] || []).push(row);
      pack.public[name] = { n: p.n };
      if (p.cards[row.id]) (pack.cards[name] = pack.cards[name] || []).push(p.cards[row.id]);
      room--;
    });
  });
  packs.forEach(k => { if (!Object.keys(k.cards).length) delete k.cards; });
  return packs;
}

async function push(name) {
  const map = L.readPrivate(name);
  if (!map) throw new Error('no data-private/' + name + '.json to push');
  const sent = readSent(), was = sent[name] || {};
  const all = args.includes('--all');
  const ids = Object.keys(map).filter(id => all || was[id] !== JSON.stringify(map[id]));
  if (!ids.length) { console.log(name + ': nothing changed since the last push'); return; }
  for (const pack of packsOf({ [name]: rowsOf(name, map, baseOf(name), ids) }, 'tools push')) {
    const d = await post({ action: 'item', door: 'import', item: 'library', pack: pack });
    pack.files[name].forEach(r => { was[r.id] = JSON.stringify(map[r.id]); });
    const c = (d.counts || {})[name] || {};
    console.log(name + ': ' + (c.added || 0) + ' added, ' + (c.replaced || 0) + ' replaced, ' + (c.same || 0) + ' the same' + (c.emptied ? ', ' + c.emptied + ' emptied' : ''));
    /* AND WHAT THE LEDGER TOOK BUT CANNOT MARK YET (457, libSelfTest_), and what it would not empty (libMayEmpty_) */
    (d.flagged || []).forEach(f => console.log('  flagged: ' + f));
    sent[name] = was;
    fs.mkdirSync(L.PRIVATE_DIR, { recursive: true });
    fs.writeFileSync(SENT, JSON.stringify(sent));
  }
}

/* ---------- DRIVE-PACK (407): the same packs as files for the owner's Drive, for a session that cannot reach the Ledger itself ---------- */
function drivePack() {
  const pos = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && /^--(ids|private|note)$/.test(all[i - 1])));
  const opt = k => { const i = args.indexOf('--' + k); return i === -1 ? null : String(args[i + 1] || ''); };
  if (!pos[0]) throw new Error('drive-pack <out.json | out-dir/> [--ids a,b] [--private <dir>] [--note "…"]');
  const out = path.resolve(pos[0]);
  const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z').replace(/:/g, '-');
  const toDir = pos[0].endsWith('/') || (fs.existsSync(out) && fs.statSync(out).isDirectory());
  /* NEVER INTO THE REPOSITORY — it is public, and this file is the words. */
  const rel = path.relative(L.ROOT, out);
  if (!rel.startsWith('..') && !path.isAbsolute(rel) && !rel.split(path.sep)[0].startsWith('data-private')) throw new Error(out + ' is inside the repository, which is public — write it outside (or under data-private/)');
  const dir = opt('private') ? path.resolve(opt('private')) : L.PRIVATE_DIR;
  const idsArg = opt('ids') && opt('ids')[0] === '@' ? fs.readFileSync(opt('ids').slice(1), 'utf8') : opt('ids'); /* @file: a list too long for one argument */
  const ids = idsArg ? idsArg.split(/[,\s]+/).map(s => s.trim()).filter(Boolean) : null;
  const parts = {}, found = {};
  for (const name of L.NAMES()) {
    const p = path.join(dir, name + '.json');
    if (!fs.existsSync(p)) continue;
    const now = JSON.parse(fs.readFileSync(p, 'utf8')), base = baseOf(name);
    const pick = Object.keys(now).filter(id => (ids ? ids.indexOf(id) !== -1 : JSON.stringify(now[id]) !== JSON.stringify(base[id])));
    if (!pick.length) continue;
    pick.forEach(id => { found[id] = 1; });
    parts[name] = rowsOf(name, now, base, pick);
    console.log(name + ': ' + pick.length + ' item(s)' + (parts[name].fresh ? ', ' + parts[name].fresh + ' new' : ''));
  }
  const missing = (ids || []).filter(id => !found[id]);
  if (missing.length) throw new Error('not in ' + dir + ': ' + missing.join(', ') + ' — nothing written');
  const packs = packsOf(parts, opt('note'));
  if (!packs.length) { console.log('nothing differs from the Ledger as this machine knows it — no file written'); return; }
  if (packs.length > 1 && !toDir) throw new Error(packs.length + ' packs of at most ' + PACK_MAX + ' rows — give a directory (out-dir/), not one file');
  packs.forEach((pack, i) => {
    const file = toDir ? path.join(out, 'lib-import-' + stamp + (packs.length > 1 ? '-' + String(i + 1).padStart(2, '0') : '') + '.json') : out;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(pack, null, 1) + '\n');
    const n = Object.keys(pack.files).reduce((t, k) => t + pack.files[k].length, 0);
    console.log(file + ': ' + n + ' item(s). Upload it, named lib-import-<time>.json, into the Drive folder family-library-imports; the owner taps Import library updates on Business.');
  });
}

function status(name) {
  const def = L.defs().files[name];
  const { rows } = readRows(name);
  const whole = rows.filter(r => L.privateOf(def, r)).length;
  const slim = rows.filter(r => Object.prototype.hasOwnProperty.call(r, 'lib_has')).length;
  const map = L.readPrivate(name);
  console.log(def.file + ': ' + rows.length + ' rows — ' + whole + ' with words in the file, ' + slim + ' metadata only; data-private/'
    + name + '.json ' + (map ? Object.keys(map).length + ' item(s)' : 'absent'));
}

async function main(argv) {
  args = argv.slice();
  cmd = args[0] || 'status';
  const named = cmd === 'drive-pack' ? [] : args.slice(1).filter(a => !a.startsWith('--'));
  names = named.length ? named : L.NAMES();
  const bad = named.filter(n => !L.isLib(n));
  if (bad.length) throw new Error('not a library file: ' + bad.join(', ') + ' — one of ' + L.NAMES().join(', '));
  if (cmd === 'help' || cmd === '--help') { console.log(USAGE); return; }
  if (cmd === 'drive-pack') { drivePack(); return; }
  const run = { split, join, seed, pull, push, status }[cmd];
  if (!run) throw new Error('unknown command ' + cmd + ' — split, join, seed, pull, push, drive-pack or status');
  for (const n of names) await run(n);
}

module.exports = { main, splitGate, splitRow, split, functionVerified, drivePack };
