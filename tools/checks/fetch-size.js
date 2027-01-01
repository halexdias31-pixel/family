/* @family. — tools/checks/fetch-size.js NO FILE THE BACKEND FETCHES OUTGROWS ONE FETCH (1 Jan: data/questions.json served at 54 MB, past the
   50 MB one Apps Script UrlFetch answer may hold; backend/library-drive.gs libPublicIds_ read nothing, silently, and packs were refused as
   holding no card). Every file the backend fetches from the site (a fetchSiteThenRaw_ path, and each library file libPublicIds_ reads, the
   questions by data/q/card-ids.json) is under settings.json storeLimits.fetchMaxBytes, as built here; pages.yml runs it again on the files as deployed (the questions merged with the machine's, 54 MB where the committed file is 38). Planted: the questions read whole again.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function run(read, tracked, plant) {
  const out = [], MAX = JSON.parse(R('data/settings/settings.json')).storeLimits.fetchMaxBytes;
  let lib = R('backend/library-drive.gs'); if (plant && plant.p === 'whole') lib = lib.replace("idsOnly ? 'data/q/card-ids.json' : def.file", 'def.file');
  const gs = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => /\.gs$/.test(f)).map(f => f === 'library-drive.gs' ? lib : R('backend/' + f)).join('\n');
  const files = new Set();
  (gs.match(/fetchSiteThenRaw_\('([^']+)'/g) || []).forEach(m => files.add(m.slice(19, -1)));
  (gs.match(/'data\/[^']+\.json'/g) || []).filter(m => /fetchSiteThenRaw_|libPublicIds_/.test(gs)).forEach(m => { const f = m.slice(1, -1); if (/^data\/q\/|^data\/texts\//.test(f)) files.add(f); });
  const libs = ((/const LIB_FILES = (\{[^\n]*\});/.exec(R('backend/cards-gen.gs')) || [])[1]);
  const idsOnly = lib.indexOf("idsOnly ? 'data/q/card-ids.json' : def.file") !== -1; /* (the same read tools/checks/card-ids.js holds) */
  if (libs) Object.values(JSON.parse(libs)).forEach(d => { if (d && d.file) files.add(d.file === 'data/questions.json' && idsOnly ? 'data/q/card-ids.json' : d.file); });
  if (!files.size) return ['no file the backend fetches was found'];
  const size = f => plant && plant.sizes && plant.sizes[f] != null ? plant.sizes[f] : (fs.existsSync(path.join(ROOT, f)) ? fs.statSync(path.join(ROOT, f)).size : null);
  files.forEach(f => { const n = size(f); if (n == null) return;
    if (n > MAX) out.push(f + ' is ' + n + ' bytes, past the ' + MAX + ' a backend fetch may take: the backend would read nothing'); });
  return out;
}
module.exports = { run, fail: 'a file the backend fetches outgrows one fetch', pass: 'every file the backend fetches fits one fetch',
  breaks: [{ what: 'the questions read whole again, at the 54 MB they are served at', p: 'whole', sizes: { 'data/questions.json': 54737314 } }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('fetch-size: ' + x));
  miss.forEach(b => console.error('fetch-size: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('fetch-size: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
