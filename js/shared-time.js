/* @family. — js/shared-time.js HIS DAY, ROTATIONS AND OCCURRENCES: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once (the glob finds each piece, not a person) */
/* ---------- from js/map.js ---------- */
/* A DATE OR DATE-TIME (seconds and zone past the minute read past) AS MINUTES SINCE 1970: the one reader of a stamp. */
const tickMin_ = v => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?$/.exec(String(v == null ? '' : v).trim().slice(0, ISO_MIN_LEN)); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) / 6e4 : null; };
/* A DAY'S MINUTES and THE WEEK'S DAYS, from the one days list (settings `days`): .ics BYDAY codes are each name's first two letters. */
const TICK_DAY_MIN = 24 * 60, TICK_BYDAY = SHARED_SETTINGS.days.map(([, d]) => d.slice(0, 2).toUpperCase());
const tickIso_ = m => new Date(m * 6e4).toISOString().slice(0, ISO_MIN_LEN);
const tickEv_ = i => !!i && tickMin_(whenRead_(i).start) != null;
/* ONE WHEN (owner, 9 Dec: a task's due date and a lesson's time are the same field). A task's time is its one field `when`, read only by
   whenRead_ and written only by whenWrite_ (tools/checks/when-one.js finds any other read). `when` holds:
     'YYYY-MM-DD' or 'YYYY-MM-DDTHH:MM'   one moment: a date-time, or any moment of a calendar repeat (rrule, or unit week/month with `on`), is
                                          its start (it is at that time, an event); a bare date with no repeat is its day (due that day, a
                                          deadline: a repeat's day orders it (tickOrder_), but is never its due day (tickDueOf_)
     ['YYYY-MM-DDTHH:MM', ...]            its listed dates (a lesson's booked dates)
     { start, dates, day }                more than one of those at once (a lesson's rule and its booked dates)
   whenRead_ gives { start, dates, day } (null, [], null when none); whenWrite_ writes the shortest form that reads back the same. The old names
   (`start`, `dates`, `date`, `due`) are never read: the job when-one-9dec moved every row (proven 9 Dec; none left on them), and whenWrite_
   drops them. The repeat rule stays its own fields: `when` says when, the rule how often. because: should.once+word:time */
const WHEN_OLD_ = ['start', 'dates', 'date', 'due'];
const whenHas_ = v => v != null && v !== '';
const whenTimed_ = v => /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(String(v == null ? '' : v).trim());
function whenRead_(x) {
  const wr = { start: null, dates: [], day: null };
  if (!x || typeof x !== 'object') return wr;
  const w = x.when;
  if (!whenHas_(w)) return wr;
  if (Array.isArray(w)) wr.dates = w.filter(whenHas_);
  else if (typeof w === 'object') { if (whenHas_(w.start)) wr.start = w.start; wr.dates = [].concat(w.dates || []).filter(whenHas_); if (whenHas_(w.day)) wr.day = w.day; }
  else if (whenTimed_(w) || rruleOf_(x)) wr.start = w; else wr.day = w;
  return wr;
}
/* x given its when `w` ({ start, dates, day }), in place: the old names gone, `when` in the shortest form that whenRead_ reads back as `w`. Set the
   repeat rule first (a bare date is a start only on a repeat). Returns x. */
function whenWrite_(x, w) {
  WHEN_OLD_.forEach(f => { delete x[f]; }); delete x.when;
  const s = w && whenHas_(w.start) ? w.start : null, d = w && Array.isArray(w.dates) ? w.dates.filter(whenHas_) : [], y = w && whenHas_(w.day) ? w.day : null;
  if (s == null && !d.length && y == null) return x;
  if (s != null && !d.length && y == null && (whenTimed_(s) || rruleOf_(x))) x.when = s;
  else if (y != null && s == null && !d.length && !whenTimed_(y) && !rruleOf_(x)) x.when = y;
  else if (d.length && s == null && y == null) x.when = d;
  else x.when = Object.assign({}, s != null ? { start: s } : {}, d.length ? { dates: d } : {}, y != null ? { day: y } : {});
  return x;
}
/* A WHEN IN ITS FORM: a day or moment, a list of moments, or { start, dates, day } of those. */
const whenOk_ = v => { const m = t => TASK_FORM_.moment.test(String(t).replace(' ', 'T')); if (Array.isArray(v)) return v.every(m);
  if (v && typeof v === 'object') return Object.keys(v).every(k => ['start', 'dates', 'day'].indexOf(k) >= 0) && (v.start == null || m(v.start)) && (v.day == null || m(v.day)) && (v.dates == null || (Array.isArray(v.dates) && v.dates.every(m)));
  return m(v); };
/* ONE REPEAT RULE (owner, 3 Dec; NO PARTS OF THE DAY, owner, 9 Dec): a task comes back every N hours, days or weeks, or on a calendar rule;
   only exact times and repeats, no morning, afternoon or evening and no day-part cycles. because: should.once+persons (a person does some
   things again and again; one rule, one sense) */
