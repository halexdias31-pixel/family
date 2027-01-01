/* @family. — library-drive.gs THE ONE LIBRARY IMPORTER (unify K, 21 Nov): one pack validator (libPackCheck_), one place rows are applied (libPackApply_);
   its two doors are a lib-import-*.json pack in the owner's Drive and the tools' `libImport` post (libImport_). tools/one-import.js holds it to one. */

/* EVERY lib-import FILE in the folder and its subfolders, any depth, but never `imported`; this account's own, as {f, parent, name, top}. */
function libDriveWalk_(folder) {
  const out = { json: [], capped: '' }, queue = [folder];
  let folders = 0, files = 0;
  while (queue.length && !out.capped) {
    const d = queue.shift();
    if (++folders > LIB_DRIVE_WALK_FOLDERS) { out.capped = 'more than ' + LIB_DRIVE_WALK_FOLDERS + ' folders'; break; }
    const it = d.getFiles();
    while (it.hasNext()) {
      if (++files > LIB_DRIVE_WALK_FILES) { out.capped = 'more than ' + LIB_DRIVE_WALK_FILES + ' files'; break; }
      const f = it.next(), name = S(f.getName());
      if (LIB_DRIVE_NAME.test(name) && libDriveMine_(f)) out.json.push({ f: f, parent: d, name: name, top: d === folder });
    }
    const sub = typeof d.getFolders === 'function' ? d.getFolders() : null;
    while (sub && sub.hasNext()) { const x = sub.next(); if (S(x.getName()) !== LIB_DRIVE_DONE && libDriveMine_(x)) queue.push(x); }
  }
  if (out.capped) Logger.log('library import: the walk stopped at ' + out.capped + '; the rest waits for a later run');
  return out;
}
/* THE NAMES ALREADY IN A FOLDER (`imported`), so a subfolder's copy of a done file is not imported twice. */
function libDriveNames_(d) {
  const have = {};
  if (!d) return have;
  const it = d.getFiles();
  while (it.hasNext()) have[S(it.next().getName())] = 1;
  return have;
}
/* WHAT WAITS, ONE OF EACH NAME, oldest name first: the folder's own before a subfolder's, and a subfolder's file already in `imported` is left where it is. */
/* because: word:name (one of each name) */
function libDrivePick_(entries, done) {
  const seen = {}, list = [];
  let skipped = 0;
  entries.slice().sort((a, b) => (b.top - a.top)).forEach(e => {
    if (seen[e.name] || (!e.top && done[e.name])) { skipped++; return; }
    seen[e.name] = 1;
    list.push(e);
  });
  list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { list: list, skipped: skipped };
}
/* THE FILES WAITING, the walk picked. */
function libDriveWaiting_(folder, done) {
  const w = libDriveWalk_(folder), files = libDrivePick_(w.json, libDriveNames_(done));
  return { files: files.list, skipped: files.skipped, capped: w.capped };
}
/* A FILE'S TEXT. Drive may have made a Google Doc of an upload; that is exported as plain text rather than refused. */
function libDriveText_(f) {
  const mime = S(f.getMimeType && f.getMimeType());
  if (mime === 'application/vnd.google-apps.document') {
    const res = urlFetch_(DRIVE_FILES_API + '/' + encodeURIComponent(f.getId()) + '/export?mimeType=text%2Fplain',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() !== LIB_DRIVE_.httpOk) throw new Error('Drive would not export it as text (' + res.getResponseCode() + ')');
    return String(res.getContentText('UTF-8')).replace(/^﻿/, '');
  }
  return String(f.getBlob().getDataAsString('UTF-8')).replace(/^﻿/, '');
}
function libDriveMove_(f, folder, to) {
  if (typeof f.moveTo === 'function') { f.moveTo(to); return; }
  to.addFile(f); folder.removeFile(f);
}


/* THE PUBLIC CARDS' IDS FOR A FILE, from the site (or GitHub) — asked only for an id the tab has no row for. */
function libPublicIds_(def, memo) {
  if (memo[def.file]) return memo[def.file];
  /* (the questions by their ids alone, data/q/card-ids.json, tools/split-library.js: their whole file is past what a fetch takes) */
  const idsOnly = def.file === 'data/questions.json', res = fetchSiteThenRaw_(idsOnly ? 'data/q/card-ids.json' : def.file, text => {
    const rows = JSON.parse(text);
    if (!Array.isArray(rows)) return null;
    const ids = {};
    rows.forEach(r => { const id = idsOnly ? (typeof r === 'string' ? r : '') : libIdOf_(def, r); if (id) ids[id] = 1; });
    return ids;
  }), got = res.got;
  /* A PUBLIC FILE NOT READ IS NOT AN EMPTY ONE (1 Jan: "Q-1MA1-SAM-3H-7c is not a card in data/questions.json", a card the site serves, its
     pack refused run after run while the day's fetches were spent): one that could not be read says so (`unread`, why), so a caller waits
     and asks again rather than take every id as unknown. tools/checks/door-row-alone.js */
  memo[def.file] = got || Object.defineProperty({}, 'unread', { value: (res.said || []).join('; ') || 'not read', enumerable: false });
  /* THE INSERTS AS SERVED (27 Dec): beside the hand cards, those derived from the chains' booklets (tools/lib/insert-cards.js), which the
     build writes to data/q/insert-cards.json only; a card there is a card like any other */
  if (def === LIB_FILES.inserts) Object.assign(memo[def.file], libPublicIds_(Object.assign({}, def, { file: 'data/q/insert-cards.json' }), memo));
  return memo[def.file];
}

