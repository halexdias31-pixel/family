


/* THE OWNER'S DOCKET JOBS OF 21-25 NOV WERE HERE (the tidies, hot breakfast, food slots, the same slots at every meal, the two lists): each one
   reshaped the lists the one list below replaces, so they went with it (owner, 25 Nov night); their ids stay spent (MIGRATIONS). */
/* THE DOCKET IS ONE LIST, NAMES ONLY (owner, 25 Nov night: "simplest, most stable"): "Every 8 hours" and "@ Desk" (and any other list, after them, in
   order) become the one list "Docket". Each item keeps only its title, its repeat ('8h'; a 'daily' one becomes '8h'), its date (a one-off's), its done
   state and `runs` (owner, 25 Nov night: the one hidden number), and a slot item its slot's option names as `options` (the plan, owner 27 Nov: "<title> ·
   <option>"); its note, minutes, place, effort, slot, covers and the rest go, and so do the cell's `slots` (their notes with them): all of it stays in the backup row. "10-minute
   tidy" is renamed "Tidy room"; the food, reading and Exercise slot items are plain items. Only a cell the two-list job left ("Every 8 hours" among its
   lists) is changed; the backup tab first, read back; the size cap; the cell read back; a re-run finds nothing to do. tools/docket-onelist.js checks it. */
const DK_ONE_LIST = 'Docket', DK_ONE_BACKUP = 'backup_docket_onelist_25nov', DK_ONE_FIRST = ['every 8 hours', '@ desk'];
const DK_ONE_RENAME = [[/^10[- ]?minute tidy$/i, 'Tidy room']];
/* ONE ITEM, NAMES ONLY: title, repeat, date, done, doneOn and the one hidden number `runs` (minutes it runs by itself; the Now order), each only when it says something. Pure. */
function docketOneItem_(it, slots) {
  const title = DK_ONE_RENAME.reduce((t, r) => (r[0].test(t) ? r[1] : t), S(it && it.title)), o = { title: title };
  /* A re-run (the cell's `slots` gone) keeps the options the first run gave. */
  const opts = (slots && it.slot && slots[S(it.slot).toLowerCase()]) || (Array.isArray(it.options) ? it.options.map(o => S(o)).filter(Boolean) : []);
  if (opts.length) o.options = opts;
  if (it.repeat === '8h' || it.repeat === 'daily') { o.repeat = '8h'; if (/^\d{4}-\d{2}-\d{2}\/[123]$/.test(S(it.doneOn))) o.doneOn = S(it.doneOn); if (+it.runs > 0) o.runs = Math.round(+it.runs); return o; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(S(it.date))) o.date = S(it.date);
  if (+it.runs > 0) o.runs = Math.round(+it.runs);
  if (it.done === true) { o.done = true; if (/^\d{4}-\d{2}-\d{2}$/.test(S(it.doneOn))) o.doneOn = S(it.doneOn); }
  return o;
}
function docketOneList25NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) throw new Error('the owner has no docket lists');
  const lists = got.lists.filter(Boolean), key = L => S(L.name).trim().toLowerCase();
  /* ALREADY THE ONE LIST: left whole, so a late re-run never strips what came after it (the plan's numbers, docket-plan-27nov). */
  if (lists.length === 1 && S(lists[0].name) === DK_ONE_LIST) return 'nothing to do';
  if (!lists.some(L => key(L) === DK_ONE_FIRST[0]))
    throw new Error('the docket is not the two lists (Every 8 hours, @ Desk) - nothing changed');
  /* because: once (two docket lists folded into one, in their old order) */
  const rank = L => { const k = DK_ONE_FIRST.indexOf(key(L)); return k < 0 ? DK_ONE_FIRST.length : k; };
  const order = lists.map((L, n) => [L, n]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  /* EACH SLOT'S OPTION NAMES, by the slot's name (any case); no notes. */
  const slots = {};
  (Array.isArray(got.slots) ? got.slots : []).forEach(x => { if (x && S(x.name)) slots[S(x.name).toLowerCase()] = (Array.isArray(x.options) ? x.options : [])
    .map(o => S(o && typeof o === 'object' ? o.name : o).slice(0, 100)).filter(Boolean).slice(0, 50); });
  const items = [].concat(...order.map(L => (Array.isArray(L.items) ? L.items : []).filter(it => it && S(it.title)).map(it => docketOneItem_(it, slots))));
  const cell = todoTidy_(JSON.stringify({ v: got.v || 1, lists: [{ name: DK_ONE_LIST, items: items }] }));
  if (cell === was) return 'nothing to do';
  const said = 'one list "' + DK_ONE_LIST + '" of ' + JSON.parse(cell).lists[0].items.length + ' item(s), from ' + order.map(L => S(L.name)).join(' + ');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_ONE_BACKUP) || ss.insertSheet(DK_ONE_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_ONE_BACKUP + ')';
}
