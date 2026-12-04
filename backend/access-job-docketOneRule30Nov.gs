/* ONE RULE PER ROTATING LIST (owner, 30 Nov: "repeating things come from one rule, not copies"): the Docket's lines that each rotate one
   group of a list (Protein, Carbs, …; Push, Pull, …) become one line per list, `of: "*"` (js/shared.js tickRotAll_), at the first one's place:
   titled by its list's key, its minutes the sum, its `before` the union, its group, place and repeat the first's, its `picks` all of theirs, its
   tick kept when every one shared it. The old `slot` field (a Fats line filed under Fruit) goes from every item. Backup tab first, read back;
   the size cap; the cell read back; none left is "nothing to do". Pure part: docketOneRulePure_. */
function docketOneRulePure_(items) {
  const out = [], at = {}, cap = k => k.charAt(0).toUpperCase() + k.slice(1);
  let n = 0;
  (items || []).forEach(it => {
    if (it && 'slot' in it) { it = Object.assign({}, it); delete it.slot; n++; }
    if (!it || !S(it.rotate) || !S(it.of) || S(it.of).trim() === '*') { out.push(it); return; }
    const k = S(it.rotate);
    if (!(k in at)) { at[k] = out.length; out.push({ title: cap(k), repeat: it.repeat, of: '*', rotate: k, minutes: 0, before: [], picks: [], _done: [] });
      ['group', 'place', 'from', 'until'].forEach(f => { if (S(it[f])) out[at[k]][f] = it[f]; }); }
    const o = out[at[k]];
    o.minutes += +it.minutes || 0; n++;
    (it.before || []).forEach(b => { if (o.before.indexOf(b) < 0) o.before.push(b); });
    (it.picks || []).forEach(p => { if (o.picks.indexOf(p) < 0) o.picks.push(p); });
    o._done.push(S(it.doneOn));
  });
  out.forEach(o => { if (!o || !o._done) return; const d = o._done; delete o._done;
    if (d.length && d.every(x => x && x === d[0])) o.doneOn = d[0];
    if (!o.before.length) delete o.before; if (!o.minutes) delete o.minutes; if (!o.picks.length) delete o.picks; });
  return { items: out, changed: n };
}
const docketOneRuleJob_ = () => Object.assign(ownerTodoJob_(got => { if (!Array.isArray(got.lists)) return null; let n = 0;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; const p = docketOneRulePure_(L.items); L.items = p.items; n += p.changed; });
  return n ? got : null; }, true), { said: () => 'Docket lines made one rule per rotating list, the old slot field gone' }); /* a migrate_ job. because: persons (the keeper reads what the job did; sheet rows count from the header, 1) */
function proofDocketOneRule_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r));
  let got = null; try { got = JSON.parse(S(me && me.todo)); } catch (e) { got = null; }
  const items = [].concat(...((got && got.lists) || []).map(L => (L && L.items) || []));
  const n = items.filter(it => it && ('slot' in it || (S(it.rotate) && S(it.of).trim() !== '*'))).length;
  return n ? n + ' Docket line(s) still a copy per group or with a slot' : '';
}
