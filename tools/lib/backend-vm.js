/* @family. — tools/lib/backend-vm.js THE BACKEND IN A VM (UNIFY NEXT 1, 22 Nov): backend/*.gs run as Apps Script runs them, every file top to
   bottom in A–Z order, Google's services stubbed, for every check that asks the backend itself. A check may not load the .gs files its own way
   (tools/one-helper.js fails it): it takes load() here, an in-memory spreadsheet from book(), and a fixed clock from load({ at }). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ROOT } = require('./gen.js');

/* EVERY GOOGLE SERVICE A .gs FILE NAMES AT THE TOP LEVEL: a stub that answers anything with itself (and '' as a string). */
const GOOGLE = ['Logger', 'PropertiesService', 'SpreadsheetApp', 'DriveApp', 'ScriptApp', 'Utilities', 'ContentService', 'HtmlService', 'CacheService',
  'LockService', 'MailApp', 'GmailApp', 'UrlFetchApp', 'Session', 'CalendarApp', 'DocumentApp', 'FormApp', 'Drive'];
const stub = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : stub), apply: () => stub, construct: () => stub });
/* THE CHECKS' DAY: 20 Nov 2026, 10:00 UTC. */
const AT = Date.UTC(2026, 10, 20, 10, 0, 0);

/* EVERY FILE APPS SCRIPT RUNS: the .gs files, and the site files both sides share (files.json `../js/x.js`, written as `js/x`), A–Z by that name. */
const gasName = f => f.replace(/^\.\.\//, '').replace(/\.(gs|js)$/, '');
/* THE SITE FILES files.json NAMES, each `../js/x.js`, or a glob `../js/x*.js` that takes every piece of x the folder holds (no hand list). */
const sharedJs = dir => [].concat(...JSON.parse(fs.readFileSync(path.join(dir, 'files.json'), 'utf8')).map(f => {
  const m = /^\.\.\/js\/([\w-]+)\*\.js$/.exec(f);
  if (!m) return /^\.\.\/js\/[\w-]+\.js$/.test(f) ? [f] : [];
  return fs.readdirSync(path.join(dir, '..', 'js')).filter(n => n.startsWith(m[1]) && /^[\w-]+\.js$/.test(n)).sort().map(n => '../js/' + n);
}));
const files = dir => fs.readdirSync(dir).filter(f => f.endsWith('.gs'))
  .concat(sharedJs(dir))
  .sort((a, b) => (gasName(a) < gasName(b) ? -1 : gasName(a) > gasName(b) ? 1 : 0));

/* load(opts): the backend's global scope.
   dir      the .gs folder (backend/)
   google   services to stand in for stubbed ones ({ MailApp: {...} })
   src      a file's text in place of the disk's, by its name in the folder ({ 'items.gs': text }): a check's planted break
   console  the console the backend writes to (node's)
   at       a fixed clock (ms): new Date() and Date.now() say it; true means AT
   random   a fixed Math.random() value
   ctx.$(code) runs code in the backend's scope (its consts and lets included). */
function load(opts) {
  const o = opts || {}, dir = o.dir || path.join(ROOT, 'backend');
  const ctx = { console: o.console || console };
  GOOGLE.forEach(k => { ctx[k] = stub; });
  Object.assign(ctx, o.google || {});
  vm.createContext(ctx);
  const at = o.at === true ? AT : o.at;
  let pre = '';
  if (at != null) pre += 'const __D = Date; Date = class extends __D { constructor(...a) { if (a.length) super(...a); else super(' + at + '); } static now() { return ' + at + '; } };';
  if (o.random != null) pre += 'Math.random = () => ' + o.random + ';';
  if (pre) vm.runInContext(pre, ctx);
  vm.runInContext(files(dir).map(f => (o.src && o.src[f] != null ? o.src[f] : fs.readFileSync(path.join(dir, f), 'utf8'))).join('\n'), ctx, { filename: 'backend' });
  ctx.$ = code => vm.runInContext(code, ctx);
  return ctx;
}

/* AN IN-MEMORY SPREADSHEET: just what the store and the migrations call (getSheetByName, insertSheet, getRange's values, deleteRows). */
function book() {
  const tabs = {};
  const ss = { getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = sheet(n)) };
  function sheet(name, vals) {
    const v = vals || [];
    return {
      name, v,
      getName: () => name,
      getParent: () => ss,
      getLastRow: () => v.length,
      getLastColumn: () => v.reduce((m, r) => Math.max(m, r.length), 0),
      getDataRange() { return this.getRange(1, 1, Math.max(1, v.length), Math.max(1, v.reduce((m, r) => Math.max(m, r.length), 0))); },
      getRange: (r, c, nr, nc) => { const g = {
        /* a text format keeps a cell as written: the values are already held as written */
        setNumberFormat: () => g,
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((v[r - 1 + i] || [])[c - 1 + j] ?? ''))),
        getValue: () => ((v[r - 1] || [])[c - 1] ?? ''),
        setValue: x => { while (v.length < r) v.push([]); v[r - 1][c - 1] = x; },
        setValues: rows => rows.forEach((row, i) => { const at = r - 1 + i; while (v.length <= at) v.push([]); row.forEach((x, j) => { v[at][c - 1 + j] = x; }); }),
      }; return g; },
      deleteRows: (r, n) => { v.splice(r - 1, n); },
      deleteRow: r => { v.splice(r - 1, 1); },
      appendRow: row => { v.push(row.slice()); },
    };
  }
  return { tabs, ss, sheet };
}

/* THE LEDGER TABS' HEADERS, read from the backend itself (one fact, one place): backend/store-tasks.gs TAB_HEADS; and the retired tabs'
   (submissions, rooms) as they last stood, for the checks that prove their moves. */
const HEAD = Object.assign(vm.runInNewContext((src => (L => 'const LEDGER_EVENTS = ' + JSON.stringify(L.events) + ';\nconst LEDGER_STORE = ' + JSON.stringify(L.store) + ';\n')(require('./schema-text.js').object().ledger) + /const ITEMS_COLS = [^\n]*\n/.exec(src)[0] + /const TAB_HEADS = [^\n]*\n/.exec(src)[0] + 'TAB_HEADS')(fs.readFileSync(path.join(ROOT, 'backend', 'store-tasks.gs'), 'utf8'))), {
  submissions: ['person_id', 'key', 'label', 'words', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'photos', 'feedback'],
  rooms: ['room_id', 'venue', 'name', 'rate_per_hour', 'concession_rate', 'min_capacity', 'max_capacity', 'availability', 'notes', 'active'] });

module.exports = { load, book, files, sharedJs, GOOGLE, AT, HEAD };