/* THE ONE PACK VALIDATOR — a pack {version: 1, made, note, files: {questions: [{id, …private details}]}, cards?, public?}, as text
   (a Drive file) or an object (the tools' post), CHECKED BEFORE A CELL IS TOUCHED: its shape, every detail private, every value text,
   a number or null, at most LIB_IMPORT_MAX rows. `public` is what the repository's public file held when the pack was made (libMayEmpty_). */
function libPackCheck_(pack) {
  let d = pack;
  if (typeof pack === 'string') { try { d = JSON.parse(pack); } catch (err) { return { error: text_('msg-it-is-not-whole-json') }; } }
  if (!d || typeof d !== 'object' || Number(d.version) !== 1) return { error: text_('msg-it-is-not-version-1-version') };
  if (!d.files || typeof d.files !== 'object' || Array.isArray(d.files)) return { error: text_('msg-it-has-no-files-object') };
  const plan = {};
  let n = 0;
  const keys = Object.keys(d.files);
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k], def = LIB_FILES[key], list = d.files[key];
    if (!def) return { error: text_('msg-is-not-a-library-file-one', { v1: key, v2: Object.keys(LIB_FILES).join(', ') })};
    if (!Array.isArray(list)) return { error: text_('msg-files-is-not-a-list', { v1: key }) };
    const seen = {};
    plan[key] = [];
    for (let i = 0; i < list.length; i++) {
      const one = list[i];
      if (!one || typeof one !== 'object' || Array.isArray(one)) return { error: key + ' item ' + (i + 1) + ' is not an object' };
      const id = S(one.id);
      if (!id || id.length > NOTE_MAX) return { error: key + ' item ' + (i + 1) + ' has no id' }; // because: should.now (an id longer than a note is no id; a person needs no more)
      if (seen[id]) return { error: key + ' has ' + id + ' twice' };
      seen[id] = 1;
      const given = Object.keys(one).filter(f => f !== 'id');
      const odd = given.filter(f => def.private.indexOf(f) === -1 || (one[f] !== null && typeof one[f] === 'object') || typeof one[f] === 'boolean');
      if (odd.length) return { error: id + ' carries ' + odd.join(', ') + ' — not a private field of ' + def.file + ', or not text' };
      const set = {};
      given.forEach(f => { set[f] = one[f]; });
      plan[key].push({ id: id, set: set });
      n++;
    }
  }
  if (!n) return { error: text_('msg-it-has-no-items') };
  if (n > LIB_IMPORT_MAX) return { error: text_('msg-it-has-items-at-most-a', { v1: n, v2: LIB_IMPORT_MAX }) };
  /* NEW PUBLIC CARDS STILL COME BY GIT; `cards` only vouches that an id the site has not got yet is meant. */
  const cards = {};
  const c = d.cards && typeof d.cards === 'object' ? d.cards : {};
  Object.keys(c).forEach(key => {
    const def = LIB_FILES[key];
    if (!def || !Array.isArray(c[key])) return;
    cards[key] = {};
    c[key].forEach(r => { const id = (r && libIdOf_(def, r)) || S(r && r.id); if (id) cards[key][id] = 1; });
  });
  const declared = {}, pd = d.public && typeof d.public === 'object' ? d.public : {};
  Object.keys(pd).forEach(key => { const v = Number(pd[key] && pd[key].n); if (LIB_FILES[key] && v > 0) declared[key] = v; });
  return { plan: plan, cards: cards, declared: declared, n: n, note: S(d.note).slice(0, NOTE_MAX) };
}

/* THE GUARD ON EMPTYING (owner, 17 Nov; kept explicit, unify K). The importer empties a Ledger row whose id the LIVE public file has
   not got — so it must NEVER run while the repository holds public rows the site has not released: those rows' words would be wiped.
   '' when it may empty; otherwise why not. It may only when: the pack says how many ids the repository's public file held (`public`),
   the live file read whole (at least LIB_EMPTY_MIN ids) and holds at least that many (else the release lags the repository), the pack
   vouches for no card the site has not got (`cards`: unreleased by definition), and only a few rows would go. tools/one-import.js runs it. */
