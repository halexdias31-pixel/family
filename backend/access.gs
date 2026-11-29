/* @family. — access.gs WHAT A URL MAY RUN, THE ONE-OFF MIGRATIONS, AND WHO MAY DO WHAT: loads right after constants.gs. */

/* ============================== GET ========================================================== */
/* ---------- RUNNING A JOB FROM A URL § */
/* RUNNABLE is generated below from data/settings/actions.json (`run: true`); these are the jobs that are more than one call. */
/* Forced, and then CHECKED — the report says what it meant to do, and this says what is actually on the sheet afterwards. */
function runEnsureSchema_() { return { ran: ensureSchema_(), stillMissing: schemaGaps() }; }
function runClearPayloadCache_() {
  clearPayloadCache();
  return { cleared: true, generation: payloadGen_(), means: 'the next request rebuilds from the sheet as it is now' };
}
function runRegeocode_() { return geocodeVenues(true); }
/* LIBRARY UPDATES WAITING IN THE OWNER'S DRIVE (407), imported as the Business card's tile does. */
function runLibImportDrive_() { return libImportDrive_(null); }
/* FORGET A ONE-OFF JOB, so it runs again on the next request. § */
function runRerun_(a) {
  const props = PropertiesService.getScriptProperties();
  const id = S(a);
  if (id === 'schema') { props.deleteProperty('SCHEMA_VERSION'); return 'the schema will rebuild'; }
  if (!MIGRATIONS.some(m => m.id === id)) {
    return { error: 'No job called "' + id + '".', jobs: MIGRATIONS.map(m => m.id) };
  }
  props.deleteProperty('MIGRATED_' + id);
  return id + ' will run again on the next request';
}

/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */
/* NO-AI MARKS (one list kind, 22 Nov): an assignment whose own note says no generative AI gets `noAI`, so the rule names no course. */
function assignNoAiRun_() {
  const t = read(TAB.people); let n = 0;
  t.rows.forEach(r => {
    let got = null; try { got = JSON.parse(S(r.assignments)); } catch (e) { got = null; }
    if (!got || !Array.isArray(got.assignments)) return;
    let hit = false;
    got.assignments.forEach(a => { if (a && !a.noAI && /no generative ai/i.test(S(a.note))) { a.noAI = true; hit = true; n++; } });
    if (hit && !setCell(t, r, 'assignments', JSON.stringify(got))) throw new Error('the people tab has no assignments column - nothing was saved');
  });
  return n + ' assignment(s) marked noAI';
}


/* THE OWNER'S DOCKET JOBS OF 21-25 NOV WERE HERE (the tidies, hot breakfast, food slots, the same slots at every meal, the two lists): each one
   reshaped the lists the one list below replaces, so they went with it (owner, 25 Nov night); their ids stay spent (MIGRATIONS). */
/* THE DOCKET IS ONE LIST, NAMES ONLY (owner, 25 Nov night: "simplest, most stable"): "Every 8 hours" and "@ Desk" (and any other list, after them, in
   order) become the one list "Docket". Each item keeps only its title, its repeat ('8h'; a 'daily' one becomes '8h'), its date (a one-off's), its done
   state and `runs` (owner, 25 Nov night: the one hidden number), and a slot item its slot's option names as `options` (the plan, owner 27 Nov: "Prayer ·
   <option>"); its note, minutes, place, effort, slot, covers and the rest go, and so do the cell's `slots` (their notes with them): all of it stays in the backup row. "10-minute
   tidy" is renamed "Tidy room"; the food, Prayer and Exercise slot items are plain items. Only a cell the two-list job left ("Every 8 hours" among its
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

/* THE PLAN'S NUMBERS (owner, 27 Nov): the owner's own values for the planner (js/map.js dkSort_) written onto their items. An item is matched by the
   todoBase_ (post-account.gs) of its title's first four words, lowercased, letters and digits only, so no task text is in this public file. Only the
   fields named are set, none other touched; an item already holding them is left; nothing matched or nothing to change is "nothing to do". It runs on
   the one list alone (one list "Docket": after docket-onelist-25nov, which would drop these fields), else it throws and is retried. The backup tab first
   (the whole old cell), read back; the size cap; the cell read back. tools/docket-plan.js checks it. */
const DK_PLAN_BACKUP = 'backup_docket_plan_27nov';
const DK_PLAN_27NOV = [
  [['6.1wmszhm'], { before: ['*'], minutes: 5 }],
  [['e.15yual7'], { minutes: 1 }],
  [['7.ijpvy8', '5.xtvjpa', 'd.8zitoe', '5.1u6o5y4', '3.uumrh5', 'a.5hsxk1', '5.1nrqe8h'], { minutes: 5, group: 'meal' }],
  [['8.19r3b3x'], { minutes: 20, place: 'out', from: '07:00', until: '22:00' }],
  [['7.th2ynb'], { minutes: 10, place: 'home', group: 'meal' }],
  [['5.1ctg8cu'], { minutes: 2, place: 'home' }],
  [['b.4womvh'], { minutes: 3, place: 'home' }],
  [['e.1amjoc', '9.1vce7ig'], { minutes: 10, place: 'home' }],
  [['a.1g782yy'], { minutes: 15, place: 'out', from: '07:00', until: '21:00' }],
  [['8.1w39ce3'], { minutes: 30, place: 'home' }],
  [['6.1x3os3v'], { minutes: 10, place: 'home' }],
  [['5.1w14eeo'], { minutes: 1, place: 'home' }],
  [['7.y5ipd2'], { minutes: 5, runs: 60, place: 'home', stay: true, from: '09:00', until: '21:00' }],
  [['4.1leehtx', 'e.j74n'], { minutes: 5 }],
  [['g.e9kmrg'], { minutes: 1, runs: 120, place: 'home' }],
  [['g.pg2lnm'], { minutes: 1 }],
  [['f.ajop0d'], { minutes: 5, place: 'phone', from: '09:00', until: '21:00', date: '2026-11-29' }],
  [['j.1s8cnt3'], { minutes: 10, place: 'phone', date: '2026-11-30' }],
  [['f.l5989g'], { minutes: 60, place: 'desk', date: '2026-12-31' }],
];
const docketPlanKey_ = t => todoBase_((S(t).toLowerCase().match(/[a-z0-9]+/g) || []).slice(0, 4).join(' '));
function docketPlan27NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-25nov first) - nothing changed');
  const items = Array.isArray(got.lists[0].items) ? got.lists[0].items : [], by = {};
  DK_PLAN_27NOV.forEach(r => r[0].forEach(k => { by[k] = r[1]; }));
  let n = 0;
  items.forEach(it => {
    const f = it && by[docketPlanKey_(it.title)];
    if (!f) return;
    let hit = false;
    Object.keys(f).forEach(k => { if (it[k] !== f[k]) { it[k] = f[k]; hit = true; } });
    if (hit) n++;
  });
  if (!n) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got));
  if (cell === was) return 'nothing to do';
  const said = n + ' item(s) given the plan\'s numbers';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_PLAN_BACKUP) || ss.insertSheet(DK_PLAN_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_PLAN_BACKUP + ')';
}

/* THE ONE LIST AGAIN, EVERY FIELD KEPT (owner, 28 Nov: the live cell was two lists again, so the plan's job kept refusing): the owner's cell, if it
   is more than one list, folded by todoOneList_ (post-account.gs: every field of every item, a title met twice merged, the slots kept); backup tab
   first, read back; the size cap; the cell read back. A one-list cell is "nothing to do". It runs before the plan's numbers and the jobs after them. */
const DK_ONE2_BACKUP = 'backup_docket_onelist_28nov';
function docketOneList28NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || todoOneList_(got) === got) return 'nothing to do';
  const cell = todoTidy_(was);
  if (cell === was) return 'nothing to do';
  const from = got.lists.filter(Boolean).map(L => S(L.name)).join(' + ');
  const said = 'one list "' + DK_ONE_LIST + '" of ' + JSON.parse(cell).lists[0].items.length + ' item(s), every field kept, from ' + from;
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_ONE2_BACKUP) || ss.insertSheet(DK_ONE2_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_ONE2_BACKUP + ')';
}

/* PRAYER AS ONE ITEM OF STEPS (owner, 28 Nov): the owner's "Prayer" item stops being a slot and becomes one item of `steps`, in the owner's order, each
   step its option's name and the note that option already holds in the cell's `slots` (name, a new line, the note); the separate reading item (its
   step is inside Prayer) and the reminder to look at the list go; three lines become `standing` (never ticked); the Prayer slot goes once empty. Everything is matched by docketPlanKey_
   (the todoBase_ of a title's first four words), so no prayer text, not even a name, is in this public file: dkPrayerKeys_ holds the keys. It stays 8h,
   Prayer before every other open item (`before: ["*"]`, replacing a `within` the owner turned down, 28 Nov); every `anchor` goes, a meal one becoming the group "meal". A step not found in the cell throws, nothing changed. Backup tab first, read back; the size cap; the cell read back; a re-run (Prayer
   already stepped, nothing left to make standing or remove) is "nothing to do". After the one list. tools/docket-before.js checks it. */
