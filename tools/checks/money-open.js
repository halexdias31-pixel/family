/* @family. — tools/checks/money-open.js A TASK'S MONEY IS SEEN BY EVERYBODY ON IT (owner, 22 Dec, owner.json "People, sharing and privacy":
   price, tutor pay, profit, venue cost and card fees; replaces the 13 Dec maker-only rule): schema.json sees has no maker list; the front end's
   sees_ (js/access.js) and the backend's taskShape_/sharedRowPure_ (backend/items.gs) hold no maker gate; the captured backend grid
   (tools/fixtures/sees-matrix-backend.json "~task money") sends price and costs to the maker, the person shared with and the person named alike.
   Planted: the maker list back; a maker gate in sees_; the grid capturing a hidden price. because: owner */
'use strict';
const ST = require('../lib/schema-text.js');
function run(read, tracked, plant) {
  const get = f => { const t = read(f); return plant && plant.file === f ? plant.edit(t) : t; }, out = [];
  const S = JSON.parse(get('data/settings/schema.json'));
  if ((S.sees || {}).maker) out.push('schema.json sees.maker is back: money seen by its maker alone');
  ['js/access.js', 'backend/items.gs'].forEach(f => { if (/maker(Only|Hides)_/.test(get(f))) out.push(f + ' gates money by its maker'); });
  /* THE SITE'S OWN SIDE: a party is found by every id a viewer carries (myIds_, personId included), so a person on the task is sent its price. */
  if (!/ids = myIds_\(u\);/.test(get('js/access.js'))) out.push('js/access.js detailServes_ does not find a party by every id the viewer carries');
  { const m = /"priced"[^\n]*"tutor":\[true,"([^"]*)"\]/.exec(get('tools/fixtures/sees-matrix.json')); if (!m || /price|costs/.test(m[1])) out.push('the site hides the priced task\'s money from the tutor it is shared with: ' + (m ? m[1] : 'no row')); }
  const g = (JSON.parse(get('tools/fixtures/sees-matrix-backend.json'))['~task money'] || '');
  if (!/^price:/.test(g)) out.push('the backend grid holds no ~task money row');
  g.split(' ').forEach(p => { const [f, cells] = p.split(':'); (cells || '').split(',').slice(0, 3).forEach((c, i) => { if (c !== '11') out.push(f + ' is not sent to ' + ['the maker', 'the person shared with', 'the person named'][i]); }); });
  return out;
}
module.exports = { run, fail: 'a task\'s money is hidden from somebody on the task', pass: 'a task\'s money goes to everybody on it',
  breaks: [{ what: 'maker list back', file: 'data/settings/schema.json', edit: t => ST.edit(t, j => ST.first(j.sees, 'maker', { details: ['price'] })) },
    { what: 'maker gate in sees_', file: 'js/access.js', edit: t => t + '\nconst makerOnly_ = () => true;' },
    { what: 'party by id alone', file: 'js/access.js', edit: t => t.replace('ids = myIds_(u);', 'ids = [(u || {}).id];') },
    { what: 'site grid hides price from the tutor', file: 'tools/fixtures/sees-matrix.json', edit: t => t.replace(/("priced"[^\n]*"tutor":\[true,")/, '$1price') },
    { what: 'price hidden in the grid', file: 'tools/fixtures/sees-matrix-backend.json', edit: t => t.replace('price:11,11,11', 'price:11,00,00') }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
  const o = run(read); o.forEach(x => console.error('money-open: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('money-open: ' + (o.length ? 'FAIL' : caught ? module.exports.pass : 'a planted break was missed')); process.exit(o.length || !caught ? 1 : 0); }