function libMayEmpty_(live, declared, unreleased, gone) {
  if (!(declared > 0)) return 'the pack does not say what the repository\'s public file holds';
  if (!(live >= LIB_EMPTY_MIN)) return 'the live public file read ' + (live || 0) + ' ids, not whole';
  if (live < declared) return 'the live public file has ' + live + ' ids and the repository ' + declared + ': unreleased public rows';
  if (unreleased > 0) return 'the pack carries ' + unreleased + ' card(s) the site has not released';
  if (gone > Math.max(LIB_DRIVE_.goneMin, Math.ceil(live / 100))) return gone + ' rows not in the live file (too many to empty at once)';
  return '';
}
const LIB_EMPTY_MIN = 100;

/* THE ONE PLACE ROWS ARE APPLIED — one checked pack into the Ledger: merge per id, write, read every row back; any row that does not read back puts every row of the file back as it was. */
/* `step` (S5, owner 30 Nov): how a write is done — under the write lock a few rows at a time (`libRowsLocked_`), so a person's save waits at
   most one chunk; the planning and the reading back take no lock. The import lock (`libImportHold_`) keeps a second import out meanwhile. */
function libPackApply_(parsed, memo, step) {
  const run = step || (fn => fn());
  const counts = {}, writes = [], flagged = [], index = {};
  const keys = Object.keys(parsed.plan);
  /* PLAN EVERYTHING FIRST, so a refusal leaves the Ledger untouched. */
  for (let k = 0; k < keys.length; k++) {
    const key = keys[k], def = LIB_FILES[key], th = libInTasks_(def);
    /* A FILE KEPT IN TASKS (library-tasks.gs): its rows by id, no sheet of its own. */
    /* (a file on tabs: each id where it is, in whichever book holds it, backend/question-books.gs; a new or moving row written to its own book) */
    /* A PACK THAT SAYS NOTHING OF THE PUBLIC FILE NEVER MIRRORS IT (below), SO ONLY ITS OWN ROWS ARE LOOKED FOR (29 Dec: the papers run's
       packs, 50-90 rows each, took 100-360 s: every questions book indexed whole, each held row read with a call of its own, each row's
       pictures looked up in a call of their own, and every minted card in every book read to decide what a mirror it never makes would
       empty; 14 packs a run, 151 waiting). tools/checks/import-cost.js */
    const own = !(parsed.declared[key] > 0), ids = parsed.plan[key].map(o => o.id);
    const held = th ? libTasks_(def) : null, where = th ? null : (own && libWhereKept_(def, ids)) || libTook_('where', () => libWhere_(def, '', null, true, own ? ids : undefined));
    const at = index[key] = th ? Object.fromEntries(Object.keys(held).map(id => [id, 1])) : where.at, foot = {};
    const c = counts[key] = { added: 0, replaced: 0, same: 0, deleted: 0 };
    /* (the held rows read in runs of neighbours, one call a run; and every row's pictures stored in one go) */
    const cellsOf = th ? {} : libTook_('rows', () => libRowsAt_(where, ids.filter(id => at[id])));
    const jsons = figsOutMany_(parsed.plan[key].map(one => { const next = {}, row = at[one.id];
      let prev = {}; if (row) { try { prev = JSON.parse(th ? held[one.id].json : libRowIn_(cellsOf[one.id]).json) || {}; } catch (err) { prev = {}; } }
      def.private.forEach(f => { if (Object.prototype.hasOwnProperty.call(one.set, f)) { if (one.set[f] !== null) next[f] = one.set[f]; } else if (Object.prototype.hasOwnProperty.call(prev, f)) next[f] = prev[f]; });
      return JSON.stringify(next); }));
    for (let i = 0; i < parsed.plan[key].length; i++) {
      const one = parsed.plan[key][i];
      let row = at[one.id], prevCells = null, prev = {}, prevJson = null;
      if (row) {
        if (!th) prevCells = cellsOf[one.id];
        const have = th ? held[one.id] : libRowIn_(prevCells);
        prevJson = have.json;
        try { prev = JSON.parse(have.json) || {}; } catch (err) { return { error: key + ' ' + one.id + ': the row in ' + def.tab + ' is not readable JSON — nothing was written' }; }
      } else if (!(parsed.cards[key] && parsed.cards[key][one.id]) && !libPublicIds_(def, memo)[one.id]) {
        const pub = libPublicIds_(def, memo); if (pub.unread) return Object.assign(errOf_('err-busy', 'busy'), { why: def.file + ' could not be read: ' + S(pub.unread).slice(0, NOTE_MAX) });
        return { error: one.id + ' is not a card in ' + def.file + ' (nor in this file\'s `cards`) — nothing was written' };
      }
      const next = {};
      def.private.forEach(f => {
        if (Object.prototype.hasOwnProperty.call(one.set, f)) { if (one.set[f] === null) { if (f in prev) c.deleted++; } else next[f] = one.set[f]; }
        else if (Object.prototype.hasOwnProperty.call(prev, f)) next[f] = prev[f];
      });
      /* (its pictures kept once in the Figures book, a reference in their place: backend/library-figs.gs; stored above, for every row at once) */
      const json = jsons[i];
      try { libCells_(json); } catch (err) { return { error: one.id + ': ' + err.message + ' — nothing was written' }; }
      const self = libTook_('self', () => libSelfTest_(key, next));
      if (self && self.refuse) return { error: one.id + ': ' + self.refuse + ' — nothing was written' };
      if (self && self.flag) flagged.push(one.id + ': ' + self.flag);
      if (row && prevJson === json) { c.same++; continue; }
      if (th) { if (row) c.replaced++; else { c.added++; at[one.id] = 1; } writes.push({ key: key, th: true, prev: row ? held[one.id] : null, item: { id: one.id, json: json, sum: libSum_(json) } }); continue; }
      const to = libShelfFor_(def, one.id, 0), was = row, here = !!was && was.key === to.key;
      if (row) c.replaced++; else c.added++;
      if (!(to.key in foot)) foot[to.key] = Math.max(1, to.sh.getLastRow());
      const r = here ? was.row : ++foot[to.key];
      at[one.id] = { key: to.key, row: r, own: true };
      /* (a row still in another book, mid-move: written to its own, and its old cells emptied once the new row reads back) */
      writes.push({ key: key, book: to.key, sh: to.sh, row: r, prevCells: here ? prevCells : null, old: was && !here ? { sh: where.sheets[was.key], row: was.row } : null, item: { id: one.id, json: json, sum: libSum_(json) } });
    }
  }
  /* WRITE, THEN READ BACK — the copy's own check (libCopy_): the id, the stored checksum, the checksum of what the cells hold. */
  let bad = '';
  try {
    for (let i = 0; i < writes.length; i += LIB_ROWS_PER_LOCK) {
      run(() => {
        const ths = writes.slice(i, i + LIB_ROWS_PER_LOCK).filter(w => w.th);
        keys.forEach(key => { const of = ths.filter(w => w.key === key); if (of.length) { const why = libTasksPut_(LIB_FILES[key], of.map(w => w.item)); if (why) throw new Error(why); } });
        /* (each run of neighbouring rows on one tab written in one call, 29 Dec: a call a row was most of a pack's time) */
        libTook_('write', () => { libRunsOf_(writes.slice(i, i + LIB_ROWS_PER_LOCK).filter(w => !w.th)).forEach(R => { libGrow_(R[0].sh, R[R.length - 1].row); R[0].sh.getRange(R[0].row, 1, R.length, 3 + LIB_PARTS).setValues(R.map(w => libRowOut_(w.item))); });
        try { SpreadsheetApp.flush(); } catch (err) { /* flush is an early write; Apps Script writes at the end anyway */ } });
      });
    }
    const back = {}, cellsBack = new Map();
    /* (read back as written: a run of neighbours in one call) */
    libTook_('back', () => libRunsOf_(writes.filter(w => !w.th)).forEach(R => { const vals = R[0].sh.getRange(R[0].row, 1, R.length, 3 + LIB_PARTS).getValues(); R.forEach((w, k) => cellsBack.set(w, vals[k])); }));
    for (let i = 0; i < writes.length && !bad; i++) {
      const w = writes[i];
      if (w.th) {
        const got = (back[w.key] = back[w.key] || libTasks_(LIB_FILES[w.key]))[w.item.id];
        if (!got) bad = w.item.id + ' is not in things';
        else if (got.sum !== w.item.sum) bad = w.item.id + ' has the wrong checksum';
        else if (libSum_(got.json) !== w.item.sum) bad = w.item.id + ' does not read back as it was written';
        continue;
      }
      const have = libRowIn_(cellsBack.get(w));
      if (have.id !== w.item.id) bad = 'row ' + w.row + ' of ' + LIB_FILES[w.key].tab + ' is ' + have.id + ', not ' + w.item.id;
      else if (have.sum !== w.item.sum) bad = w.item.id + ' has the wrong checksum';
      else if (libSum_(have.json) !== w.item.sum) bad = w.item.id + ' does not read back as it was written';
    }
  } catch (err) { bad = 'writing failed (' + S(err && err.message || err).slice(0, NOTE_MAX) + ')'; }
  if (bad) {
    const blank = new Array(3 + LIB_PARTS).fill('');
    let restored = true;
    run(() => keys.forEach(key => { const of = writes.filter(w => w.th && w.key === key); if (!of.length) return;
      try { libTasksPut_(LIB_FILES[key], of.filter(w => w.prev).map(w => ({ id: w.item.id, json: w.prev.json, sum: w.prev.sum })));
        libTasksCut_(LIB_FILES[key], of.filter(w => !w.prev).map(w => w.item.id)); } catch (err) { restored = false; } }));
    run(() => writes.filter(w => !w.th).forEach(w => {
      try { w.sh.getRange(w.row, 1, 1, 3 + LIB_PARTS).setValues([w.prevCells || blank]); } catch (err) { restored = false; }
    }));
    return { error: bad + (restored ? ' — every row of this file was put back as it was' : ' — AND PUTTING THE ROWS BACK FAILED: check the lib_ tabs') };
  }
  try { libTook_('index', () => libIndexNote_(writes)); } catch (err) { /* the next ask builds the index */ }
  /* every row read back from its own book: the copy it left in another emptied (never deleted: row numbers stay) */
  { const olds = writes.filter(w => w.old), blank = new Array(3 + LIB_PARTS).fill('');
    for (let i = 0; i < olds.length; i += LIB_ROWS_PER_LOCK) run(() => olds.slice(i, i + LIB_ROWS_PER_LOCK).forEach(w => w.old.sh.getRange(w.old.row, 1, 1, 3 + LIB_PARTS).setValues([blank]))); }
  /* THE LEDGER MIRRORS THE LIBRARY (owner, 17 Nov: unify): a row whose id the live public file no longer has is emptied — only past libMayEmpty_. */
  const unreleased = Object.keys(parsed.cards).reduce((t, key) => t + Object.keys(parsed.cards[key]).length, 0);
  keys.forEach(key => {
    if (!(parsed.declared[key] > 0)) return; /* (a pack that does not say what the public file holds never empties a row: libMayEmpty_'s first rule, asked before anything is read) */
    const def = LIB_FILES[key], pub = libPublicIds_(def, memo) || {}, at = index[key];
    let gone = Object.keys(at).filter(id => !pub[id]);
    /* a minted card's row is its card's source (library-machine.gs), never emptied for the site not having it yet */
    if (gone.length && key === 'questions') { const own = {}; libMachineCards_().forEach(c => { own[c.row_id] = 1; }); gone = gone.filter(id => !own[id]); }
    if (!gone.length) return;
    const why = libMayEmpty_(Object.keys(pub).length, parsed.declared[key], unreleased, gone.length);
    if (why) { flagged.push(def.tab + ': ' + gone.length + ' rows not in ' + def.file + ' left — ' + why); return; }
    if (libInTasks_(def)) { run(() => libTasksCut_(def, gone)); counts[key].emptied = gone.length; return; }
    const W = libWhere_(def, '', null, true), blank = new Array(3 + LIB_PARTS).fill('');
    for (let i = 0; i < gone.length; i += LIB_ROWS_PER_LOCK) run(() => gone.slice(i, i + LIB_ROWS_PER_LOCK).forEach(id => W.sheets[at[id].key].getRange(at[id].row, 1, 1, 3 + LIB_PARTS).setValues([blank])));
    counts[key].emptied = gone.length;
  });
  return { counts: counts, written: writes.length, flagged: flagged };
}