const DK_PRAYER_BACKUP = 'backup_docket_prayer_28nov';
function dkPrayerKeys_() {
  return { item: ['6.1wmszhm'], steps: [['h.k5spez'], ['9.1jkqwo1'], ['l.gffrjd'], ['p.qorxzc'], ['c.1uo4wmz'], ['m.ka2odn'], ['h.1s3vbwr'], ['k.sdqawt', 'e.j74n']],
    gone: ['k.sdqawt', 'e.j74n', 'g.pg2lnm'], standing: ['c.1dcr1d0', 'g.438gll', 's.766s1x'] };
}
function docketPrayer28NovRun_() {
  const K = dkPrayerKeys_(), t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-28nov first) - nothing changed');
  const key = x => docketPlanKey_(x), L = got.lists[0], items = Array.isArray(L.items) ? L.items : [];
  const slots = Array.isArray(got.slots) ? got.slots : [], said = [];
  const pr = items.find(it => it && K.item.indexOf(key(it.title)) >= 0);
  if (pr && !(Array.isArray(pr.steps) && pr.steps.length)) {
    const sk = S(pr.slot || pr.title).trim().toLowerCase(), slot = slots.find(x => x && S(x.name).trim().toLowerCase() === sk) || slots.find(x => x && K.item.indexOf(key(x.name)) >= 0);
    const opts = (slot && Array.isArray(slot.options) ? slot.options : []).map(o => (o && typeof o === 'object' ? { name: S(o.name), note: S(o.note) } : { name: S(o), note: '' }));
    (Array.isArray(pr.options) ? pr.options : []).forEach(o => { if (!opts.some(x => x.name === S(o))) opts.push({ name: S(o), note: '' }); });
    pr.steps = K.steps.map((ks, n) => {
      const o = opts.find(x => ks.indexOf(key(x.name)) >= 0), it = o ? null : items.find(x => x && x !== pr && ks.indexOf(key(x.title)) >= 0);
      if (!o && !it) throw new Error('step ' + (n + 1) + ' of the prayer is not in the cell - nothing changed');
      const nm = o ? o.name : S(it.title), note = o ? o.note : S(it.note);
      return note ? nm + '\n' + note : nm;
    });
    ['options', 'picks', 'pick', 'slot'].forEach(f => delete pr[f]);
    pr.repeat = '8h';
    if (slot) { slot.options = []; got.slots = slots.filter(x => x !== slot); if (!got.slots.length) delete got.slots; }
    said.push('Prayer as ' + pr.steps.length + ' steps');
  }
  const keep = items.filter(it => !(it && it !== pr && K.gone.indexOf(key(it.title)) >= 0));
  if (keep.length !== items.length) said.push((items.length - keep.length) + ' item(s) removed (the reading; the reminder to look at the list)');
  L.items = keep;
  let st = 0;
  keep.forEach(it => { if (it && K.standing.indexOf(key(it.title)) >= 0 && it.standing !== true) {
    it.standing = true; ['done', 'doneOn', 'anchor', 'options', 'picks', 'pick'].forEach(f => delete it[f]); st++; } });
  if (st) said.push(st + ' standing line(s)');
  /* ONE PRINCIPLE (owner, 28 Nov): `anchor` orders nothing. Prayer goes before every other open item (no clock window: "even though I'm still in bed and it's 10:30, prayer should still be at the top"); a meal anchor becomes the
     group "meal" (which `before` names); wake and bed anchors go. */
  if (pr && pr.within !== undefined) { delete pr.within; said.push('Prayer\'s clock window gone'); }
  if (pr && !(Array.isArray(pr.before) && pr.before.indexOf('*') >= 0)) { pr.before = (Array.isArray(pr.before) ? pr.before : []).concat('*'); said.push('Prayer before every other item'); }
  let an = 0;
  keep.forEach(it => { if (!it || it.anchor === undefined) return; if (it.anchor === 'meal' && !it.group) it.group = 'meal'; delete it.anchor; an++; });
  if (an) said.push(an + ' anchor(s) made groups or gone');
  if (!said.length) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got));
  if (cell === was) return 'nothing to do';
  const say = said.join('; ');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_PRAYER_BACKUP) || ss.insertSheet(DK_PRAYER_BACKUP);
  bk.appendRow([new Date(), was, say]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return say + ' (the old cell in ' + DK_PRAYER_BACKUP + ')';
}

/* READING TRACKS (owner, 28 Nov): the owner's Prayer (dkPrayerKeys_ `item`) gets its reading step (the step whose name is a key of the last of
   `steps`) set to read a track per cycle, 06:00 Bible in a year, 12:00 Wisdom, 18:00 Fathers (DK_TRACKS_28NOV; the tracks are kinds.json and
   data/tracks.json), each bookmark at the start (`marks` '<id>=0'); kept private in the cell. Only when it has no `tracks` yet, so a re-run is a
   no-op. Backup tab first, read back; the size cap; the cell read back. After the prayer job. tools/docket-tracks.js checks it. */
const DK_TRACKS_BACKUP = 'backup_docket_tracks_28nov', DK_TRACKS_28NOV = [['06:00', 'bible-year'], ['12:00', 'wisdom'], ['18:00', 'fathers']];
function docketTracks28NovRun_() {
  const K = dkPrayerKeys_(), t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-28nov first) - nothing changed');
  const key = x => docketPlanKey_(x), items = Array.isArray(got.lists[0].items) ? got.lists[0].items : [];
  const pr = items.find(it => it && K.item.indexOf(key(it.title)) >= 0);
  if (!pr || !(Array.isArray(pr.steps) && pr.steps.length)) throw new Error('the Prayer is not yet an item of steps (docket-prayer-28nov first) - nothing changed');
  if (Array.isArray(pr.tracks) && pr.tracks.length) return 'nothing to do';
  const rk = K.steps[K.steps.length - 1], names = pr.steps.map(s => S(s).split('\n')[0].trim()).filter(Boolean);
  let n = -1; names.forEach((nm, j) => { if (rk.indexOf(key(nm)) >= 0) n = j; });
  if (n < 0) throw new Error('the reading step is not in the Prayer - nothing changed');
  pr.tracks = DK_TRACKS_28NOV.map(x => (n + 1) + '@' + x[0] + '=' + x[1]);
  pr.marks = DK_TRACKS_28NOV.map(x => x[1] + '=0');
  delete pr.markOn;
  const say = 'Prayer step ' + (n + 1) + ' reads ' + DK_TRACKS_28NOV.map(x => x[1] + ' at ' + x[0]).join(', ') + ', each from the start';
  const cell = todoTidy_(JSON.stringify(got));
  if (cell === was) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_TRACKS_BACKUP) || ss.insertSheet(DK_TRACKS_BACKUP);
  bk.appendRow([new Date(), was, say]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return say + ' (the old cell in ' + DK_TRACKS_BACKUP + ')';
}

/* BRUSH TEETH BEFORE A MEAL (owner, 28 Nov: "Brush teeth has to go before breakfast"): the owner's item of that title (docketPlanKey_, any case) gets
   `before: ["meal"]` (js/map.js dkSort_ places it ahead of every open meal item), only when it has no `before` yet; nothing else touched. Backup tab
   first (the whole old cell), read back; the size cap; the cell read back. None to change is "nothing to do", so a re-run is a no-op. tools/docket-before.js. */
const DK_BEFORE_BACKUP = 'backup_docket_before_28nov', DK_BEFORE_28NOV = [['b.4womvh'], ['meal']];
function docketBefore28NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-25nov first) - nothing changed');
  let n = 0;
  (Array.isArray(got.lists[0].items) ? got.lists[0].items : []).forEach(it => {
    if (!it || DK_BEFORE_28NOV[0].indexOf(docketPlanKey_(it.title)) < 0 || (Array.isArray(it.before) && it.before.length) || S(it.before)) return;
    it.before = DK_BEFORE_28NOV[1].slice(); n++;
  });
  if (!n) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got));
  if (cell === was) return 'nothing to do';
  const said = n + ' item(s) set to go before every meal';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_BEFORE_BACKUP) || ss.insertSheet(DK_BEFORE_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_BEFORE_BACKUP + ')';
}

/* NO TYPED LEAD (owner, 29 Nov: a place's minutes to get there are worked out, booking.gs placeLeadsPure_): `lead` removed from every lessons
   cell's places and every todo cell's Docket items; nothing else touched. Backup tab first (each old cell), read back; none to change is
   "nothing to do", so a re-run is a no-op. tools/place-lead.js. */
