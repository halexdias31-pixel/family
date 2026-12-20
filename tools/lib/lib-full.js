/* @family. — check/lib-full.js THE WHOLE LIBRARY, FOR A CHECK OR A TOOL (397).
   data/<name>.json is card metadata; data-private/<name>.json (git-ignored) holds the words. `rows`/`text` join them. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const PRIVATE_DIR = path.join(ROOT, 'data-private');

/* LIB_PRIVATE=absent (CI, 780): no words here and none seeded from history; every read of them throws LIB_ABSENT, counted. */
const ABSENT = String(process.env.LIB_PRIVATE || '').toLowerCase() === 'absent';
const SKIPS = [], SERVED = new Set();
let skipDeclared = false;
function skipLog(lines) {
  const f = process.env.LIB_SKIP_LOG;
  if (f) try { fs.appendFileSync(f, lines.map(l => l + '\n').join('')); } catch (e) { /* the log is a report, not the check */ }
}
const me = () => path.relative(ROOT, process.argv[1] || '?').split(path.sep).join('/');
function absentError(what) {
  const e = new Error('LIB_PRIVATE=absent: ' + what + ' needs the library\'s private words, and there are none here');
  e.code = 'LIB_ABSENT';
  SKIPS.push(what);
  return e;
}
/* A READ THAT THREW AND WAS NOT DECLARED A SKIP IS STILL SAID, so a check that swallowed it cannot pass in silence. */
if (ABSENT) process.on('exit', code => {
  if (SERVED.size && !skipDeclared) {
    console.log('served ' + [...SERVED].join(', ') + ' without words in ' + me() + ': the app saw metadata only (LIB_PRIVATE=absent)');
    skipLog([me() + '\tran on metadata only: ' + [...SERVED].join(', ') + ' served without words']);
  }
  if (skipDeclared || !SKIPS.length) return;
  const n = new Set(SKIPS).size;
  console.log('skipped ' + n + ' library file read(s) in ' + me() + ': no private words (LIB_PRIVATE=absent)');
  skipLog([me() + '\t' + n + ' library file read(s) not checked' + (code ? ' (and the check failed)' : '')]);
});
/* CI'S STAND-IN (check/fixtures/lib): a few invented rows, public, so a words check still runs something with no words here. */
const FIXTURE_DIR = path.join(ROOT, 'check', 'fixtures', 'lib');
const fixturePath = name => path.join(FIXTURE_DIR, name + '.json');
let FIXTURE = false;
/* THE WHOLE CHECK NEEDS THE WORDS: say so, count it, exit 0 — or, given `fixture` names, run on the public fixture. */
function needWords(what, opts) {
  if (!ABSENT) return;
  const fx = (opts && opts.fixture) || [];
  if (fx.length && fx.every(n => fs.existsSync(fixturePath(n)))) {
    FIXTURE = true;
    skipDeclared = true;
    console.log('ran ' + me() + ' on the public fixture (' + fx.join(', ') + '), not the library: no private words (LIB_PRIVATE=absent)');
    skipLog([me() + '\tran on the public fixture only']);
    return;
  }
  skipDeclared = true;
  console.log('skipped 1 library check (' + me() + (what ? ': ' + what : '') + '): no private words (LIB_PRIVATE=absent)');
  skipLog([me() + '\twhole check' + (what ? ': ' + what : '')]);
  process.exit(0);
}
/* SOME PARTS NEED THEM (a journey, a section): counted under one heading. */
function skipParts(names) {
  if (!names.length) return;
  skipDeclared = true;
  console.log('skipped ' + names.length + ' library check(s) in ' + me() + ': no private words (LIB_PRIVATE=absent)');
  names.forEach(n => console.log('  skipped  ' + n));
  skipLog(names.map(n => me() + '\t' + n));
}
const isAbsent = e => !!(e && (e.code === 'LIB_ABSENT' || /^LIB_PRIVATE=absent:/.test(String(e.message || ''))));

