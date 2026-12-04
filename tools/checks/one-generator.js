/* @family. — tools/checks/one-generator.js ONE GENERATOR FOR OUTSIDE SOURCES (owner, 4 Dec: one way to do each kind of work; new is data,
   not code). Fails when a source's card (`gen` in data/settings/settings.json `sources`) has a shape tools/gen.js does not know, when a card's file is
   fetched again by another job than tools/gen.js, or when more outside files are fetched by their own reader than at the merge-base with
   origin/main (a ratchet read from git, never a number in a file: each reader moved into a card makes it fall; the target is 0).
   Run in-process by tools/check.js, which first plants each break and fails unless caught. because: should.oneway */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
const { SHAPES, cards, sources } = require('../gen.js');
/* outside files still fetched by a reader of their own: a world: data job that is neither fixed nor tools/gen.js */
/* EVERY FIXED EDITION HAS ITS CARD (owner, 4 Dec: one card per source): a fixed world: set of JSON files (a glob) with no card */
const uncarded = S => Object.keys(S).filter(k => /^world:/.test(k)).flatMap(k => Object.keys(S[k].data || {})
  .filter(g => /^fixed: /.test(S[k].data[g]) && /\*.*\.json$/.test(g) && !((S[k].gen || {})[g])).map(g => k + ' ' + g));
const readers = S => Object.keys(S).filter(k => /^world:/.test(k)).flatMap(k => Object.entries(S[k].data || {}))
  .filter(([, j]) => !/^fixed: /.test(j) && j !== 'tools/gen.js').map(([g, j]) => g + ' (' + j + ')');
let ceil;
function mainCount(now) {
  if (ceil != null) return ceil;
  try {
    const git = a => execFileSync('git', a, { cwd: ROOT }).toString();
    const b = git(['merge-base', 'HEAD', 'origin/main']).trim();
    ceil = readers(require('../lib/one-settings.js').sources(f => { try { return git(['show', b + ':' + f]); } catch (e) { return ''; } })).length;
  } catch (e) { ceil = now; }
  return ceil;
}
function judge(S, max) {
  const out = [], C = cards(S), R = readers(S);
  Object.entries(C).forEach(([f, c]) => {
    if (!SHAPES[c.shape]) out.push(f + ': shape ' + c.shape + ' is not one tools/gen.js knows');
    const job = ((S[c.source] || {}).data || {})[f];
    /* a fixed edition's card is checked by tools/gen.js, never fetched; every other card's file is fetched by tools/gen.js alone */
    /* a card whose product leaves the repository (`leaves`: an artifact, the Ledger) names no data file */
    if (!c.leaves && (c.shape === 'edition' ? !/^fixed: /.test(job || '') : job !== 'tools/gen.js')) out.push(f + ': has a card, but another job fetches it');
  });
  uncarded(S).forEach(u => out.push(u + ': a fixed edition with no card'));
  if (R.length > max) out.push('readers: ' + R.length + ' outside files fetched by their own reader (may not exceed ' + max + '), e.g. ' + R[R.length - 1]);
  return out;
}
module.exports = {
  run: (text, tracked, plant) => {
    const S = sources();
    /* a plant must raise the count above the real one; the real site must stay at or under the merge-base's */
    const n = plant ? judge(plant.fn(JSON.parse(JSON.stringify(S))), readers(S).length) : judge(S, mainCount(readers(S).length));
    if (!plant) console.log('one-generator: ' + readers(S).length + ' outside file sets still fetched by their own reader');
    return n;
  },
  breaks: [
    { what: 'a fixed edition with no card', fn: S => { S['world:planted'] = { data: { 'data/z/*.json': 'fixed: a published edition never changes' } }; return S; } },
    { what: 'a card of an unknown shape', fn: S => { S['world:wikidata'].gen = Object.assign({}, S['world:wikidata'].gen, { 'data/x.json': { shape: 'nope' } });
      S['world:wikidata'].data['data/x.json'] = 'tools/gen.js'; return S; } },
    { what: 'a card whose file another job fetches', fn: S => { S['world:wikidata'].gen = Object.assign({}, S['world:wikidata'].gen, { 'data/x.json': { shape: 'rows' } });
      S['world:wikidata'].data['data/x.json'] = 'tools/x.js'; return S; } },
    { what: 'a new reader of its own', fn: S => { S['world:planted'] = { data: { 'data/y.json': 'tools/y.js' } }; return S; } }],
  fail: 'an outside source read by a way of its own, not by its card in tools/gen.js',
  pass: 'every card read by the one generator; readers of their own may only fall'
};