/* THE HELD ROWS' PLACES LOOKED UP ONCE A REQUEST (30 Dec: live, the papers door's never-worse step and the import each looked up the same
   pack's rows, ~11 s each): the door's lookup kept, taken once by the import when it asks for rows the door looked up; nothing is written
   between the two. tools/checks/import-cost.js */
let LIB_WHERE_KEPT_ = null;
function libWhereKept_(def, ids) { const k = LIB_WHERE_KEPT_; LIB_WHERE_KEPT_ = null; if (!k || k.def !== def) return null; const have = {}; k.ids.forEach(id => { have[id] = 1; }); return ids.every(id => have[id]) ? k.W : null; }
/* writes in runs: neighbouring rows of one tab, in row order, each run [w, ...] */
function libRunsOf_(ws) {
  const tabs = [], out = []; ws.forEach(w => { let t = tabs.find(x => x.sh === w.sh); if (!t) tabs.push(t = { sh: w.sh, ws: [] }); t.ws.push(w); });
  tabs.forEach(t => t.ws.sort((a, b) => a.row - b.row).forEach(w => { const R = out[out.length - 1]; if (R && R[0].sh === w.sh && R[R.length - 1].row + 1 === w.row) R.push(w); else out.push([w]); }));
  return out;
}
/* THE CELLS OF SOME HELD ROWS, id -> cells: each run of neighbouring rows in a book read in one call */
function libRowsAt_(where, ids) {
  const out = {}, by = {};
  ids.forEach(id => { const x = where.at[id]; if (x) (by[x.key] = by[x.key] || []).push([id, x.row]); });
  Object.keys(by).forEach(k => { const L = by[k].sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < L.length;) { let j = i; while (j + 1 < L.length && L[j + 1][1] - L[j][1] <= 1) j++;
      const top = L[i][1], vals = where.sheets[k].getRange(top, 1, L[j][1] - top + 1, 3 + LIB_PARTS).getValues();
      for (let t = i; t <= j; t++) out[L[t][0]] = vals[L[t][1] - top];
      i = j + 1; } });
  return out;
}
/* a tab made as tall as row `n` (a range past the grid throws) */
function libGrow_(sh, n) { if (sh.getMaxRows() < n && typeof sh.insertRowsAfter === 'function') sh.insertRowsAfter(sh.getMaxRows(), n - sh.getMaxRows()); }
/* A FEW ROWS UNDER THE WRITE LOCK, then it is let go (S5): waiting for it, never failing for it, since the import lock is already held. */
const LIB_DRIVE_ = { rowsPerLock: 20, goneMin: 20, httpOk: 200, holdMs: 10000, holdAutoMs: 5000, holdByHandMs: 15000 };
const LIB_ROWS_PER_LOCK = LIB_DRIVE_.rowsPerLock;
/* NO PAYLOAD READS THE LIBRARY (owner, 28 Dec: live, the Ledger stamp moved every 3-4 minutes, each just after an import's rows, and every
   returning sign-in rebuilt its payload): the payload's library fields are always empty (get-start.gs) and its one library fact, the
   generation, is laid on fresh at every answer (doget.gs payloadWithFresh_). So an import's rows, by Drive or by the tools' push, keep the
   kept payloads and are said as the backend's own write (core.gs ledgerOwnWrite_). tools/checks/lib-keeps-payload.js */