/* THE TASK'S LIST KIND (kinds.json task.list; owner, 9 Dec: all tasks are equal): LIST_KINDS on the backend, ITEM_KINDS on the site; the one reader of it here. */
const tickListKind_ = () => ((typeof LIST_KINDS === 'object' && LIST_KINDS.task) || (((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {}).task || {}).list || {});
const tickRepRule_ = () => (tickListKind_().repeatRule || {});
/* THE RULE IS DATA (kinds.json docket.list.repeatRule; refactor round 1 c): each unit, old word and simple RRULE FREQ is a number of hours. */
/* ONE REPEAT FORMAT (refactor 3c, 7 Dec; docs/derive.md "One repeat format"): { every: N, unit, on } on the item. `unit` hour, day and week
   are fixed periods ( `every: N` alone is N hours); 'week' with `on` (weekdays, MO..SU) and 'month' with `on` (days of the month) are
   calendar rules and keep real dates (rent, bills): they are read as the RRULE they are (rruleOf_). */
/* THE REPEAT UNITS: the docket's `unit` field's options in kinds.json (hour, day, week, month), never typed here. */
const REPEAT_UNITS_ = () => ((tickListKind_().fields || []).find(F => F.f === 'unit') || {}).options || [];
const repeatOn_ = i => (Array.isArray(i && i.on) ? i.on : i && i.on != null && i.on !== '' ? String(i.on).split(',') : []).map(x => String(x).trim().toUpperCase()).filter(Boolean);
const repeatCal_ = i => !!(i && i.unit && (i.unit === 'month' || (i.unit === 'week' && repeatOn_(i).length)));
/* ONE REPEAT, ONE READER (owner, 9 Dec: "Repeat is ONE detail any task can have, the same everywhere"): repeatRead_ is the only reader of a
   task's repeat (its `every`, `unit`, `on`, and the old `rrule`, `repeat`, `again`); repeatWrite_ the only writer. It gives null (no repeat)
   or { hours, min, rule }: a fixed repeat every `hours` hours (`min` minutes: unit hour, day, week), or a calendar
   rule (`rule`, an RRULE: week or month with `on`, or an rrule that is not a simple FREQ). tools/checks/repeat-reader.js finds any other reader.
   THE ANCHOR (owner, 9 Dec): a fixed repeat counts from the start the person chose (every 5 hours from 09:00: 09:00, 14:00, 19:00, 00:00, …);
   with no start, from 00:00 at the start of the day (00:00, 05:00, 10:00, 15:00, 20:00, and again from 00:00), repeatAt_. */
const TICK_HOUR_MIN = 60; // because: world:standards (an hour is 60 minutes)
function repeatRead_(i) {
  if (!i || typeof i !== 'object') return null;
  const Q = tickRepRule_(), U = u => (u == null ? null : +u > 0 ? +u : null), on = repeatOn_(i);
  const N = Math.max(1, Math.floor(+i.every) || 1), cal = repeatCal_(i);
  /* the one add-task form's monthly and yearly (kinds.json task repeat) are calendar rules (a word naming an RRULE, repeatRule.words), read here like any. */
  const wr = (w => (/^FREQ=/.test(w) ? w : ''))(String((Q.words || {})[String(i.repeat || '').toLowerCase()] || ''));
  const rule = i.rrule ? String(i.rrule) : wr ? wr : !cal ? '' : i.unit === 'month' ? 'FREQ=MONTHLY' + (N > 1 ? ';INTERVAL=' + N : '') + (on.length ? ';BYMONTHDAY=' + on.join(',') : '')
    : 'FREQ=WEEKLY' + (N > 1 ? ';INTERVAL=' + N : '') + ';BYDAY=' + on.join(',');
  let hours = null;
  if (i.unit && REPEAT_UNITS_().indexOf(String(i.unit)) >= 0) hours = cal ? null : N * (U((Q.units || {})[i.unit]) || 0);
  else if (+i.every > 0) hours = +i.every;
  else if (i.again === true && Q.again) hours = U(Q.again);
  else if (Object.prototype.hasOwnProperty.call(Q.words || {}, String(i.repeat || '').toLowerCase()) && !wr) hours = U(Q.words[String(i.repeat || '').toLowerCase()]);
  else { const R = rule.toUpperCase(), F = /FREQ=([A-Z]+)/.exec(R), u = F && (Q.freq || {})[F[1]], k = Math.max(1, +((/INTERVAL=(\d+)/.exec(R) || [])[1]) || 1);
    if (i.rrule && u && !(Q.freqNot || []).some(x => R.indexOf(x) !== -1) && !i.learners && !i.tutorId) hours = U(u) * k; }
  if (!(hours > 0)) hours = null;
  return hours == null && !rule ? null : { hours, min: hours == null ? null : Math.round(hours * TICK_HOUR_MIN), rule }; }
/* the shortest repeat fields that repeatRead_ reads back as `r` (null clears it): a fixed repeat as `every` N `unit`, a rule as `rrule`. */
function repeatWrite_(x, r) {
  ['every', 'unit', 'on', 'rrule', 'repeat', 'again'].forEach(f => delete x[f]);
  if (!r) return x;
  if (r.hours == null || r.rule) { x.rrule = String(r.rule); if (r.hours == null || (repeatRead_(x) || {}).hours === r.hours) return x; }
  const h = r.hours, W = 7 * 24;
  if (h % W === 0) { x.every = h / W; x.unit = 'week'; }
  else if (h % 24 === 0) { x.every = h / 24; x.unit = 'day'; }
  else { x.every = h; x.unit = 'hour'; }
  return x; }
/* THE ANCHOR RULE (owner, 9 Dec), the one place: the minute the occurrence in force at `now` began, for a fixed repeat; null when none
   (no repeat, a calendar rule, or before its start). From the chosen start; with none, from 00:00 of the day (a period that is a whole number
   of days, or divides the day, runs on from 1970-01-01 00:00, the same thing). */
const repeatAnchor_ = (x, P, t) => { const s = tickMin_(whenRead_(x).start); return s != null ? s : P % TICK_DAY_MIN === 0 || TICK_DAY_MIN % P === 0 ? 0 : Math.floor(t / TICK_DAY_MIN) * TICK_DAY_MIN; };
function repeatAt_(x, now) {
  const r = repeatRead_(x), t = tickMin_(now); if (!r || r.min == null || t == null) return null;
  const P = r.min, A = repeatAnchor_(x, P, t);
  return t < A ? null : A + Math.floor((t - A) / P) * P; }
/* WHICH OF THE DAY'S OCCURRENCES (owner, 9 Dec: no parts of the day, only exact times): the occurrence in force at `now` counted from the
   first of its own day, 1 on; 1 for anything that does not come back within a day. Read from the task's own times (repeatAt_), never a
   part of the day: every 8 hours from 00:00 is 1 at 00:00, 2 at 08:00, 3 at 16:00 (the first meal is 1). { day, n }. */
function tickNth_(x, now) {
  const t = tickMin_(now), r = repeatRead_(x), a = repeatAt_(x, now), d = v => tickIso_(v).slice(0, ISO_DAY_LEN);
  if (t == null) return { day: String(now || '').slice(0, ISO_DAY_LEN), n: 1 };
  if (a == null || !r || r.min >= TICK_DAY_MIN) return { day: d(a != null ? a : t), n: 1 };
  const P = r.min, A = repeatAnchor_(x, P, t), d0 = Math.floor(a / TICK_DAY_MIN) * TICK_DAY_MIN, first = A >= d0 ? A : A + Math.ceil((d0 - A) / P) * P;
  return { day: d(a), n: Math.floor((a - first) / P) + 1 }; }
/* a calendar rule's parts ({ FREQ, INTERVAL, BYDAY, … }), from the one reader: tickOccur_ and a lesson's lessonOccurPure_ read it. */
const repeatRule_ = x => { const r = {}; rruleOf_(x).toUpperCase().replace(/^RRULE:/, '').split(';').forEach(p => { const k = p.split('='); if (k[0] && k[1]) r[k[0].trim()] = k[1].trim(); }); return r; };
function rruleOf_(i) { const r = repeatRead_(i); return r ? r.rule : ''; }
const every_ = i => { const r = repeatRead_(i); return r ? r.hours : null; };
/* HOW LONG IT KEEPS RUNNING BY ITSELF (refactor 3c, 7 Dec): `lasts` in minutes, once `runs` (still read; the owner's moved by lasts-7dec). */
const lasts_ = it => Math.max(0, +((it && (it.lasts != null && it.lasts !== '' ? it.lasts : it.runs)) || 0) || 0);
/* ONE TIME OF DAY (refactor 3d, 7 Dec): `at` (HH:MM), once `time` (still read; the owner's moved by at-7dec). An event's moment is `start`,
   a one-off's due day `date`. */
const atOf_ = it => String((it && (it.at != null && it.at !== '' ? it.at : it.time)) || '');
/* AN AREA FROM A TITLE'S PREFIX (refactor 3e, 7 Dec): "Car: book the service" is in the area Car. One capitalised word and a colon before the
   words; read at read time (the Docket's facet dkArea), never stored, the title as written. '' when none. */
const taskArea_ = it => { const m = /^\s*([A-Z][A-Za-z]{1,15}):\s+\S/.exec(String((it && it.title) || '')); return m ? m[1] : ''; };
const tickRep_ = i => every_(i) != null; /* one repeat rule (owner, Mark 1). because: should.once */
/* AN END DATE (Mark 2, items 5 and 7): anything that repeats may stop. `end` is a day (YYYY-MM-DD, through its last minute) or a moment; no
   occurrence is after it (tickOccur_), and a repeat with no start is not due after it (tickEnded_). The one time model of a task is tickOccur_'s:
   start, minutes, repeat (every or rrule), exceptions (exdate, moved, rdate) and end. because: word:time (things are in a place at a time) */
/* A LESSON'S END stays on its own billing path (core-price.js priceDates_) for now: tasks only (Mark 2, item 5: lessons not moved). */
const tickLesson_ = i => !!i && (i.kind === 'lesson' || Array.isArray(i.learners) || !!i.tutorId);
/* ONE END FOR EVERYTHING (owner, 7 Dec: a lesson that has ended is over, whatever dates it still lists): a lesson's `end` bounds it as a task's does. */
const tickEnd_ = i => { const v = String((i && i.end) || '').trim(), m = tickMin_(v); return m == null ? null : ISO_DAY_RE.test(v) ? m + TICK_DAY_MIN - 1 : m; };
const tickEnded_ = (i, now) => { const e = tickEnd_(i), t = tickMin_(now); return e != null && t != null && t > e; };
/* A TRACK IS AT AN EXACT TIME ('n@HH:MM=plan', owner, 9 Dec: no parts of the day): the tracks in force at `now` are those of the latest
   time of the item's tracks at or before now's time of day (before the first, the last, from the day before). */
const tickTrackOf_ = (it, now) => { const T = (Array.isArray(it && it.tracks) ? it.tracks : []).map(s => /^(\d+)@(\d\d:\d\d)=(.+)$/.exec(String(s))).filter(Boolean);
  const hm = String(now || '').slice(11, 16), ts = [...new Set(T.map(m => m[2]))].sort(), at = ts.filter(x => x <= hm).pop() || ts[ts.length - 1];
  return T.filter(m => m[2] === at).map(m => ({ step: +m[1], id: m[3] })); };
/* A TASK HAS NO PARTS (owner, 3 Dec: "each prayer its own item"): each thing a person does is its own task, so an item's `steps` are read as
   tasks of their own straight after it, in the plan's order: each its full text as its title and every other field of the item (its repeat is its own property),
   and the readings its tracks give at its number ('n@HH:MM=plan', from 1); tracks at no step stay with the item. Pure and lossless: the old
   nested cell reads flat (js/view.js kindAsks_), and the backend writes it flat (access-job-docketFlat3Dec.gs, docket_inbox). because: site.holds+persons */
/* A STEP'S OWN FIELDS (kinds.json docket list.own): what the parent held that is not when it comes back stays with no step (owner, 4 Dec: each step carries only its own). */
/* EACH PICK ITS OWN ITEM (owner, 6 Dec: like the reading tracks): a rotating line that names every group (`of: "*"`) is one item per group
   of its list, in the pool's order, and an item with several reading tracks is one item per track; each keeps the line's id with its own
   end, so each is ticked alone. Nothing is stored: the line stays one line in the cell. The picks are still chosen together (tickRot_ reads the
   sibling items, the lead's style shared), exactly as the line chose them (tickRotAll_). The rule is the list's data (kinds.json docket
   list.each: the kinds of expansion). because: should.once+persons */
/* A POOL'S GROUPS (its spec's `by`, else `group`), each once in the order its named rows give them: the one reading of a rotating pool. */
const tickPoolGroups_ = P => { const by = ((P || {}).spec || {}).by || 'group'; return [...new Set(((P || {}).rows || []).filter(r => r && r.name && r[by]).map(r => String(r[by])))]; };
const TICK_EACH_ = () => { try { return (((KINDS_()['task'] || {}).list || {}).each) || []; } catch (e) { return []; } };
const tickSlug_ = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function tickEach_(x) {
  const E = TICK_EACH_();
  if (E.indexOf('rotate') !== -1 && x && x.rotate && String(x.of).trim() === '*' && typeof TICK_POOLS === 'object' && TICK_POOLS[x.rotate] && Array.isArray(TICK_POOLS[x.rotate].rows)) {
    const groups = tickPoolGroups_(TICK_POOLS[x.rotate]);
    if (groups.length) return groups.map(g => Object.assign({}, x, { of: g, group: g, line: x.id != null ? String(x.id) : String(x.title || '') }, x.id != null ? { id: String(x.id) + '-' + tickSlug_(g) } : { title: String(x.title || '') + ' · ' + g }));
  }
  const T = Array.isArray(x && x.tracks) ? x.tracks.map(String) : [];
  /* ONE CARD PER PLAN (owner, 7 Dec: nine numbered empty cards): a reading task with tracks of several plans is one item per plan, its tracks
     that plan's, named for the plan ("Bible"), keyed by the task and the plan so each is ticked alone; never a "· N". because: should.once+persons */
  const plan = t => (/=(.+)$/.exec(t) || [])[1] || '', ids = [...new Set(T.map(plan).filter(Boolean))];
  if (E.indexOf('tracks') !== -1 && ids.length > 1 && !Array.isArray(x.steps)) {
    const base = x.id != null ? String(x.id) : tickSlug_(String(x.title || '').split('\n')[0]);
    return ids.map(id => Object.assign({}, x, { tracks: T.filter(t => plan(t) === id), line: base, plan: id, id: base + '-' + id, title: tickPlanName_(id) })); }
  return [x];
}
/* the site's draw only (js/view.js kindAsks_): never a cell written, so nothing new is stored */
const tickEachAll_ = items => { const out = [].concat(...(Array.isArray(items) ? items : []).map(tickEach_));
  /* each pick knows its siblings (never stored, never sent: not enumerable), so its shared choice is read as the line chose it (tickShare_). */
  out.forEach(x => { if (x && x.rotate && x.line != null) Object.defineProperty(x, '_each', { value: out, enumerable: false, configurable: true }); });
  return out; };
/* THE CHOICE A LINE'S PICKS SHARE, DERIVED (owner, 6 Dec: [Meal: bowl], [Workout: part 2]): a pick of a rotating line is said with what all
   its picks share, the line's own name and, where its list shares a style (kinds.json docket list.rotate `share`), the style the lead chose
   (tickRot_), else which of the day's occurrences it is (tickNth_). Read at each draw from the line, the pools and the time; nothing is stored. because: should.once+persons */
function tickShare_(x, now) {
  if (!x || !x.rotate || x.line == null || typeof TICK_POOLS !== 'object' || !TICK_POOLS[x.rotate]) return '';
  const P = TICK_POOLS[x.rotate], S = P.spec || {};
  const sib = Array.isArray(x._each) && x._each.indexOf(x) !== -1 ? x._each
    : tickPoolGroups_(P).map(g => (String(g) === String(x.of) ? x : Object.assign({}, x, { of: g })));
  const name = String(x.title || '').split(' · ')[0];
  const v = S.share ? ((tickRot_(sib, sib.indexOf(x), now) || {}).style || '') : text_('dk-part-n', { n: tickNth_(x, now).n });
  return name && v ? name + ': ' + v : '';
}
/* ONE TASK SCHEMA, ONE VALIDATOR (refactor 3a, 7 Dec): the schema is kinds.json docket.list `fields` (each `f` and `type`); taskFaults_ is
   the one check on write (backend items.gs ITEM_HOOKS_.todo refuses a cell with any): an item that is not an object, or has no title.
   The rest is flagged, never refused, so nothing of the owner's is lost (taskFlags_): a date, time or moment not in its form, a number
   that is not one, a list that is not a list, a key the schema does not name.
   taskRead_ is the one place old forms become the current one on read: nested steps flat (tickFlat_), each pick its own (tickEachAll_),
   `options` read as `list` (TASK_OLD_). Pure, shared by the site and the backend. because: should.once */
const TASK_OLD_ = { options: 'list' };
const TASK_FORM_ = { date: /^\d{4}-\d{2}-\d{2}$/, time: /^\d{2}:\d{2}$/, moment: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/ };
function taskFaults_(it) {
  if (!it || typeof it !== 'object' || Array.isArray(it)) return ['not an item'];
  return typeof it.title !== 'string' || !it.title.trim() ? ['no title'] : [];
}
function taskFlags_(it, fields, kept) {
  if (!it || typeof it !== 'object') return [];
  const known = {}, out = []; (kept || []).forEach(k => { known[k] = 1; });
  (Array.isArray(fields) ? fields : []).forEach(F => { known[F.f] = 1; const v = it[F.f];
    if (v == null || v === '' || F.f === 'title') return;
    if (F.type === 'when' && !whenOk_(v)) out.push(F.f + ' is not a when');
    else if (TASK_FORM_[F.type] && !TASK_FORM_[F.type].test(String(v))) out.push(F.f + ' is not a ' + F.type);
    else if (F.type === 'number' && !isFinite(+v)) out.push(F.f + ' is not a number');
    else if (F.type === 'titles' && !Array.isArray(v) && typeof v !== 'string') out.push(F.f + ' is not a list'); });
  return out.concat(Object.keys(it).filter(k => !known[k] && k.charAt(0) !== '_' && k !== 'line').map(k => k + ' is not in the schema'));
}
function taskRead_(items) {
  return tickEachAll_(tickFlat_((Array.isArray(items) ? items : []).map(it => { if (!it || typeof it !== 'object') return it;
    const o = Object.assign({}, it); Object.keys(TASK_OLD_).forEach(k => { if (k in o) { if (o[TASK_OLD_[k]] == null) o[TASK_OLD_[k]] = o[k]; delete o[k]; } }); return o; })));
}
function tickFlat_(items) {
  return [].concat(...(Array.isArray(items) ? items : []).map(x => {
    if (!x || typeof x !== 'object' || !Array.isArray(x.steps)) return [x];
    const S = x.steps.map(String).filter(s => s.trim()), T = Array.isArray(x.tracks) ? x.tracks.map(String) : [];
    const n = t => { const m = /^(\d+)@/.exec(t); return m ? +m[1] : 0; }, head = Object.assign({}, x), when = {};
    delete head.steps; delete head.tracks;
    Object.keys(x).forEach(f => { if (!(f in head) || (tickListKind_().own || []).indexOf(f) >= 0) return; when[f] = x[f]; }); /* only when it comes back is shared; no parent pill (owner, 4 Dec). because: site.holds+persons (each person's thing, its words and time) */
    return [].concat(S.map((s, i) => { const y = Object.assign(x.id != null ? { id: String(x.id) + '-s' + (i + 1) } : {}, { title: s }, when), tr = T.filter(t => n(t) === i + 1);
      if (tr.length) y.tracks = tr; return y; }));
  }));
}
/* POSITION BY TIME (task, 1 Dec; because: world+persons (each change is from one time to a time after it): no tick moves anything, so a rotation's row and a reading's passage are worked out
   from time alone: the count of the item's occurrences since its own `start` (its rrule, tickOccur_), else of its repeats or days since then;
   with no start, since 1970-01-01. Nothing stored; it changes only when time does. */
const tickCount_ = (it, now) => { const w = whenRead_(it), t = tickMin_(now), s = tickMin_(w.start);
  if (t == null) return 0;
  if (s != null && rruleOf_(it)) return Math.max(0, tickOccur_(it, s, t).length - 1);
  const t0 = s == null ? 0 : s, d = Math.floor(t / TICK_DAY_MIN) - Math.floor(t0 / TICK_DAY_MIN);
  if (!tickRep_(it)) return Math.max(0, d);
  const P = repeatRead_(it).min; return Math.max(0, Math.floor((t - repeatAnchor_(it, P, t)) / P)); }; /* occurrences since the anchor (repeatAt_'s rule): the chosen start, else 00:00 */
/* A PLAN'S PASSAGE (owner, 3 Dec; because: persons): its parts opened into chapters in order ([file, chapter]); passage k is one chapter, or, with
   `cuts` (where each passage starts), the chapters from cuts[k] to the next cut. Past the last: from the first again for a `loop`, else read to the end. */
const tickChapters_ = p => [].concat(...(Array.isArray(p && p.parts) ? p.parts : []).map(q => { const o = []; for (let c = +q[1]; c <= +q[2]; c++) o.push([String(q[0]), c]); return o; }));
/* ON THE ONE ENGINE (owner's queue, 8 Dec: Docket on one engine): a plan's passages are a list like any other, picked by pickRank_ at place n;
   a plan with no `loop` carries the `once` rule (past its last row, nothing: read to the end). */
const tickPassage_ = (p, n) => { const C = tickChapters_(p), cut = Array.isArray(p && p.cuts) && p.cuts.length ? p.cuts.map(Number) : null;
  const rows = (cut || C).map((_, k) => ({ name: String(k + 1), at: cut ? C.slice(cut[k], k + 1 < cut.length ? cut[k + 1] : C.length) : [C[k]] }));
  const r = pickRank_(rows, { n, rules: p && p.loop ? [] : [{ kind: 'once' }] })[0]; return r ? { at: r.at, done: false } : { at: [], done: true }; };
/* THE BLOCK'S READINGS: each track set for the block now, its plan (the person's own `plans`, by id) and its passage at the plan's place (tickPlanN_). */
const tickReadings_ = (it, now, cell, ticks) => { const plans = cell && Array.isArray(cell.plans) ? cell.plans : [];
  return tickTrackOf_(it, now).map(t => { const p = plans.find(x => x && String(x.id) === t.id);
    return Object.assign({ step: t.step, id: t.id, name: p ? String(p.name || t.id) : t.id, known: !!p }, p ? tickPassage_(p, tickPlanN_(p, it, now, t.id, ticks)) : { at: [], done: false }); }); };
/* A PLAN ADVANCES ONLY WHEN TICKED (owner, 7 Dec: an unticked chapter repeats): its place is the chapters read before (`read`, set once
   from what the person said they had read) plus this plan's ticks since (`ticks`, the count of its card's ticked occurrences before the one
   in hand). Time decides when the card is due, never which chapter it shows. because: persons+word:time (a change is a thing done) */
const tickPlanN_ = (p, it, now, id, ticks) => Math.max(0, Math.floor(+(p && p.read)) || 0) + Math.max(0, Math.floor(+ticks) || 0);
/* A PLAN'S NAME for its card (the person's own `plans`), else its id. */
const tickPlanName_ = id => { try { const c = typeof tickCellOf_ === 'function' ? tickCellOf_() : null, p = c && Array.isArray(c.plans) ? c.plans.find(x => x && String(x.id) === id) : null; return p && p.name ? String(p.name) : id; } catch (e) { return id; } };
/* `o.span` 'rule' (a lesson's way, backend/booking.gs lessonOccurPure_): `ruleTo` bounds the rule's own occurrences, not where a move takes
   them; a one-off is kept whatever the window; an RDATE is kept up to `rdateTo`. Without it, every occurrence is kept within [from, to]. */
function tickOccur_(it, from, to, o) {
  const w = whenRead_(it), s = tickMin_(w.start), r = repeatRule_(it), list = v => (Array.isArray(v) ? v : []);
  if (s == null) return [];
  const step = Math.max(1, Math.floor(+r.INTERVAL) || 1), count = Math.max(0, Math.floor(+r.COUNT) || 0);
  const um = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/.exec(r.UNTIL || ''), until = um ? Date.UTC(+um[1], +um[2] - 1, +um[3], um[4] ? +um[4] : 23, um[5] ? +um[5] : 59) / 6e4 : null;
  const ex = new Set(list(it.exdate).map(tickMin_)), moved = {}, got = [], seen = new Set(), end = tickEnd_(it); /* sets: each date asked once, not every cancelled or found date read for it */
  list(it.moved).forEach(x => { const p = String(x).split('='), a = tickMin_(p[0]), b = tickMin_(p[1]); if (a != null && b != null) moved[a] = b; });
  /* because: word:time (a docket item's occurrences, in time order) */
  const span = !!(o && o.span === 'rule'), ruleTo = span && o.ruleTo != null ? o.ruleTo : Infinity, rdateTo = span && o.rdateTo != null ? o.rdateTo : Infinity;
  const keep = (m, how) => { if (ex.has(m)) return; if (span && (how === 'rdate' ? m > rdateTo : how !== 'one' && m > ruleTo)) return;
    const n = moved[m] != null ? moved[m] : m; if ((span || (n >= from && n <= to && (end == null || n <= end))) && !seen.has(n)) { seen.add(n); got.push(n); } };
  const days = (r.BYDAY || '').split(',').map(d => TICK_BYDAY.indexOf(d.trim().slice(-2))).filter(d => d >= 0).sort((a, b) => a - b);
  const gap = r.FREQ === 'HOURLY' ? 60 * step : r.FREQ === 'DAILY' ? TICK_DAY_MIN * step : r.FREQ === 'WEEKLY' ? 10080 * step : 0, far = to + 31 * TICK_DAY_MIN;
  const rp = rruleOf_(it) ? null : repeatRead_(it), P = rp && rp.min; /* the one repeat reader (repeatRead_) */
  /* A LESSON'S BOOKED DATES ARE ITS DATES (owner's lessons, 6 Dec): one that lists `dates` meets on those (moved, cancelled kept as listed),
     never also on its rule, and none after its end; one place says it for the Docket and its order (learn.js reads the same). because: word:time+should.once */
  if (tickLesson_(it) && w.dates.length) { w.dates.map(v => tickMin_(v)).forEach(m => { if (m != null) keep(m, 'one'); }); return got.sort((a, b) => a - b); }
  if (r.FREQ === 'MONTHLY') { /* MONTHLY ON A DAY OF THE MONTH (owner, 5 Dec: bills on the 25th, rent on the last day; RFC 5545 BYMONTHDAY, -1 the
     last day): from the start's month, every INTERVAL months, at the start's time of day; a day the month lacks (the 31st in April) is no
     occurrence, as RFC 5545 says; -1 is always the month's own last day (28 or 29 February). because: word:time+world:standards */
    const d0 = new Date(s * 6e4), tod = s % TICK_DAY_MIN, md = (r.BYMONTHDAY || String(d0.getUTCDate())).split(',').map(x => Math.floor(+x)).filter(x => x && Math.abs(x) <= 31);
    for (let k = 0, n = 0; k < 2400; k += step) {
      const y = d0.getUTCFullYear(), mo = d0.getUTCMonth() + k, len = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(), first = Date.UTC(y, mo, 1) / 6e4;
      if (first > far || (until != null && first > until)) break;
      let stop = false;
      md.map(d => (d < 0 ? len + d + 1 : d)).filter(d => d >= 1 && d <= len).sort((a, b) => a - b).forEach(d => { if (stop) return; const m = first + (d - 1) * TICK_DAY_MIN + tod;
        if (m < s) return; if ((until != null && m > until) || (count && n >= count) || m > far) { stop = true; return; } n++; keep(m); });
      if (stop) break;
    }
  }
  else if (r.FREQ === 'YEARLY') { /* YEARLY ON THE START'S DAY (owner, 5 Dec: a birthday every year, on the day): from the start's year, every INTERVAL
     years, at its month, day and time; 29 February in a year without one falls on 1 March, the day the age is reached in UK law, so it is
     never missed. because: word:time+world:standards */
    const d0 = new Date(s * 6e4), tod = s % TICK_DAY_MIN, y0 = d0.getUTCFullYear(), mo = d0.getUTCMonth(), dd = d0.getUTCDate();
    const yf = Math.max(y0, new Date(from * 6e4).getUTCFullYear() - 1), y1 = new Date(far * 6e4).getUTCFullYear();
    for (let y = y0 + Math.ceil((yf - y0) / step) * step; y <= y1; y += step) {
      const m = Date.UTC(y, mo, dd) / 6e4 + tod, n = (y - y0) / step;
      if ((until != null && m > until) || (count && n >= count)) break;
      if (m >= s) keep(m);
    }
  }
  else if (!gap && P > 0) { /* EVERY N (repeatRead_), ANCHORED AT ITS START (owner, 9 Dec: every 5 hours from 09:00 is 09:00, 14:00, 19:00, …): s, s + P, s + 2P, … */
    for (let m = s + Math.max(0, Math.floor((from - s) / P) - 1) * P; m <= far; m += P) keep(m); }
  else if (!gap) keep(s, 'one');
  else {
    const d0 = Math.floor(s / TICK_DAY_MIN), mon = d0 - ((d0 + 3) % 7), tod = s - d0 * TICK_DAY_MIN, wk = r.FREQ === 'WEEKLY', ds = wk ? (days.length ? days : [(d0 + 3) % 7]) : [0];
    const base = wk ? mon * TICK_DAY_MIN + tod : s, skip = count ? 0 : Math.max(0, Math.floor((from - 31 * TICK_DAY_MIN - base) / gap));
    for (let k = skip, n = 0; k < skip + 20000; k++) {
      const b = base + k * gap;
      if (b > far || (until != null && b > until + 10080)) break;
      let stop = false;
      for (const d of ds) {
        const m = b + d * TICK_DAY_MIN;
        if (m < s) continue;
        if ((until != null && m > until) || (count && n >= count) || m > far) { stop = true; break; }
        n++; keep(m);
      }
      if (stop) break;
    }
  }
  list(it.rdate).map(tickMin_).forEach(m => { if (m != null) keep(m, 'rdate'); });
  return got.sort((a, b) => a - b);
}
/* WHICH OCCURRENCE IS IN HAND at `now`: the last today that has begun, else the next (within a year and a bit); '' when none is left. Pure. */
function tickSlot_(it, now) {
  const t = tickMin_(now), d0 = t == null ? null : Math.floor(t / TICK_DAY_MIN) * TICK_DAY_MIN;
  if (t == null) return '';
  const o = tickOccur_(it, d0, t + 400 * TICK_DAY_MIN), cur = o.filter(m => m <= t).pop(), next = o.find(m => m > t);
  return cur != null ? tickIso_(cur) : next != null ? tickIso_(next) : '';
}
/* because: persons (what he needs now comes first) */
function tickSort_(items, now, leaves) {
  now = String(now || '');
  items = items || [];
  /* UNKNOWN MINUTES ARE NOT 0 (owner, 28 Nov), NOR A PICKED NUMBER (owner, 30 Nov): the median of the known minutes of items of its own kind
     (repeating, event, one-off), else of every item; none known at all, 0. */
  const tickKind_ = it => (tickEv_(it) ? 'e' : tickRep_(it) ? 'r' : 'o'), known = it => it && it.minutes !== '' && it.minutes != null && isFinite(+it.minutes);
  /* because: should.once (an unknown time is the median of known ones, never a made-up number) */
  const med = a => { const v = a.map(Number).sort((x, y) => x - y), n = v.length; return n ? (n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
  const medAll = med(items.filter(known).map(it => it.minutes)) || 0, medOf = {};
  [...new Set(items.map(tickKind_))].forEach(k => { const m = med(items.filter(it => known(it) && tickKind_(it) === k).map(it => it.minutes)); medOf[k] = m == null ? medAll : m; });
  const unknownMin = it => medOf[tickKind_(it)];
  const day = now.slice(0, ISO_DAY_LEN), hm = v => { const m = /^(\d{1,2}):(\d\d)$/.exec(String(v == null ? '' : v).trim()); return m ? +m[1] * 60 + +m[2] : null; };
  const t = hm(now.slice(11, 16)) || 0, ut = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
  const wd = (new Date(ut(day)).getUTCDay() + 6) % 7, L = Array.isArray(leaves) ? leaves : [];
  const num = v => Math.max(0, +v || 0), mins = it => (it.minutes === '' || it.minutes == null || !isFinite(+it.minutes) ? unknownMin(it) : num(it.minutes));
  const g = { standing: [], open: [], later: [], when: {} }, ev = {};
  /* A TASK'S LENGTH BLOCKS TIME (owner, 9 Dec: a 3-hour lesson at 13:00 makes you busy until 16:00): every timed item with a known length
     (its `when` a moment, or its day and `time`, and `minutes`), each occurrence in the next eight days, is a busy span (minutes from today's
     00:00); an untimed item is fitted only where it meets none. tools/checks/busy-blocks.js. */
  const t00 = tickMin_(day + 'T00:00'), busy = [];
  items.forEach(it => { if (!it || !(num(it.minutes) > 0)) return; const w = whenRead_(it), tm = atOf_(it);
    const st = w.start != null ? w.start : w.day != null && HH_MM_RE.test(tm) ? String(w.day).slice(0, ISO_DAY_LEN) + 'T' + tm : null;
    if (st == null) return; const y = Object.assign({}, it, { when: st });
    tickOccur_(y, t00 - num(it.minutes), t00 + 8 * TICK_DAY_MIN).forEach(m => busy.push({ s: m - t00, e: m - t00 + num(it.minutes) })); });
  /* THE FIRST MINUTE (from today's 00:00, at or after `at`) IT MAY START AND STILL FINISH: in its days, its window, and, a `stay` one, with no leave
     over the moment it ends (start + minutes + runs: owner 28 Nov, you must be there when it beeps, not for the whole run). */
  const startAt = (it, at) => {
    const need = mins(it) + lasts_(it), f = hm(it.from), u = hm(it.until), days = it.days && typeof clashDays_ === 'function' ? clashDays_(it.days) : [];
    const dueDay = whenRead_(it).day, end = !tickRep_(it) && dueDay ? Math.round((ut(String(dueDay)) - ut(day)) / (TICK_DAY_MIN * 6e4)) : 7;
    for (let d = 0; d <= Math.min(7, end); d++) {
      const w = (wd + d) % 7;
      if (days.length && days.indexOf(w) < 0) continue;
      let s = Math.max(at - d * TICK_DAY_MIN, f == null ? 0 : f);
      for (let k = 0; k < TICK_DAY_MIN && s < TICK_DAY_MIN; k++) {
        if (u != null && s + need > u) break;
        const S0 = d * TICK_DAY_MIN + s, E = S0 + need, hit = it.stay ? L.find(x => x.s <= E && x.e > E) : null, held = busy.find(x => x.s < E && x.e > S0);
        if (!hit && !held) return S0;
        s = Math.max(hit ? hit.e - d * TICK_DAY_MIN - need : 0, held ? held.e - d * TICK_DAY_MIN : 0, s + 1);
      }
    }
    return null;
  };
  items.forEach((it, i) => {
    if (!it) return;
    /* AN EMPTY ROTATION IS NOT SHOWN (owner, 9 Dec: no empty "Food · Protein" on a fast day): a rotating line whose pool is read but leaves no row after its rules (tickRot_) is not on the list, whatever its list. tools/checks/rotate-empty.js. */
    if (it.rotate && (r => !!r && !r.row)(tickRot_(items, i, now))) return;
    /* A STANDING LINE (owner, 28 Nov): never ticked, never gone, above everything, not open work. */
    if (it.standing === true) return g.standing.push(i);
    /* NO DONE STATE (owner, 1 Dec: no tick anywhere): an event is pinned at its time, open once its occurrence in hand has begun, else later
       from then; with none left it has passed and STAYS (owner, 9 Dec: past lessons and events stay, like overdue tasks), open. tools/checks/past-stays.js. */
    if (tickEv_(it)) { const k = tickSlot_(it, now), m = tickMin_(k) - tickMin_(day);
      if (!k) return g.open.push(i);
      if (m <= t) return g.open.push(i);
      if (m < TICK_DAY_MIN) { g.open.push(i); g.when[i] = m; ev[i] = m - (it.lead == null || it.lead === '' ? 0 : num(it.lead)); return; }
      g.later.push(i); g.when[i] = m < 7 * TICK_DAY_MIN ? m : null; return; }
    /* OVERDUE TASKS STAY AT THE TOP FOREVER (owner's Docket order, data/settings/owner.json): a dated one-off whose day has passed is open
       work, never dropped. tools/checks/overdue-stays.js. */
    if (!tickRep_(it) && whenRead_(it).day && String(whenRead_(it).day) < day) return g.open.push(i);
    if (tickEnded_(it, now)) return g.open.push(i); /* PAST ITS END IT STAYS (owner, 9 Dec: nothing drops out by time), open like an overdue task */
    const at = startAt(it, t);
    if (at === t) g.open.push(i); else { g.later.push(i); g.when[i] = at; }
  });
  const free = t + g.open.reduce((n, i) => n + mins(items[i]), 0);
  const last = it => (tickRep_(it) || !whenRead_(it).day ? null : Math.round((ut(String(whenRead_(it).day)) - ut(day)) / (TICK_DAY_MIN * 6e4)) * TICK_DAY_MIN + (hm(it.until) == null ? TICK_DAY_MIN : hm(it.until)) - mins(it) - lasts_(it));
  const tier = it => { const ls = last(it); return tickEv_(it) ? -1 : ls != null && ls < free - mins(it) ? 2 : 3; };
  const key = i => { const it = items[i], k = tier(it), r = lasts_(it);
    return [k, k === 2 ? last(it) : r > 0 ? 0 : 1, k === 2 ? 0 : r > 0 ? -r : mins(it), i]; };
  /* because: persons (events in hand first, then what is due: what he needs now first) */
  const by = (a, b) => { const x = key(a), y = key(b); for (let n = 0; n < x.length; n++) if (x[n] !== y[n]) return x[n] - y[n]; return 0; };
  g.open.sort(by);
  /* BEFORE (owner, 28 Nov: "Brush teeth has to go before breakfast"): an open item whose `before` names another open one (its title or its `group`,
     any case: `meal` for every item of the meal group; `one-offs` for every open item with no `repeat` and no `start`; `*` for every other open item: owner 28 Nov, "it should still be at the top", whenever its
     occurrence is begun, until ticked) is placed ahead of it, absolutely, over a deadline at risk too; two `*` items keep the list's order between them;
     everything else keeps the order above. An event stays on top, never
     jumped. A ticked one is not open, so it binds nothing. Each in turn, in that order, comes after whatever must go before it (pulled
     up just ahead of it, theirs ahead of them); a cycle is broken where it closes on itself, so both stay listed, each once. tools/docket-before.js. */
  const nm = v => String(v == null ? '' : v).trim().toLowerCase(), must = (a, b) => { const A = items[a], B = items[b];
    const star = X => Array.isArray(X.before) && X.before.some(x => nm(x) === '*');
    return a !== b && Array.isArray(A.before) && ((star(A) && (!star(B) || a < b)) || A.before.some(x => nm(x) === nm(B.title) || (!!nm(B.group) && nm(x) === nm(B.group)) || (nm(x) === 'one-offs' && !tickRep_(B) && !tickEv_(B)))); };
  const top = g.open.filter(i => tier(items[i]) <= 0), rest = g.open.filter(i => tier(items[i]) > 0), out = top.slice();
  const put = (b, path) => { if (out.indexOf(b) >= 0 || path.indexOf(b) >= 0) return; rest.forEach(a => { if (must(a, b)) put(a, path.concat(b)); }); if (out.indexOf(b) < 0) out.push(b); };
  rest.forEach(b => put(b, []));
  g.open = out;
  /* OUT WHILE IT RUNS (owner, 28 Nov): an open `out` item is a leave from the moment the plan would start it for its minutes; no order may have
     one away over a `stay` item's end. Where one does, the out item goes just before the stay item, or the stay item just after it, whichever
     finishes everything (its runs too) sooner, the first on a tie; never above an event in hand. tools/docket-plan.js checks it. */
  /* A ROTATING LINE IS WHERE ITS ROW IS (owner, 28 Nov: pull-ups are out, time away like Shopping): tickRot_'s row's `place`, else its own. */
  const plc = i => { const it = items[i], r = it.rotate ? tickRot_(items, i, now) : null; return (r && r.row && r.row.place) || it.place; };
  /* because: word:place (he cannot be out while a thing at home is still running: one place at a time) */
  const span = o => { let c = t, fin = t; const ends = [], outs = [];
    o.forEach(i => { const it = items[i], m = mins(it); if (it.stay && lasts_(it)) ends.push([i, c + m + lasts_(it)]); if (plc(i) === 'out') outs.push([i, c, c + m]);
      c += m; fin = Math.max(fin, c + lasts_(it)); });
    const bad = outs.map(([o2, s, e]) => { const w = ends.find(([, E]) => s <= E && E < e); return w ? [o2, w[0]] : null; }).find(Boolean);
    return { fin, bad }; };
  for (let k = 0, sp = span(g.open); sp.bad && k < g.open.length; k++, sp = span(g.open)) {
    const [o2, w] = sp.bad, cut = (a, x) => a.filter(y => y !== x), at2 = (a, x, n) => a.slice(0, n).concat(x, a.slice(n));
    const A = (z => at2(z, o2, Math.max(top.length, z.indexOf(w))))(cut(g.open, o2)), B = (z => at2(z, w, z.indexOf(o2) + 1))(cut(g.open, w));
    const ok = [A, B].map(o => ({ o, s: span(o) })).filter(x => !x.s.bad).sort((x, y) => x.s.fin - y.s.fin);
    if (!ok.length) break;
    g.open = ok[0].o;
  }
  /* A COMMITMENT CLIMBS AS ITS TIME NEARS: before the first item that would make the running total (unknown minutes: the median of its kind) pass its latest
     start. Placed last, after `before` and out-while-it-runs: its time wins; `before` never pushes it below an item. */
  const up = g.open.filter(i => ev[i] != null).sort((a, b) => ev[a] - ev[b] || a - b);
  let o = g.open.filter(i => ev[i] == null), lo = 0;
  while (lo < o.length && tickEv_(items[o[lo]]) && ev[o[lo]] == null) lo++;
  up.forEach(e => { let run = t, k = 0;
    for (; k < o.length; k++) { if (k >= lo && run + mins(items[o[k]]) > ev[e]) break; run += mins(items[o[k]]); }
    o.splice(k, 0, e); lo = k + 1; });
  g.open = o;
  g.later.sort((a, b) => (g.when[a] == null ? 1e9 : g.when[a]) - (g.when[b] == null ? 1e9 : g.when[b]) || a - b);
  return g;
}
function tickLeaves_(items, now) {
  const t0 = tickMin_(String(now || '').slice(0, ISO_DAY_LEN)), out = [];
  if (t0 == null) return out;
  (Array.isArray(items) ? items : []).forEach(it => { const n = Math.max(0, +(it && it.minutes) || 0);
    if (tickEv_(it) && n && it.place !== 'home') tickOccur_(it, t0 - n, t0 + 8 * TICK_DAY_MIN).forEach(m => out.push({ s: m - t0, e: m - t0 + n })); });
  return out;
}
const TICK_POOLS = {};
/* THE ONE WAY THE POOLS ARE SET (backend docketPoolsSet_ on the ?docket= route; the site from the Docket read's `pools`, js/view.js kindAsks_). */
const tickPoolsSet_ = p => { Object.keys(TICK_POOLS).forEach(k => delete TICK_POOLS[k]); Object.assign(TICK_POOLS, p && typeof p === 'object' ? p : {}); };
/* ONE RULE PER LIST (owner, 30 Nov: "repeating things come from one rule, not copies"): a line with `of: "*"` is every group of its list at
   once, each group's row chosen exactly as a line of that group would be (the same lead and style), named together ("Eggs · Oats · …"); its
   each group's row by time (tickCount_). Out if any row is out. Pure. */
function tickRotAll_(items, i, now, ctx) {
  const it = items[i], P = typeof TICK_POOLS === 'object' && TICK_POOLS ? TICK_POOLS[it.rotate] : null;
  if (!P || !Array.isArray(P.rows)) return null;
  const groups = tickPoolGroups_(P);
  const virt = groups.map(g => Object.assign({}, it, { of: g }));
  const its = items.slice(0, i).concat(virt, items.slice(i + 1));
  const per = virt.map((v, k) => tickRot_(its, i + k, now, ctx)).filter(x => x && x.row), rows = per.map(x => x.row);
  return { row: rows.length ? { name: rows.map(x => x.name).join(' · '), place: (rows.find(x => x.place === 'out') || rows[0]).place } : null,
    rows, fits: [].concat(...per.map(x => x.fits.filter(f => f !== x.row))), style: per.length ? per[0].style : '' };
}
/* ONE PICK (refactor 7 Dec; owner: food is one list, exercise balanced): every rotating list's row is chosen by this one pure rule, its
   constraints as data on the row: `meals` (which of the day's occurrences it suits, "1,2,3"; 1 = the first, breakfast; tickNth_), `goes` (what it combines with), `buy`
   (bulk or perishable), `muscles` (exercise). o: { n (its place: the item's ticks, as a reading's, tickPlanN_; else its count by time),
   meal (which of the day's occurrences, tickNth_), recent (names bought or ticked lately: first, perishable before bulk, so bulk is used up), with (names it should go with),
   muscles (already worked: a row that works none new goes last, for balance) }. Rows the meal does not suit are out; the rest turned by n, then ranked. */
const pickList_ = v => (Array.isArray(v) ? v : String(v == null ? '' : v).split(',')).map(x => String(x).trim().toLowerCase()).filter(Boolean);
/* ROTATION RULES AS DATA (owner, 8 Dec: nothing list-specific): a rotate entry's `rules` (kinds.json docket.list.rotate.<list>.rules), each one
   of four kinds that work for any list: `skip` (a matching row is never picked), `only` (on `days`, 0 = Sunday, the occurrence's day, only matching
   rows), `cap` (at most `max` distinct matching rows each `per` day or week, Monday on, turned by the period) and `prefer` (by `field`, `order`
   asc or desc: the better half stands twice in the turn, so it comes up more; the rest stay in) and `once` (no wrap: past the
   last row, nothing; a reading plan without `loop`, tickPassage_). A condition (rule or `where`): plain keys equal
   the row's (case aside); `field` with `is` (true/false or a word), `below` or `above` (a number); `missing`, a condition used when the field is empty. */
const ruleVal_ = v => String(v == null ? '' : v).trim().toLowerCase();
function ruleMatch_(r, c) {
  if (!r || !c || typeof c !== 'object') return false;
  const own = ['field', 'is', 'below', 'above', 'missing', 'kind', 'days', 'per', 'max', 'where', 'order', 'say'];
  if (!Object.keys(c).filter(k => own.indexOf(k) < 0).every(k => ruleVal_(r[k]) === ruleVal_(c[k]))) return false;
  if (!c.field) return true;
  const v = ruleVal_(r[c.field]);
  if (v === '') return c.missing ? ruleMatch_(r, c.missing) : false;
  if (c.is != null) return typeof c.is === 'boolean' ? /^(true|yes|y|1)$/.test(v) === c.is && (c.is || /^(false|no|n|0)$/.test(v)) : v === ruleVal_(c.is);
  const x = parseFloat(v);
  if (c.below != null) return isFinite(x) && x < +c.below;
  if (c.above != null) return isFinite(x) && x >= +c.above;
  return true;
}
/* The rows the rules leave on the occurrence's day `dy` ('YYYY-MM-DD'): skip, then only, then cap (from every row left, so a cap holds across groups). */
function ruleRows_(rows, rules, dy) {
  const R = Array.isArray(rules) ? rules : [], ms = Date.UTC(+dy.slice(0, 4), +dy.slice(5, 7) - 1, +dy.slice(8, 10)), wd = new Date(ms).getUTCDay(), day = Math.floor(ms / 864e5);
  let out = (rows || []).filter(r => r && r.name);
  R.filter(x => x && x.kind === 'skip').forEach(x => { out = out.filter(r => !ruleMatch_(r, x)); });
  R.filter(x => x && x.kind === 'only' && (x.days || []).map(Number).indexOf(wd) >= 0).forEach(x => { out = out.filter(r => ruleMatch_(r, x)); });
  R.filter(x => x && x.kind === 'cap').forEach(x => {
    const hit = out.filter(r => ruleMatch_(r, x.where || {})), max = Math.max(0, Math.floor(+x.max) || 0), t = x.per === 'day' ? day : Math.floor((day - 4) / 7);
    const keep = hit.length ? Array.from({ length: Math.min(max, hit.length) }, (_, j) => hit[(t * max + j) % hit.length]) : [];
    out = out.filter(r => hit.indexOf(r) < 0 || keep.indexOf(r) >= 0); });
  return out;
}
function pickRank_(rows, o) {
  o = o || {};
  const nm = v => String(v == null ? '' : v).trim().toLowerCase(), cyc = String(o.meal == null ? '' : o.meal), recent = pickList_(o.recent), withs = pickList_(o.with), used = pickList_(o.muscles);
  const ok0 = (Array.isArray(rows) ? rows : []).filter(r => r && r.name && (!cyc || !pickList_(r.meals).length || pickList_(r.meals).indexOf(cyc) >= 0));
  const pf = (Array.isArray(o.rules) ? o.rules : []).filter(x => x && x.kind === 'prefer' && x.field)[0], pv = r => { const x = parseFloat(r[pf.field]); return isFinite(x) ? (pf.order === 'desc' ? -x : x) : null; };
  const pvs = pf ? ok0.map(pv).filter(x => x != null).sort((a, b) => a - b) : [], mid = pvs.length ? pvs[Math.floor((pvs.length - 1) / 2)] : null;
  const ok = pf ? [].concat(...ok0.map(r => (pv(r) != null && pv(r) <= mid ? [r, r] : [r]))) : ok0;
  const n = Math.max(0, Math.floor(+o.n) || 0);
  if ((Array.isArray(o.rules) ? o.rules : []).some(x => x && x.kind === 'once') && n >= ok.length) return [];
  const k = ok.length ? n % ok.length : 0, turned = ok.slice(k).concat(ok.slice(0, k));
  const key = r => { const j = recent.indexOf(nm(r.name)), f = (Array.isArray(o.rules) ? o.rules : []).filter(x => x && x.kind === 'fresh')[0], b = f ? (ruleMatch_(r, f) ? 'perishable' : 'bulk') : nm(r.buy);
    return [j < 0 ? 1 : 0, j < 0 ? 0 : (b === 'perishable' ? 0 : b === 'bulk' ? 1 : 2), (m => (m.length && used.length && m.every(x => used.indexOf(x) >= 0) ? 1 : 0))(pickList_(r.muscles)),
      withs.length && pickList_(r.goes).length && !pickList_(r.goes).some(g => withs.indexOf(g) >= 0) ? 1 : 0]; };
  return turned.map((r, i) => ({ r, i, s: key(r) })).sort((a, b) => { for (let j = 0; j < a.s.length; j++) if (a.s[j] !== b.s[j]) return a.s[j] - b.s[j]; return a.i - b.i; }).map(x => x.r).filter((r, i, a) => a.indexOf(r) === i);
}
function tickRot_(items, i, now, ctx) {
  if (items && items[i] && items[i].rotate && String(items[i].of).trim() === '*') return tickRotAll_(items, i, now, ctx);
  const it = items && items[i], P = it && it.rotate && typeof TICK_POOLS === 'object' && TICK_POOLS ? TICK_POOLS[it.rotate] : null;
  if (!P || !Array.isArray(P.rows)) return null;
  const S = P.spec || {}, nm = v => String(v == null ? '' : v).trim().toLowerCase(), nth = tickNth_(it, now), by = S.by || 'group';
  /* THE FIRST MEAL (owner, 28 Nov: "why would I eat eggs for dinner?"): the `first` style (breakfast) is only the `firstMeal`'s, which of the day's occurrences (tickNth_; data: kinds.json docket.list.rotate); later ones drop it, and a row left with no style is out. */
  const first = nth.n === (+S.firstMeal || 1), sty = r => String((r && r[S.share]) || '').split(',').map(nm).filter(Boolean).filter(v => first || !S.first || v !== nm(S.first));
  const bought = !S.boughtFirst ? [] : [].concat(...items.filter(x => x && x.buys === it.rotate && Array.isArray(x.bought)).map(x => x.bought)).map(nm);
  /* THE RULES (ruleRows_): skip, only, cap, as data on the rotate entry. */
  const ruled = ruleRows_(P.rows, S.rules, nth.day);
  const inG = g => ruled.filter(r => nm(r[by]) === nm(g) && (!S.share || sty(r).length));
  /* THE ROW BY TIME (because: world+persons (each change is from one time to a time after it): the group's rows turned by the count since the item's start (tickCount_), a bought row first. */
  /* THE ONE PICK (pickRank_): its place from its ticks when known (ctx.ticks, by item id; else the page's own, tickTicksN_ in js/learn.js), else by time; bought or ticked lately first;
     with `balance`, a row working only muscles this line's earlier picks work goes last. */
  const tk = ctx && ctx.ticks && typeof ctx.ticks === 'object' ? ctx.ticks : null, part = String(nth.n);
  const recent = bought.concat(pickList_(ctx && ctx.recent));
  const lineOf = x => String((x && (x.line || x.id)) || ''), worked = !S.balance ? [] : [].concat(...items.slice(0, i).map((x, j) => (x && x.rotate === it.rotate && lineOf(x) === lineOf(it) && lineOf(it) && String(x.of).trim() !== '*'
    ? pickList_(((tickRot_(items, j, now, ctx) || {}).row || {}).muscles) : [])));
  const order = (x, rows) => pickRank_(rows, { n: tk && x && tk[x.id] != null ? tk[x.id] : (v => (v == null ? tickCount_(x, now) : v))(typeof tickTicksN_ === 'function' ? tickTicksN_(x) : null), meal: part, recent, muscles: worked, rules: S.rules });
  const cur = (x, rows) => order(x, rows)[0] || null;
  const fit = (rows, s) => rows.filter(r => sty(r).some(v => v === s || (!!S.any && v === nm(S.any))));
  let style = '';
  if (S.share && S.lead) {
    const li = items.findIndex(x => x && x.rotate === it.rotate && nm(x.of) === nm(S.lead)), lead = li >= 0 ? cur(items[li], inG(S.lead)) : null;
    const others = items.filter(x => x && x.rotate === it.rotate && nm(x.of) !== nm(S.lead)).map(x => inG(x.of));
    let most = -1;
    sty(lead).filter(s => s !== nm(S.any)).forEach(s => { const n = others.filter(rows => fit(rows, s).length).length; if (n > most) { most = n; style = s; } });
    if (nm(it.of) === nm(S.lead)) { const all = inG(S.lead); return { row: cur(it, all), fits: order(it, all), style }; }
  }
  const all = inG(it.of), f = style ? fit(all, style) : all, rows = f.length ? f : all;
  return { row: cur(it, rows), fits: order(it, rows), style };
}
/* A SLOT'S OPTION (owner, 27 Nov; by time, task 1 Dec; because: world+persons (each change is from one time to a time after it): its options in turn, one per occurrence since its start (tickCount_). */
/* ONE LIST RULE (owner, 3 Dec): a task can hold a `list`; each time it comes back (every N parts, every_) it shows the next item. The old
   `options` is read the same for each person. because: should.once+persons */
/* A TASK'S ROWS FROM A FINDER SELECTION (owner, 9 Dec: his special lists become ordinary tasks picked through the Finder): a task's `select`
   is one query, `<kind>?<detail>=<value>&...`, over ordinary rows of that kind (TICK_POOLS[kind], served beside the todo); three words of the
   query are the pick's own: `by` (the detail that orders the rows, numbers by value), `once` (no wrap: past the last row, nothing) and `from`
   (the place the turn starts at). Each time the task comes back it shows the next row: its ticks, else its occurrences (tickCount_), plus
   `from`. Nothing list-specific. because: should.once+persons */
const tickSelectRead_ = q => { const m = /^([\w-]+)(?:\?(.*))?$/.exec(String(q || '').trim()); if (!m) return null; const o = { kind: m[1], where: {}, by: '', once: false, from: 0 };
  String(m[2] || '').split('&').filter(Boolean).forEach(kv => { const i = kv.indexOf('='), k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i)), v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
    if (k === 'by') o.by = v; else if (k === 'once') o.once = v !== '0' && v !== 'false'; else if (k === 'from') o.from = Math.max(0, Math.floor(+v) || 0); else o.where[k] = v; });
  return o; };
const tickSelectRows_ = it => { const q = tickSelectRead_(it && it.select), P = q && typeof TICK_POOLS === 'object' && TICK_POOLS ? TICK_POOLS[q.kind] : null;
  if (!P || !Array.isArray(P.rows)) return [];
  const rows = P.rows.filter(r => r && r.name && Object.keys(q.where).every(k => String(r[k] == null ? '' : r[k]) === q.where[k]));
  if (!q.by) return rows;
  const key = r => { const v = r[q.by], n = +v; return v === '' || v == null || !isFinite(n) ? String(v == null ? '' : v) : n; };
  return rows.map((r, i) => [r, i]).sort((a, b) => { const x = key(a[0]), y = key(b[0]); return typeof x === typeof y ? (x < y ? -1 : x > y ? 1 : a[1] - b[1]) : typeof x === 'number' ? -1 : 1; }).map(a => a[0]); };
function tickSelect_(it, now, ctx) {
  const q = tickSelectRead_(it && it.select); if (!q) return null;
  const tk = ctx && ctx.ticks && typeof ctx.ticks === 'object' ? ctx.ticks : null;
  const t = tk && it.id != null && tk[it.id] != null ? tk[it.id] : typeof tickTicksN_ === 'function' ? tickTicksN_(it) : null;
  return pickRank_(tickSelectRows_(it), { n: q.from + (t == null ? tickCount_(it, now) : +t), rules: q.once ? [{ kind: 'once' }] : [] })[0] || null;
}
function tickOption_(it, now) {
  if (it && it.select) return ((tickSelect_(it, now) || {}).name) || '';
  const o = (Array.isArray(it && it.list) ? it.list : Array.isArray(it && it.options) ? it.options : []).filter(Boolean), N = 1; /* tickCount_ counts the repeat's own occurrences */
  return (pickRank_(o.map(x => ({ name: String(x) })), { n: Math.floor(tickCount_(it, now) / N) })[0] || {}).name || ''; /* the one pick (pickRank_). because: should.once */
}
function tickTitle_(it, now, items) {
  const r = it && it.rotate && Array.isArray(items) ? tickRot_(items, items.indexOf(it), now) : null;
  if (r && r.row) return String(r.row.name);
  const o = tickOption_(it, now);
  return (String(it.title || '') || 'Untitled') + (o ? ' · ' + o : '');
}
/* WHEN A LATER ONE CAN START: "from 09:00" today, "from Sat 09:00" another day, "not this week" never. */
function tickWhen_(at, now) {
  if (at == null) return text_('dk-not-week');
  const d = Math.floor(at / TICK_DAY_MIN), m = at % TICK_DAY_MIN, s = String(now || ''), wd = (new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay() + 6 + d) % 7;
  return text_('dk-from', { at: (d ? fmtWhen_(Date.UTC(2024, 0, 1 + wd), { weekday: 'short', timeZone: 'UTC' }) + ' ' : '') + fmtMin_(m) });
}
function tickNowNextOf_(items, now, leaves) {
  const g = tickSort_(items, now, leaves), row = (i, tags) => ({ at: String(i), title: tickTitle_(items[i], now, items), tags });
  const nm = tickListKind_().name || text_('docket'); /* the one list's name (kinds.json task list: Tasks) */
  return { name: nm, head: nm,
    rows: g.open.map(i => row(i, g.when[i] != null ? [tickWhen_(g.when[i], now)] : [])).concat(g.later.map(i => row(i, [tickWhen_(g.when[i], now)]))) };
}
function tickSay_(m) {
  return m.rows.length ? text_('dk-say-now', { name: m.name, first: m.rows[0].title, left: m.rows.length }) : text_('dk-say-over', { name: m.name });
}
/* ONE TASK KIND, TYPED FIELDS (owner, 3 Dec): every task, private or shared (a lesson), has the same fields, each of one type, entered by
   picking; `words` (stored as `title`) is the only free text. [name, stored field, type]. A task's set of persons is `people` (person ids); because: site.holds+persons (each person's thing, its words and time)
   a private task's set is its owner alone (the cell it lives in), a lesson's its teacher, learners and carers, and the owner sees every
   lesson: one record, never copied, shown in each member's Docket (backend postLessons_). because: should.once+persons */
const tickTypedOf_ = () => (tickListKind_().fields || [])
  .filter(F => F.typed).map(F => [F.as, F.f, F.typed]); /* the typed fields, each person's task reads them from docket.json. because: site.holds+persons */
const TICK_TYPE_OK = {
  words: v => typeof v === 'string' && !!v.trim() && !/https?:\/\//.test(v),
  date: v => ISO_DAY_RE.test(String(v)), when: v => whenOk_(v), time: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)), /* because: site.holds+persons (each person's thing, its words and time) */
  minutes: v => Number.isInteger(+v) && +v >= 0 && +v <= TICK_DAY_MIN && String(v).trim() !== '', every: v => Number.isInteger(+v) && +v >= 1,
  people: v => Array.isArray(v) && v.length > 0 && v.every(x => /^[A-Za-z]+\d+$/.test(String(x))), place: v => /^[\w-]{1,40}$/.test(String(v)), /* because: site.holds+persons (each person's thing, its words and time) */
  list: v => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && !!x.trim()), link: v => /^https?:\/\/\S+$/.test(String(v)),
  pick: v => /^[\w-]{1,40}$/.test(String(v)) }; /* because: site.holds+persons (each person's thing, its words and time) */
