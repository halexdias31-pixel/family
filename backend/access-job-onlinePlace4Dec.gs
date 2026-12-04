/* ONE KIND OF PLACE (owner, 4 Dec): a place is one thing with an address, a link, or both; online is a place with a link and no address,
   never a name. The venues row named Online gets the Meet link of the keeper's own Online place (a lessons cell's `places`) and loses its
   "N/A" postcode (no address). A migrate_ job (access-migrate.gs).
   because: site.holds+world */
/* the Meet link of the private Online place, else ''. */
function onlinePlaceMeet_() {
  const p = allPlaces_().find(x => S(x.meet) && !S(x.address) && !S(x.postcode) && !S(x.learnerId)) || allPlaces_().find(x => S(x.meet));
  return p ? S(p.meet) : '';
}
/* the venues rows still online by name only: named Online, with no link or a non-address postcode. */
function onlinePlaceTodo_(rows) {
  return (rows || read(TAB.venues).rows).filter(r => key(r.name) === key('Online') && (!S(r.link) || S(r.postcode)));
}
function proofOnlinePlace_() { const n = onlinePlaceTodo_().length; return n ? n + ' venues row(s) online by name, without their link' : ''; }
const onlinePlaceJob_ = () => ({ tab: TAB.venues, from: t => onlinePlaceTodo_(t.rows), said: l => l.length + ' Online row(s) given their link, no address',
  to: r => { const meet = onlinePlaceMeet_();
    if (!meet) throw new Error('no private place holds a Meet link - nothing changed'); // because: persons
    const o = {}; if (!S(r.link)) o.link = meet; if (S(r.postcode)) o.postcode = ''; return o; } });
