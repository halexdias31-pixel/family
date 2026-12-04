/* ONE THING SHAPE (owner, 4 Dec; fact `site`: each thing the site holds has the same parts, its words, the goal it is for, its set, and a
   time if it has one): each kind's four parts are read from its own declarations (tools/lib/thing.js, as ITEM_STORE_KINDS `thing`), and a new
   row is refused without its words (items.gs itemWrite_). Old rows stay as they are, readable; this job proves each one has its words and
   names any that does not by its kind and id, writing nothing (the words are a fact the person alone can give). because: site.holds */
function thingShapeTodo_() {
  const K = ITEM_STORE_KINDS.kinds, out = [];
  Object.keys(K).forEach(k => {
    const s = K[k], w = s && s.thing && s.thing.words, sh = s && s.sheet;
    if (!w || !sh || !sh.tab || sh.blob || sh.via || sh.to === 'events') return;
    let t; try { t = read(sh.tab); } catch (e) { return; }
    if (!t || !t.sheet || t.headers.indexOf(w) === -1) return;
    t.rows.forEach(r => { if (!S(r[w])) out.push(k + ':' + (S(r[[].concat(sh.id)[0]]) || 'row ' + r._row)); });
  });
  return out;
}