/* A FIELD HOLDS ONLY ITS TYPE: the typed fields of `it` that do not ([name, why]). because: should.word (one sense only) */
const tickTypeBad_ = it => tickTypedOf_().filter(([, f, ty]) => it && it[f] != null && it[f] !== '' && !TICK_TYPE_OK[ty](it[f])).map(([n]) => n);
/* SENTENCE CASE (site.form): a line in capitals reads as a sentence, its first letter capital. */
const tickSentence_ = l => { l = String(l || '').trim(); if (/[A-Z]{2}/.test(l) && l === l.toUpperCase()) l = l.toLowerCase(); return l.charAt(0).toUpperCase() + l.slice(1); };
/* A REPEAT, SAID AS GOOGLE TASKS SAYS IT (owner, 4 Dec: never "part"): N hours said in hours, days or weeks; a
   monthly or yearly rrule as such; the words in words.json (rep-*). because: should.word+persons (a day is 24 hours; one sense only) */
const tickEverySay_ = v => { const R = String(v == null ? '' : v).toUpperCase(), m = /MONTHLY|YEARLY/.exec(R); if (m) return text_(m[0] === 'MONTHLY' ? 'rep-monthly' : 'rep-yearly');
  const n = +v, L = 24, W = 7 * L; if (!(n > 0)) return '';
  return n === L ? text_('rep-daily') : n === W ? text_('rep-weekly') : n % W === 0 ? text_('rep-weeks', { n: n / W }) : n % L === 0 ? text_('rep-days', { n: n / L }) : text_('rep-hours', { n }); }; /* because: site.holds+persons */
