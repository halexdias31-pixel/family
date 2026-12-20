/* @family. — tools/checks/one-what.js ONE DETAIL PER MEANING, NOTHING HAND-PINNED (owner, 11 Dec; owner.json Finder: everything derived from
   data, general to specific, one detail per step, no hand-pinned order, no hand-added choices), read from source:
   - WHAT IS THIS: one detail, `category` (js/view.js categorySay_: from the activity alone, its group else its word; no free-typed label, owner 21 Dec);
     no facet named activity, region or taskKind beside it, and no activity's own `category` facet.
   - WHERE: one detail, `place` (a person or venue card); no region, siteArea or location stored or shown beside it.
   - ORDER: js/view.js nextStepsNow_ pins no field first (no type/kindEnd/activity list, no "half the rows" threshold); the one rule `gen` orders.
   - DELETED is never a choice (owner, 13 Dec): a deleted thing is kept by no path, no `state` step; never a hand-made choice.
   - ADD: nothing is added on the site (owner, 13 Dec): no make pill.
   Planted: each put back. because: should.once+site.form */
'use strict';
function facets(o, out) { if (Array.isArray(o)) o.forEach(v => facets(v, out)); else if (o && typeof o === 'object') { if (typeof o.detail === 'string' && ('read' in o || 'active' in o)) out.push(o); Object.values(o).forEach(v => facets(v, out)); } return out; }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let kinds = require('../lib/kinds-text.js').text(read), view = read('js/view.js'), shell = read('js/shell.js');
  if (p === 'pin') view = view.replace('const best = ok.sort(', "const pin = /^(type|kindEnd|activity)$/; const best = ok.sort(");
  if (p === 'deleted') shell += "\nconst deletedPill_ = () => pill_('choice', { do: 'filter', data: { f: 'deleted' }, text: { w: 'deleted' } });";
  if (p === 'add') view += "\nconst makePill_ = k => pill_('choice', { do: 'make', data: { k } });";
  let K; try { K = JSON.parse(kinds); } catch (e) { return ['kinds.json does not parse: ' + e.message]; }
  /* every step as built (kinds.json and the schema fields' own steps and parts, tools/lib/site-data.js); the break: an activity step beside category */
  const fs = facets(require('../lib/site-data.js').facets().concat(p === 'activity' ? [{ detail: 'activity', read: { by: 'row', col: 'activity' } }] : p === 'region' ? [{ detail: 'region', read: { by: 'row', col: 'region' } }] : []), []).map(f => f.detail);
  ['activity', 'region', 'taskKind', 'siteArea', 'location'].forEach(f => { if (fs.indexOf(f) !== -1) out.push('kinds.json still has a `' + f + '` detail beside the one ' + (/activity|taskKind/.test(f) ? 'category' : 'place')); });
  if (fs.filter(f => f === 'category').length !== 1) out.push('kinds.json: "what is this" is not one `category` detail (found ' + fs.filter(f => f === 'category').length + ')');
  if (fs.filter(f => f === 'place').length !== 1) out.push('kinds.json: "where" is not one `place` detail');
  { const fn = ['categorySay_', 'activitySay_'].map(n => (new RegExp('^function ' + n + '\\([^)]*\\) \\{[^\\n]*\\n(?:  [^\\n]*\\n)*', 'm').exec(view) || [''])[0]).join('\n'),
      C = { LIBS_: () => ({}), TASK_KINDS: { activity: { icon: {}, chess: { group: 'game' } } }, activityWord_: a => a, capFirst_: s => s ? s[0].toUpperCase() + s.slice(1) : s };
    try { require('vm').runInNewContext(fn + '; this.r = [categorySay_({ kind: "task", category: "FOOD" }).say, categorySay_({ kind: "task", activity: "icon" }).say, categorySay_({ kind: "task", activity: "chess" }).say].join();', C); } catch (e) { C.r = 'throws ' + e.message; }
    if (C.r !== ',icon,game') out.push('js/view.js categorySay_ does not say what a task is from its activity alone (a typed category ignored, else the activity\'s group, else its word): ' + C.r); }
  if (/\(type\|kindEnd\|activity\)|\w+\.length \? 1 : 0|carry\.get/.test(view)) out.push('js/view.js nextStepsNow_ pins a field first or keeps the half-the-rows threshold');
  /* the one generality rule `gen` orders: run on made-up tasks in tools/checks/general-step.js */
  if (/f: DELETED_F_|text: \{ w: 'deleted' \}/.test(shell) || fs.indexOf('state') !== -1) out.push('Deleted is offered as a choice (owner, 13 Dec: a deleted thing is never shown; tools/checks/never-deleted.js)');
  if (/do: 'make'|makePill_|newPart_|STUFF\.make/.test(shell + view)) out.push('the site still adds things (a make pill or STUFF.make): nothing is added on the site (owner, 13 Dec)');
  return out;
}
module.exports = { run, fail: 'two details answer one question, or a step or choice is hand-pinned', pass: 'one category, one place, the generality rule orders, no Deleted choice, one add control',
  breaks: [{ what: 'an activity detail', p: 'activity' }, { what: 'a region detail', p: 'region' }, { what: 'a pinned kind list', p: 'pin' }, { what: 'Deleted hand-made', p: 'deleted' }, { what: 'an add pill per kind', p: 'add' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('one-what: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('one-what: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
