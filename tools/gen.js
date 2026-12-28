#!/usr/bin/env node
/* @step fast — the cards read on every build (`every: build`, e.g. the term dates) -> their files; the other cards weekly (.github/workflows/subjects.yml) */
/* @family. — tools/gen.js ONE GENERATOR FOR EVERY OUTSIDE SOURCE (owner, 4 Dec: one way to do each kind of work; new is data, not code).
   Each outside source's card in data/settings/settings.json `sources` (`gen`, keyed by the data file it writes) says where the source is, its shape,
   and how each entry maps to the file's fields; this reads the card, fetches, and writes the file. Adding a source needs only a card; a
   new shape is the one thing that needs code here. Run by the weekly subjects workflow: node tools/gen.js [file…] (no file: every card).
   tools/checks/one-generator.js fails CI when a card's shape is unknown here or an outside file is fetched by another tool than this.
   because: should.oneway+world:standards */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const ROOT = path.join(__dirname, '..');
const UA = { 'User-Agent': 'family-site-build/1.0' };
const get = (url, headers) => new Promise((ok, no) => https.get(url, { headers: Object.assign({}, UA, headers) }, r => {
  let s = ''; r.on('data', d => (s += d)); r.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } });
}).on('error', no));
/* a dotted path into a parsed answer: "parse.wikitext.*" */
const at = (o, p) => p.split('.').reduce((v, k) => (v == null ? v : v[k]), o);
/* THE SHAPES: each turns a card (and the file as it stands) into the file's new value. */
const SHAPES = {
  /* a SPARQL endpoint answering one row per (key, value); each entry of the file's `list` gets the one value for its key. */
  sparql: async (c, old) => {
    const rows = at(old, c.list), q = c.query.replace('{{keys}}', rows.map(r => JSON.stringify(r[c.key])).join(' '));
    const ans = await get(c.url + '?query=' + encodeURIComponent(q), { Accept: 'application/sparql-results+json' }), got = {};
    ans.results.bindings.forEach(b => { (got[b[c.key].value] = got[b[c.key].value] || new Set()).add(b[c.value].value.replace(new RegExp(c.strip || '^$', 'g'), '')); });
    rows.forEach(r => {
      const s = [...(got[r[c.key]] || [])];
      if (s.length !== 1) throw new Error('gen: ' + r[c.key] + ' has ' + (s.join(', ') || 'no ' + c.value));
      r[c.into] = s[0];
    });
    return old;
  },
  /* a page of text whose rows a pattern reads (group 1 a date); the earliest row and the count fill the file's template. */
  rows: async c => {
    const t = at(await get(c.url), c.text);
    const d = [...t.matchAll(new RegExp(c.row, 'gm'))].map(m => ({ date: m[1], ms: Date.parse(m[1] + ' UTC') })).filter(x => !isNaN(x.ms));
    if (!d.length) throw new Error('gen: no rows read from ' + c.url);
    const first = d.reduce((a, b) => (b.ms < a.ms ? b : a)), v = { earliest: first.date, count: d.length };
    return JSON.parse(JSON.stringify(c.out), (k, x) => (typeof x === 'string' && /^\$\w+$/.test(x) ? v[x.slice(1)] : x));
  }
};
/* THE LARGER SHAPES, one file each in tools/gen/ (found by glob, so a new shape edits only its own file), loaded when a card asks. */
fs.readdirSync(path.join(__dirname, 'gen')).filter(f => /\.js$/.test(f)).forEach(f => {
  SHAPES[f.replace(/\.js$/, '')] = (c, old) => {
    /* a reader moved in whole reads its own words from process.argv: the card's `args`, then any given after `--` on gen.js's line */
    const was = process.argv;
    process.argv = [was[0], path.join(__dirname, 'gen', f)].concat(c.args || [], EXTRA);
    /* the build's own words come back once the shape is done, so no later step reads the shape's */
    return Promise.resolve().then(() => require('./gen/' + f)(c, old)).finally(() => { process.argv = was; });
  };
});
/* THE ONE ACCESSOR for the source cards: where they live is said here once (the settings job may fold them into the one settings file). */
let EXTRA = [];
const SOURCES = 'data/settings/settings.json';
const sources = () => require('./lib/one-settings.js').sources(); /* the cards are settings.json `sources` (owner, 4 Dec: one file) */
/* every card, keyed by the file it writes */
function cards(S) {
  const out = {};
  Object.keys(S).forEach(k => Object.entries((S[k] && S[k].gen) || {}).forEach(([f, c]) => (out[f] = Object.assign({ source: k, file: f }, c))));
  return out;
}
/* A CARD'S TARGET: a data file, or one entry of the one settings file (`<file>#<key>`, owner.json: "the settings files become one schema
   plus the owner's own values"), read as that entry's `value` and written back over its own lines, every other entry untouched. AN ENTRY IS ONE
   LINE, OR, OVER BIG characters, PRETTY-PRINTED (owner, 14 Dec: one rule, so a large table stays readable and its diffs small). Returns whether it changed. */