/* A LEFTOVER PARENT (owner, 4 Dec): the old flatten kept the parent as a task and copied its fields into each step; tickUnparent_ drops it and
   the copies that are no step's own, and an internal ordering key (" — before …") leaves the words. because: should.once+persons */
const TICK_COPY_ = ['marks', 'markOn']; /* because: site.holds+persons (each person's thing, its words and time) */
const tickBare_ = x => { const y = Object.assign({}, x); delete y.title; delete y.tracks; delete y.id; return JSON.stringify(Object.keys(y).sort().map(k => [k, y[k]])); };
function tickUnparent_(items) {
  const L = (Array.isArray(items) ? items : []).map(x => (x && typeof x === 'object' ? Object.assign({}, x, typeof x.title === 'string' ? { title: x.title.replace(/ — before [^\n]*$/, '') } : {}) : x)), out = [];
  for (let i = 0; i < L.length; i++) { const x = L[i], b = x && typeof x === 'object' && TICK_COPY_.some(f => x[f] != null) ? tickBare_(x) : null; let j = i + 1;
    while (b && j < L.length && L[j] && tickBare_(L[j]) === b) j++;
    if (b && j - i > 2 && !/\n/.test(String(x.title || ''))) { /* a parent and two steps or more. because: site.holds+persons (each person's thing, its words and time) */ L.slice(i + 1, j).forEach(y => { TICK_COPY_.forEach(f => delete y[f]); out.push(y); }); i = j - 1; } else out.push(x); }
  return out;
}
/* ONE ORDER (owner, 3 Dec): tasks with a fixed time at their time; the rest in the person's own order (as stored). Those whose time has come
   first by time, then the rest, then those later, by time. `shown` the indices to order. because: should.once+persons (never choose for them) */
