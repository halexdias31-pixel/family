/* @family. — map.js ONE FILE, SPLIT. § */



/* A WIDGET'S MARKUP IS DATA (owner, 12 Nov, rule 1.26): its title, then its parts, drawn by the one card maker's blocks. */
const mapHead_ = text => ({ type: 'msgHead', text });
const mapBox_ = (id, look, more) => Object.assign({ type: 'group', id, look }, more || {});
const mapHtml_ = (name, ...parts) => cardBlocks_([mapHead_(name)].concat(parts));

/* ---------- `draw` AND `pure`: WHAT THE BUILDER MAY DO WITH A WIDGET BEFORE ANYBODY ARRIVES § */
const WIDGETS = [

  /* ---------- NEWSPAPER (owner, 12 Nov): a Sunday paper's fun section, one page on one card, never endless — newspaper.js reads data/settings/newspaper.json. */
  /* `solid` — AN INSTRUMENT, NOT A CARD. § */

  /* ---------- SPEED READ (403): paste, then one word at a time — reader.js ---------- */

  /* ---------- THE BASKET, WHICH HAS NOW LIVED IN FOUR PLACES § */

  /* ---------- FAVOURITE LINKS (509): ten a person keeps on their account; for everybody, so signing in moves no page (339) — favlinks.js ---------- */
  /* ---------- DOCKET (owner, 18 Nov): named lists like Google Tasks, kept on your own account (the `todo` cell) — the code is below. */
  /* WHO SEES IT is kinds.json's alone (`tool.entries.docket.who: "owner"`, asked by widgetFor_). */
  { id: 'docket', kind: 'tool', name: 'Docket', start: () => { if (!DK.fresh) DK.say = ''; dkPaint_(); },
    draw: () => dkPaint_(),
    into: 'dk-box', what: 'Your docket',
    get html() { return mapHtml_('Docket', mapBox_('dk-box', 'dk-box')); } },
  /* ---------- ASSIGNMENTS WENT INTO THE DOCKET (owner, 27 Nov: the one time list): each a to-do with its due date, minutes, course, weight, mark and noAI (access.gs assignmentsToDocket27NovRun_). */
  /* ---------- THE LIBRARY CARDS WENT INTO THE ARCHIVE (owner, 27 Nov): each card an Archive entry of its person (kinds.json `archive`; access.gs archive28NovRun_). */
];
/* SECONDARY (860): every widget here not named core in kinds.json `tiers` throws into oops_, never into its caller. */
tierGuardWidgets_(WIDGETS);





/* ---------- DOCKET (owner, 18 Nov; ONE LIST, owner 25 Nov night): one list, names only, kept whole in your own `todo` cell as { v, lists: [{ name: 'Docket', items }] }.
   An item is a title, an '8h' repeat or none, a date or none, its done state, and one hidden number, `runs` (minutes it runs by itself); nothing else. tools/docket-onelist.js checks it. */
const DK = { items: null, rest: null, say: '', addr: null, fresh: false, base: null, asking: null, q: Promise.resolve(), lessons: null, lessonsAsking: null, mk: -1 };
/* THE OWNER'S DAY (owner, 20 Nov): midnight is London's, whatever the device's clock says. */
const dkDay_ = d => todayIso_(d);   // the one today, js/core.js
/* EACH CYCLE (owner, 25 Nov; one cycle at 06:00, 12:00 and 18:00, 28 Nov): an '8h' item's `doneOn` is the cycle it was ticked in (dkOn_: '2026-11-25/2'),
   so it is back, unticked, in the next. A one-off keeps `done` and the day (`doneOn`), and leaves after midnight (dkTidy_).
   Pure, from `now` ('YYYY-MM-DD HH:MM', London's). */
/* ONE CYCLE FOR EVERY REPEATING ITEM (owner, 28 Nov): a cycle starts at each of these London times (the last runs to the first, next day). An item
   ticked in the cycle in hand is done until the next starts; its tick is that cycle's ('YYYY-MM-DD/n', n from 1; before the first start, yesterday's
   last). The `repeat` value stays '8h' in the data and means "each cycle" (kinds.json). Single source: js/shared.js, which the backend runs too. */
/* READING TRACKS (owner, 28 Nov; kinds.json kinds.docket.list.tracks): an item's `tracks` name, per cycle start, the track a step reads
   ('<step>@<HH:MM>=<id>'); `marks` each track's bookmark ('<id>=<n>'). dkTrackOf_: the step/track pairs of the cycle `on` ('YYYY-MM-DD/n'). Pure. */
/* ONE TIME LIST (owner, 27 Nov: "everything with a time follows the common calendar file standard (.ics)"): an item with a `start` ('YYYY-MM-DDTHH:MM',
   London's wall clock; a bare day is all-day) is an event, as an .ics VEVENT: `rrule` its RRULE (FREQ=HOURLY|DAILY|WEEKLY, INTERVAL, BYDAY, UNTIL, COUNT),
   `rdate` extra occurrences (RDATE: a different first one, "Sat 14:30 once, then Wed 18:00 weekly"), `exdate` cancelled ones (EXDATE) and `moved` single
   occurrences elsewhere ('<was>=<now>', RECURRENCE-ID), `minutes` how long. Its tick is the occurrence it ticked (`doneOn`), so the next one comes back.
   An item without a `start` is a to-do, as before. Times are minutes from 1970 on the wall clock (dkMin_), so a clock change moves nothing. tools/docket-repeat.js. */
const dkDone_ = i => dkIsDone_(i, dkNow_());
const dkGone_ = i => (dkEv_(i) ? !dkSlot_(i, dkDay_()) : !dkRep_(i) && !!i.done && !!i.doneOn && i.doneOn < dkDay_());
/* AN EVENT'S OCCURRENCES from `from` to `to` (dkMin_ minutes), sorted, each once: the rule's from `start` (COUNT counted from it, UNTIL a day or a moment),
   then RDATE's; an EXDATE gone, a `moved` one at its new time. Pure. */
/* THE PLAN. PRINCIPLE 1 (owner, 28 Nov): the order minimises the TOTAL TIME to finish everything; a deadline or a time window matters only if it would
   otherwise be missed. Every rule below follows from it (a far deadline never jumps the queue; unknown minutes are the median of their kind, not 0; `place`
   is information only, owner 28 Nov: "ignore place and order only by efficiency").
   (owner, 27 Nov: "run from the top down without it giving me a bad order"; every rule a number, none a feeling). Pure and deterministic:
   the items, London's now ('YYYY-MM-DD HH:MM') and the owner's leave times (dkLeaves_: their events away from home; none known, none assumed).
   An event (`start`, dkOccur_) is pinned: open, above the rest, once its occurrence in hand has begun. Its next occurrence today that has not begun is
   open too (owner, 28 Nov: it rises as its time nears), with a latest start = its start - `lead` (minutes to get ready and there; worked out by the server):
   walking the plan's order from now, adding each item's minutes, it goes just before the first item that would pass that latest start (at the top when
   no slack is left; several, soonest latest start first); `when[i]` its start, so its line says it. Another day's occurrence: later until then.
   An item may say `minutes` (hands-on), `runs` (unattended after), `place` (home/out/desk/phone/anywhere), `stay` (must be at `place` WHEN `runs` ends: owner 28 Nov, the machine beeps; out during the run is fine),
   `from`/`until` ('HH:MM': start at or after `from`, finish minutes+runs by `until`), `days` ('mon-sat', js/form.js clashDays_), `group` (a name `before` can use, e.g. "meal"; it orders nothing),
   `date` (a one-off's hard deadline) and `options` (a slot's choices). Groups: `open` (can start now, in plan order), `later` (cannot yet; `when[i]` the
   minute from today's 00:00 it next can, soonest first; null not this week), `missed` (a one-off past its date: "new date?"), `done`.
   The open order (ONE PRINCIPLE, owner 28 Nov: least total time, plus the items' own `before` facts; no tiers but these two): (-1) an event in
   hand, at its time; (2) an item whose latest start (a one-off's date and `until`) is before the time it would get if it waited behind every other
   open item, latest start first; (3) every other open item, cycle or one-off alike (cycle items first only as data: before: ["one-offs"]): the unattended
   ones first (`runs`, longest first: they run while the rest is done), then the fewest minutes. Overdue is no reason to go first. Ties keep the list's order. The card and the private address
   (the backend runs this file) all read this one plan. Then `before` (below). tools/docket-plan.js and tools/docket-before.js check it. */
