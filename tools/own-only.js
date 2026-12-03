/* NOTHING SET BY HAND FOR A PERSON (because: site.form+should.still+persons): (1) no hand layout editing: no post (data/settings/kinds-posts) saves a
   layout, order, position, theme or screen, and no front end drags things into place; the layout is derived from form. (2) Meals appear
   only as tasks a person adds: the Docket cell (kinds-cells/todo.json) has no default, the food kind is never found or shown by itself
   (no `find`), and the Docket kind seeds no items. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
function faults(posts, js, todo, food, docket) {
  const out = [];
  Object.keys(posts).forEach(k => { if (/layout|order|position|arrange|theme|screen|widget/i.test(k)) out.push('post ' + k + ' edits the layout by hand'); });
  Object.entries(js).forEach(([f, s]) => { if (/draggable\s*=\s*["']?true|dragstart|contenteditable/i.test(s)) out.push(f + ' lets a person move or edit the layout by hand'); });
  if (((todo || {}).fields || []).some(x => 'def' in x)) out.push('the Docket cell has a default: tasks set for a person');
  if ((food || {}).find) out.push('the food kind is shown by itself, not only as a person\'s own task');
  if (/"(seed|starter|defaults?)"\s*:/.test(docket || '')) out.push('the Docket kind seeds items for a person');
  return out;
}
function prove() {
  const ok = [{ 'todo:save': 1 }, { 'js/a.js': 'x' }, { fields: [{ f: 'todo' }] }, {}, '{}'];
  if (faults(...ok).length) throw new Error('own-only --prove: a good setup was flagged');
  const bad = (i, v, what) => { const a = ok.slice(); a[i] = v; if (!faults(...a).length) throw new Error('own-only --prove: ' + what + ' was not caught'); };
  bad(0, { 'layout:save': 1 }, 'a layout post'); bad(1, { 'js/a.js': 'el.draggable = true' }, 'dragging');
  bad(2, { fields: [{ f: 'todo', def: '[breakfast]' }] }, 'a preset meal'); bad(3, { find: {} }, 'food shown by itself'); bad(4, '{"seed": []}', 'seeded tasks');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), posts = {}, js = {};
  fs.readdirSync(path.join(ROOT, 'data/settings/kinds-posts')).forEach(f => Object.assign(posts, JSON.parse(rd('data/settings/kinds-posts/' + f))));
  fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).forEach(f => { js['js/' + f] = rd('js/' + f); });
  const f = faults(posts, js, JSON.parse(rd('data/settings/kinds-cells/todo.json')), JSON.parse(rd('data/settings/kinds/food.json')), rd('data/settings/kinds/docket.json'));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('own-only: no hand layout; meals only as a person\'s own tasks');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
