/* NO `order`, NO `keys`, NO COUNT (refactor 3f, 7 Dec): every person's Docket rows written again in their order as they stand in the tab
   (store-docket.gs docketWrite_), so a row holds no `order` and no `keys`, and a one-list header holds no `~n`: its items are all its person's
   rows, so a row past the old count (the owner's orders 110-113) is one of them, never dropped or doubled. Each person's row is backed up whole
   first (their cell as read), and each Docket reads the same after, key order aside, or the job stops. A re-run is "nothing to do". Proven on
   a book() by tools/checks/docket-order.js. because: should.once+should.safe */
const docketOrderStale_ = b => !!b && (b.rows.some(x => x.d.order !== undefined || x.d.keys !== undefined) || (!!b.head && !!b.head.d.cell && Array.isArray(b.head.d.cell.lists)
  && b.head.d.cell.lists.filter(L => L && typeof L === 'object' && L.items && typeof L.items === 'object').length === 1
  && b.head.d.cell.lists.some(L => L && L.items && !Array.isArray(L.items) && typeof L.items['~n'] === 'number')));
function docketOrderJob_() {
  return { tab: TAB.people,
    from: t => { if (!docketRowsOn_() || !tabSheet_(TAB.things)) return []; const by = docketAll_(docketImg_()); return t.rows.filter(r => S(r.person_id) && docketOrderStale_(by[S(r.person_id)])); },
    make: row => { const pid = S(row.person_id), was = S(row.todo);
      const now = withWriteLock_(() => docketWrite_(pid, was), { block: true, wait: 30000 });
      return docketSameCell_(now, was) ? '' : 'the Docket of ' + pid + ' would read differently'; },
    said: l => l.length + " person(s)' Docket rows written in order, with no order, keys or count" };
}
function proofDocketOrder_() {
  if (!docketRowsOn_() || !tabSheet_(TAB.things)) return '';
  const by = docketAll_(docketImg_()), bad = Object.keys(by).filter(pid => docketOrderStale_(by[pid]));
  return bad.length ? bad.length + " person(s)' rows still hold an order, keys or a count" : '';
}
