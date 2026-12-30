/* @family. — tools/checks/source-names.js A SOURCE BY ITS OWN PUBLISHED NAME, NEVER A URL (owner, 7 Dec): each name in
   settings.json sourceNames is the part of that site's own title its address spells (tools/source-names.js nameOf), never typed; and on
   the page the source pills say those names exactly ("1st Class Maths", "Corbettmaths", "Physics & Maths Tutor"), never recased, never a URL. because: should.word+world */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&subject=Physics&category=Answer&exam=GCSE&_guest=1' /* (Physics & Maths Tutor's papers: the company worksheets, retired 22 Dec, were the Maths names) */, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000,
    js: plant ? t => t.replace('const sayTidy_ = s => sayPublished_(s) ? String(s) : ', 'const sayTidy_ = s => sayPublished_(s) ? String(s).toLowerCase() : ') : undefined });
  await require('../lib/site-browser.js').settled(pg);
  const names = Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).sourceNames.value.names).map(n => n.name);
  const said = await pg.evaluate(N => [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="madeBy"], #s-stuff [data-do="filter"][data-f="examBoard"], #s-stuff [data-do="filter"][data-f="company"]')].map(b => b.textContent.trim())
    .concat(N.map(n => String(sayTidy_(n)))), names); /* and each published name as the page would say it, so a recasing shows with no such source on the site (owner, 30 Dec) */
  await pg.close(); SB.closeAll && SB.closeAll(); return said;
}
function servedBy(n) { const f = path.join(ROOT, 'data/q/index.json'); if (!fs.existsSync(f)) return false; const ix = JSON.parse(fs.readFileSync(f, 'utf8'));
  return (ix.cards || []).some(c => c && c.company === n && c.active !== 'False'); }
function faults(plant) {
  const out = [], j = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).sourceNames.value, { nameOf } = require('../source-names.js');
  const names = Object.assign({}, j.names); if (plant && plant.typed) names['Corbett Maths'] = { title: names['Corbett Maths'].title, name: 'Corbett Maths' };
  Object.keys(j.sites).forEach(k => { const n = names[k]; if (!n) out.push(k + ' has a site but no published name (run node tools/source-names.js --fetch)');
    else if (nameOf(n.title, j.sites[k]) !== n.name) out.push(k + ' is named ' + JSON.stringify(n.name) + ', which its own title (' + JSON.stringify(n.title) + ') does not spell'); });
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!(plant && plant.recase) }), encoding: 'utf8', timeout: 170000 });
  let said; try { said = JSON.parse(r.stdout); } catch (e) { return out.concat(['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]); }
  const want = Object.values(j.names).map(n => n.name);
  said.filter(s => /https?:|www\.|\.(com|co\.uk|org)\b/.test(s)).forEach(s => out.push('a source pill says a URL: ' + s));
  want.forEach(n => { const near = said.find(s => s.toLowerCase().replace(/ and /g, ' & ') === n.toLowerCase()); if (near && near !== n) out.push('the source pill says ' + JSON.stringify(near) + ', not its published name ' + JSON.stringify(n)); });
  /* only while such a source is on the site (owner, 30 Dec: the companies' papers are not; tools/lib/boards.js): a served active row it made */
  const B = require('../lib/boards.js'), on = want.filter(n => B.board(n) && servedBy(n));
  if (on.length && !said.some(s => want.indexOf(s) !== -1)) out.push('no source pill says a published name (' + JSON.stringify(said) + ')');
  return out;
}
module.exports = { fail: 'a source is said by a typed or recased name, or a URL', pass: 'each source said by its own published name, from its site\'s title, exactly',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a source name typed by hand', typed: true }, { what: 'a published name recased on the page', recase: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('source-names: ' + x)); console.log('source-names: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