const PLACE_LEAD_BACKUP = 'backup_place_lead_29nov';
function placeLead29NovRun_() {
  const t = read(TAB.people), parse = v => { try { return JSON.parse(S(v)); } catch (e) { return null; } }, want = [];
  t.rows.forEach(r => {
    const c = parse(r.lessons);
    if (c && Array.isArray(c.places) && c.places.some(p => p && 'lead' in p)) { c.places.forEach(p => { if (p) delete p.lead; }); want.push([r, 'lessons', JSON.stringify(c)]); }
    const d = parse(r.todo), items = d && Array.isArray(d.lists) ? [].concat(...d.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
    if (items.some(it => it && 'lead' in it)) { items.forEach(it => { if (it) delete it.lead; }); want.push([r, 'todo', JSON.stringify(d)]); }
  });
  if (!want.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PLACE_LEAD_BACKUP) || ss.insertSheet(PLACE_LEAD_BACKUP);
  want.forEach(([r, col]) => { bk.appendRow([new Date(), S(r.person_id), col, S(r[col])]);
    if (S(bk.getRange(bk.getLastRow(), 4).getValue()) !== S(r[col])) throw new Error('the backup did not read back - nothing changed'); });
  want.forEach(([r, col, cell]) => { if (!setCell(t, r, col, cell)) throw new Error('the people tab has no ' + col + ' column'); });
  clearCache();
  return want.length + ' cell(s) without a typed lead (the old cells in ' + PLACE_LEAD_BACKUP + ')';
}

/* SHOPPING BEFORE A MEAL, EXERCISE BEFORE THE SHOWER, CYCLE ITEMS BEFORE ONE-OFFS (owner, 28 Nov: buy food before eating it; shower after sweating;
   the plan's old cycle tier, now a fact in the data): each pair [title keys, before] by docketPlanKey_ (any case): Shopping gets "meal", Exercise
   "Shower"; every item with `repeat` gets "one-offs"; each added to its `before` only when not already there (any case); nothing else touched. Backup tab first, the size cap, read back; none to change is "nothing to do", so a re-run is a no-op. tools/docket-before.js. */
const DK_BEFORE2_BACKUP = 'backup_docket_before_2_28nov', DK_BEFORE2_28NOV = [[['8.19r3b3x'], ['meal']], [['8.1w39ce3'], ['Shower']]];
/* LAUNDRY RUNS 50 (owner, 28 Nov: "the washing machine takes like 50 minutes"), set by the same job; no "take it out" item (the machine beeps). */
const DK_RUNS_28NOV = [['7.y5ipd2'], 50];
function docketBefore2_28NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-25nov first) - nothing changed');
  const set = [];
  (Array.isArray(got.lists[0].items) ? got.lists[0].items : []).forEach(it => {
    if (!it) return;
    if (DK_RUNS_28NOV[0].indexOf(docketPlanKey_(it.title)) >= 0 && it.runs !== DK_RUNS_28NOV[1]) { it.runs = DK_RUNS_28NOV[1]; set.push(S(it.title) + ': runs ' + it.runs); }
    const pair = DK_BEFORE2_28NOV.find(([keys]) => keys.indexOf(docketPlanKey_(it.title)) >= 0);
    const want = (pair ? pair[1] : []).concat(S(it.repeat) ? ['one-offs'] : []);
    const has = Array.isArray(it.before) ? it.before.slice() : (S(it.before) ? [S(it.before)] : []), lc = has.map(x => S(x).trim().toLowerCase());
    const add = want.filter(x => lc.indexOf(x.toLowerCase()) < 0);
    if (!add.length) return;
    it.before = has.concat(add); set.push(S(it.title) + ': ' + add.join(', '));
  });
  if (!set.length) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got));
  if (cell === was) return 'nothing to do';
  const said = set.length + ' item(s) set to go before: ' + set.join('; ');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_BEFORE2_BACKUP) || ss.insertSheet(DK_BEFORE2_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_BEFORE2_BACKUP + ')';
}

/* THE DOCKET'S FOOD AND EXERCISE (owner, 28 Nov, queue "Docket data", "Food", "Exercise"): on the owner's one list, each by docketPlanKey_ (any case;
   no item text in the repo): Shower goes before Minox and Floss before Brush teeth (each `before` given that item's own title, only when absent); Short
   walk and Wash up are deleted; every item named after a food group (kinds.json food `group` options) becomes a rotating line (`rotate: food`, `of`: the
   group), and a group with no line gets one, made like the last food line (Fats, owner 28 Nov: a sixth meal line); the Exercise item becomes one
   line per exercise group (push, pull, legs, core), each its fields (before Shower kept), its minutes shared; Shopping `buys` food. The owner's food
   and exercise rows come from the private Ledger tab `docket_seed_28nov` (list, name, group, styles, place, kit; never the repo): a row new by name (any
   case) is added to its list's tab, an existing one has only its blank fields filled. No seed rows yet: it refuses, unchanged (MIGRATIONS retries).
   Backup tab first (the old cell and the old rows), read back; the size cap; the cell read back. None to change is "nothing to do", so a re-run is a
   no-op. tools/docket-food.js checks it. */