/* choices:docket-order */
function tickOrder_(items, shown, now) {
  const day = String(now || '').slice(0, ISO_DAY_LEN), t = tickMin_(now);
  const at = i => { const it = items[i]; if (tickEv_(it)) { const k = tickSlot_(it, String(now).replace('T', ' ')); return k ? tickMin_(k) : null; } /* a thing at its time. because: site.holds+persons */
    return it && HH_MM_RE.test(atOf_(it)) ? tickMin_((whenRead_(it).day || day) + 'T' + atOf_(it)) : null; };
  const fixed = shown.filter(i => at(i) != null).sort((a, b) => at(a) - at(b) || a - b), rest = shown.filter(i => at(i) == null).sort((a, b) => a - b); /* because: site.holds+persons (each person's thing, its words and time) */
  return fixed.filter(i => at(i) <= t).concat(rest, fixed.filter(i => at(i) > t));
}
/* THE OLD FORM INTO THE TYPED FIELDS (owner, 3 Dec), pure: { task, left } where `left` says each value that did not parse and was kept as words.
   repeat/again/simple rrule -> every; a date's time -> time; until/from (HH:MM) -> time when none; options -> list; learners -> people;
   a URL in the words or note -> link; note, course, before and an unparsed until/from join the words. because: should.once+persons */