/* LIB_FILES FROM kinds.json (tools/lib/lib-files.js, as the backend's cards-gen.gs has it) AND THE PINNED COMMIT out of backend/constants.gs. */
let DEFS = null;
function defs() {
  if (DEFS) return DEFS;
  /* the pin is read as the literal it is, not by running constants.gs: that file uses tables only cards-gen.gs (built later) defines (2 Dec deploy). */
  const m = /^const LIB_SOURCE_COMMIT = '([0-9a-f]{40})';$/m.exec(fs.readFileSync(path.join(ROOT, 'backend', 'constants.gs'), 'utf8'));
  if (!m) throw new Error('lib-full: no LIB_SOURCE_COMMIT literal in backend/constants.gs');
  const ctx = { __L: { commit: m[1] } };
  DEFS = { files: require('./lib-files.js').libFiles(), commit: ctx.__L.commit };
  return DEFS;
}
const NAMES = () => Object.keys(defs().files);
const isLib = name => Object.prototype.hasOwnProperty.call(defs().files, name);

/* AN ITEM'S ID IN ITS FILE — the backend's `libIdOf_`: the id columns joined by `#`. */
function idOf(def, row) {
  const parts = def.id.map(c => (row && row[c] !== undefined && row[c] !== null ? String(row[c]).trim() : ''));
  return parts.every(p => p !== '') ? parts.join('#') : '';
}
/* WHOSE WORDS A ROW READS: its own, or, a question shown in a second set (`same_as`, learn.js learnWire_), the row it is.
   Only for reading: a linked row holds no words of its own, so nothing is ever written or emptied under this id. */
const wordsIdOf = (def, row) => (row && row.same_as ? String(row.same_as).trim() : idOf(def, row));
/* THE PRIVATE FIELDS A ROW HAS, in the definition's order; null when none. A row the definition skips has none. */
function privateOf(def, row) {
  if (!row || (def.skip && String(row[def.skip] || '').trim())) return null;
  const out = {};
  let any = false;
  def.private.forEach(f => { if (Object.prototype.hasOwnProperty.call(row, f)) { out[f] = row[f]; any = true; } });
  return any ? out : null;
}

/* THE FILE'S OWN STYLE, KEPT: one row a line, compact (questions, textbooks) or with spaces (practicals, projects). */
function styleOf(text) {
  const second = String(text).split('\n')[1] || '';
  return /^\{"[^"]*": /.test(second) ? 'spaced' : 'compact';
}
function rowText(row, style) {
  if (style !== 'spaced') return JSON.stringify(row);
  return '{' + Object.keys(row).map(k => JSON.stringify(k) + ': ' + JSON.stringify(row[k])).join(', ') + '}';
}
function fileText(rows, style) {
  return '[\n' + rows.map(r => rowText(r, style)).join(',\n') + '\n]\n';
}

