/* ONE RULE PER ROTATING LIST (owner, 30 Nov: "repeating things come from one rule, not copies"): the Docket's lines that each rotate one
   group of a list (Protein, Carbs, …; Push, Pull, …) become one line per list, `of: "*"` (js/shared.js dkRotAll_), at the first one's place:
   titled by its list's key, its minutes the sum, its `before` the union, its group, place and repeat the first's, its `picks` all of theirs, its
   tick kept when every one shared it. The old `slot` field (a Fats line filed under Fruit) goes from every item. Backup tab first, read back;
   the size cap; the cell read back; none left is "nothing to do". Pure part: docketOneRulePure_. */
const DK_RULE_BACKUP = 'backup_docket_one_rule_30nov';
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
function docketOneRule30NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return 'nothing to do';
  let n = 0;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; const p = docketOneRulePure_(L.items); L.items = p.items; n += p.changed; });
  if (!n) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got)), said = n + ' Docket line(s) made one rule per rotating list, the old slot field gone';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_RULE_BACKUP) || ss.insertSheet(DK_RULE_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over ' + DOCKET_CELL_MAX + ' characters - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_RULE_BACKUP + ')';
}
function proofDocketOneRule_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r));
  let got = null; try { got = JSON.parse(S(me && me.todo)); } catch (e) { got = null; }
  const items = [].concat(...((got && got.lists) || []).map(L => (L && L.items) || []));
  const n = items.filter(it => it && ('slot' in it || (S(it.rotate) && S(it.of).trim() !== '*'))).length;
  return n ? n + ' Docket line(s) still a copy per group or with a slot' : '';
}
