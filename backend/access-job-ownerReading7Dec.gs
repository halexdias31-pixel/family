/* THE OWNER'S READING PLACES, 7 DEC (owner-reading-7dec): he has read Genesis 1-2, Job 1 and Didache 1-9 (this morning's reading done), so
   today his Bible plan reads Genesis 3, his Wisdom plan Job 2 and his Fathers plan Didache 10. A plan with a first day (`from`) reads chapter
   k on day k after it (js/shared-time.js tickPlanN_), so each plan's `from` is set to that day less the chapter's place in the plan; his
   reading task's first part of today is recorded done (one tick each, kept as any tick is, by its fixed id). One migrate_ job on his todo
   cell alone, backup first; a re-run is "nothing to do". Proven on a book() by tools/checks/owner-reading.js. because: owner+persons */
const OWNER_READING_ = { day: '2026-12-07', plans: [{ id: 'bible-year', file: /(^|\/)\d*-?genesis(\.json)?$/i, ch: 3 }, { id: 'wisdom', file: /(^|\/)\d*-?job(\.json)?$/i, ch: 2 }, { id: 'fathers', file: /(^|\/)didache(\.json)?$/i, ch: 10 }] };
/* pure: the day `k` days before `day` (yyyy-mm-dd). */
const ownerReadingBack_ = (day, k) => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) - k * 864e5).toISOString().slice(0, ISO_DAY_LEN);
/* pure: each plan's wanted `from`, or an error naming the plan whose chapter it lacks. */
function ownerReadingFroms_(got) {
  const plans = got && Array.isArray(got.plans) ? got.plans : [], out = {};
  OWNER_READING_.plans.forEach(w => { const p = plans.find(x => x && String(x.id) === w.id);
    if (!p) throw new Error('the owner\'s todo has no plan ' + w.id + ' - nothing changed');
    const k = tickChapters_(p).findIndex(c => w.file.test(String(c[0])) && +c[1] === w.ch);
    if (k < 0) throw new Error('plan ' + w.id + ' has no chapter ' + w.ch + ' of its book - nothing changed');
    out[w.id] = ownerReadingBack_(OWNER_READING_.day, k); });
  return out;
}
/* pure: the cell changed, or null when every plan already reads so. */
function ownerReadingPure_(got) {
  const f = ownerReadingFroms_(got), plans = got.plans.filter(p => p && f[String(p.id)] !== undefined && p.from !== f[String(p.id)]);
  if (!plans.length) return null;
  plans.forEach(p => { p.from = f[String(p.id)]; });
  return got;
}
/* THE MORNING'S TICK: the reading task (the item whose tracks name the plans), keyed as its tick is (js/learn.js learnHabit_: its id, else its
   title, and the part of the day). One per task; a fixed id, so a second write is passed over (submissionsAppend_). */
function ownerReadingTicks_(got) {
  const ids = OWNER_READING_.plans.map(w => w.id), items = [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : [])));
  return items.filter(x => x && Array.isArray(x.tracks) && x.tracks.some(t => ids.some(id => String(t).slice(-id.length - 1) === '=' + id)))
    .map((x, i) => ({ id: 'sownerread7dec' + i, /* a press id's shape (SUBMISSION_ID), fixed so a second write is the same press */ key: 'habit:docket:' + S(x.id || x.title) + '@' + OWNER_READING_.day + '/1', answer: 'Done', verdict: 'sent',
      at: Date.UTC(+OWNER_READING_.day.slice(0, 4), +OWNER_READING_.day.slice(5, 7) - 1, +OWNER_READING_.day.slice(8, 10), 7, 0), label: S(x.title).split('\n')[0] }));
}
const ownerReadingMe_ = () => read(TAB.people).rows.find(r => isOwner_(r));
const ownerReadingCell_ = () => { const me = ownerReadingMe_(); try { return JSON.parse(S(me && me.todo)); } catch (e) { return null; } };
const ownerReadingJob_ = () => Object.assign(ownerTodoJob_(got => ownerReadingPure_(got)), { said: l => {
  const me = ownerReadingMe_(), t = ownerReadingTicks_(ownerReadingCell_());
  if (me && t.length) submissionsAppend_(S(me.person_id), t, Date.now());
  return l.length + ' todo cell changed (Genesis 3, Job 2 and Didache 10 read today; this morning\'s reading ticked: ' + t.length + ')'; } });
function proofOwnerReading_() { const g = ownerReadingCell_(); let f = null; try { f = ownerReadingFroms_(g); } catch (e) { return e.message; }
  const off = g.plans.filter(p => p && f[String(p.id)] !== undefined && p.from !== f[String(p.id)]).map(p => p.id);
  return off.length ? 'the owner\'s plans not yet at today\'s chapter: ' + off.join(', ') : ''; }
