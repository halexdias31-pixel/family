#!/usr/bin/env node
/* @step fast — the site's own Finder over the whole library, for each of Learn's first steps -> data/q/path/<key>.json (9 Dec: the first tap on Learn took ~10 s on a phone) */
/* @family. — tools/learn-paths.js EACH OF LEARN'S FIRST STEPS IS ITS OWN SMALL FILE (owner, 9 Dec: the first tap on Learn took ~10 s on an
   iPhone, fetching every paper's card and working out the next choices over ~8,500 records). The guest's page (tools/lib/site-browser.js: the
   site's own scripts in bundle order, nothing copied) holds the whole library, then each address of up to LEARN_PATH_DEPTH_ steps under the
   Learn shelf is painted as a fresh load of it would be (js/shell.js paintPath_), and what that screen needs is written: the steps it passes by
   itself, each next row (view nextRowsData_), how many things it keeps and which papers. An address whose questions would come (learn.js
   learnSlicesNeed_), or that ends in cards, has no file: the Finder asks the library there, as before (learn.js learnPathView_).
   `free`: painted again with an answer to every record in view, the file is the same, so a viewer's answers never change it. Built on deploy,
   not committed. because: should.now (the least work at the tap: done once, by code) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main } = require('./lib/gen.js');
const KINDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/kinds.json'), 'utf8')).kinds;
const OUT = path.join(ROOT, path.dirname(KINDS.question.sheet.lib.slices), 'path');

/* IN THE PAGE: every address under the shelf, breadth first, each painted as a fresh load would paint it. */
async function walk() {
  /* nothing here is fetched but the library itself: no path file (this writes them), no warming, no paper's words */
  learnPathView_ = () => null; learnPathAsk_ = () => {}; nextWarm_ = () => {}; learnPrefetch_ = () => {}; learnWords_ = () => {};
  let need = false; learnWant_ = items => { if (learnSlicesNeed_(items).length) need = true; };
  let cap = null; const rowsWas = nextRows_; nextRows_ = function (all, items, f, listed) { cap = { all, items, f, listed }; return rowsWas.apply(this, arguments); };
  SIGN.step = 'guest';
  learnLoad_(); for (let i = 0; i < 600 && !LEARN.index; i++) await new Promise(r => setTimeout(r, 100));
  if (!LEARN.index) throw new Error('the library did not come');
  /* THE LIBRARY'S VALUES OF EACH FACET (counts.json, learn.js learnCounts_): over the cards and books as the Finder builds them
     (stuffItemsBuild_), and again with an answer to each and with each exam chosen. A facet whose answer on any of those records any of these
     changes, or a price, `moves` (asked afresh each paint, as before); one that moves, or has over 500 values, is `live` (counted as before). */
  const facets = (ITEM_KINDS.facets || []).filter(f => f.active !== false);
  const look1 = () => { FACET_PAINT_++; const recs = stuffItemsBuild_().filter(x => LIB_ROW_.has(REC_SRC_.get(x))), o = {}, per = {};
    facets.forEach(f => { const v = new Set(), a = recs.map(x => { const l = facetOwn_(f, x); l.forEach(t => v.add(t)); return l.join('\u0001'); });
      per[f.field] = a.join('\u0002'); if (v.size) o[f.field] = [...v].sort(); }); return { o, per }; };
  const base0 = look1(), sets = base0.o, ctx = [];
  LEARN.tried = Object.fromEntries(learnRows_().map(x => [learnKeyOf_(x), Object.assign({ typed: '1', given: '1', ok: true, v: 'right', at: 1 }, doneScore_('right') || {})]).filter(e => e[0]));
  ctx.push(look1()); LEARN.tried = {};
  const was = STUFF.filters; (sets.exam || []).forEach(e => { STUFF.filters = [{ field: 'exam', value: e }]; ctx.push(look1()); }); STUFF.filters = was;
  const moves = facets.filter(f => f.money || ctx.some(c => c.per[f.field] !== base0.per[f.field])).map(f => f.field);
  /* a facet of a value per paper or so (paperId: 3,500 names, 170 KB) is counted as before: a list that long costs more to send than to count */
  const live = facets.filter(f => moves.indexOf(f.field) !== -1 || (sets[f.field] || []).length > 500).map(f => f.field);
  live.forEach(k => { delete sets[k]; });
  const counts = { sets, live, moves };
  const cards = LEARN.index.cards || [], at = new Map(cards.map((c, i) => [String(c.paper_id), i]));
  const shelf = capFirst_(KINDS_().question.find.label), kinds = Object.keys(KINDS_()).filter(k => kindSay_({ kind: k }) === shelf);
  const look = base => {
    STUFF.base = base.slice(); STUFF.make = ''; need = false; cap = null; paint();
    if (need || !cap || !cap.f || cap.listed || cap.items.length < 2) return null;
    const rows = nextRowsData_(cap.all, cap.items, cap.f);
    if (!rows.length) return null;
    const done = rows.map(r => r.v.map(v => doneUnder_(cap.all, facetDef_(r.f), v) ? 1 : 0).join('')).join('|');
    return { pass: STUFF.filters.slice(base.length).map(c => c.field), f: cap.f.field, rows, n: cap.items.length, done, items: cap.items };
  };
  const out = [], seen = new Set(), todo = [[{ field: 'kindLabel', value: shelf }]];
  while (todo.length) {
    const base = todo.shift(), b = JSON.stringify(base); if (seen.has(b)) continue; seen.add(b);
    LEARN.tried = {}; const v = look(base); if (!v) continue;
    /* the same address with an answer to every record in view (each a full mark): a file a viewer's answers would change is not `free` */
    LEARN.tried = Object.fromEntries(v.items.map(x => [learnKeyOf_(x), Object.assign({ typed: '1', given: '1', ok: true, v: 'right', at: 1 }, doneScore_('right') || {})]).filter(e => e[0]));
    const w = look(base); LEARN.tried = {};
    const said = o => o && JSON.stringify([o.pass, o.f, o.rows, o.n, o.done]);
    const bits = new Uint8Array((cards.length + 7) >> 3);
    v.items.forEach(x => { const i = at.get(String(x.paper_id)); if (i != null) bits[i >> 3] |= 1 << (i & 7); });
    out.push({ key: learnPathKey_(base), file: { base: base.map(c => [c.field, String(c.value)]), pass: v.pass, f: v.f, rows: v.rows, n: v.n,
      ids: btoa(String.fromCharCode(...bits)), kinds, lang: lang_(), free: said(v) === said(w) } });
    if (base.length < LEARN_PATH_DEPTH_) v.rows.forEach(r => r.v.concat([ANY_]).forEach(x => todo.push(pathReduce_({ base, make: '' }, { t: 'add', field: r.f, value: x }).base)));
  }
  return { out, depth: LEARN_PATH_DEPTH_, seen: seen.size, counts };
}