function libRowsLocked_(fn) { return withWriteLock_(() => { const r = fn(); ledgerOwnWrite_(); return r; }, { block: true, keepPayload: true, yield: true }); } /* a person's write goes first (write-lock.gs `yield`) */
function libRowsLockedPush_(fn) { return libRowsLocked_(fn); }

/* ONE IMPORT AT A TIME, without holding the write lock: a script property with an end time, taken and dropped under the write lock.
   A run that dies leaves it to lapse (LIB_IMPORT_HOLD_MS, past Apps Script's six-minute limit). */
const LIB_IMPORT_HOLD = 'LIB_IMPORT_HELD', LIB_IMPORT_HOLD_MS = 7 * 60 * 1000;
/* WHO HOLDS IT, AND SINCE WHEN (1 Jan, papers run 53122754310: machine packs waited 300-1,000 s a call, "Waiting", behind a hold no log
   named): the hold is "<until>|<who>|<since>", said to a caller it turns away (libImportHeld_). tools/checks/import-hold-who.js */
function libImportHeld_() { const v = String(scriptProps_().getProperty(LIB_IMPORT_HOLD) || ''), a = v.split('|');
  return { until: Number(a[0] || 0), who: a[1] || '', since: a[2] || '' }; }
/* MACHINE PACKS FIRST (the same run): every machine call says it is sending (LIB_IMPORT_WANT, for a hold's time, kept while packs come: 1 Jan, run
   53140881401, the hourly press took the hold in each gap between two packs, four times, ~450 s each), and the Drive folder's hourly press and
   the book split start no new import meanwhile, so a pack waits at most the one import already running */
