/* @family. — tools/checks/live-unmarked-stale.js A LIVE WALK FEEDS THE RE-READ QUEUE (1 Jan: 174 keys the server said lost, every one read
   clean by the current reader, their papers waiting behind every other). tools/live-unmarked.js --stale adds each paper with a key lost to
   tools/gen/stale-read.json, most lost first, after those it names (kept, in order), its `since` unchanged; a paper named once. Planted: the
   list replaced, not added to; a paper named twice; the order by count lost. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = path.join(__dirname, '..', '..'), out = [];
  let js = fs.readFileSync(path.join(R, 'tools/live-unmarked.js'), 'utf8');
  if (plant === 'replace') js = js.replace('papers: (list.papers || []).concat(add)', 'papers: add');
  if (plant === 'twice') js = js.replace("/^[PW]-/.test(p) && !have.has(p)", '/^[PW]-/.test(p)');
  if (plant === 'undated') js = js.replace('after[p] = res.at;', '');
  if (plant === 'order') js = js.replace('by[b] - by[a] || ', '');
  const tmp = path.join(R, 'tools/.live-unmarked-stale.tmp.js'); fs.writeFileSync(tmp, js.replace(/^#!.*\n/, '').replace(/if \(require\.main === module\)[\s\S]*$/, ''));
  let m; try { delete require.cache[tmp]; m = require(tmp); } finally { fs.rmSync(tmp, { force: true }); }
  const list = { say: 's', since: '2027-01-01', papers: ['P-A', 'P-B'] };
  const got = m.feedStale(list, { at: 'T', papers: { 'key lost': { 'P-B': 3, 'P-C': 1, 'P-D': 9, 'RS1-504': 4 } } });
  if (got.since !== list.since || got.say !== list.say) out.push('the list\'s own facts are changed');
  if (got.papers.join() !== 'P-A,P-B,P-D,P-C') out.push('the lost-key papers are not added after the list, once each, most lost first: ' + got.papers.join());
  if (!got.after || got.after['P-D'] !== 'T' || got.after['P-B'] !== 'T' || got.after['RS1-504']) out.push('the lost-key papers are not dated the walk\'s start: ' + JSON.stringify(got.after));
  if (!/args\.includes\('--stale'\)/.test(js)) out.push('tools/live-unmarked.js takes no --stale');
  return out;
}
const PLANTS = ['replace', 'twice', 'order', 'undated'];
module.exports = { fail: 'a live walk\'s lost keys do not reach the re-read queue', pass: 'a live walk adds its lost-key papers to the re-read queue',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('live-unmarked-stale: ' + x)); console.log('live-unmarked-stale: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