/* THE OWNER'S LEAVE TIMES (the Timetable tool went, owner 27 Nov: its times are events on the one list): every occurrence, in the coming eight days,
   of an event not at home that lasts (`minutes`), each { s, e } in minutes from `now`'s day's 00:00. Pure. */
/* ROTATING LINES (owner, 28 Nov: "each line names a real food"; one push, pull, legs and core): an item with `rotate` (a key of kinds.json
   docket.list.rotate) and `of` (a group of that list) shows a row of the list, not its group's name. DK_POOLS holds each list's spec and rows
   ({ name, group, styles, place }: the backend's docketPools_, sent with the Docket). Each cycle: the `lead` line's row is its group's least recently
   ticked (its own `picks`, oldest first; never ticked first, in the list's order); its style is the one of its styles (`share`) the most other lines
   can fill, the first on a tie; every other line takes its group's least recent row sharing that style (`any` fits all; none fits, any of its group).
   A row in a `buys` item's `bought` comes first in its group until ticked. A tap's swap (`chose`) holds for its cycle while it still fits; a ticked
   line keeps what was ticked (`pick`). Pure: { row, fits (best first), style }, or null for a plain line. tools/docket-food.js checks it. */
/* THE LINE'S WORDS: the title, and a slot's option ("<title> · <option>": the one to do, or the one done); nothing else. A rotating line (`items`
   given) is its row's name alone (owner, 28 Nov: a real food, not the category), its title when the list has none. */
/* ON EVERY LOAD: a one-off ticked before today leaves (the backend's Docket save, items.gs itemSave_, does the same). */
const dkNewId_ = () => 'dk' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
const dkTidy_ = items => items.filter(it => it && !dkGone_(it));
/* ONE LIST: an older cell's lists are read as one, in their order; what else the cell holds is kept as it was (DK.rest). */
function dkLoad_() {
  if (DK.items) return DK.items;
  const raw = String((typeof USER !== 'undefined' && USER && USER.todo) || '');
  let got = null;
  try { got = JSON.parse(raw); } catch (e) { got = null; }
  const ok = !!got && typeof got === 'object' && Array.isArray(got.lists);
  DK.rest = ok ? Object.assign({}, got) : {};
  dkCycleSet_(DK.rest);
  delete DK.rest.lists;
  const all = ok ? [].concat(...got.lists.map(L => (L && Array.isArray(L.items) ? L.items : [])))
    : raw.split('\n').map(t => t.trim()).filter(Boolean).map(title => ({ title }));
  /* AN ITEM'S ID (owner 30 Nov, S4): made once, kept in the cell; never its place in the list, which a tick or a delete moves. */
  all.forEach(it => { if (it && !it.id) it.id = dkNewId_(); });
  /* the server's leads are keyed by id (or, from an older server, by place in the cell, before the tidy) */
  Object.keys(DK.leads || {}).forEach(k => { const it = all.find(x => x && x.id === k) || all[k]; if (it) it.lead = DK.leads[k]; });
  DK.items = dkTidy_(all);
  return DK.items;
}
/* THE SERVER'S DOCKET, NEVER THE CACHED ONE (owner, 25 Nov: a backend job rewrote the cell, the phone kept drawing — and would have saved — the old lists):
   USER.todo is the phone's copy from sign-in, so each app load and each opening asks the cell fresh (docketImport `read`) and draws nothing until it lands;
   a save carries the base it was read from (todoBase_, the same text as backend/post-account.gs's), and one refused as stale brings the server's cell back. */
function todoBase_(cell) {
  let h = 2166136261;
  const s = String(cell == null ? '' : cell);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return s.length.toString(36) + '.' + h.toString(36);
}
function dkTake_(todo, base, pools, leads) {
  /* AN EVENT'S MINUTES TO GET THERE (owner, 29 Nov): worked out by the server from its place (docketLeads_), by its place in the list; never saved. */
  DK.leads = leads && typeof leads === 'object' ? leads : (DK.leads || {});
  /* THE ROTATING LINES' ROWS (backend docketPools_), with the cell they belong to. */
  if (pools && typeof pools === 'object') { Object.keys(DK_POOLS).forEach(k => delete DK_POOLS[k]); Object.assign(DK_POOLS, pools); }
  if (typeof USER !== 'undefined' && USER) { USER.todo = String(todo || ''); if (typeof saveUser_ === 'function') saveUser_(); }
  DK.items = null; DK.base = base; DK.fresh = true;
  if (typeof stuffForget_ === 'function') stuffForget_(true);
}
function dkFetch_() {
  if (DK.asking) return DK.asking;
  DK.asking = Promise.resolve(api({ action: 'docketImport', read: true, personId: (typeof USER !== 'undefined' && USER && USER.personId) || '' }))
    .then(d => { if (d && d.success) { dkTake_(d.todo, d.base, d.pools, d.leads); DK.say = ''; } else DK.say = (d && d.error) || 'Your Docket could not be read — try again.'; })
    .catch(() => { DK.say = 'Your Docket could not be read — you look offline.'; })
    .then(() => { DK.asking = null; dkPaint_(); });
  return DK.asking;
}
function dkSave_() {
  /* NOT YET READ FRESH: nothing is sent (it would be the cached cell); the server's is asked for instead. */
  if (!DK.fresh) { DK.items = null; dkFetch_(); return; }
  /* FIND'S DOCKET CARD IS MADE FROM THESE ITEMS (dkItems_): changed, it is made again. */
  if (typeof stuffForget_ === 'function') stuffForget_(true);
  const todo = JSON.stringify(Object.assign({ v: 1 }, DK.rest || {}, { lists: [{ name: 'Docket', items: dkLoad_() }] }));
  if (typeof USER !== 'undefined' && USER) { USER.todo = todo; if (typeof saveUser_ === 'function') saveUser_(); }
  /* ONE AT A TIME: each save waits for the last, so it carries the base the last one answered. */
  DK.q = DK.q.then(() => Promise.resolve(api({ action: 'item', door: 'save', item: 'todo', personId: (USER && USER.personId) || '', todo, base: DK.base }))
    .then(d => {
      if (d && d.success) { if (d.base) DK.base = d.base; return; }
      if (d && d.stale) { dkTake_(d.todo, d.base, d.pools, d.leads); DK.say = 'Your Docket changed elsewhere — reloaded'; dkPaint_(); return; }
      DK.say = (d && d.error) || text_('not-saved-try-again'); dkPaint_();
    })
    .catch(() => { DK.say = 'Not saved — you look offline.'; dkPaint_(); }));
}
/* WHAT THE PRIVATE ADDRESS SAYS: the plan's open items, then the later ones (each with when), then the missed ("new date?"), marked so.
   Each row's `at` is the item's place (the tick's address). */
/* THE PLAIN-TEXT ADDRESS'S ANSWER (owner, 21 Nov): dkNowNextOf_ said in one line, for Siri or any assistant to read aloud.
   The backend says it by this same code (js/shared.js), so the address and the card cannot differ. tools/docket-address.js checks it. */