const LIB_IMPORT_WANT = 'LIB_IMPORT_WANT';
function libImportWanted_() { return Number(scriptProps_().getProperty(LIB_IMPORT_WANT) || 0) > Date.now(); }
function libImportWant_() { try { scriptProps_().setProperty(LIB_IMPORT_WANT, String(Date.now() + LIB_IMPORT_HOLD_MS)); } catch (err) { /* asked again next call */ } }
function libImportHold_(wait, who) {
  return withWriteLock_(() => {
    const p = scriptProps_(), until = libImportHeld_().until;
    if (until > Date.now()) return false;
    if (who !== 'machine' && libImportWanted_()) return false;
    p.setProperty(LIB_IMPORT_HOLD, String(Date.now() + LIB_IMPORT_HOLD_MS) + '|' + String(who || 'import') + '|' + new Date().toISOString());
    return true;
  }, { wait: wait, keepPayload: true, busy: () => false });
}
function libImportLetGo_() {
  try { scriptProps_().deleteProperty(LIB_IMPORT_HOLD); } catch (err) { /* it lapses on its own */ }
}

/* THE TOOLS' DOOR (`libImport`, tools/content.js library push): the same pack a Drive file is, through the same validator and applier. */
/* WHERE AN IMPORT'S TIME GOES (29 Dec: the papers run's packs took 66-243 s each, the backlog not draining): each step's milliseconds, summed
   over the request and said with the result (`took`), so the run's log shows which step to fix */
