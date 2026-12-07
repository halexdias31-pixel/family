/* ONE REPEAT FORMAT FOR THE OWNER'S DOCKET (refactor 3c, 7 Dec; docs/derive.md "One repeat format"): each of his items' repeats written as
   { every, unit, on }: `every: N` alone is unit cycle; a simple FREQ=MONTHLY;BYMONTHDAY or FREQ=WEEKLY;BYDAY rule (rent, bills) is unit month or
   week with `on`, keeping its real dates; a simple HOURLY, DAILY or WEEKLY rule is unit cycle, day or week. An item is converted only when
   repeatSame_ finds it identical before and after (its repeat in parts, its occurrences over 120 days and its count at sample times, under his
   own day's cycles); any other is left exactly as it is (repeatOneLeft_ names them). Only his todo cell (backup first); a re-run is "nothing to
   do". Proven on a book() as cell and rows by tools/checks/repeat-one.js. because: should.once+should.safe */
function repeatNew_(it) {
  if (!it || typeof it !== 'object' || it.unit) return null;
  const x = Object.assign({}, it), R = S(x.rrule).toUpperCase().replace(/^RRULE:/, '');
  if (R) {
    if (x.every != null || x.repeat || x.again || x.rdate || x.exdate || x.moved) return null;
    const p = {}; R.split(';').forEach(q => { const k = q.split('='); if (k[0] && k[1]) p[k[0].trim()] = k[1].trim(); });
    if (Object.keys(p).some(k => ['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY'].indexOf(k) < 0)) return null;
    const N = Math.max(1, Math.floor(+p.INTERVAL) || 1), on = s => s.split(',').map(v => v.trim()).filter(Boolean);
    if (p.FREQ === 'MONTHLY' && p.BYMONTHDAY && !p.BYDAY) Object.assign(x, { every: N, unit: 'month', on: on(p.BYMONTHDAY) });
    else if (p.FREQ === 'WEEKLY' && p.BYDAY && !p.BYMONTHDAY) Object.assign(x, { every: N, unit: 'week', on: on(p.BYDAY) });
    else if (!p.BYDAY && !p.BYMONTHDAY && { HOURLY: 1, DAILY: 1, WEEKLY: 1 }[p.FREQ]) Object.assign(x, { every: N, unit: { HOURLY: 'cycle', DAILY: 'day', WEEKLY: 'week' }[p.FREQ] });
    else return null;
    delete x.rrule; return x;
  }
  if (x.repeat || x.again) return null;
  const n = Math.floor(+x.every); if (!(n >= 1)) return null;
  x.unit = 'cycle'; return x;
}
/* the same repeat: its parts, its occurrences over 120 days from 30 days ago, and its count every 7 hours for 3 weeks. */
function repeatSame_(a, b, now) {
  const t = tickMin_(S(now).replace(' ', 'T')); if (t == null) return false;
  if (every_(a) !== every_(b) || tickRep_(a) !== tickRep_(b)) return false;
  if (JSON.stringify(tickOccur_(a, t - 30 * TICK_DAY_MIN, t + 90 * TICK_DAY_MIN)) !== JSON.stringify(tickOccur_(b, t - 30 * TICK_DAY_MIN, t + 90 * TICK_DAY_MIN))) return false;
  for (let m = t; m < t + 21 * TICK_DAY_MIN; m += 7 * 60) { const at = new Date(m * 6e4).toISOString().slice(0, 16).replace('T', ' ');
    if (tickCount_(a, at) !== tickCount_(b, at)) return false; }
  return true;
}
const repeatNow_ = () => S(docketNow_()) || new Date().toISOString().slice(0, 16).replace('T', ' ');
const repeatItems_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : [])));
/* pure: the cell with each item that converts identically converted; null when none does. */
function repeatOnePure_(got, now) {
  tickCycleSet_(got); let n = 0;
  ((got && got.lists) || []).forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items.forEach((it, k) => { const x = repeatNew_(it); if (x && repeatSame_(it, x, now)) { L.items[k] = x; n++; } }); });
  return n ? got : null;
}
const repeatOneLeft_ = (got, now) => { tickCycleSet_(got); return repeatItems_(got).filter(it => it && (it.rrule || ((it.every != null) && !it.unit)) && !((x => x && repeatSame_(it, x, now))(repeatNew_(it)))).map(it => S(it.title).split('\n')[0].slice(0, 40)); };
function proofRepeatOne_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const now = repeatNow_(); tickCycleSet_(g);
  return repeatItems_(g).some(it => { const x = repeatNew_(it); return x && repeatSame_(it, x, now); }) ? 'an item could still move to the one repeat format' : '';
}
const repeatOneJob_ = () => ({ parts: [ownerTodoJob_(got => repeatOnePure_(got, repeatNow_()))],
  said: l => l.length + ' change(s): the owner\'s repeats written as every, unit, on (each identical before and after)' });
