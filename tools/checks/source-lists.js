/* @family. — tools/checks/source-lists.js A FACT WITH MANY VALUES IS A LIST AT THE SOURCE (sweep, 26 Dec: an icon's "Byzantine, Cretan" showed
   as its own chip). For every kind or activity whose items are read from a file (schema.json `items: { from, as }`, wherever it sits), a field filled whole from one field
   (`{tradition}`) never holds two of that field's own values joined in one string; and the build's fill (tools/lib/site-data.js kindListed_)
   keeps a list a list, each value its own tag. The build (kindJoined_) refuses such a row, so no check guards the rows. Planted: one icon's traditions joined back into a string; the build's fill joining a list. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], srcs = [];
  (function walk(o) { if (!o || typeof o !== 'object') return; if (o.from && o.as) srcs.push(o); Object.values(o).forEach(walk); })(JSON.parse(read('data/settings/schema.json')));
  const SD = require('../lib/site-data.js');
  srcs.forEach(I => {
    let txt = read(I.from);
    if (p === 'joined' && I.from === 'data/icons.json') txt = txt.replace('"tradition": ["Byzantine", "Greek"]', '"tradition": "Byzantine, Greek"');
    let rows = JSON.parse(txt); if (I.path) rows = String(I.path).split('.').reduce((o, x) => (o || {})[x], rows);
    try { SD.kindJoined_(I, [].concat(rows || [])); } catch (e) { out.push('the build refuses: ' + e.message); }
  });
  const J = p === 'lax' ? () => {} : SD.kindJoined_; let thrown = false; /* planted 'lax': the build's refusal gone */
  try { J({ from: 'x', as: { t: '{t}' } }, [{ id: 'a', t: ['A'] }, { id: 'b', t: ['B'] }, { id: 'c', t: 'A, B' }]); } catch (e) { thrown = true; }
  if (!thrown) out.push('the build no longer refuses a joined list (tools/lib/site-data.js kindJoined_)');
  let src = read('tools/lib/site-data.js'); if (p === 'fill') src = src.replace('kindListed_(t, r) || kindFill_(t, r)', 'kindFill_(t, r)');
  const pick = re => (src.match(re) || [''])[0], C = {};
  const fill = pick(/const kindFill_ = [^\n]*\n/), listed = pick(/const kindListed_ = [^\n]*\n/), map = (src.match(/\.map\(\(\[f, t\]\) => \[f, ([^\n]*?)\]\) \/\*/) || [])[1];
  if (!fill || !listed || !map) return out.concat(['tools/lib/site-data.js: kindFill_, kindListed_ or the `as` fill not found']);
  try { vm.runInNewContext(fill + listed + 'this.f = (t, r) => ' + map + ';', C); } catch (e) { return out.concat(['the build\'s fill does not run: ' + e.message]); }
  const got = C.f('{tradition}', { tradition: ['Byzantine', 'Cretan'] });
  if (!Array.isArray(got) || got.join('|') !== 'Byzantine|Cretan') out.push('the build fills a listed fact as ' + JSON.stringify(got) + ', not each value its own');
  if (C.f('{century}', { century: '6th' }) !== '6th') out.push('the build no longer fills a single fact as written');
  return out;
}
module.exports = { run, fail: 'a fact with many values is one string, shown as one chip', pass: 'every fact with many values is a list at the source, each value its own tag',
  breaks: [{ what: 'one icon\'s traditions joined into a string', p: 'joined' }, { what: 'the build\'s fill joining a list', p: 'fill' }, { what: 'the build no longer refusing a joined list', p: 'lax' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = require('../lib/schema-text.js').reader(x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8'));
  const o = run(read); o.forEach(x => console.error('source-lists: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('source-lists: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
