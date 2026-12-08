/* @family. — tools/checks/worksheets-layout.js A WORKSHEET SOURCE IS A LAYOUT (data/settings/sources.json, kind worksheet) READ BY ONE TOOL (tools/worksheets.js):
   on a made-up index in its layout's shape, each row's title, sheet and solutions are read and its grade from the blocks (highest first, a block
   ending where A-to-Z starts again); the reader mints W-<id>-<topic> with Q-<id>-<topic>-<n> under the layout's card. because: word:derive */
'use strict';
const path = require('path');
const W = require(path.join(__dirname, '../worksheets.js')), P = require(path.join(__dirname, '../gen/paper-pdfs.js'));
const row = (t, a, b) => '<tr class="x wixui-table__row"><td>' + t + '</td><td>v</td><td><a href="' + a + '.pdf">q</a></td><td><a href="' + b + '.pdf">s</a></td></tr>';
const HTML = [row('Bearings', 'a', 'b'), row('Vectors', 'c', 'd'), row('Angle Facts', 'e', 'f'), row('Ratio', 'g', 'h')].join('');
function run(read, tracked, plant) {
  const bad = [], S = { sources: require(path.join(__dirname, '../lib/sources.js')).load(read).worksheets() }, L = Object.assign({}, S.sources[0], plant && plant.layout || {});
  const r = (plant && plant.rows || W.rows)(L, HTML);
  if (r.map(x => x.title + ':' + x.grade).join(',') !== 'Bearings:' + L.grade.top + ',Vectors:' + L.grade.top + ',Angle Facts:' + (L.grade.top - 1) + ',Ratio:' + (L.grade.top - 1)) bad.push('the index rows or their grades are not read by the layout: ' + JSON.stringify(r));
  if (!r[0] || !/a\.pdf$/.test(r[0].sheet) || !/b\.pdf$/.test(r[0].solutions)) bad.push('a row\'s sheet and solutions are not read');
  const sheet = { name: 'Angle Facts', grade: 2, card: L.card }, M = P.mintFrom([], { qualifications: [] }, {});
  const c = M.mint('W-' + L.id + '-angle-facts', [{ place: '1', id: 'Q-' + L.id + '-angle-facts-1', marks: 2, words: 'Find x', answer: '' }], '', true, sheet);
  if (c.why || !c.rows || c.rows[0].company !== L.card.company || c.rows[0].band_value !== '2' || c.rows[1].row_id !== 'Q-' + L.id + '-angle-facts-1') bad.push('a worksheet is not made under W-/Q- ids with its layout card: ' + (c.why || JSON.stringify(c.rows && c.rows[0])));
  /* AN INDEX OF PAGES: each page read by the source's patterns (or its own), a tagged page's sheets named apart, a PDF given twice taken once */
  const pg = (plant && plant.pages || W.pages)(Object.assign({}, L, { index: ['u1', { url: 'u2', tag: 'T' }] })), once = plant && plant.once || W.once;
  const all = once(W.rows(pg[0], HTML).concat(W.rows(pg[1], row('Bearings', 'a', 'b') + row('Vectors', 'x', 'y') + row('Loci', 'i', 'j'))));
  if (pg.length !== 2 || pg[1].url !== 'u2' || pg[1].row !== L.row) bad.push('an index of pages is not read page by page with the source\'s patterns');
  if (all.map(x => x.title).join(',') !== 'Bearings,Vectors,Angle Facts,Ratio,Vectors (T),Loci (T)') bad.push('a tagged page\'s sheets are not named apart, or a PDF already given is taken twice: ' + all.map(x => x.title).join(','));
  if (!all.find(x => x.title === 'Loci (T)') || all.find(x => x.title === 'Loci (T)').grade !== L.grade.top - 1) bad.push('a tagged page\'s grades are not read from its own titles');
  [].concat(S.sources[0].index).forEach(p => { if (!(typeof p === 'string' ? p : p.url)) bad.push('an index page with no url'); });
  return bad;
}
module.exports = { run, fail: 'a worksheet source must be read by its layout alone', pass: 'worksheets read by their layout; made under W-/Q- ids with the layout card',
  breaks: [{ what: 'grades not read from the blocks', rows: (L, h) => W.rows(Object.assign({}, L, { grade: null }), h) },
    { what: 'a PDF given twice taken twice', once: R => R },
    { what: 'a page\'s tag dropped', pages: L => W.pages(L).map(p => Object.assign(p, { tag: '' })) },
    { what: 'only the first page read', pages: L => W.pages(L).slice(0, 1) }] };
