/* @family. — tools/checks/paper-series.js A PAPER'S SERIES IS WHAT IT PRINTS (owner, 29 Dec: "month stays; add the season so papers group by
   it"; 197 papers sat in May carry the June series in their title, AQA 8462 June 2024 1H). tools/gen/paper-pdfs.js seriesOf reads the series from
   the title ("Paper 1H — June 2024"), else AQA's footer code ("IB/M/Jun24"), never from the sitting date; the document card keeps `month` and
   adds `series`, joined onto its questions (settings.json oneSchema). Made-up titles and covers. Planted: the series taken from the month;
   the sitting date read as the series; the card without it. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..');
const load = (rel, src) => { const file = path.join(ROOT, rel), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports; };
function faults(read, plant) {
  const out = []; let src = read('tools/gen/paper-pdfs.js');
  if (plant === 'month') src = src.replace("series: seriesOf([entry && entry.name, coverText], year, month)", "series: month ? MONTH[month - 1] + ' ' + year : ''");
  if (plant === 'date') src = src.replace("'(?<!\\\\d\\\\s{0,3})\\\\b('", "'\\\\b('");
  if (plant === 'card') src = src.replace("series: seriesOf([entry && entry.name, coverText], year, month), ", '');
  if (!/series: seriesOf\(\[entry && entry\.name, coverText\], year, month\)/.test(src)) out.push('the document card is not given its series from what the paper prints');
  let P; try { P = load('tools/gen/paper-pdfs.js', src); } catch (e) { return ['the reader would not load: ' + e.message]; }
  const cases = [[['Paper 1H — June 2024', 'Thursday 16 May 2024  Morning'], '2024', 5, 'June 2024'],
    [[null, 'Thursday 16 May 2024\n   IB/M/Jun24/G4007/E10   8300/1H'], '2024', 5, 'June 2024'],
    [[null, 'Friday 19 May 2023 – Morning'], '2023', 5, 'May 2023'], [['Paper 2 — November 2021'], '2021', 11, 'November 2021']];
  cases.forEach(([t, y, m, want]) => { const got = P.seriesOf(t, y, m); if (got !== want) out.push('series of ' + JSON.stringify(t) + ' read ' + JSON.stringify(got) + ', not ' + want); });
  if (plant === 'month' && !out.length) out.push('the series taken from the month');
  if (!/"month","series"/.test(read('data/settings/settings.json').replace(/\s/g, ''))) out.push('the series is not joined onto a paper\'s questions');
  return out;
}
module.exports = { fail: 'a paper\'s series is not what it prints', pass: 'a paper keeps its month and carries the series its title or footer prints',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the series taken from the month', p: 'month' }, { what: 'the sitting date read as the series', p: 'date' }, { what: 'the card without its series', p: 'card' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read);
  f.forEach(x => console.error('paper-series: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  missed.forEach(w => console.error('paper-series: a planted break was not caught: ' + w));
  console.log('paper-series: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass + '; ' + module.exports.breaks.length + ' planted breaks caught')); process.exit(f.length || missed.length ? 1 : 0); }