/* EACH APP LOAD, SIGNED IN AS THE OWNER: the Docket is asked fresh at once, so Find's docket card draws the server's list too. */
setTimeout(() => { try { if (typeof may_ === 'function' && may_('signedIn') && typeof api === 'function') dkFetch_(); } catch (e) { if (typeof oops_ === 'function') oops_(e, 'map:dk-fetch'); } }, 0);
/* THE WIDGET: what it has to say and the private address; the list itself is Find's one Docket card beside it (dkCard_). */
function dkPaint_() {
  const box = $('dk-box');
  if (!box) return;
  /* NOT YET READ FRESH: the cached items are not drawn (dkFetch_ paints again when the server's land). */
  if (!DK.fresh) { if (!DK.asking && !DK.say) dkFetch_(); box.innerHTML = DK.say ? cardBlocks_([{ type: 'text', text: DK.say }]) : loading_(); return; }
  const out = DK.say ? [{ type: 'text', text: DK.say }] : [];
  /* THE PRIVATE ADDRESS (owner, 21 Nov): owner-only; asked of the backend (docketAddress) when opened, never kept on the phone. */
  if (typeof may_ === 'function' && may_('owner')) {
    out.push({ type: 'tiles', tiles: [{ act: 'dk-addr', cls: DK.addr != null ? 'is-submit' : '' }] });
    if (DK.addr != null) out.push({ type: 'section', head: text_('dk-addr-head'), blocks: [{ type: 'text', text: text_('dk-addr-say') },
      { type: 'group', look: 'dk-form', inner: formOf_('docket-address', { address: DK.addr }) },
      { type: 'tiles', tiles: [{ act: 'dk-addr-new', tone: 'danger' }] }] });
  }
  box.innerHTML = cardBlocks_(out);
}
/* ASKED, NOT KEPT: the token comes from the backend each time, the address is the backend's own URL (API) with it; a new one stops the old. */
const dkAddr_ = renew => Promise.resolve(api({ action: 'docketAddress', personId: (USER && USER.personId) || '', renew: renew ? 1 : '' }))
  .then(d => { if (d && d.token) DK.addr = API + '?docket=' + d.token; else { DK.addr = null; DK.say = (d && d.error) || text_('err-docket-saved'); } dkPaint_(); })
  .catch(() => { DK.addr = null; DK.say = 'Not saved — you look offline.'; dkPaint_(); });
on('dk-addr', () => { if (DK.addr != null) { DK.addr = null; dkPaint_(); } else { DK.addr = ''; dkPaint_(); dkAddr_(false); } });
on('dk-addr-new', () => { if (confirm(text_('dk-addr-new') + '? The old address stops working.')) dkAddr_(true); });
/* THE DOCKET IN FIND (owner, 20 Nov; one list, 25 Nov night): Tools › Docket is its one card (kinds.json kind `docket`, drawn by `dkCard_` through the one maker). */
function dkItems_() {
  /* NOT YET READ FRESH: no card (the cached cell is never drawn); dkFetch_'s answer makes Find draw it. */
  /* EVERYONE HAS A DOCKET (owner, 1 Dec): every signed-in person's own items, plus the lessons they are part of (one record, never copied). */
  if (typeof may_ !== 'function' || !may_('signedIn')) return [];
  if (!DK.fresh && !DK.asking && !DK.say) dkFetch_();
  if (DK.lessons == null) dkLessonsFetch_();
  return [{ kind: 'docket', name: 'Docket', key: 'dk', seq: 0, sub: '', image: '', row: {}, text: ['Docket'].concat(DK.fresh ? dkLoad_().map(it => it.title) : []).concat((DK.lessons || []).map(l => l.title)).filter(Boolean).join(' ') }];
}
/* THE OWNER'S LEAVE TIMES ON THE PHONE: their own events' (dkLeaves_). */
/* HIS LESSONS ARE HIS TIME AWAY TOO (owner, 30 Nov: lessons come from bookings, never typed): each lesson he can see, as the event it is
   (its start, rule, cancelled dates and minutes; online at his desk), joins his own events for the plan's leave times. */
const dkLessonEvents_ = () => (DK.lessons || []).filter(l => l && l.start).map(l => ({ title: String(l.learner || l.title || 'Lesson'), start: String(l.start).slice(0, ISO_MIN_LEN),
  rrule: String(l.rrule || '') + (l.end && !/UNTIL=/i.test(String(l.rrule || '')) ? ';UNTIL=' + String(l.end).replace(/-/g, '') : ''),
  exdate: [].concat(l.exdate || [], l.cancelled || []), minutes: +l.minutes || 0, place: l.meet ? 'desk' : 'out' }));