const DK_FOOD_BACKUP = 'backup_docket_food_28nov', DK_FOOD_SEED = 'docket_seed_28nov';
const DK_FOOD_28NOV = { shower: '6.1x3os3v', minox: '5.1w14eeo', floss: '5.1ctg8cu', brush: 'b.4womvh', gone: ['a.1g782yy', '7.th2ynb'], exercise: '8.1w39ce3', shopping: '8.19r3b3x' };
function docketFood28NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const ss = t.sheet.getParent(), sd = ss.getSheetByName(DK_FOOD_SEED);
  if (!sd || sd.getLastRow() < 2) throw new Error('no ' + DK_FOOD_SEED + ' rows yet (list, name, group, styles, place, kit) - nothing changed');
  const H = sd.getRange(1, 1, 1, Math.max(sd.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
  const seed = sd.getRange(2, 1, sd.getLastRow() - 1, H.length).getValues().map(r => Object.fromEntries(H.map((h, c) => [h, S(r[c]).trim()]))).filter(r => r.list && r.name);
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || got.lists.length !== 1 || S(got.lists[0] && got.lists[0].name) !== DK_ONE_LIST)
    throw new Error('the docket is not yet the one list (docket-onelist-25nov first) - nothing changed');
  const K = DK_FOOD_28NOV, key = docketPlanKey_, lc = v => S(v).trim().toLowerCase(), said = [];
  const opts = list => (((LIST_KINDS[list] || {}).fields || []).find(f => f.f === 'group') || {}).options || [];
  let items = (Array.isArray(got.lists[0].items) ? got.lists[0].items : []).filter(Boolean);
  const find = h => items.find(it => key(it.title) === h);
  const before = (it, other) => { if (!it || !other) return; const has = Array.isArray(it.before) ? it.before.slice() : (S(it.before) ? [S(it.before)] : []);
    if (has.some(x => lc(x) === lc(other.title))) return; it.before = has.concat([S(other.title)]); said.push(S(it.title) + ' before ' + S(other.title)); };
  before(find(K.shower), find(K.minox));
  before(find(K.floss), find(K.brush));
  const gone = items.filter(it => K.gone.indexOf(key(it.title)) >= 0);
  if (gone.length) { items = items.filter(it => gone.indexOf(it) < 0); said.push('deleted ' + gone.map(it => S(it.title)).join(', ')); }
  const bare = it => { const o = JSON.parse(JSON.stringify(it)); ['title', 'done', 'doneOn', 'pick', 'picks', 'options', 'chose', 'choseOn', 'rotate', 'of'].forEach(f => delete o[f]); return o; };
  const fg = opts('food');
  items.forEach(it => { if (it.rotate) return; const g = fg.find(o => key(o) === key(it.title)); if (!g) return; it.rotate = 'food'; it.of = g; said.push(S(it.title) + ' shows a food'); });
  fg.forEach(g => { if (items.some(it => it.rotate === 'food' && lc(it.of) === lc(g))) return;
    let at = -1; items.forEach((it, n) => { if (it.rotate === 'food') at = n; });
    if (at < 0) return;
    items.splice(at + 1, 0, Object.assign({ title: g }, bare(items[at]), { rotate: 'food', of: g })); said.push(g + ' line added'); });
  const ex = items.findIndex(it => key(it.title) === K.exercise && !it.rotate), eg = opts('exercise');
  if (ex >= 0 && eg.length) { const old = items[ex], m = Number(old.minutes) > 0 ? Math.max(1, Math.round(Number(old.minutes) / eg.length)) : null;
    items.splice(ex, 1, ...eg.map(g => Object.assign({ title: g.charAt(0).toUpperCase() + g.slice(1) }, bare(old), m == null ? {} : { minutes: m }, { rotate: 'exercise', of: g })));
    said.push(S(old.title) + ' as ' + eg.length + ' lines (' + eg.join(', ') + ')'); }
  const sp = find(K.shopping);
  if (sp && sp.buys !== 'food') { sp.buys = 'food'; said.push(S(sp.title) + ' marks food bought'); }
  got.lists[0].items = items;
  /* THE SEED ROWS, planned before anything is written. */
  const tabs = {}, adds = [], fills = [];
  seed.forEach(r => { const list = lc(r.list), L = LIST_KINDS[list]; if (!L || !L.store || !L.store.tab) return;
    const tb = tabs[list] || (tabs[list] = read(L.store.tab)), fields = (L.fields || []).map(f => f.f).filter(f => f !== 'name' && r[f] != null && r[f] !== '');
    const val = f => { const o = (((L.fields || []).find(x => x.f === f) || {}).options || []).find(x => lc(x) === lc(r[f])); return o != null ? o : r[f]; };
    const row = tb.rows.find(x => lc(x.name) === lc(r.name)) || adds.find(a => a.list === list && lc(a.obj.name) === lc(r.name));
    if (!row) { const id = ITEM_STORE_KINDS.kinds[list].sheet.id, obj = { name: r.name }; obj[id] = list + '-' + key(r.name); fields.forEach(f => { obj[f] = val(f); }); adds.push({ list, obj }); return; }
    if (row.obj) return;
    fields.forEach(f => { if (S(row[f]) === '') fills.push({ list, row, f, v: val(f) }); }); });
  if (adds.length) said.push(adds.length + ' row(s) added (' + Object.keys(tabs).filter(l => adds.some(a => a.list === l)).join(', ') + ')');
  if (fills.length) said.push(fills.length + ' blank field(s) filled');
  const cell = todoTidy_(JSON.stringify(got));
  if (!said.length || (cell === was && !adds.length && !fills.length)) return 'nothing to do';
  const say = said.join('; ');
  const bk = ss.getSheetByName(DK_FOOD_BACKUP) || ss.insertSheet(DK_FOOD_BACKUP);
  bk.appendRow([new Date(), was, JSON.stringify(Object.fromEntries(Object.keys(tabs).map(l => [l, tabs[l].rows]))), say]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  adds.forEach(a => addRow(tabs[a.list], a.obj));
  fills.forEach(x => setCell(tabs[x.list], x.row, x.f, x.v));
  if (cell !== was && !setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return say + ' (the old cell and rows in ' + DK_FOOD_BACKUP + ')';
}

/* ASSIGNMENTS INTO THE DOCKET (owner, 27 Nov: the one time list; "migrate the 6 existing assignments, don't drop them"): every person's `assignments` cell
   becomes to-dos at the end of their own one list ("Docket", made when missing): its title, its due day as `date`, its time as `until`, minutes from its
   words (ASG_WORDS_AN_HOUR), its course, weight, mark and noAI; a submitted or marked one ticked for good (done, no day, so it never leaves). A title
   already on the list (any case) is not added twice. Per person: the backup tab first (time, person, the old assignments cell, the old todo cell),
   read back; the size cap; the todo cell read back; only then the assignments cell emptied. Nothing left to move is "nothing to do", so a re-run is a
   no-op. Its note and link stay in the backup row (the Docket keeps names only). tools/docket-assignments.js checks it. */
const ASG_DOCKET_BACKUP = 'backup_assignments_docket_27nov', ASG_WORDS_AN_HOUR = 250;
function asgDocketItem_(a) {
  const o = { title: S(a && a.title).slice(0, 300) }, words = S(a.unit).toLowerCase() === 'words' ? Number(a.amount) || 0 : 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(S(a.due))) o.date = S(a.due);
  if (/^\d{2}:\d{2}$/.test(S(a.time))) o.until = S(a.time);
  if (words > 0) o.minutes = Math.min(1440, Math.max(1, Math.round(words * 60 / ASG_WORDS_AN_HOUR)));
  if (S(a.course)) o.course = S(a.course).slice(0, 120);
  if (S(a.weight) !== '' && isFinite(Number(a.weight))) o.weight = Number(a.weight);
  if (S(a.mark)) o.mark = S(a.mark).slice(0, 40);
  if (a.noAI === true) o.noAI = true;
  if (S(a.status) === 'submitted' || S(a.status) === 'marked') { o.done = true; o.doneOn = ''; }
  return o;
}
function assignmentsToDocket27NovRun_() {
  const t = read(TAB.people);
  let n = 0, people = 0;
  t.rows.forEach(r => {
    const was = S(r.assignments);
    let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
    const list = got && Array.isArray(got.assignments) ? got.assignments.filter(a => a && S(a.title)) : [];
    if (!was || !list.length) return;
    const todoWas = S(r.todo);
    let cell = null; try { cell = JSON.parse(todoWas); } catch (e) { cell = null; }
    if (!cell || typeof cell !== 'object' || !Array.isArray(cell.lists))
      cell = { v: 1, lists: todoWas ? [{ name: DK_ONE_LIST, items: todoWas.split('\n').map(x => x.trim()).filter(Boolean).map(title => ({ title: title })) }] : [] };
    if (!cell.lists.length) cell.lists.push({ name: DK_ONE_LIST, items: [] });
    const L = cell.lists[0]; L.items = Array.isArray(L.items) ? L.items : [];
    const have = L.items.map(it => S(it && it.title).toLowerCase());
    list.forEach(a => { const it = asgDocketItem_(a); if (have.indexOf(it.title.toLowerCase()) < 0) { L.items.push(it); have.push(it.title.toLowerCase()); n++; } });
    const todo = todoTidy_(JSON.stringify(cell));
    if (todo.length > DOCKET_CELL_MAX) throw new Error('a docket would be ' + todo.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved for ' + S(r.person_id));
    const ss = t.sheet.getParent(), bk = ss.getSheetByName(ASG_DOCKET_BACKUP) || ss.insertSheet(ASG_DOCKET_BACKUP);
    bk.appendRow([new Date(), S(r.person_id), was, todoWas]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    if (!setCell(t, r, 'todo', todo)) throw new Error('the people tab has no todo column - nothing was saved');
    clearCache();
    const back = read(TAB.people).rows.find(x => S(x.person_id) === S(r.person_id));
    if (!back || S(back.todo) !== todo) throw new Error('the docket did not read back - the assignments were kept');
    if (!setCell(t, r, 'assignments', '')) throw new Error('the people tab has no assignments column');
    people++;
  });
  if (!people) return 'nothing to do';
  return n + ' assignment(s) of ' + people + ' person(s) now Docket to-dos (the old cells in ' + ASG_DOCKET_BACKUP + ')';
}

/* BOOKINGS ARE LESSONS ON THE ONE LIST (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE). Every booking (jobs tab, not a waiting
   list, not cancelled) with a date today or later becomes a lesson in each learner's `lessons` cell (booking.gs): its dates and start time, its
   length, its confirmed tutor (else the one it named), its payer (the client), its learners (its children matched among the payer's own, else the
   client), its venue and room, its money (from today on) shared over the learners, the owner's paid tick set for its term when it was paid (nobody is asked to accept it any more; no money moves on the site).
   The backup tab first (time, job id, the whole row, the learners), read back; then each cell, read back. A booking already moved (a lesson
   `fromJob` it) is skipped, so a re-run is a no-op; one with no tutor or client found is left and named. tools/lesson-book.js checks it. */
const JOBS_LESSONS_BACKUP = 'backup_bookings_lessons_27nov';
function bookingsToLessons27NovRun_() {
  const jobs = read(TAB.jobs), people = read(TAB.people), today = lsDay_(new Date());
  const moved = {};
  people.rows.forEach(r => lessonsOfRow_(r).forEach(ls => { if (S(ls.fromJob)) moved[S(ls.fromJob)] = true; }));
  let n = 0; const left = [];
  (jobs.rows || []).forEach(j => {
    const jobId = S(j.job_id) || String(j._row);
    if (moved[jobId] || norm(j.kind) === 'waitlist') return;
    const status = jobStatusOf(jobId);
    if (status === 'cancelled') return;
    const tm = /(\d{1,2}):(\d{2})/.exec(fmtTime(j.start_time)), at = tm ? ('0' + tm[1]).slice(-2) + ':' + tm[2] : '00:00';
    const all = sessionDatesOf(j).map(sheetDate).filter(Boolean).map(d => lsDay_(d) + 'T' + at).sort();
    /* FORWARD ONLY (owner, 28 Nov): the lesson holds the dates from today; its money is their share. */
    const dates = all.filter(d => d.slice(0, 10) >= today);
    if (!dates.length) return;
    const tp = tutorsIn(jobId), tName = (tp.find(p => p.status === BM.AGREED || p.status === BM.BOOKED) || tp[0] || {}).name;
    const tutor = tName ? findPerson(tName) : null, client = clientsIn(jobId)[0], payer = client ? findPerson(client.name) : null;
    if (!tutor || !payer) { left.push(jobId); return; }
    const kids = S(j.for_children).split(/[,\n]/).map(x => key(x)).filter(Boolean), own = acceptedChildren(S(payer.person_id));
    const learners = kids.map(k => own.find(c => key(personDisplayName(c)) === k || key(c.first_name) === k || key(S(c.first_name) + ' ' + S(c.last_name)) === k)).filter(Boolean);
    const who = learners.length ? learners : [payer];
    const total = Math.round(N(S(j.price_total) !== '' ? j.price_total : j.gross) * 100 * dates.length / all.length), share = Math.round(total / who.length);
    const ss = jobs.sheet.getParent(), bk = ss.getSheetByName(JOBS_LESSONS_BACKUP) || ss.insertSheet(JOBS_LESSONS_BACKUP);
    const row = {}; Object.keys(j).filter(k => k !== '_row').forEach(k => { row[k] = j[k] instanceof Date ? j[k].toISOString() : j[k]; });
    const was = JSON.stringify(row);
    bk.appendRow([new Date(), jobId, was, who.map(p => S(p.person_id)).join(',')]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    who.forEach((p, i) => {
      clearCache();
      const t = read(TAB.people), r = t.rows.find(x => S(x.person_id) === S(p.person_id));
      const ls = { id: 'L-' + jobId + (who.length > 1 ? '-' + (i + 1) : ''), kind: 'lesson', fromJob: jobId,
        title: ('Lesson ' + S(j.subject)).trim().slice(0, 120), start: dates[0], minutes: Math.round((N(j.hours_per_session) || 1) * 60), rrule: '', rdate: dates.slice(1),
        exdate: [], moved: [], dates, term: S(j.term_name), tutorId: S(tutor.person_id), learnerId: S(p.person_id), payerId: S(payer.person_id),
        subject: S(j.subject).slice(0, 60), level: S(j.level).slice(0, 40), venue: S(j.venue).slice(0, 80), room: S(j.room).slice(0, 60),
        meet: '', from: today, totalPence: share, perLessonPence: Math.round(share / dates.length), tutorPayPence: Math.round(N(j.tutor_pay) * 100 / who.length),
        /* THE OWNER'S PAID TICK (owner, 28 Nov): a booking paid through the old checkout is ticked for its term; no money moves on the site. */
        paid: status === 'active' ? { [S(j.term_name) || 'term']: today } : {}, bookedAt: lsIso_(Math.floor(Date.now() / 6e4)) };
      const why = lessonSave_(t, r, lessonsOfRow_(r).concat([ls]));
      if (why) throw new Error(why + ' - ' + jobId + ' stopped there');
      clearCache();
      const back = read(TAB.people).rows.find(x => S(x.person_id) === S(p.person_id));
      if (!lessonsOfRow_(back).some(x => x.id === ls.id)) throw new Error('a lesson did not read back - ' + jobId + ' stopped there');
      n++;
    });
  });
  if (!n) return 'nothing to do' + (left.length ? ' (' + left.length + ' booking(s) with no tutor or client found: ' + left.join(', ') + ')' : '');
  return n + ' lesson(s) from the bookings (their rows in ' + JOBS_LESSONS_BACKUP + ')' + (left.length ? '; left for an admin: ' + left.join(', ') : '');
}

/* DOCKET INBOX (owner, 25 Nov; one list, 25 Nov night; EVERY FIELD, 28 Nov): a private Ledger tab `docket_inbox` that Claude, Gemini or the owner drops
   rows into. Its columns are `title`, `replaces`, `delete` and one for EVERY field kinds.json declares for a docket item (LIST_KINDS.docket.fields, the
   one source: a new field is a new column by itself); any other column (`note`, `list`) is ignored. A cell is read as its field's type: a `titles`
   field " | "-separated, a flag yes/no, a number, a date, time or moment as written (a sheet date read as one); every given field is put through
   listItemTidy_, the site's own save tidy, and a value it would cut, change or drop refuses the whole row (named in the answer, the row left in the
   tab for the owner). On every admin page load (setupOnAdminLoad_), if it has rows: the owner's cell is backed up (backup_docket_inbox: time, old
   cell, what changed), then each good row in order: `replaces` (" | ", any case) removes those items, the new one taking the first one's place; a
   title not there is added at the end of the one list ("Docket"; made when missing) with its given fields; a title already there (any case) has
   only its given fields set (an empty cell leaves a field alone; with none given it is skipped); `delete` yes removes the titled item; a row with no
   title and a `replaces` only removes. The size cap is kept and the cell read back, then the rows applied are deleted (the header and refused rows
   stay). No tab or no rows: nothing happens. No item text is ever in the repo. tools/docket-inbox.js checks it. */
const DOCKET_INBOX_TAB = 'docket_inbox', DOCKET_INBOX_BACKUP = 'backup_docket_inbox';
const DOCKET_INBOX_YES = ['yes', 'y', 'true', '1', 'x'], DOCKET_INBOX_NO = ['no', 'n', 'false', '0'];
/* ONE CELL AS ITS FIELD: { v } read, or { why } refused, or null for an empty cell. */
function docketInboxCell_(F, raw) {
  if (raw === '' || raw == null) return null;
  if (raw instanceof Date) {
    const hm = /(\d{1,2}):(\d{2})/.exec(fmtTime(raw)), t = hm ? ('0' + hm[1]).slice(-2) + ':' + hm[2] : '';
    raw = F.type === 'time' ? t : F.type === 'moment' && t && t !== '00:00' ? lsDay_(raw) + 'T' + t : lsDay_(raw);
  }
  const s = S(raw).trim();
  if (!s) return null;
  if (F.type === 'titles') return { v: s.split('|').map(x => x.trim()).filter(Boolean) };
  if (F.type === 'flag') { const w = s.toLowerCase(); return DOCKET_INBOX_YES.indexOf(w) >= 0 ? { v: true } : DOCKET_INBOX_NO.indexOf(w) >= 0 ? { v: false } : { why: F.f + ' is yes or no' }; }
  if (F.type === 'number') return { v: s };
  return { v: s };
}
function docketInboxRun_() {
  const t = read(TAB.people), ss = t.sheet && t.sheet.getParent(), ib = ss && ss.getSheetByName(DOCKET_INBOX_TAB);
  if (!ib) return 'no inbox tab';
  const n = ib.getLastRow() - 1;
  if (n < 1) return 'nothing to do';
  const H = ib.getRange(1, 1, 1, Math.max(ib.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
  const col = k => H.indexOf(k), rows = ib.getRange(2, 1, n, H.length).getValues();
  const cell = (r, k) => (col(k) < 0 ? '' : S(r[col(k)]).trim());
  const LK = LIST_KINDS.docket, FIELDS = LK.fields.filter(F => F.f !== 'title' && col(F.f.toLowerCase()) >= 0);
  const me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = was ? JSON.parse(was) : { v: 1, lists: [] }; } catch (e) { got = null; }
  if (!got || typeof got !== 'object') throw new Error('the owner\'s docket cell is not JSON - nothing changed');
  got.lists = Array.isArray(got.lists) ? got.lists.filter(Boolean) : [];
  let L = got.lists.find(x => S(x.name) === DK_ONE_LIST) || got.lists[0];
  if (!L) { L = { name: DK_ONE_LIST, items: [] }; got.lists.push(L); }
  L.items = (L.items || []).filter(Boolean);
  const added = [], skipped = [], removed = [], updated = [], refused = [], done = [];
  const lc = v => S(v).trim().toLowerCase();
  rows.forEach((r, i) => {
    const title = cell(r, 'title'), del = DOCKET_INBOX_YES.indexOf(lc(cell(r, 'delete'))) >= 0;
    const rep = cell(r, 'replaces').split('|').map(x => x.trim().toLowerCase()).filter(x => x && x !== title.toLowerCase());
    /* EACH GIVEN FIELD THROUGH THE SITE'S OWN TIDY: what it would not keep as given refuses the row. */
    const given = {}, why = [];
    FIELDS.forEach(F => { const c = docketInboxCell_(F, r[col(F.f.toLowerCase())]); if (!c) return; if (c.why) why.push(c.why); else given[F.f] = c.v; });
    if (title.length > 300) why.push('title over 300 characters');
    const tidy = listItemTidy_(LK, Object.assign({}, given), false, 0);
    Object.keys(given).forEach(f => { const a = given[f], b = tidy[f], F = LK.fields.find(x => x.f === f);
      const same = Array.isArray(a) ? Array.isArray(b) && b.length === a.length && b.every((x, k) => x === a[k]) : F.type === 'number' ? b === Number(a) : b === a;
      if (!same) why.push(f + ' "' + (Array.isArray(a) ? a.join(' | ') : S(a)) + '" is not a ' + F.type + (F.type === 'number' ? ' from ' + F.min + ' to ' + F.max : '') + (F.max && F.type !== 'number' ? ' (at most ' + F.max + ' characters)' : '') + (F.options ? ' (' + F.options.join(', ') + ')' : '')); });
    if (!title && (Object.keys(given).length || del)) why.push('no title');
    if (why.length) { refused.push('row ' + (i + 2) + ': ' + why.join('; ')); return; }
    done.push(i);
    if (!title && !rep.length) return;
    const delTitle = del ? [title.toLowerCase()] : [];
    let at = -1, kept = 0;
    L.items = L.items.filter(it => {
      const k = lc(it.title);
      if (rep.indexOf(k) < 0 && delTitle.indexOf(k) < 0) { kept++; return true; }
      if (at < 0) at = kept;
      removed.push(S(it.title)); return false;
    });
    /* A DELETE-ONLY ROW (owner, 25 Nov night): no title, only `replaces`, or `delete` yes: those items go, nothing is added. */
    if (!title || del) return;
    const there = L.items.find(it => lc(it.title) === title.toLowerCase());
    if (there) {
      if (!Object.keys(given).length) { skipped.push(title); return; }
      Object.assign(there, tidy); updated.push(title + ' (' + Object.keys(given).join(', ') + ')'); return;
    }
    L.items.splice(at < 0 ? L.items.length : at, 0, Object.assign({ title }, tidy));
    added.push(title);
  });
  if (added.length || removed.length || updated.length) {
    const titles = 'added (' + added.length + '): ' + added.join(' | ') + (skipped.length ? '; skipped (' + skipped.length + '): ' + skipped.join(' | ') : '')
      + (removed.length ? '; replaced (' + removed.length + '): ' + removed.join(' | ') : '') + (updated.length ? '; updated (' + updated.length + '): ' + updated.join(' | ') : '');
    const bk = ss.getSheetByName(DOCKET_INBOX_BACKUP) || ss.insertSheet(DOCKET_INBOX_BACKUP);
    bk.appendRow([new Date(), was, titles]);
    if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    const out = JSON.stringify(got);
    if (out.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + out.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
    if (!setCell(t, me, 'todo', out)) throw new Error('the people tab has no todo column - nothing was saved');
    clearCache();
    const back = read(TAB.people).rows.find(r => isOwner_(r));
    if (!back || S(back.todo) !== out) throw new Error('the docket did not read back - the inbox rows were kept');
  }
  done.slice().reverse().forEach(i => ib.deleteRows(2 + i, 1));
  return added.length + ' added, ' + updated.length + ' updated, ' + skipped.length + ' already there, ' + removed.length + ' replaced; ' + done.length + ' inbox row(s) cleared'
    + (refused.length ? '; ' + refused.length + ' refused and left in the tab: ' + refused.join(' / ') : '');
}
/* THE REGULAR CLIENTS AS LESSONS (owner, 29 Nov: his five regulars were only `session` rows in the items tab, so not on his Docket). Each
   session row becomes an official lesson through the site's own path (lessonShape_ then lessonKeep_, post-booking.gs; lessonTell_ is never
   called, and neither reaches notify, deliver_ or mail, so nobody is told): learner its person_id (and its `learners` names matched among the
   payer's children), payer the learner's parent (family_link) else the learner, tutor the owner, the first lesson the first `days` on/after
   SESS_LESSONS_FROM at `start`, weekly on `days`, minutes end - start, end date `last_date` else open-ended, `through` as the row's, a private
   place built from place/address/room (Online carries the Meet link found in `notes`), `paid` the booking's paid tick. The backup tab first
   (every session row, once), read back. A row already moved (a lesson `fromSession` it) is skipped, so a re-run is a no-op; a row the shape
   refuses is named and the job throws (retried) once the rest are kept. The session rows stay. */
const SESS_LESSONS_BACKUP = 'backup_sessions_lessons_29nov', SESS_LESSONS_FROM = '2026-11-30';
const SESS_DAY_ = { mo: 'MO', tu: 'TU', we: 'WE', th: 'TH', fr: 'FR', sa: 'SA', su: 'SU' };
function sessHm_(v) {
  if (v instanceof Date) return ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2);
  const m = /(\d{1,2})[:.](\d{2})/.exec(S(v)) || /^(\d{1,2})$/.exec(S(v).trim());
  return m ? ('0' + m[1]).slice(-2) + ':' + (m[2] || '00') : '';
}
function sessionsToLessons29NovRun_() {
  clearCache();
  const img = storeImg_(TAB.items, ['session']);
  if (!img.sheet) throw new Error('no items tab');
  const H = img.headers, rows = img.rows.filter(r => S(r.kind) === 'session').sort((a, b) => a._row - b._row);
  if (!rows.length) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id)), moved = {};
  read(TAB.people).rows.forEach(r => lessonsOfRow_(r).forEach(ls => { if (S(ls.fromSession)) moved[S(ls.fromSession)] = true; }));
  const data = r => { let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { d = {}; } const o = {}; Object.keys(d).forEach(k => { o[k] = storeCell_(d[k]); }); return o; };
  const todo = rows.map(r => { const d = data(r); return { r, d, sid: S(d.session_id) || S(r.id) || String(r._row) }; }).filter(x => !moved[x.sid]);
  if (!todo.length) return 'nothing to do';
  /* THE BACKUP, FIRST: every session row to move, each column as it is; one already held is not added again. */
  const cells = r => H.map(h => (r[h] === undefined || r[h] === null ? '' : r[h])), k = v => JSON.stringify(v.map(c => (c instanceof Date ? c.getTime() : String(c))));
  const ss = img.sheet.getParent(), bk = ss.getSheetByName(SESS_LESSONS_BACKUP) || ss.insertSheet(SESS_LESSONS_BACKUP);
  const held = () => { const n = bk.getLastRow(); return n > 1 ? bk.getRange(2, 1, n - 1, H.length).getValues().map(k) : []; };
  if (!bk.getLastRow()) bk.getRange(1, 1, 1, H.length).setValues([H]);
  const have = held(), add = todo.map(x => cells(x.r)).filter(v => have.indexOf(k(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, H.length).setValues(add);
  const now = held();
  if (!todo.every(x => now.indexOf(k(cells(x.r))) !== -1)) throw new Error('the backup does not hold every session row - nothing changed');
  let n = 0; const left = [];
  todo.forEach(({ d, sid }) => {
    const no = why => { left.push(sid + ': ' + why); };
    const learner = findPerson('', S(d.person_id));
    if (!learner) return no('no person ' + S(d.person_id));
    const payer = acceptedParents(S(learner.person_id))[0] || learner;
    const kids = acceptedChildren(S(payer.person_id)), names = S(d.learners).split(/[,&\n]|\band\b/).map(x => key(x)).filter(Boolean);
    const more = names.map(nm => kids.find(c => key(personDisplayName(c)) === nm || key(c.first_name) === nm || key(S(c.first_name) + ' ' + S(c.last_name)) === nm))
      .filter(c => c && S(c.person_id) !== S(learner.person_id)).map(c => S(c.person_id));
    const by = S(d.days).toLowerCase().match(/mo|tu|we|th|fr|sa|su/g) || [], days = by.map(x => SESS_DAY_[x]).filter((x, i, a) => a.indexOf(x) === i);
    const a = sessHm_(d.start), b = sessHm_(d.end);
    if (!days.length || !a || !b) return no('its days or times could not be read');
    const minutes = (+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3));
    const order = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], base = Date.parse(SESS_LESSONS_FROM + 'T00:00Z');
    let first = '';
    for (let i = 0; i < 7 && !first; i++) { const day = new Date(base + i * 864e5); if (days.indexOf(order[day.getUTCDay()]) >= 0) first = day.toISOString().slice(0, 10); }
    const end = d.last_date ? lsDay_(d.last_date) : '';
    /* ITS PLACE, a private record in the owner's lessons cell (as postPlaceSave_ keeps one); an Online one named with its learner, each its own Meet link. */
    const online = /online/i.test(S(d.place)), meet = online ? lessonMeet_((/https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}/.exec(S(d.notes)) || [''])[0]) : '';
    let placeId = '';
    if (S(d.place) || S(d.address)) {
      const name = (online ? 'Online (' + personDisplayName(learner) + ')' : (S(d.place).trim() || S(d.address).trim())).slice(0, 80);
      const why = withWriteLock_(() => {
        clearCache();
        const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(me.person_id));
        let c = null; try { c = JSON.parse(S(row && row.lessons)); } catch (e) { c = null; }
        const list = c && Array.isArray(c.places) ? c.places : [], was = placeFindPure_(list, '', name);
        const pc = (/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i.exec(S(d.address)) || [''])[0];
        const p = { id: was ? S(was.id) : 'PL-' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name,
          address: online ? '' : S(d.address).slice(0, 160), postcode: pc.toUpperCase().slice(0, 10), meet };
        placeId = p.id;
        return lessonSave_(t, row, lessonsOfRow_(row), list.filter(x => x !== was).concat([p]));
      }, { wait: 10000, busy: () => 'busy' });
      if (why) return no('its place: ' + why);
    }
    const it = { id: 'L-S-' + sid, fromSession: sid, start: first + 'T' + a, rrule: 'FREQ=WEEKLY;BYDAY=' + days.join(','), rdate: [] };
    const body = { learnerId: S(learner.person_id), learnerIds: more, payerId: S(payer.person_id), tutorId: S(me.person_id), minutes, end,
      through: S(d.through), placeId, room: S(d.room), subject: S(d.subject), level: S(d.level) };
    clearCache();
    const got = lessonShape_(me, body, it);
    if (got.error) return no(got.error);
    /* THE BOOKING'S PAID TICK (the invoice's, lessonMoneyPure_). */
    if (TRUE_(d.paid)) got.ls.paid = { invoice: lsDay_(new Date()) };
    const saved = lessonKeep_(got);
    if (!saved || !saved.id) { let e = 'not saved'; try { e = JSON.parse(saved.getContent()).error || e; } catch (x) { e = 'not saved'; } return no(e); }
    n++;
  });
  clearCache();
  const said = n + ' lesson(s) from the session rows (the rows kept, and copied to ' + SESS_LESSONS_BACKUP + ')';
  if (left.length) throw new Error(said + '; not made: ' + left.join(' / '));
  return said;
}
/* ---------- THE ONE-OFF JOBS, RUN ONCE, BY THEMSELVES § */
const MIGRATIONS = [
  /* EVERY PIN FOUR DIGITS (owner, 10 Nov): a longer one keeps its first four; signing in with the old one still works (authCheckPin_). */
  { id: 'pins-four',
    what: 'every PIN longer than four digits cut to its first four',
    run: () => { const t = read(TAB.people); t.rows.forEach(r => { const p = S(r.pin); if (/^\d{5,8}$/.test(p)) authSetPin_(t, r, p.slice(0, 4)); }); } },
  /* `likes-to-reactions` WAS HERE, AND ITS ID STAYS SPENT: `tidy-old-tabs` turns any like still left into a 👍 before the tab goes. */

  { id: 'nightly-jobs',
    what: 'the page-count sweep and the job closer, on a daily trigger',
    run: () => installTriggers_() },

  /* The nightly list gained the geocoder, and `nightly-jobs` has already run — a migration is remembered by its id, so the only way to install a new trigger is a § */
  { id: 'nightly-jobs-with-geocode',
    what: 'the nightly list again, now including the geocoder',
    run: () => installTriggers_() },

  /* "English Lang." and "English Language" were two spellings of one subject, on 48 rows and 198 rows — and to everything downstream they are two different § */
  { id: 'english-lang-to-english-language',
    what: 'every "English Lang." becomes "English Language"',
    run: () => renameValue_('English Lang.>English Language') },

  /* THE SAME RENAME AGAIN, under a new name, because the first one ran before it knew how to merge. § */
  { id: 'english-language-merge-duplicates',
    what: 'one subject in the dropdown and one row in pricing, not two of each',
    run: () => renameValue_('English Lang.>English Language') },

  /* ONE SPELLING OF EACH EXAM BOARD. § */
  { id: 'exam-board-one-spelling',
    what: 'every spelling of Edexcel becomes "Edexcel"',
    run: () => renameValue_('edexcel>Edexcel') },

  /* PUT THE VENUES ON THE MAP, without anybody being asked to do anything. § */
  { id: 'venue-coordinates',
    /* SAFE TO REPEAT, so it is allowed to fail and try again. It writes only what is missing and
       never overwrites, so running it twice does what running it once did. */
    retry: true,
    what: 'venues get their postcodes and coordinates, so the map can place them',
    run: () => {
      const seeded = seedPostcodes();
      const out = geocodeVenues();
      /* THROWN, so the ledger does not record it. § */
      if (out.error) throw new Error(out.error);
      out.seeded = seeded;
      return out;
    } },

  /* PUT THE VENUES ON THE MAP. § */
  { id: 'place-the-venues',
    what: 'every venue with a postcode gets its coordinates',
    run: () => geocodeVenues() },

  /* ---------- `seed-the-families` WAS HERE, AND ITS ID STAYS SPENT § */

  /* ---------- THREE PAPER MIGRATIONS WERE HERE, AND THEIR IDS STAY SPENT § */

  /* `colliers-wood-landmarks` WAS HERE, AND ITS ID STAYS SPENT: the landmarks went with the map that never drew (431). */

  /* EVERY WEARABLE IN THE SHOP HAS BEEN FREE SINCE THE TWO TABS WERE MERGED, and `seedAvatarItems` cannot fix it: § */
  { id: 'price-the-wearables',
    retry: true,
    what: 'the wearables get the prices they have in the code, without touching one anybody typed',
    run: () => repairShopPrices() },

  /* THE SUNDAY EMAIL BOOKS ITSELF (361): the owner forgot which functions they had run. Safe to repeat; the hour is kept right on every admin page load too. */
  { id: 'sunday-email',
    retry: true,
    what: 'the Sunday parent email is booked at weekly_digest_hour (9pm unless the config tab says otherwise)',
    run: () => digestKeepBooked_() || 'already booked at the right hour' },

  /* EVERYBODY'S HANDLE BECOMES THE TEMPLATE THEY CAN WORK OUT ALONE (364); the old one stays a sign-in alias. */
  { id: 'handles-to-template',
    retry: true,
    what: 'every handle becomes first initial, day of the month born, surname initial',
    run: () => { const r = renameHandles_(); if (r && r.error) throw new Error(r.error); return r; } },

  /* THE OWNER (367): a handle is the first initial and the year they joined. A new id, so the move runs once more. */
  { id: 'handles-initial-year',
    retry: true,
    what: 'every handle becomes first initial and the year they joined',
    run: () => { const r = renameHandles_(); if (r && r.error) throw new Error(r.error); return r; } },

  /* THE OWNER (372): first and last letter of the first name and the year joined. A new id, so it runs once more. */
  { id: 'handles-first-last-year',
    retry: true,
    what: 'every handle becomes the first and last letter of the first name and the year they joined',
    run: () => { const r = renameHandles_(); if (r && r.error) throw new Error(r.error); return r; } },

  /* THE HANDLE FOLLOWS THE FIRST NAME (owner, 13 Nov): first two + last two letters + year; every handle that does not fit moves, the old one still signs in. */
  { id: 'handles-follow-first-name',
    retry: true,
    what: 'every handle that does not fit its first name is made again from it',
    run: () => { const r = renameHandles_(); if (r && r.error) throw new Error(r.error); return r; } },

  /* THE OWNER (494): the old reports read, then the table retired — every row not closed becomes a note for Claude, marked `migrated`. */
  { id: 'reports-to-notes',
    retry: true,
    what: 'every open report becomes a Note for Claude, as its reporter on its date; the reports tab is history after',
    run: () => reportsMigrate_() },

  /* THE LIBRARY MOVES INTO THE LEDGER (397): copied from LIB_SOURCE_COMMIT a few minutes at a time by a trigger, then every row checked against its source. */
  { id: 'library-to-ledger',
    retry: true,
    what: 'the questions, answers, practicals and content cards are copied into the Ledger and checked row by row',
    run: () => libMigrate_(),
    progress: () => libSetupSays_() },

  /* EVERY OLD JOB GETS ITS BOOKED HOURS (434): blank `slot_codes` filled from weekday + start + length; only blanks, so safe to repeat. */
  { id: 'jobs-slot-codes',
    retry: true,
    what: 'every booking gets its booked hours in slot_codes, so busy hours read one column',
    run: () => backfillSlotCodes_() },

  /* A DONE TICKED BY MISTAKE (498): every note marked done on 2026-10-28 that data/notes-done.json does not list is open again. */
  { id: 'notes-reopen-2026-10-28',
    retry: true,
    what: 'the notes ticked done on 28 October that no session addressed are open again',
    run: () => claudeNotesReopen_('2026-10-28') },

  /* THE KINDS NOTHING READ (queue step 7, 22 Nov): their items rows copied whole to a backup tab, checked there, then deleted. Twice does what once did. */
  { id: 'dead-kinds-22nov',
    what: 'the items rows of six kinds nothing reads, kept in backup_dead_kinds_22nov, then deleted',
    run: () => storeDropKinds_(DEAD_KINDS_22NOV, DEAD_KINDS_BACKUP) },
  { id: 'assign-noai-22nov',
    retry: true,
    what: 'assignments whose note says no generative AI marked noAI (tracked only)',
    run: () => assignNoAiRun_() },
  /* THE OWNER'S DOCKET JOBS OF 21-25 NOV WERE HERE, AND THEIR IDS STAY SPENT: docket-owner-tidy-22nov, docket-hot-breakfast-23nov,
     docket-tidy-23nov, docket-ideas-to-desk-23nov, docket-slots-23nov, docket-meals-24nov, docket-meal-cycle-25nov. The one list replaced them. */
  { id: 'docket-onelist-25nov',
    retry: true,
    what: "the docket as one list, names only: Every 8 hours and @ Desk merged into \"Docket\", each item its title, repeat, date and done state (backup tab first, the whole old cell in it)",
    run: () => docketOneList25NovRun_() },
  /* THE ONE LIST AGAIN, EVERY FIELD KEPT (owner, 28 Nov: the cell was two lists again); before the plan's numbers, which need the one list. */
  { id: 'docket-onelist-28nov',
    retry: true,
    what: "the owner's docket folded into the one list \"Docket\" again, every field of every item and the slots kept (backup tab first, the whole old cell in it)",
    run: () => docketOneList28NovRun_() },
  /* AFTER THE ONE LIST (it would drop these fields; this one throws, and is retried, until the one list is there). */
  { id: 'docket-plan-27nov',
    retry: true,
    what: "the plan's numbers on the owner's Docket items (minutes, runs, place, window, before-everything, meal group, deadline; matched by title; nothing else touched; backup tab first)",
    run: () => docketPlan27NovRun_() },
  /* THE ONE TIME LIST (owner, 27 Nov): the Assignments tool went; its rows are Docket to-dos (backup tab first; a re-run a no-op). */
  { id: 'assignments-docket-27nov',
    retry: true,
    what: "every person's assignments as to-dos on their own Docket (due as the date, minutes from the words, course, weight, mark, noAI; backup tab first, the old cells in it)",
    run: () => assignmentsToDocket27NovRun_() },
  /* THE PERSONAL ARCHIVE (owner, 27 Nov): the library cards and notepads are Archive entries (backup tab first; a re-run a no-op). */
  { id: 'archive-28nov',
    retry: true,
    what: "every library card and notepad as an Archive entry of its person (backup tab first, the old values in it; then the old rows go)",
    run: () => archive28NovRun_() },
  /* PRAYER AS STEPS (owner, 28 Nov): one item of steps, the reading item inside it, three standing lines (after the one list; backup tab first). */
  { id: 'docket-prayer-28nov',
    retry: true,
    what: "the owner's Prayer as one item of steps in order (each option's note kept), the reading item removed, three standing lines, the empty slot gone (backup tab first)",
    run: () => docketPrayer28NovRun_() },
  /* READING TRACKS (owner, 28 Nov): Prayer's reading step reads a track per cycle, bookmarks at the start (after the prayer job; backup tab first). */
  { id: 'docket-tracks-28nov',
    retry: true,
    what: "the owner's Prayer reading step set to read Bible in a year at 06:00, Wisdom at 12:00 and Fathers at 18:00, each bookmark at the start (backup tab first)",
    run: () => docketTracks28NovRun_() },
  /* BEFORE (owner, 28 Nov): the owner's brush-teeth item goes before every meal (after the one list; backup tab first; a re-run a no-op). */
  { id: 'docket-before-28nov',
    retry: true,
    what: "the owner's brush-teeth Docket item set to go before every meal (before: meal; only if it has none; backup tab first)",
    run: () => docketBefore28NovRun_() },
  /* BEFORE, TWO MORE (owner, 28 Nov): Shopping before every meal, Exercise before the shower (after the one list; backup tab first; a re-run a no-op). */
  { id: 'docket-before-2-28nov',
    retry: true,
    what: "the owner's Shopping item set to go before every meal, Exercise before Shower, every cycle item before one-offs (each added only if absent), Laundry runs 50 (backup tab first)",
    run: () => docketBefore2_28NovRun_() },
  /* FOOD AND EXERCISE (owner, 28 Nov): the docket data changes, rotating food and exercise lines, the seed rows from docket_seed_28nov (backup tab first; a re-run a no-op). */
  { id: 'docket-food-28nov',
    retry: true,
    what: "the owner's Shower before Minox, Floss before Brush teeth, Short walk and Wash up deleted, the food lines rotating (a Fats line added), Exercise as push, pull, legs and core lines, Shopping marking food bought, the food and exercise rows from docket_seed_28nov (backup tab first)",
    run: () => docketFood28NovRun_() },
  /* GETTING THERE IS WORKED OUT (owner, 29 Nov): every typed `lead` gone from places and Docket items (backup tab first; a re-run a no-op). */
  { id: 'place-lead-29nov',
    retry: true,
    what: "every place's and Docket item's typed minutes to get there (lead) removed: it is worked out from the addresses now (backup tab first)",
    run: () => placeLead29NovRun_() },
  /* BOOKING IS ADDING TO THE ONE LIST (owner, 27 Nov): every live booking is a lesson in its learners' cells (backup tab first; a re-run a no-op). */
  { id: 'bookings-lessons-27nov',
    retry: true,
    what: "every live booking as a lesson on its learners' one list (dates from today, tutor, payer, learners, venue, price; paid ones ticked paid for their term; backup tab first)",
    run: () => bookingsToLessons27NovRun_() },
  /* THE REGULAR CLIENTS (owner, 29 Nov): every `session` row an official lesson by the site's own path, nobody told (backup tab first; a re-run a no-op). */
  { id: 'lessons-from-sessions-29nov',
    retry: true,
    what: "every session row (the owner's regular clients) as an official lesson: its learner, the parent paying, the owner teaching, weekly on its days from 30 Nov, its own place, through and paid tick; no notifications; the rows stay (backup tab first)",
    run: () => sessionsToLessons29NovRun_() },
];

/* ---------- MOVING ROWS OUT OF THE ITEMS TAB, NEVER LOSING ONE (queue step 7, 22 Nov) ----------
   Every items row of `kinds` is appended, every column as it is, to the tab `backup` in the same file (one it already holds is
   not appended again); the backup is read back, and only when every row is there are they deleted, bottom up. */
const DEAD_KINDS_22NOV = ['invite', 'biz_check', 'owner_answer', 'landmark', 'landmark_part', 'map_shape'];
const DEAD_KINDS_BACKUP = 'backup_dead_kinds_22nov';
function storeDropKinds_(kinds, backup) {
  clearCache();
  const img = storeImg_(TAB.items, kinds);
  if (!img.sheet) throw new Error('no items tab');
  const H = img.headers, cells = r => H.map(h => (r[h] === undefined || r[h] === null ? '' : r[h]));
  const key = v => JSON.stringify(v.map(c => (c instanceof Date ? c.getTime() : String(c))));
  const gone = img.rows.filter(r => kinds.indexOf(S(r.kind)) !== -1).sort((a, b) => a._row - b._row);
  if (!gone.length) return 'nothing left to move';
  const ss = img.sheet.getParent(), bk = ss.getSheetByName(backup) || ss.insertSheet(backup);
  const held = () => { const n = bk.getLastRow(); return n > 1 ? bk.getRange(2, 1, n - 1, H.length).getValues().map(key) : []; };
  if (!bk.getLastRow()) bk.getRange(1, 1, 1, H.length).setValues([H]);
  const have = held(), add = gone.map(cells).filter(v => have.indexOf(key(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, H.length).setValues(add);
  const now = held();
  if (!gone.every(r => now.indexOf(key(cells(r))) !== -1)) throw new Error('the backup does not hold every row - nothing was deleted');
  const at = gone.map(r => r._row).sort((a, b) => b - a);
  for (let i = 0; i < at.length;) {
    let j = i;
    while (j + 1 < at.length && at[j + 1] === at[j] - 1) j++;
    img.sheet.deleteRows(at[j], j - i + 1);
    i = j + 1;
  }
  POST_WROTE = true;
  clearCache();
  return gone.length + ' row(s) kept in ' + backup + ' and deleted from items';
}

/* ---------- THE PERSONAL ARCHIVE (owner, 27 Nov): every library card and every notepad becomes an Archive entry of its person ----------
   A library card is a title (its library, else "Library card") and its free fields, one `name: value` a line (Card number, PIN); a notepad is the
   entry "Notepad", its words the text. The backup tab first (every old card and notepad, once), read back; then the entries (an id made from the
   person and the card's place, so a re-run finds them there); read back; then the old rows go (storeDropKinds_, its own backup) and the notepad cells
   are emptied. Nothing to move is "nothing to do". A login is never written to the log or the reply: the reply counts. tools/archive-move.js checks it. */
const ARCHIVE_BACKUP = 'backup_archive_28nov', ARCHIVE_LIB_BACKUP = 'backup_archive_28nov_items';
function archiveOfCard_(r, n) {
  const pid = S(r.person_id), lines = [['Card number', S(r.card_number).trim()], ['PIN', S(r.pin).trim()]].filter(x => x[1]);
  return { archive_id: 'lib-' + pid + '-' + n, person_id: pid, title: S(r.library).trim() || 'Library card', fields: lines.map(x => x[0] + ': ' + x[1]).join('\n'), text: '' };
}
function archive28NovRun_() {
  clearCache();
  const cards = read(TAB.library_cards).rows.filter(r => S(r.person_id) && (S(r.library) || S(r.card_number) || S(r.pin))).sort((a, b) => a._row - b._row);
  const ppl = read(TAB.people), pads = ppl.rows.filter(r => S(r.person_id) && S(r.notepad).trim());
  if (!cards.length && !pads.length) return 'nothing to do';
  const most = LIST_KINDS.archive.fields.find(F => F.f === 'text').max;
  if (pads.some(r => S(r.notepad).length > most)) throw new Error('a notepad is over ' + most + ' characters - nothing changed');
  /* THE BACKUP, FIRST: [when, what, person, the old value as it was]; one already held is not added again. */
  const old = cards.map(r => ['library_card', S(r.person_id), JSON.stringify({ library: S(r.library), card_number: S(r.card_number), pin: S(r.pin) })])
    .concat(pads.map(r => ['notepad', S(r.person_id), S(r.notepad)]));
  const ss = ppl.sheet.getParent(), bk = ss.getSheetByName(ARCHIVE_BACKUP) || ss.insertSheet(ARCHIVE_BACKUP);
  const key = v => JSON.stringify(v.map(S)), held = () => { const n = bk.getLastRow(); return n ? bk.getRange(1, 2, n, 3).getValues().map(key) : []; };
  const was = held();
  old.filter(v => was.indexOf(key(v)) === -1).forEach(v => bk.appendRow([new Date()].concat(v)));
  const now = held();
  if (!old.every(v => now.indexOf(key(v)) !== -1)) throw new Error('the backup did not read back - nothing changed');
  /* THE ENTRIES, each through the one tidy; one already there (a re-run after a stop) is not added twice. */
  const seen = {}, want = cards.map(r => { const p = S(r.person_id); seen[p] = (seen[p] || 0) + 1; return archiveOfCard_(r, seen[p]); })
    .concat(pads.map(r => ({ archive_id: 'notepad-' + S(r.person_id), person_id: S(r.person_id), title: 'Notepad', fields: '', text: S(r.notepad) })));
  const t = read('archive'), there = t.rows.map(r => S(r.archive_id));
  want.filter(e => there.indexOf(e.archive_id) === -1).forEach(e => addRow(t, listTidy_('archive', [e], 'as-is')[0]));
  clearCache();
  const back = read('archive').rows.map(r => S(r.archive_id));
  if (!want.every(e => back.indexOf(e.archive_id) !== -1)) throw new Error('the archive did not read back - the old rows are kept');
  /* AND ONLY THEN THE OLD: the card rows out of the items tab, the notepad cells emptied. */
  if (cards.length) storeDropKinds_(['library_card'], ARCHIVE_LIB_BACKUP);
  clearCache();
  const p2 = read(TAB.people);
  p2.rows.filter(r => S(r.notepad).trim()).forEach(r => { if (!setCell(p2, r, 'notepad', '')) throw new Error('the people tab has no notepad column'); });
  clearCache();
  return cards.length + ' library card(s) and ' + pads.length + ' notepad(s) moved into the Archive (the old values in ' + ARCHIVE_BACKUP + ')';
}

/* HANDS UP (455): who wants the tutor, kept 30 minutes in one script property, pruned on every read. */
const HANDS_KEY = 'HELP_HANDS';
const HANDS_TTL_MS = 30 * 60 * 1000;
function handsRead_() {
  let all = {};
  try { all = JSON.parse(PropertiesService.getScriptProperties().getProperty(HANDS_KEY) || '{}') || {}; } catch (e) { all = {}; }
  const now = Date.now();
  Object.keys(all).forEach(k => { if (!all[k] || !(now - Number(all[k].at) < HANDS_TTL_MS)) delete all[k]; });
  return all;
}
function handsWrite_(all) {
  try { PropertiesService.getScriptProperties().setProperty(HANDS_KEY, JSON.stringify(all || {})); } catch (e) { /* script properties are best-effort here; the next run tries again */ }
}

/* ============================== POST ========================================================= */
/* ---------- WHO MAY DO WHAT: PERMISSIONS and levelOf_ (booking.gs), generated from data/settings/actions.json; RUNNABLE below. */

/* ---------- ACTIONS (generated) ---------- */
/* GENERATED by tools/permissions.js from data/settings/actions.json: edit the json, never this. */
/* A JOB FROM A URL (`?run=<job>&arg=…`), for an admin who proves name and PIN (getRun_). */
const RUNNABLE = {
  ensureSchema: () => runEnsureSchema_(),
  schemaGaps: () => schemaGaps(),
  makeBrandAccount: a => makeBrandAccount(a),
  installTriggers: () => installTriggers_(),
  listTriggers: () => listTriggers(),
  installSheetWatch: () => installSheetWatch_(),
  sheetWatchStatus: () => sheetWatchStatus(),
  clearPayloadCache: () => runClearPayloadCache_(),
  warmPayload: () => warmPayload(),
  checkEverything: () => checkEverything(),
  syncFilms: () => syncFilms(),
  libraryCopyStep: () => libraryCopyStep(),
  libraryStatus: () => libMigState_(),
  libImportDrive: () => runLibImportDrive_(),
  authoriseDrive: () => authoriseDrive(),
  checkScopes: () => checkScopes(),
  geocode: () => geocodeVenues(),
  regeocode: () => runRegeocode_(),
  rename: a => renameValue_(a),
  seedOptions: () => seedOptions(),
  priceWearables: () => repairShopPrices(),
  fillHandles: () => fillHandles(),
  tidyOldRows: () => migrateOldRows_(),
  renameHandles: () => renameHandles_(),
  seedHolidays: a => seedHolidays(a),
  rerun: a => runRerun_(a),
};
/* ---------- END ACTIONS ---------- */
