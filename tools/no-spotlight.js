/* NO COMING-SOON, SPLASH OR SPOTLIGHT (because: site.form+should.still): the site shows a pill only if choosing it does a thing, shows only what is
   true now, and never chooses for a person what to look at. So no source the site serves holds a "coming soon" promise, a splash list,
   or a spotlight (a thing the business puts in front of everybody): not in js/, backend/, index.html, nor as a kind or a post. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const BAD = [[/coming[ -]soon/i, 'a coming-soon promise'], [/payload\.spotlight\s*=|['"]spotlight:save['"]/, 'a spotlight'], [/splashes\.json|\bsplash_id\b/, 'a splash list']];
function faults(files) {
  const out = [];
  Object.entries(files).forEach(([f, s]) => {
    if (/^data\/settings\/(splashes\.json|kinds-stored\/spotlight\.json)$/.test(f)) out.push(f + ' exists');
    if (/\.gen\.|^js\/(core|kinds)\.js$|-gen[-.]/.test(f)) return; /* generated: built from the sources checked here */
    /* code: its comments set aside (they may say what was here); data: a value that is itself the promise or the list */
    if (/\.json$/.test(f)) { if (/"(?:label|kind)?:?\s*"?coming[ -]soon"|"splash_id"/i.test(s.replace(/"(?:notes|_about|say|source)"\s*:\s*"(?:[^"\\]|\\.)*"/g, ''))) out.push(f + ' holds a coming-soon or splash value'); return; }
    BAD.forEach(([re, what]) => { if (re.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))) out.push(f + ' holds ' + what); });
  });
  return out;
}
function prove() {
  if (faults({ 'js/a.js': "say('Not in the library yet.') /* no coming soon */" }).length) throw new Error('no-spotlight --prove: a good file was flagged');
  if (!faults({ 'js/a.js': "say('Coming soon.')" }).length) throw new Error('no-spotlight --prove: coming soon was not caught');
  if (!faults({ 'backend/a.gs': 'payload.spotlight = rows;' }).length) throw new Error('no-spotlight --prove: a spotlight was not caught');
  if (!faults({ 'data/settings/kinds/soon.json': '{"find": {"label": "coming-soon"}}' }).length) throw new Error('no-spotlight --prove: a coming-soon kind was not caught');
  if (!faults({ 'data/settings/splashes.json': '[]' }).length) throw new Error('no-spotlight --prove: a splash list was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const files = {}, add = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => { const f = d + '/' + e.name;
    if (e.isDirectory()) add(f); else if (/\.(js|gs|json|html)$/.test(e.name)) files[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  ['js', 'backend', 'data/settings'].forEach(add); files['index.html'] = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const f = faults(files);
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('no-spotlight: no coming-soon, splash or spotlight');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
