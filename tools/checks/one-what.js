/* @family. — tools/checks/one-what.js ONE DETAIL PER MEANING, NOTHING HAND-PINNED (owner, 11 Dec; owner.json Finder: everything derived from
   data, general to specific, one detail per step, no hand-pinned order, no hand-added choices), read from source:
   - WHAT IS THIS: one detail, `category` (js/view.js categorySay_: the task's lower-case category, else its title's prefix, else its activity);
     no facet named activity, region or taskKind beside it, and no activity's own `category` facet.
   - WHERE: one detail, `place` (a person or venue card); no region, siteArea or location stored or shown beside it.
   - ORDER: js/view.js nextFacetsNow_ pins no field first (no type/kindEnd/activity list, no "half the rows" threshold); the one rule `gen` orders.
   - DELETED is the value of the derived detail `state` (js/shell.js stateOf_), drawn by the one filter pill; never a hand-made choice.
   - ADD: nothing is added on the site (owner, 13 Dec): no make pill.
   Planted: each put back. because: should.once+site.form */
'use strict';
function facets(o, out) { if (Array.isArray(o)) o.forEach(v => facets(v, out)); else if (o && typeof o === 'object') { if (typeof o.field === 'string' && ('read' in o || 'active' in o)) out.push(o); Object.values(o).forEach(v => facets(v, out)); } return out; }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let kinds = read('data/settings/kinds.json'), view = read('js/view.js'), shell = read('js/shell.js');
  if (p === 'pin') view = view.replace('const best = ok.sort(', "const pin = /^(type|kindEnd|activity)$/; const best = ok.sort(");
  if (p === 'deleted') shell = shell.replace('.map(v => filterPill_(all, F, v))', ".map(v => pill_('choice', { do: 'filter', data: { f: 'deleted', v }, text: { w: 'deleted' } }))");
  if (p === 'add') view += "\nconst makePill_ = k => pill_('choice', { do: 'make', data: { k } });";
  let K; try { K = JSON.parse(kinds); } catch (e) { return ['kinds.json does not parse: ' + e.message]; }
  /* every step as built (kinds.json and the schema fields' own steps and parts, tools/lib/site-data.js); the break: an activity step beside category */
  const fs = facets(require('../lib/site-data.js').facets().concat(p === 'activity' ? [{ field: 'activity', read: { by: 'row', col: 'activity' } }] : p === 'region' ? [{ field: 'region', read: { by: 'row', col: 'region' } }] : []), []).map(f => f.field);
  ['activity', 'region', 'taskKind', 'siteArea', 'location'].forEach(f => { if (fs.indexOf(f) !== -1) out.push('kinds.json still has a `' + f + '` detail beside the one ' + (/activity|taskKind/.test(f) ? 'category' : 'place')); });
  if (fs.filter(f => f === 'category').length !== 1) out.push('kinds.json: "what is this" is not one `category` detail (found ' + fs.filter(f => f === 'category').length + ')');
  if (fs.filter(f => f === 'place').length !== 1) out.push('kinds.json: "where" is not one `place` detail');
  if (!/function categorySay_\(x\)/.test(view)) out.push('js/view.js has no categorySay_');
  if (/\(type\|kindEnd\|activity\)|items\.length \? 1 : 0|carry\.get/.test(view)) out.push('js/view.js nextFacetsNow_ pins a field first or keeps the half-the-rows threshold');
  if (!/\|\| gen\(a\[0\], b\[0\]\) \|\|/.test(view)) out.push('js/view.js nextFacetsNow_ is not ordered by the one generality rule `gen`');
  if (/f: DELETED_F_|text: \{ w: 'deleted' \}/.test(shell) || !/function stateOf_\(x\)/.test(shell) || !/\.map\(v => filterPill_\(all, F, v\)\)/.test(shell)) out.push('js/shell.js: Deleted is a hand-made choice, not the derived `state` detail');
  if (fs.indexOf('state') === -1) out.push('kinds.json declares no `state` detail');
  if (/do: 'make'|makePill_|newPart_|STUFF\.make/.test(shell + view)) out.push('the site still adds things (a make pill or STUFF.make): nothing is added on the site (owner, 13 Dec)');
  return out;
}
module.exports = { run, fail: 'two details answer one question, or a step or choice is hand-pinned', pass: 'one category, one place, the generality rule orders, Deleted is a state, one add control',
  breaks: [{ what: 'an activity detail', p: 'activity' }, { what: 'a region detail', p: 'region' }, { what: 'a pinned kind list', p: 'pin' }, { what: 'Deleted hand-made', p: 'deleted' }, { what: 'an add pill per kind', p: 'add' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('one-what: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('one-what: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
