/* EVERY DOCKET ITEM ITS OWN ID (refactor 3g, 7 Dec; the collision tools/checks/docket-props.js found: an item with no id is keyed by its title,
   so two tasks, or two steps, of one title shared one tick). Each person's item with no `id` is given one: the slug of its first line
   (tickSlug_), made unique in their Docket ("-2", "-3"); a reading's plan cards and a rotating line's picks keep the keys they had where the
   slug is what keyed them. Each tick (a submissions row, habit:docket:<old>@…) of a card whose key changes is moved to the new key, so no
   place is lost; where two cards shared a key, its ticks go to the first. Steps already take their parent's id (js/shared-time.js tickFlat_).
   Backup first; a re-run is "nothing to do". Saves then give a new item its id (taskTidy_, once this job is proven). Proven on a book() by
   tools/checks/docket-ids.js. because: should.once+should.safe */
const DOCKET_IDS_JOB = 'docket-ids-7dec';
const docketItemsAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).filter(x => x && typeof x === 'object');
/* pure: the cell with an id on every item, and the card keys that change ([old, new]); null when every item has one. */
/* THE SITE'S CARDS (js/view.js reads each line as its picks and plan cards, kinds.json docket.list.each): the backend has no KINDS_, so the
   expansion is lent here for the one read. */
function docketIdsCards_(items) {
  const had = typeof globalThis.KINDS_ !== 'undefined';
  if (!had) globalThis.KINDS_ = () => ({ docket: { list: { each: ((LIST_KINDS.docket || {}).each) || [] } } });
  try { return taskRead_(items); } finally { if (!had) delete globalThis.KINDS_; }
}
function docketIdsPure_(got) {
  const items = docketItemsAll_(got), need = items.filter(x => x.id == null || S(x.id) === '');
  if (!need.length) return null;
  const before = docketIdsCards_(items).map(x => (x && (x.id != null && S(x.id) !== '' ? S(x.id) : S(x.title))) || '');
  const used = {}; items.forEach(x => { if (x.id != null && S(x.id) !== '') used[S(x.id)] = 1; });
  need.forEach(x => { const b = tickSlug_(S(x.title).split('\n')[0]) || 'item'; let id = b, k = 2; while (used[id]) id = b + '-' + k++; used[id] = 1; x.id = id; });
  const after = docketIdsCards_(items).map(x => S(x && x.id));
  const moves = [], seen = {};
  before.forEach((o, i) => { const n = after[i]; if (o && n && o !== n && !seen[o]) { seen[o] = 1; moves.push([o, n]); } });
  return { got: got, moves: moves };
}
function docketIdsTickKey_(k) { return 'habit:docket:' + k + '@'; }
function docketIdsJob_() {
  docketPoolsSet_();
  const people = read(TAB.people).rows.filter(r => S(r.person_id) && S(r.todo) !== ''), plan = {};
  people.forEach(r => { let g = null; try { g = JSON.parse(S(r.todo)); } catch (e) { g = null; } tickCycleSet_(g); const p = g && typeof g === 'object' ? docketIdsPure_(g) : null; if (p) plan[S(r.person_id)] = p; });
  return { parts: [
    { tab: TAB.people, from: t => t.rows.filter(r => plan[S(r.person_id)]), to: r => ({ todo: JSON.stringify(plan[S(r.person_id)].got) }) },
    /* each tick row known by its own press id, as owner-reading-id-7dec did. */
    { tab: TAB.submissions, read: () => { const t = read(TAB.submissions); (t.rows || []).forEach(r => { if (S(r.event_id)) Object.defineProperty(r, 'id', { value: S(r.event_id), enumerable: false, configurable: true }); }); return t; },
      from: t => t.rows.filter(r => { const p = plan[S(r.person_id)]; return p && p.moves.some(([o]) => S(r.key).indexOf(docketIdsTickKey_(o)) === 0); }),
      to: r => { const [o, n] = plan[S(r.person_id)].moves.find(([o]) => S(r.key).indexOf(docketIdsTickKey_(o)) === 0); return { key: docketIdsTickKey_(n) + S(r.key).slice(docketIdsTickKey_(o).length) }; } }],
    said: l => l.length + ' change(s): every Docket item given its own id, its ticks moved to the new key' };
}
function proofDocketIds_() {
  const n = read(TAB.people).rows.filter(r => { let g = null; try { g = JSON.parse(S(r.todo)); } catch (e) { g = null; } return docketItemsAll_(g).some(x => x.id == null || S(x.id) === ''); }).length;
  return n ? n + ' person(s) still hold a Docket item with no id' : '';
}
let DOCKET_IDS_ON_ = null;
function docketIdsOn_() { if (DOCKET_IDS_ON_ === null) { try { DOCKET_IDS_ON_ = !!PropertiesService.getScriptProperties().getProperty('PROVEN_' + DOCKET_IDS_JOB); } catch (e) { DOCKET_IDS_ON_ = false; } } return DOCKET_IDS_ON_; }