async function run() {
  const SB = require('./lib/site-browser.js');
  /* a counts.json of an earlier build is never read while this one is counted */
  fs.rmSync(path.join(OUT, '..', 'counts.json'), { force: true });
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnPathKey_ === 'function', timeout: 90000, settle: 0 });
  let r; try { r = await pg.evaluate(walk); r = await r; } finally { await pg.close(); await SB.done(); }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  let bytes = 0;
  r.out.forEach(o => { const t = JSON.stringify(o.file); bytes += t.length; fs.writeFileSync(path.join(OUT, o.key + '.json'), t); });
  fs.writeFileSync(path.join(OUT, '..', 'counts.json'), JSON.stringify(r.counts));
  const free = r.out.filter(o => o.file.free).length;
  console.log('learn-paths: ' + r.out.length + ' of ' + r.seen + ' addresses up to ' + r.depth + ' steps have a file (' + Math.round(bytes / 1024) + ' KB in all, '
    + free + ' free of answers); the rest ask the library. counts.json: ' + Object.keys(r.counts.sets).length + ' facets counted, live: ' + (r.counts.live.join(', ') || 'none'));
  if (!r.out.length) throw new Error('learn-paths: no path has a file, so every tap on Learn asks the whole library');
}
module.exports = { run, walk, OUT };
module.exports.io = { reads: ['data/q/index.json', 'data/q/find.json', 'data/q/textbooks.json', 'data/q/texts.json', 'bundle/**', 'js/**', 'data/settings/**', 'index.html#files'], writes: ['data/q/path/**', 'data/q/counts.json'] };
main(module, run);
