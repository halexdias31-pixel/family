/* @family. — tools/checks/money-open.js A TASK'S MONEY IS SEEN BY EVERYBODY ON IT (owner, 22 Dec, owner.json "People, sharing and privacy":
   price, tutor pay, profit, venue cost and card fees; replaces the 13 Dec maker-only rule): schema.json sees has no maker list; the front end's
   sees_ (js/access.js) and the backend's taskShape_/sharedRowPure_ (backend/items.gs) hold no maker gate; the captured backend grid
   (tools/fixtures/sees-matrix-backend.json "~task money") sends price and costs to the maker, the person shared with and the person named alike.
   Planted: the maker list back; a maker gate in sees_; the grid capturing a hidden price. because: owner */
'use strict';
function run(read, tracked, plant) {
  const get = f => { const t = read(f); return plant && plant.file === f ? plant.edit(t) : t; }, out = [];
  const S = JSON.parse(get('data/settings/schema.json'));
  if ((S.sees || {}).maker) out.push('schema.json sees.maker is back: money seen by its maker alone');
  if (/maker(Only|Hides)_/.test(get('js/access.js'))) out.push('js/access.js gates money by its maker');
  if (/maker(Only|Hides)_/.test(get('backend/items.gs'))) out.push('backend/items.gs gates money by its maker');
  const g = (JSON.parse(get('tools/fixtures/sees-matrix-backend.json'))['~task money'] || '');
  if (!/^price:/.test(g)) out.push('the backend grid holds no ~task money row');
  g.split(' ').forEach(p => { const [f, cells] = p.split(':'); (cells || '').split(',').slice(0, 3).forEach((c, i) => { if (c !== '11') out.push(f + ' is not sent to ' + ['the maker', 'the person shared with', 'the person named'][i]); }); });
  return out;
}
module.exports = { run, fail: 'a task\'s money is hidden from somebody on the task', pass: 'a task\'s money goes to everybody on it',
  breaks: [{ what: 'maker list back', file: 'data/settings/schema.json', edit: t => t.replace('"sees": {', '"sees": {"maker": {"details": ["price"]}, ') },
    { what: 'maker gate in sees_', file: 'js/access.js', edit: t => t + '\nconst makerOnly_ = () => true;' },
    { what: 'price hidden in the grid', file: 'tools/fixtures/sees-matrix-backend.json', edit: t => t.replace('price:11,11,11', 'price:11,00,00') }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
  const o = run(read); o.forEach(x => console.error('money-open: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('money-open: ' + (o.length ? 'FAIL' : caught ? module.exports.pass : 'a planted break was missed')); process.exit(o.length || !caught ? 1 : 0); }
