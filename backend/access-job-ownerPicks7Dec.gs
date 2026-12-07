/* THE OWNER'S PICKS BECOME HIS LISTS' CONSTRAINTS (owner, 7 Dec: one list each for food and exercise). His Food and Exercise lines hold a
   typed `picks` (names) that no code reads; what shows is the pool rows (things of kind food, exercise), chosen by the one pick
   (js/shared-time.js pickRank_). This job, backup first: each food or exercise row named in PICK_FACTS_ gets the constraints it lacks
   (`cycles`, `goes`, `buy`, `muscles`, and its `group` if it has none; a value already there is kept); each pick with no row gets one, made
   from the same facts; then `picks` is dropped from his rotating lines, so there is one list. A pick the facts do not know stops the job
   with nothing changed. A re-run is "nothing to do". Proven on a book() by tools/checks/owner-picks.js. because: should.once+should.safe */
const PICK_FACTS_ = {
  food: {
    'chicken': { group: 'Protein', cycles: '2,3', goes: 'carbs,veg', buy: 'perishable' },
    'beef mince': { group: 'Protein', cycles: '2,3', goes: 'carbs,veg', buy: 'perishable' },
    'rice': { group: 'Carbs', cycles: '2,3', goes: 'protein,veg', buy: 'bulk' },
    'pasta': { group: 'Carbs', cycles: '2,3', goes: 'protein,veg', buy: 'bulk' },
    'greek yoghurt': { group: 'Dairy', cycles: '1,2,3', goes: 'fruit,fats', buy: 'perishable' },
    'milk': { group: 'Dairy', cycles: '1,2,3', goes: 'fruit,carbs', buy: 'perishable' },
    'broccoli': { group: 'Veg', cycles: '2,3', goes: 'protein,carbs', buy: 'perishable' },
    'peppers': { group: 'Veg', cycles: '2,3', goes: 'protein,carbs', buy: 'perishable' },
    'banana': { group: 'Fruit', cycles: '1,2,3', goes: 'dairy,carbs', buy: 'perishable' },
    'apple': { group: 'Fruit', cycles: '1,2,3', goes: 'dairy,fats', buy: 'perishable' },
    'olive oil': { group: 'Fats', cycles: '2,3', goes: 'veg,carbs', buy: 'bulk' },
    'mixed nuts': { group: 'Fats', cycles: '1,2,3', goes: 'dairy,fruit', buy: 'bulk' } },
  exercise: {
    'push-ups': { group: 'Push', muscles: 'chest,triceps' },
    'overhead press': { group: 'Push', muscles: 'shoulders,triceps' },
    'pull-ups': { group: 'Pull', muscles: 'back,biceps' },
    'helms row': { group: 'Pull', muscles: 'upper back,rear delts' },
    'squats': { group: 'Legs', muscles: 'quads,glutes' },
    'lunges': { group: 'Legs', muscles: 'quads,glutes,hamstrings' },
    'sit-ups': { group: 'Core', muscles: 'abs' },
    'plank': { group: 'Core', muscles: 'abs,obliques' } } };
const pickNm_ = v => S(v).trim().toLowerCase();
/* the owner's rotating lines' picks: [{ kind, name }] (each once). */
function ownerPicksOf_(got) {
  const out = [];
  [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).forEach(x => {
    if (!x || !x.rotate || !Array.isArray(x.picks)) return;
    x.picks.forEach(p => { const name = S(p && typeof p === 'object' ? p.name : p).trim(); if (name && !out.some(o => o.kind === S(x.rotate) && pickNm_(o.name) === pickNm_(name))) out.push({ kind: S(x.rotate), name }); }); });
  return out;
}
const ownerPicksCell_ = () => { const me = read(TAB.people).rows.find(r => isOwner_(r)); try { return JSON.parse(S(me && me.todo)); } catch (e) { return null; } };
const pickRowName_ = r => pickNm_(docketWords_(r.words) || jsonOr_(r.fields, {}).name);
/* pure: a row's fields with the facts it lacks filled, or null when it lacks none. */
function ownerPicksFill_(fields, facts) {
  const f = Object.assign({}, fields || {}); let n = 0;
  Object.keys(facts).forEach(k => { if (!S(f[k])) { f[k] = facts[k]; n++; } });
  return n ? f : null;
}
/* pure: the cell with `picks` dropped from its rotating lines, or null when none holds one; throws on a pick the facts do not know. */
function ownerPicksPure_(got) {
  const bad = ownerPicksOf_(got).filter(p => !(PICK_FACTS_[p.kind] || {})[pickNm_(p.name)]);
  if (bad.length) throw new Error('picks with no facts: ' + bad.map(p => p.kind + ' ' + p.name).join(', ') + ' - nothing changed');
  let n = 0;
  ((got && got.lists) || []).forEach(L => (L && Array.isArray(L.items) ? L.items : []).forEach(x => { if (x && x.rotate && 'picks' in x) { delete x.picks; n++; } }));
  return n ? got : null;
}
const pickFactsOf_ = (kind, name) => (PICK_FACTS_[kind] || {})[pickNm_(name)] || null;
function proofOwnerPicks_() {
  const g = ownerPicksCell_(), rows = storeImg_(TAB.things, ['food', 'exercise']).rows.filter(r => S(r.kind) === 'food' || S(r.kind) === 'exercise');
  if (ownerPicksOf_(g).length || [].concat(...((g && g.lists) || []).map(L => (L && L.items) || [])).some(x => x && x.rotate && 'picks' in x)) return 'a rotating line still holds `picks`';
  const lack = rows.filter(r => { const F = pickFactsOf_(S(r.kind), pickRowName_(r)); return F && ownerPicksFill_(jsonOr_(r.fields, {}), F); });
  return lack.length ? lack.length + ' row(s) still lack their constraints' : '';
}
const ownerPicksJob_ = () => {
  const picks = ownerPicksOf_(ownerPicksCell_());
  const missing = () => { const have = storeImg_(TAB.things, ['food', 'exercise']).rows.map(r => S(r.kind) + ':' + pickRowName_(r));
    return picks.filter(p => pickFactsOf_(p.kind, p.name) && have.indexOf(p.kind + ':' + pickNm_(p.name)) < 0); };
  return { parts: [
    { tab: TAB.things, kinds: ['food', 'exercise'], from: t => t.rows.filter(r => { const F = pickFactsOf_(S(r.kind), pickRowName_(r)); return F && ownerPicksFill_(jsonOr_(r.fields, {}), F); }),
      to: r => ({ fields: JSON.stringify(ownerPicksFill_(jsonOr_(r.fields, {}), pickFactsOf_(S(r.kind), pickRowName_(r)))) }) },
    { tab: TAB.people, from: t => (missing().length ? t.rows.filter(r => isOwner_(r)) : []), make: () => {
      missing().forEach(p => { const F = pickFactsOf_(p.kind, p.name), id = (p.kind === 'food' ? 'FOOD-' : 'EX-') + pickNm_(p.name).replace(/[^a-z0-9]+/g, '-');
        clearCache(); storeItemWrite_(storeImg_(TAB.things, [p.kind]), { id, kind: p.kind, words: p.name, goal: '', set: '', time: '',
          fields: JSON.stringify(Object.assign({ name: p.name }, p.kind === 'food' ? { styles: 'any', place: 'home' } : {}, F)) }); });
      return ''; } },
    ownerTodoJob_(got => ownerPicksPure_(got))],
    said: l => l.length + ' change(s): the owner\'s food and exercise rows given their constraints from his picks, `picks` dropped' };
};