const LIB_TOOK_ = {};
function libTook_(name, fn) { const t = Date.now(); try { return fn(); } finally { LIB_TOOK_[name] = (LIB_TOOK_[name] || 0) + Date.now() - t; } }
function libTookSaid_() { return Object.keys(LIB_TOOK_).map(k => k + ' ' + (LIB_TOOK_[k] / 1000).toFixed(1)).join(', '); }
function libImport_(pack, by, who) {
  const parsed = libPackCheck_(pack);
  if (parsed.error) return { error: parsed.error + ' — nothing was written' };
  if (!libTook_('hold', () => libImportHold_(LIB_DRIVE_.holdMs, who || 'tools push'))) { if (who === 'machine') libImportWant_(); const h = libImportHeld_(); return Object.assign(errOf_('err-busy', 'busy'), { holder: h.who, since: h.since }); }
  try {
    const one = libPackApply_(parsed, {}, fn => libTook_('lock+write', () => libRowsLockedPush_(fn)));
    if (one.error) return one;
    if (one.written) libTook_('gen', () => libRowsLockedPush_(() => libGenBump_()));
    libTook_('log', () => libRowsLockedPush_(() => libDriveLog_(by, 'tools push', Object.assign({ note: parsed.note }, one))));
    return { success: true, counts: one.counts, written: one.written, flagged: one.flagged };
  } finally { libImportLetGo_(); }
}

/* THE PRESS (and `?run=libImportDrive`): every waiting file, oldest first, each whole or not at all; a done file moves to `imported`. */
/* `auto` (the hourly run, 443): the same press, but it makes no folder, and an empty folder or a busy lock leaves no trace. */
function libImportDrive_(by, auto) {
  /* AN IMPORT NEVER BLOCKS THE SITE (owner, 30 Nov, S5): the write lock is held for ONE file at a time and let go between files, so a
     person's save waits at most one pack, never the whole folder; reads never take it. Each file is still whole or not at all. */
  const t0 = Date.now();
  const report = { success: true, at: new Date().toISOString(), files: [], imported: 0, failed: 0, left: 0 };
  if (auto) report.auto = true;
  let folder, done, files;
  try {
    folder = auto ? libDriveFind_(DriveApp.getFoldersByName(LIB_DRIVE_FOLDER)) : libDriveFolder_();
    const wait = folder ? libDriveWaiting_(folder, libDriveFind_(folder.getFoldersByName(LIB_DRIVE_DONE))) : null;
    files = wait ? wait.files : [];
    if (wait && wait.skipped) report.skipped = wait.skipped;
    if (wait && wait.capped) report.capped = wait.capped;
    if (auto && !files.length) return { success: true, auto: true, at: report.at, files: [], imported: 0, failed: 0, left: 0, nothing: true };
    done = libDriveDone_(folder);
  }
  catch (err) { return { error: text_('msg-drive-could-not-be-read-run', { v1: S(err && err.message || err).slice(0, NOTE_MAX) }) }; } // because: should.now (the error only as long as a person needs)
  const memo = {};
  let any = false;
  /* ONE IMPORT AT A TIME (`libImportHold_`); inside it, the write lock a few rows at a time (`libRowsLocked_`). */
  if (files.length && !libImportHold_(auto ? LIB_DRIVE_.holdAutoMs : LIB_DRIVE_.holdByHandMs, auto ? 'drive folder' : 'drive by hand')) {
    if (auto) { report.left = files.length; return Object.assign(report, { error: 'busy', why: 'busy' }); }
    return { error: text_('msg-busy-another-import-or-write-is'), why: 'busy' };
  }
  try {
  for (let i = 0; i < files.length; i++) {
    const f = files[i].f, name = files[i].name;
    if (Date.now() - t0 > (auto ? LIB_DRIVE_AUTO_MS : LIB_DRIVE_MS)) { report.left = files.length - i; break; }
    let parsed;
    try { parsed = libPackCheck_(libDriveText_(f)); } catch (err) { parsed = { error: S(err && err.message || err).slice(0, NOTE_MAX) }; }
    if (parsed.error) { report.failed++; report.files.push({ name: name, error: parsed.error + ' — nothing was written' }); continue; }
    /* read and checked outside any lock; written a few rows under it at a time */
    let one;
    try { one = libPackApply_(parsed, memo, libRowsLocked_); if (!one.error) one.note = parsed.note; }
    catch (err) { one = { error: S(err && err.message || err).slice(0, NOTE_MAX) }; }
    if (one.error) { report.failed++; report.files.push({ name: name, error: one.error }); continue; }
    if (one.written) any = true;
    let moved = true;
    try { libDriveMove_(f, files[i].parent, done); } catch (err) { moved = false; }
    report.imported++;
    report.files.push({ name: name, counts: one.counts, written: one.written, note: one.note, moved: moved, flagged: one.flagged || [] });
    libRowsLocked_(() => libDriveLog_(by, name, one));
  }
  } finally { libImportLetGo_(); }
  /* EVERY CACHED TASK AND INDEX IS KEYED BY THE GENERATION: a new one and nobody is served the old words. */
  if (any) libRowsLocked_(() => libGenBump_());
  if (report.failed) report.success = report.imported > 0;
  if (report.failed && !report.imported) report.error = report.files.filter(x => x.error).map(x => x.name + ': ' + x.error).join('; ');
  try { scriptProps_().setProperty(LIB_DRIVE_LAST, JSON.stringify(report).slice(0, PROP_CHARS)); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  if (auto) try { scriptProps_().setProperty(LIB_DRIVE_AUTO, JSON.stringify(report).slice(0, PROP_CHARS)); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  return report;
}
/* THE HOURLY TRIGGER'S HANDLER (443): no person, so the log's handle says `hourly`. Public — a trigger cannot call a name ending _. */
function libImportHourly() {
  requestFresh_();
  const res = libImportDrive_({ handle: 'hourly' }, true);
  if (res && res.error && res.why !== 'busy') Logger.log('libImportHourly: ' + res.error);
  libImportMoreBook_(res);
  return res;
}
/* SMALL CHUNKS IN THE BACKGROUND (owner, 30 Nov, S5): an automatic run works at most LIB_DRIVE_AUTO_MS, a file under the lock at a time;
   while files are left (or the lock was busy) it books itself once more a minute later, so the folder drains without a person waiting. */
const LIB_DRIVE_AUTO_MS = 60 * 1000;
const LIB_DRIVE_MORE = 'libImportMore';
function libImportMore() { return libImportHourly(); }
function libImportMoreBook_(res) {
  try {
    ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === LIB_DRIVE_MORE) ScriptApp.deleteTrigger(t); });
    /* (a run that imported nothing, not for busy, books no more: a file that fails every time would else re-book forever, a clock job in
       all but name; 1 Jan, the papers send saw the press take the lock every 9 minutes. The next setup run or folder change books again.) */
    const stalled = res && res.imported === 0 && res.why !== 'busy';
    if (res && !stalled && (Number(res.left) > 0 || res.why === 'busy' || res.capped)) ScriptApp.newTrigger(LIB_DRIVE_MORE).timeBased().after(60 * 1000).create();
  } catch (err) { /* the hourly run picks the rest up */ }
}
/* NO HOURLY IMPORT (owner: no job on a clock, 1 Jan): the hourly trigger is removed (on an admin's load); the setup run (after a deploy, an
   admin's load, a write or an alarm) books one import a minute later, which books itself again while files are left (libImportMoreBook_).
   tools/checks/lib-import-event.js */
