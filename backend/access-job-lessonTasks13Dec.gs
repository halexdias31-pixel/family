/* A LESSON IS A TASK, 13 DEC (lesson-tasks-13dec; owner, 13 Dec: "a lesson is just a task with people and money involved"): every things row
   of kind lesson is written as a task row in place (same id, same row): its title from its subject (the old "Lesson " prefix gone), its people
   (person_id, the set column) its tutor, learners and payer and anyone else its set named, made by the site's holder, its place its placeId,
   its when, length (minutes), repeat (its rrule), end, exdate, rdate and moved as they were (a learner swapped for one date
   kept in its moved entry), its link kept, its money the task standard's price (pounds a lesson) and costs (tutor_pay, total, paid), seen by
   its maker alone (data/settings/schema.json sees.maker). What has no task detail (through, term, from, venue, room with no place) is said in
   its notes, never lost. Each old cell kept in backup_lesson_tasks_13dec first; a re-run is "nothing to do". Proven by
   tools/checks/lesson-tasks.js: every lesson's dates, people, place, link and price come out the same. because: should.once+should.safe */
const LESSON_OLD_KIND_ = 'lesson';
const lessonTasksPence_ = v => (v === undefined || v === null || v === '' || !isFinite(+v) ? undefined : Math.round(+v) / 100);
const lessonTasksList_ = v => (Array.isArray(v) ? v.map(S) : S(v) ? S(v).split(',').map(S) : []).filter(Boolean);
/* ONE FACT A TAG (owner's screenshot, 13 Dec: "Maths GCSE Edexcel 1MA1" was four facts in one string): a lesson's level split into its
   subject, level, board and spec code; a part not found is left in the level as it was. Pure. */