function tickTyped_(it) {
  const x = Object.assign({}, it), left = [], words = [String(x.title || '').trim()], hm = v => HH_MM_RE.test(String(v || '').trim());
  const url = /https?:\/\/\S+/; let m;
  { const w = whenRead_(x); if ((m = /^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)$/.exec(String(w.day || '')))) { whenWrite_(x, Object.assign(w, { day: m[1] })); if (!atOf_(x)) x.at = m[2]; } } /* because: site.holds+persons (each person's thing, its words and time) */
  const n = x.unit ? null : repeatRead_(x); if (n && n.hours != null && !n.rule) repeatWrite_(x, n);
  else if (x.repeat) left.push('repeat ' + x.repeat); /* because: site.holds+persons (each person's thing, its words and time) */
  ['until', 'from'].forEach(f => { if (x[f] == null || x[f] === '') return; if (hm(x[f]) && !atOf_(x)) x.at = String(x[f]).trim(); else { words.push(f + ' ' + x[f]); left.push(f + ' "' + x[f] + '"'); } delete x[f]; }); /* because: site.holds+persons (each person's thing, its words and time) */
  if (Array.isArray(x.options) && x.options.length) { x.list = x.options.map(String); delete x.options; }
  if (Array.isArray(x.learners) && !x.people) x.people = x.learners.map(String).concat(x.tutorId ? [String(x.tutorId)] : []);
  if (x.note != null && x.note !== '') { const u = url.exec(String(x.note)); if (u && !x.link) x.link = u[0]; const r = String(x.note).replace(url, '').trim(); if (r) { words.push(r); left.push('note "' + r + '"'); } delete x.note; } /* because: site.holds+persons (each person's thing, its words and time) */
  delete x.before; /* an internal ordering key, never words (owner, 4 Dec). because: should.word */
  ['course'].forEach(f => { if (x[f] == null || x[f] === '' || (Array.isArray(x[f]) && !x[f].length)) { delete x[f]; return; } const v = Array.isArray(x[f]) ? x[f].join(', ') : String(x[f]); words.push(f + ' ' + v); left.push(f + ' "' + v + '"'); delete x[f]; }); /* because: site.holds+persons (each person's thing, its words and time) */
  let w = words.filter(Boolean).join('\n'); /* a new line between kinds, never a dash (owner, 4 Dec). */ const u = url.exec(w); if (u) { if (!x.link) x.link = u[0]; w = w.replace(url, '').replace(/\s+/g, ' ').trim(); }
  x.title = w;
  tickTypedOf_().forEach(([nm, f]) => { if (nm !== 'words' && x[f] != null && x[f] !== '' && !TICK_TYPE_OK[tickTypedOf_().find(d => d[1] === f)[2]](x[f])) { left.push(nm + ' "' + x[f] + '" is not a ' + nm); delete x[f]; } }); /* because: site.holds+persons (each person's thing, its words and time) */
  return { task: x, left };
}