const dkLeavesNow_ = () => dkLeaves_(dkLoad_().concat(dkLessonEvents_()), dkNow_());
/* LONDON'S MOMENT, as dkSort_ reads it. */
const dkNow_ = () => { let t = ''; try { t = new Intl.DateTimeFormat(locale_(), { timeZone: tz_(), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()); } catch (e) { t = ''; }
  return dkDay_() + ' ' + (t || '00:00'); };
const DKF = { edit: -1 };
/* ONE CARD, LIKE GOOGLE TASKS (owner, 25 Nov night; the plan, 27 Nov): each item one line, its tick and its words only (dkTitle_: a slot's "<title> · <option>";
   a later one's "· from 09:00"), in the plan's order (dkSort_): the open, then the later; tapping a line (the one fold, js/cards-render.js cardFold_) shows
   a slot's every option (a tap ticks that one), Edit (its name) and Delete; the missed fold into one "Missed — new date? (n)" line, the ticked into one
   "Done (n)" line at the foot; then the quick add (an undated one-off). Plain rows, thin lines (style.css .kc-fold). tools/docket-look.js checks it. */
/* A STEP (owner, 28 Nov): "name", or "name" a new line and its note; an item's `steps` listed in order under it, each its name then its note in full,
   always written out, no tap (owner, 28 Nov: "even if it looks ugly because it's so long"); the item is ticked once, as a whole. */
const dkStep_ = s => { const t = String(s == null ? '' : s), k = t.indexOf('\n'); return k < 0 ? { name: t.trim(), note: '' } : { name: t.slice(0, k).trim(), note: t.slice(k + 1).trim() }; };
function dkSteps_(it, i) {
  return (Array.isArray(it.steps) ? it.steps : []).map(dkStep_).filter(x => x.name).map((x, n) => [{ type: 'text', look: 'dk-step', text: (n + 1) + '. ' + x.name }]
    .concat(x.note ? [{ type: 'text', look: 'note', text: x.note }] : []).concat(dkReading_(it, n + 1, dkNow_(), dkTrackFile_))).flat();
}
/* A STEP'S READING (owner, 28 Nov: "text written out"): the track this cycle names for step `n`, its passage at the bookmark (one back while this
   cycle's tick moved it), the reference, then every chapter's full text. `get(path)` gives a data/ file parsed, undefined while it comes, false if
   it did not. Pure but for `get`. */
function dkReading_(it, n, now, get) {
  const c = dkOn_(now), T = dkPlans_(), mk = dkMarks_(it), was = String(it.markOn || '');
  return dkTrackOf_(it, c).filter(x => x.step === n).map(x => {
    if (!T) return [{ type: 'text', look: 'note', text: T === false ? 'The reading did not load.' : '' }];
    const tr = (T.tracks || []).find(t => t.id === x.id);
    if (!tr || !tr.passages.length) return [{ type: 'text', look: 'note', text: 'No track ' + x.id + '.' }];
    const back = was.split('=')[0] === c && was.slice(c.length + 1).split(',').indexOf(x.id) >= 0 ? 1 : 0, k = Math.max(0, (mk[x.id] || 0) - back);
    const at = tr.loop ? k % tr.passages.length : Math.min(k, tr.passages.length - 1), p = tr.passages[at];
    return [{ type: 'text', look: 'dk-step', text: tr.name + ': ' + dkRef_(p, get) + ' (' + (at + 1) + ' of ' + tr.passages.length + ')' }].concat(...p.parts.map(([f, ch]) => {
      const d = get(f), C = d && d.chapters ? d.chapters[ch] : null;
      if (!C) return [{ type: 'text', look: 'note', text: d === false ? 'The reading did not load.' : '' }];
      const head = Array.isArray(C) ? (p.parts.length > 1 ? [{ type: 'text', look: 'dk-step', text: d.book + ' ' + (ch + 1) }] : []) : [{ type: 'text', look: 'dk-step', text: String(C.say || '') }];
      /* a chapter not on the site: its title, and a link to read it */
      if (!Array.isArray(C) && C.url && !C.en) return head.concat([{ type: 'text', look: 'note', text: [{ link: 'Read this chapter', href: String(C.url), look: 'link', out: true }] }]);
      return head.concat([{ type: 'text', look: 'note', text: Array.isArray(C) ? C.map((v, j) => (j + 1) + ' ' + v).join(' ') : String(C.en || '') }]);
    }));
  }).flat();
}
/* HIS OWN READING PLANS (owner, 30 Nov: his facts, not code): the `plans` kept in his own todo cell (backend access.gs readingPlans30NovRun_),
   each { id, name, loop, parts: [[file, first, last]], cuts? }, as tracks of passages: one chapter a reading, or a reading from each cut. Pure but for DK.rest. */
function dkPlans_() {
  const P = (DK.rest && Array.isArray(DK.rest.plans)) ? DK.rest.plans : [];
  return { tracks: P.filter(p => p && p.id && Array.isArray(p.parts)).map(p => {
    const ch = [].concat(...p.parts.map(([f, a, b]) => Array.from({ length: Math.max(0, (+b) - (+a) + 1) }, (_, k) => [String(f), +a + k])));
    const cuts = Array.isArray(p.cuts) && p.cuts.length ? p.cuts : ch.map((_, k) => k);
    return { id: String(p.id), name: String(p.name || p.id), loop: !!p.loop, passages: cuts.map((a, k) => ({ parts: ch.slice(a, k + 1 < cuts.length ? cuts[k + 1] : ch.length) })).filter(x => x.parts.length) }; }) };
}
/* A READING'S NAME, from its files once loaded: "<book or title> <first>–<last>". */
const dkRef_ = (p, get) => { const nm = f => { const d = get(f); return (d && (d.book || d.title)) || ''; }, a = p.parts[0], z = p.parts[p.parts.length - 1];
  return nm(a[0]) + ' ' + (a[1] + 1) + (z !== a ? '–' + (a[0] !== z[0] ? nm(z[0]) + ' ' : '') + (z[1] + 1) : ''); };
/* THE FILES A READING NEEDS, fetched once (js/data.js dataFile_), the Docket painted again when each lands. */
const DK_TRK = {};
function dkTrackFile_(f) {
  if (f in DK_TRK) return DK_TRK[f];
  DK_TRK[f] = undefined;
  dataFile_('data/' + f, { memo: true }).then(v => { DK_TRK[f] = v || false; dkPaint_(); });
  return undefined;
}
/* A STANDING LINE: its words alone, no tick box, a tap folds out its steps or note if any. */
/* EVERY LINE IN FULL (owner, 30 Nov: "least dynamic wins"): a Docket line is its head (the tick, or the empty slot) and everything under it,
   always shown: no fold, no open state, nothing that depends on position, time or a tap. The one row shape (style.css .kc-fold). */
/* A LINE'S WORDS ARE ALWAYS SHOWN; ITS TOOLS (edit, delete, swap and shopping chips, lesson tiles) only once its head is tapped (owner, 30 Nov). */
const DK_TOOLS = new Set();
const dkRow_ = (key, head, blocks, look, tools) => { const open = DK_TOOLS.has(key);
  const kids = [].concat(blocks || [], open ? tools || [] : []).filter(Boolean);
  return { type: 'group', look: 'kc-fold kc-full' + (look ? ' ' + look : ''), attrs: Object.assign({ 'data-row-key': key }, [].concat(tools || []).some(Boolean) ? { 'data-dktools': key } : {}),
    blocks: [{ type: 'group', look: 'kc-fold-sum', blocks: [head] }].concat(kids.length ? [{ type: 'group', look: 'kc-fold-in', blocks: kids }] : []) }; };
function dkStandLine_(i) {
  const it = dkLoad_()[i], kids = dkSteps_(it, i);
  /* EVERY LINE ONE SHAPE (owner, 30 Nov): a standing line is a fold too, its slot empty, so its words start where every line's do. */
  return dkRow_('dk:' + (it.id || i), { type: 'text', look: 'dk-stand', text: String(it.title || ''), attrs: kids.length ? {} : { 'data-dkstand': String(i) } }, kids, 'dk-standing');
}
function dkLine_(i, when) {
  const it = dkLoad_()[i], editing = DKF.edit === i, now = dkNow_(), words = dkTitle_(it, now, dkLoad_()) + (when ? ' · ' + when : '');
  /* A ROTATING LINE'S SWAP (owner, 28 Nov: tap to swap): every other row that fits, best first; a tap holds it for this cycle (dk-swap). */
  const rot = it.rotate && !dkDone_(it) ? dkRot_(dkLoad_(), i, now) : null, swaps = rot && rot.row ? rot.fits.filter(r => r !== rot.row) : [];
  /* THE SHOPPING LINE (`buys`): every row of that list, a tap marks it bought or not (no counts). */
  const pool = it.buys && DK_POOLS[it.buys] ? DK_POOLS[it.buys].rows || [] : [], got = (Array.isArray(it.bought) ? it.bought : []).map(b => String(b).toLowerCase());
  const opts = Array.isArray(it.options) ? it.options.filter(Boolean) : [];
  const facts = dkFacts_(it, now);
  return dkRow_('dk:' + (it.id || i), { type: 'tick', text: words, attrs: { 'data-dkf': String(i), checked: dkDone_(it), 'aria-label': 'Done: ' + words } }, [
    facts ? { type: 'text', look: 'note', text: facts } : null,
    ...dkSteps_(it, i)].filter(Boolean), 'dk-line', [
    swaps.length && !editing ? { type: 'tiles', tiles: swaps.map(r => ({ label: String(r.name), act: 'dk-swap', cls: 'dk-swap', data: { at: i, row: String(r.name) } })) } : null,
    pool.length && !editing ? { type: 'tiles', tiles: pool.map(r => ({ label: String(r.name), act: 'dk-buy', cls: 'dk-buy' + (got.indexOf(String(r.name).toLowerCase()) >= 0 ? ' is-submit' : ''), data: { at: i, row: String(r.name) } })) } : null,
    opts.length && !it.rotate && !editing ? { type: 'tiles', tiles: opts.map(o => ({ label: o, act: 'dk-pick', cls: o === dkOption_(it) ? 'is-submit' : '', data: { at: i, pick: o } })) } : null,
    editing ? { type: 'group', look: 'dk-form', inner: formOf_('docket-item', { title: it.title || '', before: (Array.isArray(it.before) ? it.before : []).join(', ') }) } : null,
    ...(DK.mk === i && dkEv_(it) ? dkMakeLessonForm_(i) : []),
    /* A LINE'S TILES ARE THE docket-line KIND'S ACTIONS (kinds.json `actions`, UI derive 29 Nov); DK_LINE_WHEN says which show. */
    { type: 'tiles', tiles: actionOpts_({ kind: 'docket-line', row: { at: i, it, editing } }) }].filter(Boolean));
}
const dkLineEd_ = x => !!(x && x.row && x.row.editing);
Object.assign(ACTION_WHEN, { 'dk-fsave': dkLineEd_, 'dk-fclose': dkLineEd_, 'dk-fedit': x => !dkLineEd_(x), 'dk-fdel': x => !dkLineEd_(x),
  'dk-mk': x => !dkLineEd_(x) && dkEv_(x.row.it) && DK.mk !== x.row.at });
/* A LINE SAYS ONLY WHEN (owner, 30 Nov: "more derived and simple"): an event's occurrence in hand and how it repeats, or a one-off's due day. */
function dkFacts_(it, now) {
  const k = dkEv_(it) ? dkSlot_(it, now) : '', r = String(it.rrule || '').toUpperCase();
  const rep = !r ? '' : (/FREQ=HOURLY/.test(r) ? 'every ' + ((/INTERVAL=(\d+)/.exec(r) || [])[1] || 1) + ' h' : /FREQ=DAILY/.test(r) ? 'daily' : 'weekly' + ((/BYDAY=([A-Z,]+)/.exec(r) || [])[1] ? ' ' + (/BYDAY=([A-Z,]+)/.exec(r) || [])[1].toLowerCase() : ''));
  return [k ? k.replace('T', ' ') : '', rep, it.date && !dkRep_(it) ? 'due ' + it.date : '']
    .filter(Boolean).join(' · ');
}
/* EACH DOCKET SECTION BY NAME: kinds.json `docket.list.order.sections` says which, in what order. */
const DK_SECTIONS = {
  standing: g => g.standing.map(i => dkStandLine_(i)),
  open: (g, now) => g.open.map(i => dkLine_(i, g.when[i] != null ? dkWhen_(g.when[i], now) : '')),
  later: (g, now) => g.later.map(i => dkLine_(i, dkWhen_(g.when[i], now))),
  lessons: (g, now) => dkLessonBlocks_(now),
  /* ONE LINE STYLE (owner, 30 Nov): a missed one-off and a ticked line are plain lines too (their when says "due"), no fold of their own. */
  missed: g => g.missed.map(i => dkLine_(i)),
  /* FREE TIME IS THE GAPS (owner, 30 Nov: "an automated week"): between now and the end of his day, around today's events and lessons, never typed. */
  free: (g, now) => dkFree_(dkLoad_(), DK.lessons || [], now).map(([a, b]) => dkRow_('dkfree:' + a, { type: 'text', look: 'dk-stand', text: 'Free ' + dkHm_(a) + '–' + dkHm_(b) })),
  done: g => g.done.map(i => dkLine_(i)),
  /* ADD ASKS THE KIND (owner, 27 Nov): a task (undated), an event (its first moment, a calendar entry), or a lesson (booked to the term's end; no payment on the site). */
  add: () => [{ type: 'field', look: 'dk-qadd-f', blocks: [{ type: 'control', attrs: { class: 'dk-qadd', placeholder: 'Add an item, then Enter', 'aria-label': 'Add to the Docket', maxlength: 300, enterkeyhint: 'done' } }] },
    { type: 'field', look: 'dk-qadd-f', cap: 'When (an event)', blocks: [{ type: 'control', attrs: { class: 'dk-qwhen', type: 'datetime-local', 'aria-label': 'When the event starts' } }] }]
};
/* TODAY'S GAPS, TO THE END OF HIS DAY (owner, 30 Nov): the day ends at the latest `until` his own repeating items keep (his facts), else midnight. Busy spans today (minutes from 00:00) from each event's occurrences (its minutes) and each lesson's dates (its minutes, less cancelled), merged; the gaps between now and the last end. Pure. */
const dkHm_ = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function dkFree_(items, lessons, now) {
  const t0 = dkMin_(String(now || '').slice(0, ISO_DAY_LEN)), t = (dkMin_(String(now || '').replace(' ', 'T')) || t0) - t0, busy = [];
  if (t0 == null) return [];
  (items || []).forEach(it => { const n = +(it && it.minutes) || 0;
    if (dkEv_(it) && n && /T/.test(String(it.start))) dkOccur_(it, t0 - n, t0 + 1440).forEach(m => busy.push([m - t0, m - t0 + n])); });
  (lessons || []).forEach(l => { const off = [].concat(l.exdate || [], l.cancelled || []), n = +l.minutes || 0;
    (l.dates || []).forEach(d => { const m = dkMin_(String(d).slice(0, ISO_MIN_LEN)); if (n && m != null && off.indexOf(d) < 0 && m - t0 >= 0 && m - t0 < DK_DAY_MIN) busy.push([m - t0, m - t0 + n]); }); });
  const hm = v => { const m = /^(\d\d):(\d\d)$/.exec(String(v || '')); return m ? +m[1] * 60 + +m[2] : null; };
  const ends = (items || []).filter(dkRep_).map(it => hm(it.until)).filter(x => x != null), end = ends.length ? Math.max(...ends) : 1440;
  busy.sort((a, b) => a[0] - b[0]);
  const out = []; let c = t;
  busy.concat([[end, end]]).forEach(([a, b]) => { if (b <= c) return; if (a > c) out.push([c, Math.min(a, end)]); c = Math.max(c, b); });
  return out.filter(([a, b]) => b > a);
}
/* LESSONS ON THE DOCKET (owner, 28 Nov: booking without payments): each lesson is ONE record (backend lessons cell), and every Docket it is shared
   with — the learner's, the payer's, the tutor's, the owner's — draws that record (the lessons action sends each its copy: a child no price, only
   the owner the per-term paid tick). An online one carries its Google Meet link as a Join button on every copy. tools/lesson-book.js checks it. */
function dkLessonsFetch_() {
  if (DK.lessonsAsking || typeof api !== 'function' || !(typeof USER !== 'undefined' && USER)) return DK.lessonsAsking;
  DK.lessonsAsking = Promise.resolve(api({ action: 'lessons', personId: USER.personId || '' }))
    .then(d => { DK.lessons = (d && d.success && Array.isArray(d.lessons)) ? d.lessons : []; })
    .catch(() => { DK.lessons = DK.lessons || []; })
    .then(() => { DK.lessonsAsking = null; if (typeof stuffForget_ === 'function') stuffForget_(true); dkRedraw_(); });
  return DK.lessonsAsking;
}
const dkPounds_ = p => fmtMoney_((Math.round(Number(p) || 0)) / 100);
function dkLessonLine_(ls, now) {
  const next = (Array.isArray(ls.dates) ? ls.dates : []).find(d => d >= String(now || '').replace(' ', 'T')) || '';
  const who = [ls.learner && ls.as !== 'child' ? 'for ' + ls.learner : '', ls.tutor ? 'with ' + ls.tutor : ''].filter(Boolean).join(' ');
  /* ITS PLACE (owner, 28 Nov: one private record) and when to leave for it (`lead` minutes before); WHO IT IS THROUGH when not @family. */
  /* `lead` is worked out by the server (owner, 29 Nov: the route's minutes from the place before it that day, else home; online 0; unknown 15). */
  const pl = ls.place || null, mins = pl ? (pl.leads && next.slice(0, ISO_MIN_LEN) in pl.leads ? pl.leads[next.slice(0, ISO_MIN_LEN)] : pl.lead) : 0;
  const lead = pl && mins > 0 && next ? dkLeave_(next, mins) : '';
  const where = ls.meet ? 'online' : (pl ? [pl.name, pl.address, pl.postcode].filter(Boolean).join(', ') : (ls.venue || ''));
  const theirs = ls.through && !/^@family\.?$/i.test(String(ls.through).trim()) ? 'through ' + ls.through : '';
  const facts = [next ? next.replace('T', ' ') : '', String(ls.rrule || '') ? 'weekly' : '', where, ls.room || '', who, lead ? 'leave by ' + lead : '', theirs].filter(Boolean).join(' · ');
  /* THE PRICE where the copy carries one (never a child's: the server leaves it off); the paid tick, the owner's alone. */
  const price = 'perLessonPence' in ls ? dkPounds_(ls.perLessonPence) + ' a lesson' + (ls.end ? ' · ' + dkPounds_(ls.totalPence) + ' in all' : ' · until stopped') + (ls.term ? ' · ' + ls.term : '') + (ls.from ? ' (from ' + ls.from + ')' : '') : '';
  const tiles = [ls.meet ? { icon: 'join', label: 'Join', href: ls.meet, leave: true, cls: 'dk-join is-submit' } : null,
    ls.paid && typeof ls.paid === 'object' && ls.term ? { label: (ls.paid[ls.term] ? 'Paid' : 'Not paid') + ' · ' + ls.term, act: 'dk-lpaid', cls: 'dk-lpaid' + (ls.paid[ls.term] ? ' is-submit' : ''),
      data: { id: ls.id, term: ls.term, paid: ls.paid[ls.term] ? '' : '1' } } : null].filter(Boolean)
    /* THE ONE-DATE SWAP (owner, 29 Nov): a learner's brothers and sisters, as the server sends them (`swaps`, siblingsOf), offered for the next lesson only. */
    .concat(next ? [].concat(...Object.keys(ls.swaps || {}).map(out => (ls.swaps[out] || []).map(c => ({ label: c.name + ' instead, that day',
      act: 'dk-lswap', cls: 'dk-lswap', data: { id: ls.id, date: next.slice(0, ISO_MIN_LEN), out, in: c.id } })))) : []
    /* WHO CAME (owner, 30 Nov: learners that vary each week): the latest session begun, else the next; everyone by default, changed after. */
    ).concat(dkCameTiles_(ls, now));
  return dkRow_('dkl:' + ls.id, { type: 'text', look: 'dk-lesson', text: (ls.learner && ls.as !== 'child' ? ls.learner + ' · ' : '') + String(ls.title || 'Lesson') + (next ? ' · ' + next.slice(5).replace('T', ' ') : '') },
    [facts ? { type: 'text', look: 'note', text: facts } : null, price ? { type: 'text', look: 'note dk-lprice', text: price } : null,
    ], 'dk-lessons', tiles.length ? [{ type: 'tiles', tiles }] : []);
}
function dkCameTiles_(ls, now) {
  if (!ls.varies || !Array.isArray(ls.who) || ls.who.length < 2 || ls.as === 'child' || ls.as === 'learner') return [];
  const t = String(now || '').replace(' ', 'T'), ds = (Array.isArray(ls.dates) ? ls.dates : []).map(d => String(d).slice(0, ISO_MIN_LEN));
  const at = ds.filter(d => d <= t).pop() || ds.find(d => d > t) || ''; if (!at) return [];
  const full = Math.round(Number(ls.minutes) || 60), half = Math.floor(full / ls.who.length), rec = ls.came && ls.came[at];
  const opts = [['All', ls.who.map(w => w.id + ':' + full).join(',')]].concat(ls.who.map(w => [w.name + ' only', ls.who.map(x => x.id + ':' + (x.id === w.id ? full : 0)).join(',')]),
    [[ls.who.length === 2 ? 'Half each' : 'Shared', ls.who.map(w => w.id + ':' + half).join(',')]]);
  const now_ = rec ? ls.who.map(w => w.id + ':' + (Number(rec[w.id]) || 0)).join(',') : opts[0][1];
  return opts.map(([label, came]) => ({ label: label + ' \u00b7 ' + at.slice(5).replace('T', ' '), act: 'dk-lcame', cls: 'dk-lswap' + (came === now_ ? ' is-submit' : ''), data: { id: ls.id, date: at, came } }));
}
/* LEAVE BY: `lead` minutes before the lesson's start (HH:MM). */
function dkLeave_(at, lead) {
  const m = /T(\d\d):(\d\d)/.exec(String(at || '')); if (!m) return '';
  const t = ((+m[1] * 60 + +m[2] - Math.round(Number(lead) || 0)) % 1440 + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
/* THE MONEY ON THE OWNER'S DOCKET (owner, 28 Nov): the lessons' own derived items (the server's lessonMoneyPure_: "Invoice <family> — £X
   (N lessons)" from the booking's first day, "Pay <tutor> — £Y (N lessons)" from lessons taught), each ticked paid with lessonPaid. Never stored. */
function dkMoneyLines_() {
  return [].concat(...(DK.lessons || []).map(ls => (Array.isArray(ls.money) ? ls.money : []))).map(m => m.kind === 'end-date' ? { type: 'text', look: 'note dk-money', text: m.title } : ({ type: 'tiles', look: 'dk-money', tiles: [{ label: m.title + (m.done ? ' · paid' : ''), act: 'dk-lpaid', cls: 'dk-lpaid dk-money' + (m.done ? ' is-submit' : ''), data: { id: m.lessonId, term: m.term, paid: m.done ? '' : '1' } }] }));
}
function dkLessonBlocks_(now) {
  const L = DK.lessons || [], M = dkMoneyLines_();
  return (L.length ? [dkRow_('dk:lessons', { type: 'text', text: 'Lessons (' + L.length + ')' }, L.map(ls => dkLessonLine_(ls, now)), 'dk-lessons-all')] : [])
    .concat(M.length ? [dkRow_('dk:money', { type: 'text', text: 'Money (' + M.length + ')' }, M, 'dk-money-all')] : []);
}
/* THE OWNER'S PAID TICK, per term (lessonPaid; admin only on the server too). */
on('dk-lpaid', el => { el.disabled = true;
  Promise.resolve(api({ action: 'lessonPaid', personId: (USER && USER.personId) || '', lessonId: el.getAttribute('data-id'), term: el.getAttribute('data-term'), paid: el.getAttribute('data-paid') }))
    .then(d => { if (d && d.error) { toast(d.error); el.disabled = false; return; } DK.lessons = null; dkLessonsFetch_(); })
    .catch(err => { el.disabled = false; toast(why_(err)); }); });
on('dk-lcame', el => { el.disabled = true; const g = k => el.getAttribute('data-' + k);
  Promise.resolve(api({ action: 'lessonCame', personId: (USER && USER.personId) || '', lessonId: g('id'), date: g('date'), came: g('came') }))
    .then(d => { if (d && d.error) { toast(d.error); el.disabled = false; return; } toast('Noted who came'); DK.lessons = null; dkLessonsFetch_(); })
    .catch(err => { el.disabled = false; toast(why_(err)); }); });
on('dk-lswap', el => { el.disabled = true; const g = k => el.getAttribute('data-' + k);
  Promise.resolve(api({ action: 'lessonSwap', personId: (USER && USER.personId) || '', lessonId: g('id'), date: g('date'), out: g('out'), in: g('in') }))
    .then(d => { if (d && d.error) { toast(d.error); el.disabled = false; return; } toast('Swapped for that lesson'); DK.lessons = null; dkLessonsFetch_(); })
    .catch(err => { el.disabled = false; toast(why_(err)); }); });
/* MAKE IT A LESSON (owner, 28 Nov): an event on the Docket gets a learner, a tutor and a place or Meet link — THE SAME item (makeLesson moves it,
   its id, times and repeats kept, into the one lesson record); it counts only from today. */
const DK_MK_FIELDS = [['learner', 'Who it is for (a child of yours, or blank for you)'], ['tutor', 'Tutor'], ['subject', 'Subject'], ['venue', 'Place (one of your places, or Online)'], ['through', 'Booked through (@family, or the company)'], ['meet', 'Google Meet link (online)'], ['end', 'Last lesson (yyyy-mm-dd; every week until then; blank: until stopped)']];
function dkMakeLessonForm_(i) {
  return [{ type: 'group', look: 'dk-form', blocks: DK_MK_FIELDS.map(([k, cap]) => ({ type: 'field', look: 'dk-qadd-f', cap, blocks: [{ type: 'control', attrs: { 'data-dkml': k, maxlength: 200, 'aria-label': cap } }] })) },
    { type: 'tiles', tiles: [{ act: 'dk-mksend', cls: 'is-submit', data: { at: i } }, { act: 'dk-mk', data: { at: i } }] }];
}
/* A TAP ON A LINE'S HEAD (not its tick) shows or hides its tools. */
if (typeof document !== 'undefined') document.addEventListener('click', e => { const sum = e.target && e.target.closest && e.target.closest('.kc-full > .kc-fold-sum');
  const row = sum && sum.parentElement, k = row && row.getAttribute('data-dktools');
  if (!k || e.target.closest('label, input, button')) return;
  if (DK_TOOLS.has(k)) DK_TOOLS.delete(k); else DK_TOOLS.add(k); dkRedraw_(); });
on('dk-mk', el => { const i = +el.getAttribute('data-at'); DK.mk = DK.mk === i ? -1 : i; dkRedraw_(); });
on('dk-mksend', el => { const i = +el.getAttribute('data-at'), it = dkLoad_()[i], card = el.closest('.card');
  if (!it || !dkEv_(it)) { toast('Only an event (one with a time) can be made a lesson.'); return; }
  const body = { action: 'makeLesson', personId: (USER && USER.personId) || '', itemId: it.id || '', title: it.title || '', start: it.start || '' };
  DK_MK_FIELDS.forEach(([k]) => { const f = card && card.querySelector('[data-dkml="' + k + '"]'); body[k] = String((f && f.value) || '').trim(); });
  el.disabled = true;
  Promise.resolve(api(body)).then(d => { el.disabled = false; if (d && d.error) { toast(d.error); return; }
    toast('It is a lesson now'); DK.mk = -1; DK.lessons = null; DK.fresh = false; DK.items = null; dkFetch_(); dkLessonsFetch_(); })
    .catch(err => { el.disabled = false; toast(why_(err)); }); });
function dkCard_() {
  const now = dkNow_();
  if (DK.lessons == null && typeof USER !== 'undefined' && USER) dkLessonsFetch_();
  /* UI DERIVE (owner, 29 Nov): the sections in kinds.json `docket.list.order`, the Add tiles the docket kind's actions (kinds.json `actions`, owner only). */
  const owner = may_('signedIn'), card = body => renderCard(shapeCard_('docket', { kind: 'docket', name: 'Docket', tags: [], body }));
  /* NOT YET READ FRESH: the card says so (or why), never the cached cell and never nothing. */
  if (owner && !DK.fresh) return card([{ type: 'text', text: DK.say || 'Loading your Docket…' }]);
  /* A LINE THAT CANNOT BE DRAWN NEVER BLANKS THE CARD: the sections that draw are shown, the failure said and reported. */
  const g = owner ? dkSort_(dkLoad_(), now, dkLeavesNow_()) : null, failed = [];
  const sections = (((ITEM_KINDS.kinds.docket || {}).list || {}).order || {}).sections || [];
  const body = [].concat(...sections.filter(s => owner || s === 'lessons').map(s => { try { return DK_SECTIONS[s](g, now); }
    catch (e) { failed.push(s); if (typeof oops_ === 'function') oops_(e, 'map:dk-' + s); return []; } }));
  return card(body.concat(failed.length ? [{ type: 'text', look: 'note', text: 'Part of your Docket could not be drawn (' + failed.join(', ') + '); it has been reported.' }] : []));
}
/* A CHANGE IS SAVED (dkSave_, the backend's todoTidy_) and every place that draws the Docket draws it again in the new order. */
const dkKeep_ = () => { DK.say = ''; dkSave_(); dkPaint_(); if (typeof lateCame_ === 'function') lateCame_(); };
const dkRedraw_ = () => { dkPaint_(); if (typeof lateCame_ === 'function') lateCame_(); };
on('dk-fedit', el => { const i = +el.getAttribute('data-at'); if (DKF.edit === i) { DKF.edit = -1; stepDone_(DKF.step, false); dkRedraw_(); return; }
  DKF.step = openStep_({ el, draw: () => { DKF.edit = i; const it = dkLoad_()[i]; DK_TOOLS.add('dk:' + ((it && it.id) || i)); dkRedraw_(); }, undo: () => { if (DKF.edit === i) { DKF.edit = -1; dkRedraw_(); } } }); });
on('dk-fsave', el => { const it = dkLoad_()[+el.getAttribute('data-at')], card = el.closest('.card'), b = card && card.querySelector('[data-dke="title"]'), v = String((b && b.value) || '').trim();
  if (!it) return;
  if (v) it.title = v.slice(0, SHARED_SETTINGS.limits.docketTextMax);
  /* BEFORE: names, comma-separated (an item, a slot, or `meal`); none clears it. */
  const bf = card && card.querySelector('[data-dke="before"]');
  if (bf) { const a = String(bf.value || '').split(',').map(x => x.trim().slice(0, SHARED_SETTINGS.limits.docketTextMax)).filter(Boolean); if (a.length) it.before = a; else delete it.before; }
  DKF.edit = -1; stepDone_(DKF.step, false); dkKeep_(); });
/* A SLOT'S OPTION TAPPED: the item ticked with that option (dkTick_ records it). */
on('dk-pick', el => { if (dkTick_(dkLoad_(), +el.getAttribute('data-at'), true, dkNow_(), el.getAttribute('data-pick') || '')) dkKeep_(); });
/* A SWAP: the row held for this cycle on that line (dkRot_ keeps it while it fits). */
on('dk-swap', el => { const it = dkLoad_()[+el.getAttribute('data-at')]; if (!it || !it.rotate) return;
  const got = String(el.getAttribute('data-row') || '').slice(0, SHARED_SETTINGS.limits.docketTextMax), c = dkOn_(dkNow_());
  /* ONE RULE FOR THE LIST (of "*"): the swap replaces only that row's group in this cycle's choices. */
  if (String(it.of).trim() === '*') { const P = DK_POOLS[it.rotate] || {}, by = (P.spec || {}).by || 'group', lc = v => String(v).trim().toLowerCase(),
      g = r => ((P.rows || []).find(x => x && lc(x.name) === lc(r)) || {})[by], was = it.choseOn === c && Array.isArray(it.chose) ? it.chose : [];
    it.chose = was.filter(x => lc(g(x)) !== lc(g(got))).concat(got); }
  else it.chose = got;
  it.choseOn = c; dkKeep_(); });
/* BOUGHT (owner, 28 Nov): a row marked on the Shopping line rises in its group until eaten (dkTick_ takes it off); tapped again, unmarked. */
on('dk-buy', el => { const it = dkLoad_()[+el.getAttribute('data-at')], r = String(el.getAttribute('data-row') || '').slice(0, SHARED_SETTINGS.limits.docketTextMax); if (!it || !it.buys || !r) return;
  const b = Array.isArray(it.bought) ? it.bought : [], has = b.some(x => String(x).toLowerCase() === r.toLowerCase());
  it.bought = has ? b.filter(x => String(x).toLowerCase() !== r.toLowerCase()) : b.concat([r]); dkKeep_(); });
on('dk-fdel', el => { const i = +el.getAttribute('data-at'), it = dkLoad_()[i]; if (!it || !confirm('Delete "' + (it.title || 'this item') + '"?')) return;
  dkLoad_().splice(i, 1); DKF.edit = -1; stepDone_(DKF.step, false); dkKeep_(); });
on('dk-qadd', el => { const card = el.closest('.card'), inp = card && card.querySelector('.dk-qadd'), t = String((inp && inp.value) || '').trim();
  if (!t) return;
  dkLoad_().push({ id: dkNewId_(), title: t.slice(0, SHARED_SETTINGS.limits.docketTextMax) }); dkKeep_(); }); /* NO FOCUS JUMP AFTER (static-2): the add box is where it was, a tap away. */
/* AN EVENT: its title and first moment (.ics DTSTART); pinned at its time in the plan. A LESSON is booked where its tutor's free time is (the booking form), or an event made one (Make it a lesson). */
on('dk-qevent', el => { const card = el.closest('.card'), inp = card && card.querySelector('.dk-qadd'), w = card && card.querySelector('.dk-qwhen'),
    t = String((inp && inp.value) || '').trim(), at = String((w && w.value) || '').slice(0, ISO_MIN_LEN);
  if (!t || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at)) { toast('An event needs a name and a time.'); return; }
  dkLoad_().push({ id: dkNewId_(), title: t.slice(0, SHARED_SETTINGS.limits.docketTextMax), start: at }); dkKeep_(); });
on('dk-qlesson', () => { DKB.open = !DKB.open; dkRedraw_(); });
/* BOOK A LESSON FROM YOUR DOCKET (owner, 1 Dec): a tutor, who it is for (yourself or one of your children; the owner, any family's), the subject
   and level the tutor teaches, and a time in the tutor's free gaps (their `avail`, worked out by the server from their own Docket and lessons:
   booking-tutors.gs tutorAvail_). It is made by addLesson, the one booking path and its price rules; it then shows on both Dockets, one record. */
const DKB = { open: false };
const dkbName_ = c => String((c && typeof c === 'object' ? c.name : c) || '').trim();
const dkbTutors_ = () => ((typeof DATA !== 'undefined' && DATA.tutors) || []).filter(t => t && t.listed !== false && !t.pending && t.title);
/* WHO IT CAN BE FOR: value "payerId|name"; your own name and children's, or (the owner) every family's. */
function dkbWho_() {
  if (may_('owner')) return [].concat(...((DATA.clients || []).map(c => [c.name].concat(c.children || []).map(dkbName_).filter(Boolean)
    .map(k => ({ value: (c.id || '') + '|' + k, text: k === c.name ? k : k + ' (' + c.name + ')' })))));
  return [USER.name].concat(USER.children || []).map(dkbName_).filter(Boolean).map(k => ({ value: '|' + k, text: k }));
}
/* THE TUTOR'S SUBJECTS: their `teaches` ("Maths (GCSE)"), each its subject and level. */
const dkbSubjects_ = t => ((t && t.teaches) || []).map(x => { const m = /^(.*?)\s*\((.*)\)\s*$/.exec(String(x)); return { value: String(x), subject: m ? m[1] : String(x), level: m ? m[2] : '' }; });
/* AN HOUR'S MINUTES, from the day's. */
const DK_HOUR_MIN = DK_DAY_MIN / 24;
/* THE LENGTHS ON OFFER (owner, 1 Dec): the tutor's own range (minHours to maxHours) in half hours; the first offered is the family's usual
   (the median of their lessons' minutes, when inside the range), else the tutor's least. */
function dkbLengths_(t, lessons) {
  const lo = Math.max(1, Math.round((+(t && t.minHours) || 1) * DK_HOUR_MIN)), hi = Math.max(lo, Math.round((+(t && t.maxHours) || (+(t && t.minHours) || 1)) * DK_HOUR_MIN)), half = DK_HOUR_MIN / 2;
  const out = []; for (let m = lo; m <= hi; m += half) out.push(m);
  const v = (lessons || []).map(l => +l.minutes).filter(m => m >= lo && m <= hi).sort((a, b) => a - b), med = v.length ? v[(v.length - 1) >> 1] : null;
  return med != null && out.indexOf(med) >= 0 ? [med].concat(out.filter(m => m !== med)) : out;
}
/* ONE CYCLE OF THE REPEAT (owner, 1 Dec): a weekly booking's free times are a week's (the days list), a daily one's a day. */
const dkbSpan_ = rrule => (/FREQ=DAILY/i.test(String(rrule || '')) ? 1 : SHARED_SETTINGS.days.length);
/* THE TUTOR'S FREE STARTS in one cycle of the repeat, from now: each day (settings `days`) and hour (settings `hours`) where every hour the
   lesson's `mins` touch is in their `avail` and not in `busy`. Pure but for the tutor row. */
function dkbTimes_(t, now, mins, rrule) {
  const av = (t && t.avail) || {}, busy = (t && t.busy) || {}, t0 = dkMin_(String(now || '').slice(0, ISO_DAY_LEN)), at = dkMin_(String(now || '').replace(' ', 'T'));
  if (t0 == null) return [];
  const D = SHARED_SETTINGS.days, need = Math.max(1, Math.ceil((+mins || DK_HOUR_MIN) / DK_HOUR_MIN)), out = [];
  for (let d = 0; d < dkbSpan_(rrule); d++) { const day = dkIso_(t0 + d * DK_DAY_MIN).slice(0, ISO_DAY_LEN), w = (new Date(day + 'T00:00Z').getUTCDay() + D.length - 1) % D.length;
    const free = h => { const c = D[w][0] + String(h).padStart(2, '0'); return !!av[c] && !busy[c]; };
    SHARED_SETTINGS.hours.forEach(h => { const iso = day + 'T' + String(h).padStart(2, '0') + ':00';
      if (Array.from({ length: need }, (_, k) => h + k).every(free) && dkMin_(iso) > at) out.push({ value: iso, text: D[w][1] + ' ' + iso.slice(5, 10) + ' ' + iso.slice(11) }); }); }
  return out;
}
function dkBookBlocks_(now) {
  if (!DKB.open || !(typeof may_ === 'function' && may_('grownUp'))) return [];
  const T = dkbTutors_(), t = T.find(x => x.title === DKB.tutor) || null, subs = dkbSubjects_(t), lens = dkbLengths_(t, DK.lessons), who = dkbWho_();
  const mins = lens.indexOf(+DKB.mins) >= 0 ? +DKB.mins : lens[0], times = dkbTimes_(t, now, mins, DKB.weekly ? '' : 'FREQ=WEEKLY');
  const sel = (k, cap, opts, v, whole) => ({ type: 'field', look: 'dk-qadd-f', cap, blocks: [{ type: 'control', tag: 'select', attrs: { 'data-dkb': k, 'aria-label': cap },
    options: (whole ? [] : [{ value: '', text: '—' }]).concat(opts.map(o => Object.assign({}, o, { on: o.value === v }))) }] });
  return [dkRow_('dk:book', { type: 'text', text: 'Book a lesson' }, [
    sel('tutor', 'Tutor', T.map(x => ({ value: x.title, text: x.title })), DKB.tutor),
    sel('who', 'For', who, DKB.who || (who.length === 1 ? who[0].value : '')),
    sel('subj', 'Subject and level', subs.map(x => ({ value: x.value, text: x.value })), DKB.subj),
    sel('mins', 'How long', lens.map(m => ({ value: String(m), text: (m / DK_HOUR_MIN) + ' h' })), String(mins), true),
    sel('at', t ? (times.length ? 'When (the tutor is free)' : 'The tutor has no free time that long') : 'When (choose a tutor first)', times, DKB.at),
    sel('weekly', 'Repeats', [{ value: '', text: 'Every week until stopped' }, { value: 'once', text: 'Just once' }], DKB.weekly, true),
    { type: 'tiles', tiles: [{ label: 'Book', act: 'dk-book', cls: 'is-submit' }] }], 'dk-book')];
}
DK_SECTIONS.book = (g, now) => dkBookBlocks_(now);
if (typeof document !== 'undefined') document.addEventListener('change', e => { const k = e.target && e.target.getAttribute && e.target.getAttribute('data-dkb');
  if (!k) return; DKB[k] = String(e.target.value || ''); if (k === 'tutor') { DKB.subj = ''; DKB.mins = ''; } if (k === 'tutor' || k === 'mins' || k === 'weekly') { DKB.at = ''; dkRedraw_(); } });
on('dk-book', el => { const card = el.closest('.card');
  if (card) card.querySelectorAll('[data-dkb]').forEach(f => { DKB[f.getAttribute('data-dkb')] = String(f.value || ''); });
  const t = dkbTutors_().find(x => x.title === DKB.tutor), s = dkbSubjects_(t).find(x => x.value === DKB.subj), w = String(DKB.who || '').split('|');
  if (!t || !DKB.who || !DKB.at) { toast('Choose a tutor, who it is for and a time.'); return; }
  el.disabled = true;
  Promise.resolve(api({ action: 'addLesson', personId: (USER && USER.personId) || '', tutor: t.title, tutorId: t.personId || '', payerId: w[0] || '', learner: w.slice(1).join('|'),
    subject: s ? s.subject : '', level: s ? s.level : '', start: DKB.at, minutes: String(+DKB.mins || dkbLengths_(t, DK.lessons)[0]), rrule: DKB.weekly ? '' : 'FREQ=WEEKLY' }))
    .then(d => { el.disabled = false; if (d && d.error) { toast(d.error); return; }
      toast('Booked'); Object.assign(DKB, { open: false, at: '' }); DK.lessons = null; dkLessonsFetch_(); })
    .catch(err => { el.disabled = false; toast(why_(err)); }); });
/* A CARD'S "BOOK" (a tutor's, a subject's, a level's): your Docket's booking, that tutor (or subject) filled in. Signed out: sign in first. */
function dkBookWith_(d) {
  d = d || {};
  if (!(typeof USER !== 'undefined' && USER)) { toast('Sign in to book: lessons are booked from your Docket.'); go('account'); return; }
  const t = d.tutor ? dkbTutors_().find(x => x.title === d.tutor) : null;
  Object.assign(DKB, { open: true, tutor: t ? t.title : DKB.tutor, at: '' });
  const want = [d.subject, d.level].filter(Boolean).join(' ').toLowerCase(), s = want && t ? dkbSubjects_(t).find(x => x.value.toLowerCase().indexOf(want) >= 0) : null;
  DKB.subj = s ? s.value : '';
  finderSet_(FINDERS.stuff, { filters: [{ field: DOOR_FIELD, value: 'Docket' }], show: true }); go('stuff');
}
document.addEventListener('change', e => {
  const el = e.target, at = el && el.getAttribute && el.getAttribute('data-dkf');
  if (at == null) return;
  if (!dkTick_(dkLoad_(), +at, el.checked, dkNow_())) return;
  dkKeep_();
});
document.addEventListener('keydown', e => { const c = e.target && e.target.classList;
  if (e.key !== 'Enter' || !c || !c.contains('dk-qadd') || typeof ACTIONS === 'undefined' || !ACTIONS['dk-qadd']) return;
  e.preventDefault(); ACTIONS['dk-qadd'](e.target); });
