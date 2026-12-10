/* FOOD AND EXERCISE ARE NOTES (owner, 10 Dec: no picking engine; he asks AI to suggest a meal from the notes). Each food group (whatever
   groups the food rows use) becomes ONE ordinary repeating task of the owner's, every 8 hours from 00:00 as his Food line was, whose `notes`
   list every food in that group: its approximate price, whether it is fine on fast days and how long it keeps. Exercise the same: one task
   per exercise group, its notes every exercise. His rotating lines are replaced in place: a line naming every group (`of: "*"`) becomes one
   task per group with the very id the site gave each group's card (`<id>-<group>`, tickEach_ before), so every tick keeps; a line of one
   group keeps its own id. A group with rows but no line is a new task. The Shopping line's `buys`/`bought` become a line of its notes.
   Then every food and exercise row is deleted. migrate_ backs up every food and exercise row whole and the owner's row (his Food and
   Exercise lines in it) before anything changes. The pure function proves its own result (every row in exactly one task's notes) or
   throws with nothing changed; a re-run is "nothing to do". tools/checks/food-notes.js. because: owner+should.safe */
const FOOD_NOTES_KINDS_ = ['food', 'exercise'];
const FOOD_NOTES_EVERY_ = { food: { every: 8, unit: 'hour' }, exercise: { every: 1, unit: 'day' } };
const foodNotesNm_ = v => S(v).trim().toLowerCase();
const foodNotesSlug_ = v => S(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/* a things row as { kind, name, f } (its details). */
const foodNotesRow_ = r => { const f = jsonOr_(r.fields, {}); return { kind: S(r.kind), name: S(docketWords_(r.words) || f.name).trim(), f: f && typeof f === 'object' ? f : {} }; };
const foodNotesGroup_ = r => S(r.f.group).trim() || 'Other';
/* ONE ROW AS ONE LINE OF NOTES: a food's price, fast days and keeping; an exercise's muscles and minutes. Unknowns said as unknown. */
function foodNotesLine_(r) {
  const f = r.f, yes = v => /^(true|yes|y|1)$/i.test(S(v).trim()), no = v => /^(false|no|n|0)$/i.test(S(v).trim()), off = no(f.use) ? ' (not in use)' : '';
  if (r.kind === 'exercise') {
    const m = S(f.muscles).split(',').map(x => x.trim()).filter(Boolean), min = S(f.minutes).trim();
    return '- ' + r.name + ': ' + [m.length ? m.join(', ') : 'muscles not noted', min ? min + ' min' : ''].filter(Boolean).join('; ') + off;
  }
  const p = S(f.price != null && S(f.price) !== '' ? f.price : f.cost).trim(), k = S(f.keeps).trim(), buy = foodNotesNm_(f.buy);
  const price = p ? 'about ' + (/^[\d.]+$/.test(p) ? '£' + p : p) : 'price not noted';
  const fast = yes(f.fast) ? 'fine on fast days' : no(f.fast) ? 'not on fast days' : 'fast days not noted';
  const keeps = k ? (/^\d+$/.test(k) ? 'keeps ' + k + (k === '1' ? ' day' : ' days') : 'keeps ' + k) : buy === 'perishable' ? 'keeps a few days' : buy === 'bulk' ? 'keeps for months' : 'keeping not noted';
  return '- ' + r.name + ': ' + [price, fast, keeps].join('; ') + off;
}
/* each kind's groups in the rows' order, each with its lines. */
function foodNotesGroups_(rows) {
  const out = {};
  FOOD_NOTES_KINDS_.forEach(k => { const G = [];
    rows.filter(r => r.kind === k && r.name).forEach(r => { const g = foodNotesGroup_(r); let e = G.find(x => foodNotesNm_(x.group) === foodNotesNm_(g)); if (!e) G.push(e = { group: g, lines: [] }); e.lines.push(foodNotesLine_(r)); });
    out[k] = G; });
  return out;
}
const foodNotesText_ = (old, lines) => [S(old).trim(), lines.join('\n')].filter(Boolean).join('\n\n');
/* PURE: the owner's cell (never changed) and the food and exercise rows ({ kind, name, f }) as the new cell, or null when there is
   nothing to do. Throws (nothing changed) when two lines claim one group, or the result does not hold every row exactly once. */
function foodNotesPure_(got, rows) {
  if (!got || typeof got !== 'object' || !Array.isArray(got.lists)) return null;
  const R = (rows || []).filter(r => r && r.name && FOOD_NOTES_KINDS_.indexOf(r.kind) >= 0), has = x => x && typeof x === 'object' && (FOOD_NOTES_KINDS_.indexOf(S(x.rotate)) >= 0 || 'buys' in x || 'bought' in x || 'rotate' in x || 'of' in x);
  if (!R.length && !cellItems_(got).some(has)) return null;
  const g = JSON.parse(JSON.stringify(got)), G = foodNotesGroups_(R), taken = { food: {}, exercise: {} };
  let home = null;
  const task = (x, k, e, own) => { if (taken[k][foodNotesNm_(e.group)]) throw new Error('two ' + k + ' lines for ' + e.group + ' - nothing changed');
    taken[k][foodNotesNm_(e.group)] = true;
    const y = Object.assign({}, x); ['rotate', 'of', 'picks', 'group', 'line'].forEach(f => delete y[f]);
    if (!own) { if (x.id != null) y.id = String(x.id) + '-' + foodNotesSlug_(e.group); y.title = S(x.title || (k === 'food' ? 'Food' : 'Exercise')).split(' · ')[0] + ' · ' + e.group; }
    y.notes = foodNotesText_(x.notes, e.lines); return y; };
  g.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items = [].concat(...L.items.map(x => { if (!has(x)) return [x];
      const k = S(x.rotate);
      if (FOOD_NOTES_KINDS_.indexOf(k) >= 0) {
        if (!home) home = L;
        const of = S(x.of).trim();
        if (of === '*' || !of) return G[k].map(e => task(x, k, e, false));
        const e = G[k].find(y => foodNotesNm_(y.group) === foodNotesNm_(of)) || { group: of, lines: [] };
        return [task(x, k, e, true)];
      }
      /* the Shopping line (or any other with rotation fields): what it had bought said in its notes */
      const y = Object.assign({}, x), b = Array.isArray(x.bought) ? x.bought.map(S).filter(Boolean) : [];
      ['rotate', 'of', 'buys', 'bought', 'picks'].forEach(f => delete y[f]);
      if (b.length) y.notes = foodNotesText_(x.notes, ['Bought: ' + b.join(', ')]);
      return [y]; })); });
  /* a group with rows and no line: a new task of the owner's, every 8 hours (food) or every day (exercise) from 00:00 */
  const L0 = home || g.lists.find(L => L && Array.isArray(L.items));
  FOOD_NOTES_KINDS_.forEach(k => G[k].filter(e => !taken[k][foodNotesNm_(e.group)]).forEach(e => { if (!L0) throw new Error('the owner has no list - nothing changed');
    taken[k][foodNotesNm_(e.group)] = true;
    L0.items.push(Object.assign({ id: k + '-' + foodNotesSlug_(e.group), title: (k === 'food' ? 'Food' : 'Exercise') + ' · ' + e.group }, FOOD_NOTES_EVERY_[k], { notes: e.lines.join('\n') })); }));
  const why = foodNotesProofPure_(g, R);
  if (why) throw new Error(why + ' - nothing changed');
  return g;
}
/* PURE PROOF: '' when no item holds a rotation field and every row's line is in exactly one task's notes, else why. */
function foodNotesProofPure_(cell, rows) {
  const items = cellItems_(cell), out = [];
  items.forEach(x => { if (x && typeof x === 'object' && ['rotate', 'of', 'buys', 'bought'].some(f => f in x)) out.push((x.id || x.title) + ' still holds a rotation field'); });
  const notes = items.map(x => S(x && x.notes).split('\n'));
  (rows || []).filter(r => r && r.name).forEach(r => { const l = foodNotesLine_(r), n = notes.filter(a => a.indexOf(l) >= 0).length;
    if (n !== 1) out.push(r.kind + ' ' + r.name + ' is in ' + n + ' task notes, not 1'); });
  return out.slice(0, 5).join('; ');
}
const foodNotesRows_ = () => storeImg_(TAB.things, FOOD_NOTES_KINDS_).rows.filter(r => FOOD_NOTES_KINDS_.indexOf(S(r.kind)) >= 0);
/* the rows as the backup holds them (each a things row, whole), so the proof still sees them once they are deleted. */
function foodNotesBacked_() {
  const H = TAB_HEADS.backup, bk = tabSheet_('backup_food_notes_10dec', H), n = bk.getLastRow(), T = storeImg_(TAB.things, FOOD_NOTES_KINDS_).headers || [];
  if (n < 2) return [];
  const ti = H.indexOf('tab'), fi = H.indexOf('field'), wi = H.indexOf('was');
  return tabRows_(bk, 2, n - 1, H.length).filter(v => S(v[ti]) === TAB.things && S(v[fi]) === '*').map(v => { let c = []; try { c = JSON.parse(S(v[wi])); } catch (e) { c = []; }
    return T.reduce((o, h, i) => (o[h] = c[i], o), {}); }).filter(r => FOOD_NOTES_KINDS_.indexOf(S(r.kind)) >= 0).map(foodNotesRow_);
}
function proofFoodNotes_() {
  if (foodNotesRows_().length) return 'food or exercise rows are still in the Ledger';
  return foodNotesProofPure_(ownerCell_(), foodNotesBacked_());
}
function foodNotesJob_() { let rows = null; const R = () => (rows = rows || foodNotesRows_().map(foodNotesRow_));
  return { parts: [
    ownerTodoJob_(got => foodNotesPure_(got, R())),
    { tab: TAB.things, kinds: FOOD_NOTES_KINDS_, from: t => { R(); return t.rows.filter(r => FOOD_NOTES_KINDS_.indexOf(S(r.kind)) >= 0); }, to: () => null }],
  said: l => l.length + ' change(s): each food and exercise group one repeating task of the owner\'s whose notes list its rows, the rotating lines replaced (the same ids), the food and exercise rows deleted' }; }
