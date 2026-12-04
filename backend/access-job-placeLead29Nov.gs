/* NO TYPED LEAD (owner, 29 Nov: a place's minutes to get there are worked out, booking.gs placeLeadsPure_): `lead` removed from every lessons
   cell's places and every todo cell's Docket items; nothing else touched. Backup tab first (each old cell), read back; none to change is
   "nothing to do", so a re-run is a no-op. tools/place-lead.js. */
/* a migrate_ job: each lessons cell's places and todo cell's items without `lead`. because: should.oneway */
const placeLeadJob_ = () => ({ tab: TAB.people, from: t => t.rows, said: l => l.length + ' person(s) without a typed lead',
  to: r => { const parse = v => { try { return JSON.parse(S(v)); } catch (e) { return null; } }, set = {};
    const c = parse(r.lessons);
    if (c && Array.isArray(c.places) && c.places.some(p => p && 'lead' in p)) { c.places.forEach(p => { if (p) delete p.lead; }); set.lessons = JSON.stringify(c); }
    const d = parse(r.todo), items = d && Array.isArray(d.lists) ? [].concat(...d.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
    if (items.some(it => it && 'lead' in it)) { items.forEach(it => { if (it) delete it.lead; }); set.todo = JSON.stringify(d); }
    return set; } });
