/* @family. — tools/checks/era-order.js NAMES AS WRITTEN, CENTURIES IN TIME'S ORDER (owner, 13 Dec): js/shell.js orderOf_ puts "9th BC" before "1st"
   and "2nd" before "10th"; js/view.js says a name as its source wrote it (no recasing: "Component 2: Health and Performance" stays) and never
   turns an entity's "&" into "and". Planted: BC ignored; recasing back. because: world+should.word */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let sh = read('js/shell.js'), vw = read('js/view.js');
  if (p === 'bc') sh = sh.replace('? -Number(m[1]) : Number(m[1])', '? Number(m[1]) : Number(m[1])');
  if (p === 'case') vw = vw.replace("sayPublished_(s) ? String(s) : (String(s)", "sayPublished_(s) ? String(s) : (String(s).replace(/ H/g, ' h')");
  const a = sh.indexOf('const orderOf_ = '), b = sh.indexOf('\n', sh.indexOf('return l.slice().sort(', a));
  const ctx = { MONTH_NAMES: [], byName_: say => (x, y) => String(say(x)).localeCompare(String(say(y)), undefined, { numeric: true }) };
  vm.runInNewContext(sh.slice(a, b) + '\nthis.f = orderOf_;', ctx);
  const got = ctx.f(['10th', '1st', '9th BC', '2nd'], v => v).join(',');
  if (got !== '9th BC,1st,2nd,10th') out.push('centuries not in time\'s order: ' + got);
  const t = /const sayTidy_ = [^\n]+\n[^\n]+/.exec(vw);
  if (!t) return out.concat('js/view.js has no sayTidy_');
  const c2 = { SOURCE_NAMES: {} }; vm.runInNewContext("const sayPublished_ = s => false;\n" + t[0] + '\nthis.f = sayTidy_;', c2);
  if (c2.f('Component 2: Health and Performance') !== 'Component 2: Health and Performance') out.push('a name is recased at display');
  if (c2.f('Mark&#x27;s Gospel') !== 'Mark&#x27;s Gospel') out.push('an entity\'s & is said as "and"');
  return out;
}
module.exports = { run, fail: 'a name is recased or centuries are out of order', pass: 'names as written, centuries BC before AD', breaks: [{ what: 'BC ignored', p: 'bc' }, { what: 'recased', p: 'case' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('era-order: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('era-order: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
