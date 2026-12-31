/* @family. — tools/checks/ms-page-number.js A SCHEME'S PAGE NUMBER AND ITS LEVEL GRID'S LEVELS ARE NEVER PARTS (paper walk, 31 Dec: AQA 7152
   June 2023 Paper 2's page "4", alone on its page's last line over the next page's "01", was read as part 4, its scheme part 1's; its grid's
   "5       21-25     •" as part 5, its scheme the grid). Over a made-up scheme page, tools/gen/paper-pdfs.js's own lines (read's line
   rules) leave neither a number at a line's head. Planted: each rule taken away. because: should.true */
'use strict';
function run(read, tracked, P0) {
  const p = P0 && (P0.p || P0), out = [], s = read('tools/gen/paper-pdfs.js');
  const rule = k => { const i = s.indexOf(k); return i < 0 ? '' : s.slice(i, s.indexOf('\n', i)).trim(); };
  const R = { page: rule(".replace(/^[ \\t]*\\d{1,3}[ \\t]*\\n(?=\\f)/gm"), grid: rule(".replace(/^([ \\t]*)\\d(?=[ \\t]{2,}\\d{1,2}") };
  if (!R.page || !R.grid) return ['tools/gen/paper-pdfs.js no longer drops a scheme page\'s number or a level grid\'s level (read\'s line rules)'];
  const T = '    0        0           \u2022   Nothing worthy of credit.\n4\n\f        MARK SCHEME\n0   1     Explain and analyse three functions.\n    5       21-25     \u2022   Detailed and accurate knowledge\n';
  let t; try { t = new Function('t', 'return t' + (p === 'page' ? '' : R.page) + (p === 'grid' ? '' : R.grid) + ';')(T); } catch (e) { return ['the line rules do not run: ' + e.message]; }
  if (/^4$/m.test(t)) out.push('a page\'s number alone over the page break is kept, read as a part');
  if (/^\s*5\s+21-25/m.test(t)) out.push('a level grid\'s level "5   21-25" is kept, read as part 5');
  if (!/^0   1     Explain/m.test(t) || !/21-25/.test(t)) out.push('the rules took more than the page number and the level: ' + JSON.stringify(t));
  return out;
}
module.exports = { run, fail: 'a scheme\'s page number or level grid is read as a part', pass: 'a scheme\'s page numbers and level grids are never parts',
  breaks: [{ what: 'the page number kept', p: 'page' }, { what: 'the grid level kept', p: 'grid' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read), caught = module.exports.breaks.every(b => run(read, null, b).length); o.forEach(x => console.error('ms-page-number: ' + x)); console.log('ms-page-number: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
