#!/usr/bin/env node
/* @family. — tools/outside-facts.js ONE WAY FOR OUTSIDE FACTS (owner, 3 Dec): everything the site knows from outside comes from its named
   source (data/settings/sources.json) by a job that fetches it again by itself, or is fixed by that source. Fails when a file in data/ that
   names a source of its own (a top-level source, sources, url, licence or from) is in no source's `data`; when a glob matches nothing; or when
   a job is run by neither a scheduled workflow nor the nightly build (an `@step fast`). because: should+world:standards */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? (/^(kinds|data-private)/.test(e.name) ? [] : walk(path.join(d, e.name))) : /\.json$/.test(e.name) ? [path.join(d, e.name)] : []);
const glob = g => new RegExp('^' + g.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
const flows = fs.readdirSync(path.join(ROOT, '.github/workflows')).map(f => rd('.github/workflows/' + f)).filter(t => /\bcron:/.test(t));
/* a job runs by itself: a scheduled workflow names it, or it is a fast build step (the nightly apps-script workflow runs build --fast). because: should */
const byItself = t => fs.existsSync(path.join(ROOT, t)) && (flows.some(w => w.includes(t)) || /@step fast\b/.test(rd(t).split('\n').slice(0, 3).join(' ')));
const S = JSON.parse(rd('data/settings/sources.json')), bad = [], maps = [];
Object.keys(S).filter(k => /^world:/.test(k)).forEach(k => Object.entries(S[k].data || {}).forEach(([g, job]) => {
  maps.push({ k, re: glob(g), g, hit: 0 });
  if (!/^fixed: \S/.test(job) && !byItself(job)) bad.push(k + ' ' + g + ': job ' + job + ' never runs by itself');
}));
const files = walk('data');
const own = f => { try { const j = JSON.parse(rd(f)); return !!j && !Array.isArray(j) && typeof j === 'object' && Object.keys(j).some(x => /^_?(source|sources|from|licence|license|url)$/i.test(x)); } catch (e) { return false; } };
files.forEach(f => { const m = maps.filter(x => x.re.test(f)); m.forEach(x => x.hit++); if (!m.length && own(f)) bad.push(f + ': names a source of its own, but no source in sources.json lists it'); });
maps.filter(x => !x.hit).forEach(x => bad.push(x.k + ' ' + x.g + ': matches no file'));
bad.forEach(b => console.error('  ' + b));
console.log('outside-facts: ' + maps.length + ' outside file sets, ' + bad.length + ' problem(s)');
if (bad.length) process.exit(1);
// @check (tools/check.js runs it in CI)