const BIG = 20000;
const splitTarget_ = f => { const i = f.indexOf('#'); return i < 0 ? [f, ''] : [f.slice(0, i), f.slice(i + 1)]; };
function readTarget_(f) { const [file, key] = splitTarget_(f); let o = null; try { o = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')); } catch (e) { return null; /* a glob, or none kept yet */ }
  return key ? ((o || {})[key] || {}).value || null : o; }
const entryText_ = (key, e) => { const one = JSON.stringify(e); return ' ' + JSON.stringify(key) + ': ' + (one.length <= BIG ? one : JSON.stringify(e, null, 1).split('\n').join('\n ')); };
function writeTarget_(f, v, c) { const [file, key] = splitTarget_(f), full = path.join(ROOT, file);
  if (!key) { const t = JSON.stringify(v, null, (c || {}).indent == null ? 1 : c.indent) + '\n', was = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null; if (t !== was) fs.writeFileSync(full, t); return t !== was; }
  const t = fs.readFileSync(full, 'utf8'), o = JSON.parse(t); if (!o[key]) throw new Error('gen: ' + file + ' has no entry ' + key);
  const L = t.split('\n'), head = ' ' + JSON.stringify(key) + ': ', n = L.findIndex(l => l.indexOf(head) === 0);
  if (n < 0) throw new Error('gen: ' + file + ' entry ' + key + ' does not start a line');
  let m = n + 1; while (m < L.length && !/^ "[^"]+":/.test(L[m]) && !/^}\s*$/.test(L[m])) m++;
  const comma = /,\s*$/.test(L[m - 1]) ? ',' : '', out = L.slice(0, n).concat(entryText_(key, Object.assign({}, o[key], { value: v })) + comma, L.slice(m)).join('\n');
  if (out !== t) fs.writeFileSync(full, out); return out !== t; }
async function run(files) {
  const C = cards(sources());
  /* GEN_KEEP=1 (apps-script.yml): the build's live reads are skipped and the committed files stand, so the backend's hash moves only with a commit */
  /* AND EVERY BUILD BUT THE DEPLOY'S (28 Dec: a local `build.js --fast` rewrote settings.json's term dates from a live read, a change nobody
     made): the live reads run only with GEN_LIVE=1, which pages.yml's build alone sets; the committed files stand everywhere else. */
  if (files === 'build' && (process.env.GEN_KEEP === '1' || process.env.GEN_LIVE !== '1')) { console.log('gen: the committed files stand (live reads only with GEN_LIVE=1, the deploy)'); return; }
  for (const f of files === 'build' ? Object.keys(C).filter(k => C[k].every === 'build') : files.length ? files : Object.keys(C)) {
    const c = C[f];
    if (!c || !SHAPES[c.shape]) throw new Error('gen: no card with a known shape for ' + f);
    const v = await SHAPES[c.shape](c, readTarget_(f));
    /* a shape that writes its own files (a folder of tables, a document's text) returns null */
    if (v !== null) writeTarget_(f, v, c);
    console.log('gen: ' + f + ' from ' + c.source);
  }
}
module.exports = { SHAPES, cards, sources, SOURCES, readTarget_, writeTarget_, run: () => run('build') };
/* WHAT THE BUILD'S READS ARE (tools/build.js orders steps by them): every card read on each build writes its file; a card's `reads` are the site files it reads too. */
const buildCards = () => { const C = cards(sources()); return Object.keys(C).filter(k => C[k].every === 'build').map(k => C[k]); };
module.exports.io = { reads: ['data/settings/settings.json'].concat(...buildCards().map(c => c.reads || [])),
  writes: Object.entries(cards(sources())).filter(([, c]) => c.every === 'build').map(([f]) => f) };
/* THE ONE WAY IN is tools/content.js gen <file…> [-- <shape words>] (owner, Mark 2 item 16: one generator, one intake); this is what it calls */
module.exports.cli = a => { const i = a.indexOf('--'); EXTRA = i >= 0 ? a.slice(i + 1) : []; return run(i >= 0 ? a.slice(0, i) : a); };
if (require.main === module) module.exports.cli(process.argv.slice(2)).catch(e => { console.error(e.stack || e); process.exit(1); });