/* ---------- AN OCCURRENCE'S KEY, ONE RULE (the site's tick, js/learn.js learnHabit_, and the plain-text address's do=done, backend/post-account.gs):
   'habit:<kind>:<id>@<occurrence>'. A lesson's occurrence is its own minute (`occ`, as the Docket's rows key it); an item asked again and again
   (`again`) its count of kept answers (`tried`, the keys kept); a repeat not yet begun its first occurrence, once begun its last; every N parts
   its block; a list's one-off `once`. `now` is 'YYYY-MM-DDTHH:MM'. because: should.once+word:time */
function tickKey_(x, kind, id, now, tried, listed, occ) {
  const m = tickMin_(now), s = tickMin_(whenRead_(x).start);
  let o = occ != null ? tickIso_(occ) : null;
  if (o == null) {
    if (x.again) { const p = 'habit:' + kind + ':' + id + '@n'; o = 'n' + [].concat(tried || []).filter(k => String(k).indexOf(p) === 0).length; }
    else if (s != null && rruleOf_(x)) { const oc = tickOccur_(x, s, m), f = oc.length ? null : tickOccur_(x, s, m + 400 * TICK_DAY_MIN)[0]; o = oc.length ? tickIso_(oc[oc.length - 1]) : f != null ? tickIso_(f) : null; }
    else if (tickRep_(x)) { const a = repeatAt_(x, now); /* an occurrence is its exact start (owner, 9 Dec: only exact times) */ o = tickIso_(a != null ? a : repeatAnchor_(x, repeatRead_(x).min, m)); }
    else if (listed) o = 'once';
  }
  return o ? 'habit:' + kind + ':' + id + '@' + o : '';
}
/* ---------- A READING'S TEXT, ONE READER (the site's card, js/learn.js tickChapterOf_, and the address's do=read): a plan's file
   (data/texts/…json) and its chapter's title and lines, from the file's own data. because: should.once+persons */