const LESSON_BOARDS_ = /^(AQA|Edexcel|Pearson|OCR|WJEC|Eduqas|CIE|Cambridge|CCEA|IB)$/i, LESSON_LEVELS_ = /^(GCSE|IGCSE|A ?Level|AS ?Level|KS[1-5]|11\+|BTEC|IB)$/i;
function lessonLevelPure_(v) {
  const o = {}, words = S(v).split(/\s+/).filter(Boolean), rest = [];
  for (let i = 0; i < words.length; i++) { const two = words[i] + ' ' + (words[i + 1] || '');
    if (!o.level && LESSON_LEVELS_.test(two)) { o.level = two; i++; } else if (!o.level && LESSON_LEVELS_.test(words[i])) o.level = words[i];
    else if (!o.board && LESSON_BOARDS_.test(words[i])) o.board = words[i]; else if (o.level && !o.spec && /^[0-9][A-Z0-9]{2,5}$/i.test(words[i])) o.spec = words[i]; else rest.push(words[i]); }
  if (!o.level && !o.board) return { level: S(v) };
  if (rest.length) o.subject = rest.join(' ');
  return o;
}
/* pure: a lesson's things row (id, words, set, time, fields) as the task's fields; `maker` the site holder's id. */
function lessonTaskPure_(r, maker) {
  const f = itemJson_(r.fields) || {}, w = itemJson_(r.words), t = itemJson_(r.time) || {}, set = (itemJson_(r.set) || []).map(x => (Array.isArray(x) ? x : [x])).reduce((a, b) => a.concat(b), []).map(S).filter(Boolean);
  const o = {}, notes = [], cut = k => { const v = f[k]; delete f[k]; return v; };
  const lv = S(f.level) ? lessonLevelPure_(cut('level')) : {}, subject = S(w !== undefined ? w : cut('subject')) || S(lv.subject), title = S(cut('title'));
  o.title = S(subject) || title; /* the title is the subject; a lesson with none keeps what it had */
  if (S(subject)) o.subject = subject;
  ['level', 'board', 'spec'].forEach(k => { if (S(lv[k])) o[k] = lv[k]; });
  const by = S(cut('made_by')) || S(maker), learners = lessonTasksList_(cut('learners')), learner = S(cut('learnerId')), tutor = S(cut('tutorId')), payer = S(cut('payerId'));
  const people = [tutor].concat(learners.length ? learners : [learner], [payer], set, lessonTasksList_(cut('shared_with'))).filter((x, i, a) => x && x !== by && a.indexOf(x) === i);
  if (people.length) o.person_id = people;
  if (by) o.made_by = by;
  /* WHEN: the time cell's when (a moment, listed dates, or both), its minutes the task's length, its hours its repeat, its end. */
  if (t.when !== undefined) o.when = t.when;
  const len = t.minutes !== undefined ? t.minutes : cut('minutes'); if (len !== undefined && len !== '') o.length = +len;
  if (t.end !== undefined) o.end = t.end; else if (S(f.end)) o.end = cut('end');
  const rr = cut('rrule');
  if (+t.hours > 0) { const d = +t.hours / 24, wk = d % 7 === 0, n = wk ? d / 7 : d; o.rrule = 'FREQ=' + (wk ? 'WEEKLY' : 'DAILY') + (n === 1 ? '' : ';INTERVAL=' + n); } /* the plain rule its hours said (as the lesson reader read it) */
  else if (S(rr)) o.rrule = S(rr);
  ['exdate', 'rdate', 'moved'].forEach(k => { const v = lessonTasksList_(cut(k)); if (v.length) o[k] = v; });
  /* PLACE: its placeId; a venue or room with no place said in the notes. */
  const pl = S(cut('placeId')), venue = S(cut('venue')), room = S(cut('room'));
  if (pl) o.place = pl;
  if (venue && !pl) notes.push('venue ' + venue);
  if (room) notes.push('room ' + room);
  /* MONEY: the price a lesson, in pounds; its tutor's pay, total and paid ticks under costs. */
  const m = cut('money'), M = m && typeof m === 'object' ? m : {}, paid = M.paid !== undefined ? M.paid : cut('paid'); cut('agreementId');
  const price = lessonTasksPence_(M.perLessonPence) !== undefined ? lessonTasksPence_(M.perLessonPence) : lessonTasksPence_(M.totalPence);
  if (price !== undefined) o.price = price;
  const costs = {}; if (lessonTasksPence_(M.tutorPayPence) !== undefined) costs.tutor_pay = lessonTasksPence_(M.tutorPayPence);
  if (lessonTasksPence_(M.totalPence) !== undefined) costs.total = lessonTasksPence_(M.totalPence);
  if (paid !== undefined && paid !== '' && !(Array.isArray(paid) && !paid.length)) costs.paid = paid;
  if (Object.keys(costs).length) o.costs = costs;
  ['through', 'term', 'from'].forEach(k => { const v = cut(k); if (S(v)) notes.push(k + ' ' + (typeof v === 'object' ? JSON.stringify(v) : S(v))); });
  if (S(f.notes)) notes.unshift(S(cut('notes')));
  if (notes.length) o.notes = notes.join('\n');
  Object.keys(f).forEach(k => { if (o[k] === undefined && f[k] !== undefined) o[k] = f[k]; }); /* every other detail (link, level, …) as it was */
  return o;
}
const lessonTasksImg_ = () => { const i = storeImg_(TAB.things, []); return storeImg_(TAB.things, (i.keyOf || []).filter((k, n, a) => k && a.indexOf(k) === n)); };
const lessonTasksRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && S(r.kind) === LESSON_OLD_KIND_);
const lessonTasksMaker_ = () => { try { const k = read(TAB.people).rows.find(r => holdsSite_(r)); return k ? S(k.person_id) : ''; } catch (e) { return ''; } };
function lessonTasksJob_() {
  const maker = lessonTasksMaker_();
  return { parts: [{ tab: TAB.things, read: lessonTasksImg_, from: lessonTasksRows_,
    to: r => { const c = itemCells_(storeItemShape_('task'), lessonTaskPure_(r, maker)); return { kind: 'task', words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields }; } }],
    said: l => l.length + ' lesson(s) written as tasks: people, place, when, link and price kept, the price seen by its maker alone (each old cell kept in the backup first)' };
}
function proofLessonTasks_() { clearCache(); const n = lessonTasksRows_(lessonTasksImg_()).length; return n ? n + ' row(s) still of kind lesson' : ''; }
