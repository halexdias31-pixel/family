/* WATER, THE SEVENTH FOOD GROUP (owner, 5 Dec): a food row "Water" in group Water (any style) added to things, and his separate "Glass of
   water" task dropped from his todo cell, since the Food line now names a water each cycle. One migrate_ job, backup first: the owner's row
   is backed up whole before the food row is made from it (make) and before his cell changes. Exactly one "Glass of water" task, or the job
   stops with nothing changed; a re-run with both in place is "nothing to do". Proven on a book() by tools/checks/food-rotation.js. because: keeper */
const FOOD_WATER_ = { id: 'FOOD-water', kind: 'food', words: 'Water', goal: '', set: '', time: '', fields: JSON.stringify({ name: 'Water', group: 'Water', styles: 'any', place: 'home' }) };
const foodWaterHas_ = () => storeImg_(TAB.things, ['food']).rows.some(r => S(r.kind) === 'food' && S(r.id) === FOOD_WATER_.id);
const glassItems_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])))
  .filter(a => a.x && /^\s*glass of water\s*$/i.test(String(a.x.title || '')));
/* pure: the cell without the one "Glass of water" task, or null when it is gone. */
function foodWaterPure_(got) {
  const g = glassItems_(got);
  if (!g.length) return null;
  if (g.length !== 1) throw new Error(g.length + ' "Glass of water" tasks in the owner\'s todo, not 1 - nothing changed');
  g[0].L.items.splice(g[0].L.items.indexOf(g[0].x), 1); return got;
}
function proofFoodWater_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return foodWaterHas_() && !glassItems_(g).length ? '' : 'water is not yet a food group, or "Glass of water" is still a task'; }
const foodWaterJob_ = () => ({ parts: [
  { tab: TAB.people, from: t => (foodWaterHas_() ? [] : t.rows.filter(r => isOwner_(r))), make: () => { clearCache(); storeItemWrite_(storeImg_(TAB.things, ['food']), FOOD_WATER_); return ''; } },
  ownerTodoJob_(got => foodWaterPure_(got))],
  said: l => l.length + ' change(s): Water added as a food group, the "Glass of water" task dropped' });