const tickFileOf_ = f => { f = String(f).replace(/^\/+/, ''); return (f.indexOf('data/') === 0 ? f : 'data/' + f) + (/\.json$/.test(f) ? '' : '.json'); };
const tickWords_ = t => String(t).replace(/\[([^\]]*)\]/g, '$1');
/* { say, lines, verses (a numbered text: a Bible's testament), paras (its own paragraphs) } */
function tickChapterLines_(F, c) {
  const L = F && Array.isArray(F.chapters) ? F.chapters : [];
  if (Array.isArray(L[c - 1]) && L.every(Array.isArray)) return F.testament ? { say: (F.work || F.book || '') + ' ' + c, lines: L[c - 1].map(tickWords_), verses: true }
    : { say: (F.work || F.book || '') + ' ' + c, lines: L[c - 1].map(tickWords_) };
  const s = L.find(x => x && typeof x === 'object' && String(x.n) === String(c)), w = s && (s.en || s.text);
  return { say: s ? String(s.say || s.title || c) : String(c), lines: w ? String(w).split(/\n+/).filter(Boolean).map(tickWords_) : [], paras: true };
}
/* A PERSON ON TWO OVERLAPPING TIMED TASKS IS WARNED (owner, 9 Dec: one double-booking rule for every task, a lesson's too): the task as it
   would be against the others, each timed one (its `when` day and `time`, or its `start`) worked through its repeats and end for the next
   `days` days from `now`; two overlap when they share a person (`person_id`, a comma set) and their spans [start, start + minutes) meet (an
   unknown length, one minute). Pure: the first clash as { with, at } (its title, the minute it begins), else null. Saved all the same.
   tools/checks/task-clash.js. because: word:time+persons */
function taskOverlap_(item, rows, now, days) {
  const set = x => String((x && x.person_id) || '').split(',').map(s => s.trim()).filter(Boolean), start = x => { const w = whenRead_(x), tm = atOf_(x);
    return w.start != null ? w.start : w.day != null && HH_MM_RE.test(tm) ? String(w.day).slice(0, ISO_DAY_LEN) + 'T' + tm : null; };
  const t0 = tickMin_(now), t1 = t0 + (days || 120) * TICK_DAY_MIN, spans = x => { const s = start(x); if (s == null) return [];
    const len = Math.max(1, +x.minutes || 0), y = Object.assign({}, x, { when: s }); /* `when` is read first (whenRead_) */
    return tickOccur_(y, t0 - len, t1).map(m => [m, m + len]); };
  const me = set(item), mine = spans(item), id = String(item.task_id || item.id || '');
  if (!me.length || !mine.length) return null;
  for (const r of rows || []) {
    if (id && String(r.task_id || r.id || '') === id) continue;
    if (!set(r).some(p => me.indexOf(p) !== -1)) continue;
    const hit = spans(r).find(([a, b]) => mine.some(([c, d]) => a < d && c < b));
    if (hit) return { with: String(r.title || ''), at: tickIso_(hit[0]) };
  }
  return null;
}
