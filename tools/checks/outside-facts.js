/* @family. — tools/checks/outside-facts.js ONE WAY FOR OUTSIDE FACTS (owner, 3 Dec): everything the site knows from outside comes from its
   named source (data/settings/settings.json sources) by a job that fetches it again by itself, or is fixed by that source. Fails when a file in data/
   that names a source of its own (a top-level source, sources, url, licence or from) is in no source's `data`; when a glob matches nothing;
   or when a job is run by neither a scheduled workflow nor the nightly build (an `@step fast`). It walks data/ on disk, so built files count.
   Run in-process by tools/check.js, which first plants a stray source file and a job that never runs, and fails unless each is caught.
   because: should.once+world:standards */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? (/^(kinds|data-private)/.test(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
const glob = g => new RegExp('^' + g.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
const OWN = j => !!j && !Array.isArray(j) && typeof j === 'object' && Object.keys(j).some(x => /^_?(source|sources|from|licence|license|url)$/i.test(x));
let base;
function site() {
  if (base) return base;
  const flows = fs.readdirSync(path.join(ROOT, '.github/workflows')).map(f => rd('.github/workflows/' + f)).filter(t => /\bcron:/.test(t));
  /* a job runs by itself: a scheduled workflow names it, or it is a fast build step (the nightly apps-script workflow runs build --fast). because: should.once */
  const byItself = t => fs.existsSync(path.join(ROOT, t)) && (flows.some(w => w.includes(t)) || /@step fast\b/.test(rd(t).split('\n').slice(0, 3).join(' ')));
  const own = f => { if (!/\.json$/.test(f) || f === 'data/settings/settings.json') return false; /* the one settings file holds the sources themselves */ try { return OWN(JSON.parse(rd(f))); } catch (e) { return false; } };
  const files = walk('data');
  return (base = { byItself, files: files.map(f => ({ f, own: () => own(f) })), S: require('../lib/one-settings.js').sources(rd) });
}
module.exports = {
  run: (text, tracked, plant) => {
    const { byItself, files, S } = site(), bad = [], maps = [];
    const src = plant && plant.sources ? plant.sources(S) : S, all = plant && plant.file ? files.concat({ f: plant.file, own: () => OWN(plant.json) }) : files;
    Object.keys(src).filter(k => /^world:/.test(k)).forEach(k => Object.entries(src[k].data || {}).forEach(([g, job]) => {
      maps.push({ k, re: glob(g), g, hit: 0 });
      if (!/^fixed: \S/.test(job) && !byItself(job)) bad.push(k + ' ' + g + ': job ' + job + ' never runs by itself');
    }));
    all.forEach(x => { const m = maps.filter(y => y.re.test(x.f)); m.forEach(y => y.hit++); if (!m.length && x.own()) bad.push(x.f + ': names a source of its own, but no source in settings.json sources lists it'); });
    maps.filter(x => !x.hit).forEach(x => bad.push(x.k + ' ' + x.g + ': matches no file'));
    return bad;
  },
  breaks: [{ what: 'a data file naming a source no source lists', file: 'data/planted/stray.json', json: { source: 'somewhere' } },
    { what: 'a job that never runs by itself', sources: S => ({ ...S, 'world:planted': { data: { 'data/settings/settings.json': 'tools/never-run.js' } } }) },
    { what: 'a glob that matches no file', sources: S => ({ ...S, 'world:planted': { data: { 'data/nowhere/*.json': 'fixed: planted' } } }) }],
  fail: 'an outside fact without its named source and a job that fetches it by itself',
  pass: 'every outside file set from its named source'
};
