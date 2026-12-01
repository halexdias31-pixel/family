#!/usr/bin/env node
/* @step fast — walks the app over every js/ write above -> TAG_OF, data/facet-graph.json because: derived */
/* @family. — tools/facet-hues.js ONE COLOUR PER MENU (1030). Walks Find's funnel in the real app, keeps every pair of facets asked on one path */
/* (data/facet-graph.json) and colours the graph greedily from the --hue-N palette, so two menus one path can ask never share a colour. */
/* It writes the `const TAG_OF = …;` line in js/find.js. tools/build.js runs it. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
/* THE PIECE OF FIND THAT HOLDS TAG_OF (1040); none is a stop below, never a silent skip. */
const FIND = (require('./find-src.js').findFiles().concat(['js/shared.js']).map(f => path.join(ROOT, f)).find(f => /^const TAG_OF = /m.test(fs.readFileSync(f, 'utf8')))) || path.join(ROOT, 'js', 'find-bundles.js'), GRAPH = path.join(ROOT, 'data', 'facet-graph.json');
const MAX_NODES = Number(process.env.FH_NODES) || 700, MAX_DEPTH = 8, MAX_CHILDREN = 12;

/* GREEDY, MOST-CONNECTED FIRST; among the colours a facet may take, the one fewest facets wear yet, so menus spread over the palette. */
function colour(fields, edges, n) {
  const adj = {};
  fields.forEach(f => { adj[f] = new Set(); });
  edges.forEach(([a, b]) => { (adj[a] = adj[a] || new Set()).add(b); (adj[b] = adj[b] || new Set()).add(a); });
  const order = Object.keys(adj).sort((a, b) => adj[b].size - adj[a].size || a.localeCompare(b));
  const col = {}, used = new Array(n).fill(0);
  for (const f of order) {
    const ok = [...Array(n).keys()].filter(k => ![...adj[f]].some(g => col[g] === k));
    if (!ok.length) return { error: f + ' meets all ' + n + ' colours on its paths' };
    const k = ok.sort((a, b) => used[a] - used[b] || a - b)[0];
    col[f] = k; used[k]++;
  }
  return { col };
}

async function run() {
  const css = require('./lib/css-src.js').cssSrc();
  const N = [...css.matchAll(/--hue-(\d+):\s*#[0-9a-f]{6}/gi)].length;
  if (!N) { throw new Error('facet-hues: no --hue-N palette on :root in style.css'); }
  const { app, tick } = require('./lib/jsdom-app.js');
  const A = await app(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'lib', 'payload.json'), 'utf8')));
  const ev = s => A.w.__ev(s);
  const t0 = Date.now();
  ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  while (!ev('LOADED && finderSettled_() && (LIBRARY_ROWS || []).length > 0')) {
    if (Date.now() - t0 > 240000) { throw new Error('facet-hues: the app never settled in 240s'); }
    await tick(250);
    ev('inFinder_(FINDERS.stuff, () => stuffItems())');
  }
  /* AN ADMIN SEES EVERY MENU; each node is only the question asked there, so the walk can go wide. */
  const got = JSON.parse(ev(`(() => {
    USER = Object.assign({ name: 'T', personId: 'P-T' }, { role: 'Admin', roles: ['admin'] });
    stuffForget_();
    const pair = {}, asked = {}, queue = [[]];
    let nodes = 0;
    while (queue.length && nodes < ${MAX_NODES}) {
      const filters = queue.shift();
      const r = inFinder_(FINDERS.stuff, () => {
        STUFF.filters = filters; STUFF.admit = null;
        const items = stuffFiltered();
        if (!items.length) return null;
        const f = nextFacet(items) || overFacet_(items);
        return f ? { field: f.field, values: facetValues(items, f) } : null;
      });
      if (!r) continue;
      nodes++;
      asked[r.field] = 1;
      const fs_ = [...new Set(filters.map(g => g.field).concat([r.field]))].sort();
      fs_.forEach((a, i) => fs_.slice(i + 1).forEach(b => { pair[a + ' ' + b] = 1; }));
      if (filters.length >= ${MAX_DEPTH} || numberedRun_(r.values)) continue;
      r.values.slice().sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, ${MAX_CHILDREN})
        .forEach(v => queue.push(filters.concat([v.any ? { field: r.field, value: v.value, any: true } : { field: r.field, value: v.value }])));
    }
    inFinder_(FINDERS.stuff, () => { STUFF.filters = []; STUFF.admit = null; });
    return JSON.stringify({ nodes, fields: facetList().map(G => G.field), asked: Object.keys(asked).sort(), edges: Object.keys(pair).sort().map(p => p.split(' ')) });
  })()`));
  const c = colour(got.fields, got.edges, N);
  if (c.error) { throw new Error('facet-hues: ' + c.error + ' — add a --hue-N token'); }
  const table = {};
  got.fields.forEach(f => { table[f] = c.col[f]; });
  const line = 'const TAG_OF = ' + JSON.stringify(table).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ') + ';';
  const src = fs.readFileSync(FIND, 'utf8'), at = /^const TAG_OF = .*;$/m;
  if (!at.test(src)) { throw new Error('facet-hues: no `const TAG_OF = …;` line in js/find.js'); }
  const graph = JSON.stringify({ walked: { nodes: got.nodes, maxNodes: MAX_NODES, maxDepth: MAX_DEPTH, maxChildren: MAX_CHILDREN },
    asked: got.asked, edges: got.edges }, null, 0).replace(/\],\[/g, '],\n[') + '\n';
  const next = src.replace(at, line);
  fs.writeFileSync(FIND, next);
  fs.writeFileSync(GRAPH, graph);
  console.log(`facet-hues: ${got.nodes} nodes, ${got.asked.length} menus asked, ${got.edges.length} pairs, ${new Set(Object.values(table)).size} of ${N} colours (${Math.round((Date.now() - t0) / 1000)}s)`);
  A.close();
}
module.exports = { run };
if (require.main === module) run().then(() => process.exit(0), e => { console.error('facet-hues: ' + (e && e.stack || e)); process.exit(2); });
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["js/**", "!js/finder-tags.js", "data/**", "data-private/**", "index.html#files", "css/**", "tools/lib/payload.json"], "writes": ["js/shared.js#tag_of", "data/facet-graph.json"]};