/* THE PRIVATE HALF ON THIS MACHINE: { id: {detail: value} }, one item a line. */
const privatePath = name => path.join(PRIVATE_DIR, name + '.json');
function readPrivate(name) {
  const p = privatePath(name);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function writePrivate(name, map) {
  fs.mkdirSync(PRIVATE_DIR, { recursive: true });
  /* ONE ANSWER FORMAT (UNIFY AFTER 7): every pick question's key in letters, its working a note, whoever writes the words (tools/lib/pick-key.js). */
  /* ONE QUESTION SHAPE (owner, 23 Nov): no second way to say a stem, an option or a key (tools/lib/shape.js), then the one answer format. */
  if (name === 'questions') { const P = require('./pick-key.js'); require('./shape.js').normaliseMap(map, P.cardsById()); P.normaliseMap(map); }
  const ids = Object.keys(map);
  fs.writeFileSync(privatePath(name), '{\n' + ids.map(id => JSON.stringify(id) + ':' + JSON.stringify(map[id])).join(',\n') + '\n}\n');
}

/* A MACHINE WITH NO PRIVATE COPY GETS ONE FROM THE PINNED COMMIT — the last that held every file whole. Its words are the
   Ledger's as copied; anything edited in the Ledger since comes with `node tools/content.js library pull`. */
function pinnedMap(name) {
  const def = defs().files[name];
  /* A FILE WITH NO PRIVATE ROW AT THE PINNED COMMIT (`newer`, 458): nothing to seed, its rows are lib_pending cards */
  if (def.newer) return {};
  let text = '';
  const show = () => cp.execFileSync('git', ['show', defs().commit + ':' + def.file], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try { text = show(); } catch (e) {
    /* A SHALLOW CLONE HAS NOT GOT IT: that one commit is fetched, once. */
    try { cp.execFileSync('git', ['fetch', '--quiet', '--depth=1', 'origin', defs().commit], { cwd: ROOT, stdio: 'ignore', timeout: 120000 }); text = show(); }
    catch (e2) { return null; }
  }
  const map = {};
  JSON.parse(text).forEach(r => { const c = privateOf(def, r); const id = idOf(def, r); if (c && id) map[id] = c; });
  return map;
}
/* THE SAME, WRITTEN AS data-private/<name>.json. */
function seedFromGit(name) {
  const map = pinnedMap(name);
  if (!map) return false;
  writePrivate(name, map);
  return true;
}

/* A ROW NEWER THAN THE PINNED COMMIT (`lib_pending: "True"`, docs/library.md): a fresh clone's seed lacks its words, so
   it stays a card, not lost. Checks skip what needs the words. */
const pending = r => /^true$/i.test(String((r && r.lib_pending) || '').trim());

/* THE MERGED TEXT, kept per process and per change of either file. */
const MEMO = {};
function stamp(p) { try { const s = fs.statSync(p); return s.mtimeMs + ':' + s.size; } catch (e) { return '-'; } }
function text(name) {
  if (ABSENT && defs().files[name]) {
    if (FIXTURE && fs.existsSync(fixturePath(name))) return fs.readFileSync(fixturePath(name), 'utf8');
    throw absentError(name);
  }
  const def = defs().files[name];
  const file = path.join(ROOT, def.file);
  const key = stamp(file) + '|' + stamp(privatePath(name));
  if (MEMO[name] && MEMO[name].key === key) return MEMO[name].text;
  const raw = fs.readFileSync(file, 'utf8');
  const rows = JSON.parse(raw);
  const waiting = rows.some(r => r && Object.prototype.hasOwnProperty.call(r, 'lib_has'));
  let out = raw;
  const behind = new Set();
  if (waiting) {
    let map = readPrivate(name);
    if (!map && seedFromGit(name)) map = readPrivate(name);
    /* A GENERATED QUESTION'S WORDS ARE MADE, not stored (S2): data/gen/<set>.json under the stored ones */
    if (map && name === 'questions') map = Object.assign(require('./site-data.js').genWords(), map);
    if (!map) {
      throw new Error(def.file + ' holds card metadata only and there is no data-private/' + name + '.json to put the words back from. '
        + 'Run `node tools/content.js library seed` (from git history) or `node tools/content.js library pull` (from the Ledger).');
    }
    const lost = [];
    rows.forEach(r => {
      if (!r || !Object.prototype.hasOwnProperty.call(r, 'lib_has')) return;
      const id = wordsIdOf(def, r), c = map[id];
      const here = def.private.filter(f => c && c[f] !== undefined && c[f] !== null && String(c[f]).trim() !== '').join(' ');
      if (here !== String(r.lib_has || '').trim().split(/\s+/).filter(Boolean).join(' ')) behind.add(id);
      if (c) Object.keys(c).forEach(k => { r[k] = c[k]; });
      else if (String(r.lib_has || '').trim() && !pending(r)) lost.push(id);
      /* A ROW WHOSE WORDS THIS MACHINE LACKS KEEPS ITS `lib_has`, so the app counts it as a phone does before the words arrive (Answers stays asked). */
      if (!behind.has(id)) delete r.lib_has;
    });
    if (lost.length) {
      throw new Error(lost.length + ' row(s) of ' + def.file + ' have words in the Ledger and none in data-private/' + name + '.json ('
        + lost.slice(0, 5).join(', ') + (lost.length > 5 ? ', …' : '') + '). Run `node tools/content.js library pull`.');
    }
    out = fileText(rows, styleOf(raw));
  }
  MEMO[name] = { key: key, text: out, behind: behind };
  return out;
}
const rows = name => JSON.parse(text(name));
/* WORDS HERE OLDER THAN THEIR CARD: the fields its `lib_has` names are not the ones this machine holds (a fresh clone's
   seed, before `pull`). On a lib_pending row that is expected, so a check skips what the newer words would answer. */
function behind(name) { text(name); return MEMO[name].behind; }
const waits = (name, r) => pending(r) && behind(name).has(idOf(defs().files[name], r));

/* FOR A CHECK'S OWN STATIC SERVER: the whole file in place of the repository's metadata-only copy, so the app under test
   reads the library with its words, as it does once they have arrived. Null for any other path. */
function serve(p) {
  const rel = path.relative(ROOT, path.resolve(String(p))).split(path.sep).join('/');
  const name = NAMES().find(n => defs().files[n].file === rel);
  /* ABSENT: the repository's metadata-only file, as GitHub Pages serves it; counted, since the words are not under test. */
  if (name && ABSENT) { SERVED.add(name); return null; }
  return name ? text(name) : null;
}

/* THE TWINS WHOSE DRAWINGS THIS CLONE CANNOT SEE (440): a lib_pending row with no words here may own a twin listed in
   data/diagrams-pending.json; `blind` counts such rows. `pendingTwins(rows)` → { blind, listed:Set, mine:Set }. */
const TWIN_LIST = path.join(ROOT, 'data', 'diagrams-pending.json');
function pendingTwins(rows, nameOf) {
  const def = defs().files.questions;
  const blind = rows.filter(r => pending(r) && !privateOf(def, r)).length;
  let listed = [];
  try { listed = JSON.parse(fs.readFileSync(TWIN_LIST, 'utf8')); } catch (e) { listed = []; }
  const mine = new Set(rows.filter(r => pending(r) && typeof r.diagram === 'string' && /^\s*<svg\b/i.test(r.diagram)).map(r => nameOf(r.diagram)));
  return { blind, listed: new Set(Array.isArray(listed) ? listed : []), mine, file: TWIN_LIST };
}
/* A QUESTION WEARS ITS PAPER'S CARD (owner, 17 Nov), by kinds.json `library.activities.question.joined`: joinPaper(rows) fills each row's card from its
   paper's row; stripPaper(rows) takes the copies off again. Only the build reads it (the site joins in learn.js learnJoin_). */
function paperEach(rows, join, each) {
  if (!join || !Array.isArray(join.details) || !Array.isArray(rows)) return rows;
  const card = new Map();
  rows.forEach(r => { if (r && r.kind === join.from) card.set(r[join.by], r); });
  rows.forEach(r => {
    const c = r && r.kind !== join.from && card.get(r[join.by]);
    if (c) join.details.forEach(f => each(r, c, f));
  });
  return rows;
}
const PAPER = {
  join: (rows, join) => paperEach(rows, join, (r, c, f) => { if (r[f] === null) delete r[f]; else if (r[f] === undefined && c[f] !== undefined) r[f] = c[f]; }),
  strip: (rows, join) => paperEach(rows, join, (r, c, f) => { if (r[f] === undefined) { if (c[f] !== undefined) r[f] = null; } else if (r[f] === c[f]) delete r[f]; }),
};
const paperFns = () => PAPER;
const joinPaper = rows => paperFns().join(rows, defs().files.questions.joined);
/* A SOURCE THAT IS THE PAPER ITSELF (21 Nov): source_id is read as `source_id || paper_id`, so one equal to paper_id is not kept. */
const dropOwnSource = rows => { rows.forEach(r => { if (r && r.source_id === r.paper_id) delete r.source_id; }); return rows; };
const stripPaper = rows => paperFns().strip(dropOwnSource(rows), defs().files.questions.joined);
module.exports = { ABSENT, needWords, fixture: () => FIXTURE, skipParts, isAbsent, behind, waits, pendingTwins, TWIN_LIST, ROOT, PRIVATE_DIR, defs, NAMES, isLib, idOf, wordsIdOf, privateOf, pending, styleOf, rowText, fileText,
                   privatePath, readPrivate, writePrivate, pinnedMap, seedFromGit, text, rows, serve, joinPaper, stripPaper };