function libImportKeepBooked_() {
  const mine = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === LIB_DRIVE_HOURLY);
  mine.forEach(t => ScriptApp.deleteTrigger(t));
  return mine.length ? { removed: LIB_DRIVE_HOURLY, n: mine.length } : null;
}
/* (only when a file in the folder changed since the import last looked, 1 Jan: a setup run comes after every write, and each booked an
   import that read the folder for nothing): one Drive search of the folder for files modified after LIB_FOLDER_SEEN (DriveApp, no
   UrlFetch); a folder's own modified time is not moved reliably by a file added, so it is never asked. tools/checks/lib-import-event.js */
function libImportOnEvent_() {
  let f = null; try { f = libDriveFind_(DriveApp.getFoldersByName(LIB_DRIVE_FOLDER)); } catch (err) { f = null; }
  if (!f) return null;
  const props = scriptProps_(), seen = S(props.getProperty('LIB_FOLDER_SEEN')), now = new Date().toISOString();
  if (seen) { let any = true; try { any = f.searchFiles("modifiedDate > '" + seen + "' and trashed = false").hasNext(); } catch (err) { any = true; } if (!any) return null; }
  props.setProperty('LIB_FOLDER_SEEN', now); libImportMoreBook_({ left: 1 }); return now;
}
/* AN IMPORT IS AN EVENT (Mark 2, step 2: one log): one events_log row per file imported, by `library-import`, never a person's row. */
function libDriveLog_(by, name, one) {
  recordEvent_('library-import', 'import', 'imported', name, { by: (by && (pidOf_(by) || S(by.handle))) || '', counts: one.counts,
    written: one.written, note: one.note || '' });
}

/* GOOGLE DRIVE'S FILES API, said once (library-drive.gs, videos-drive.gs). */
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
