/* @family. — tools/lib/shard-deal.js HOW THE CHECKS ARE DEALT TO CI'S SHARDS, said once (tools/ci.js runs its shard; tools/checks/ci-headroom.js
   holds every shard's estimated end under its share of the limit): the walks, each rule's weight from the runner's own times (tools/ci-weights.json,
   refreshed by tools/ci-weights.js), and the one dealing rule. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), DIR = path.join(ROOT, 'tools', 'checks');
/* the runner's workers (ubuntu-latest: 4 cores, tools/ci.js WIDE there) */
const WORKERS = 4;
const WALKS_ALL = [['smoke.js'], ['path-walk.js'], ['path-walk.js', '--breaks'], ['path-walk.js', '--fixed'], ['path-walk.js', '--fixed', 'seed 791915: Ideas a facet skipped'], ['path-walk.js', '--fixed', 'seed 313289: any work, then its book'], ['path-walk.js', '--fixed', 'seed 337453: words short hid a row'], ['path-walk.js', '--fixed', 'seed 202981: slices in hand, not the address'], ['path-walk.js', '--fixed', 'seed 370886: Texts split by work']].map(a => [path.join(ROOT, 'tools', a[0])].concat(a.slice(1)));
const heavy = f => /site-browser|spawnSync\(process\.execPath|spawn\(process\.execPath/.test(fs.readFileSync(path.join(DIR, f), 'utf8'));
const walkName_ = a => a.map(x => path.basename(x)).join(' ').replace(/\.js/, '');
/* ONE RULE, BY THE RUNNER'S TIME (14 Dec: a shard holding one long rule and its share of CPU ran past 6 minutes): a shard lasts as long as its
   longest single rule, or its CPU spread over its workers, whichever is more; each rule, longest wall first, goes where that end comes soonest. */
const shardDeal_ = (items, n, wall, cpu, wide) => { const S = Array.from({ length: n }, () => ({ wall: 0, cpu: 0 })), at = {}, end = s => Math.max(s.wall, s.cpu / wide);
  items.slice().sort((a, b) => wall(b) - wall(a) || cpu(b) - cpu(a) || (a < b ? -1 : 1)).forEach(k => {
    let best = 0; S.forEach((s, i) => { const t = x => Math.max(x.wall, wall(k), (x.cpu + cpu(k)) / wide); if (t(s) < t(S[best]) || (t(s) === t(S[best]) && end(s) < end(S[best]))) best = i; });
    S[best].wall = Math.max(S[best].wall, wall(k)); S[best].cpu += cpu(k); at[k] = best + 1; });
  return { at, ends: S.map(end) }; };
/* EVERY RULE AND WALK DEALT TO n SHARDS: an unmeasured one weighs 10 s if it opens pages, else 0.5 s. */
function deal(read, n, rules) { const J = JSON.parse(read('tools/ci-weights.json')), W = J.cpu || {}, V = J.wall || {}, R = rules || fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
  const items = WALKS_ALL.map(a => walkName_(a)).concat(R.map(f => f.slice(0, -3)));
  const cpu = k => (W[k] != null ? W[k] : R.indexOf(k + '.js') !== -1 && heavy(k + '.js') ? 10 : 0.5), wall = k => (V[k] != null ? V[k] : cpu(k));
  return Object.assign(shardDeal_(items, n, wall, cpu, WORKERS), { setup: J.setup || 0 }); }
/* A SHARD THAT RAN TOO LONG, MEASURED (CI, 30 Dec: shard 3 cancelled at its limit three times; owner: never raise a size or time budget):
   a shard whose whole run (with its setup) came within one more setup of its limit fails, naming its longest rules and what tools/ci-weights.json says
   they weigh, so it is red with its cause before the runner cancels it. `rows` [{ name, wall }], `whole` seconds with setup, `lim` minutes. */
function overrun(rows, whole, lim, weights) { const room = lim * 60 - ((weights && weights.setup) || 0); if (!(whole > room)) return [];
  const W = (weights && weights.wall) || {}, top = rows.slice().sort((a, b) => b.wall - a.wall).slice(0, 3);
  return ['this shard ran ' + Math.round(whole) + ' s, past ' + Math.round(room) + ' s (its ' + lim + ' min less one more setup): make its longest rules faster, or refresh the deal (node tools/ci-weights.js); never raise the limit. Longest: '
    + top.map(r => r.name + ' ' + Math.round(r.wall) + ' s (weighed ' + (W[r.name] != null ? Math.round(W[r.name]) + ' s' : 'never') + ')').join(', ')]; }
const shardLimit = yml => +(/shard:[\s\S]*?timeout-minutes:\s*(\d+)/.exec(yml) || [])[1];
/* A WEIGHT GONE STALE (1 Jan: shard 7 cancelled for every PR, finder-country weighed 47 s and ran 154, lang-read 42 and ran 110): a rule or
   walk that ran past twice its weight, by more than the mean weight, beyond the shard's own pace (a slow runner, every rule slower alike: 1 Jan,
   shard 4 ran all its rules ~2x, no weight stale) is named, so the deal is refreshed before a shard times out.
   tools/checks/ci-drift.js */
function drift(rows, weights, flat) { const W = (weights && weights.wall) || {}, ws = Object.values(W), mean = ws.length ? ws.reduce((a, b) => a + b, 0) / ws.length : 0;
  const kn = rows.filter(r => W[r.name] != null), big = kn.filter(r => W[r.name] >= mean).map(r => r.wall / W[r.name]).sort((a, b) => a - b),
    pace = flat || !big.length ? 1 : Math.max(1, big[Math.floor((big.length - 1) / 2)]);   /* (the lower middle pace of its weighty rules: one stale rule does not set it) */
  return kn.filter(r => r.wall > W[r.name] * pace * 2 && r.wall - W[r.name] * pace > mean).map(r => r.name + ' ran ' + r.wall.toFixed(1) + ' s, its weight ' + W[r.name].toFixed(1) + ' s: refresh the deal (node tools/ci-weights.js <this run>)'); }
module.exports = { WORKERS, WALKS_ALL, walkName_, heavy, shardDeal_, deal, overrun, shardLimit, drift };
