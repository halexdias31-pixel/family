/* @family. — tools/checks/link-id.js EVERY FAMILY LINK ITS ID (owner job, 25 Dec): a family link is added only with its id (schema.json
   family_link sheet.id, a newId_), so an id-less link row never exists. Every addRow to the family links in backend/ carries it. Planted:
   the id dropped at sign-up. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const out = [], files = (tracked || []).filter(f => /^backend\/.*\.gs$/.test(f));
  const list = files.length ? files : ['backend/post-signin.gs'];
  list.forEach(f => { let s = read(f); if (plant && plant.p === 'drop' && f === 'backend/post-signin.gs') s = s.replace(", linkCol ? { [linkCol]: newId_('fl') } : {})", ')');
    const fams = []; s.replace(/(\w+) = readKind_\('family_link'\)/g, (m, v) => fams.push(v));
    fams.forEach(v => { const re = new RegExp('addRow\\(' + v + ',([^\\n]*)', 'g'); let m; while ((m = re.exec(s))) if (!/\[linkCol\]: newId_\(/.test(m[1])) out.push(f + ': a family link added without its id: ' + m[0].slice(0, 120)); }); });
  const S = JSON.parse(read('data/settings/schema.json')); if (!(((S.stored || {}).family_link || {}).sheet || {}).id) out.push('schema.json family_link has no sheet.id');
  return out;
}
module.exports = { run, fail: 'a family link is added without its id', pass: 'every family link is added with its id', breaks: [{ what: 'the id dropped at sign-up', p: 'drop' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), read = x => f.readFileSync(path.join(root, x), 'utf8');
  const tracked = f.readdirSync(path.join(root, 'backend')).map(n => 'backend/' + n);
  const o = run(read, tracked); o.forEach(x => console.error('link-id: ' + x)); const caught = module.exports.breaks.every(b => run(read, tracked, b).length);
  console.log('link-id: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
