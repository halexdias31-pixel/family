/* THE OWNER'S DOCKET, 5 DEC (owner-car-5dec): one migrate_ job on his todo cell alone, backup first. Adds "Compile car records" (one-off, its
   note on the line under the title); "Prep next week's lessons" (60 minutes, every 8 hours: `every: 1`, one part of his keeper day, the shape of
   his other 8-hourly tasks); "Philosophise" (15 minutes, every 8 hours); the tool and Docket ideas and the two tax tasks as one-offs. "Instruments"
   becomes 15 minutes every 8 hours (its fixed time dropped). Deletes the listed tasks and every older tool idea ("Tool:", "Tools:", "tools:",
   "Reading aloud setting") that is not one of the new ones. Titles are matched on their first line, trimmed, case and spaces aside. Whatever is
   already in place is left; a re-run is "nothing to do". Proven on a book() by tools/checks/owner-car.js. because: keeper */
const OWNER_CAR_ = [
  { title: 'Compile car records\nGather every car record in one place: repairs and parts paid for, garage receipts, MOT, insurance, tax, service history, dates and costs.' },
  { title: 'Prep next week\'s lessons\nFor each lesson next week: what we\'ll cover, questions or papers to set, print anything needed.', every: 1, minutes: 60 },
  { title: 'Philosophise', every: 1, minutes: 15 },
  { title: 'Tool: Room organiser (bedroom organiser + room layout)' },
  { title: 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info and notepad in one' },
  { title: 'Tool: Games (racer roads, emulators, original AI games)' },
  { title: 'Tool: E-ink screen (a button on any screen mirrors it to the e-ink display, kept in sync)' },
  { title: 'Tool: Print-and-post past papers (a button on the past-papers screen)' },
  { title: 'Tool: Speed reader (words appear one at a time in one fixed spot)' },
  { title: 'Docket: Homework: a teacher sets a task on a shared Docket (student + parents)' },
  { title: 'Docket: Clubs and teams as a shared Docket group (members, practices, matches)' },
  { title: 'Tax: send Claude personal Monzo statement (6 Apr 2025 – 5 Apr 2026, and to date)' },
  { title: 'Tax: send Claude any other income records (cash lessons, Deliveroo/Uber Eats statements)' }];
const OWNER_CAR_DROP_ = ['Spirit → Site', 'Site → Spirit?', 'Learning + Philosophy?', 'Learning + Inst',
  'Review every tool I\'ve made or planned (bring back any?)', 'Reading aloud setting'];
const OWNER_CAR_INST_ = { title: 'Instruments', every: 1, minutes: 15 };
const ownerCarHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim().replace(/\s+/g, ' ').toLowerCase();
const ownerCarAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
const ownerCarNew_ = OWNER_CAR_.map(x => ownerCarHead_(x.title));
/* a task the job deletes: listed, or an old tool idea that is not one of the new ones. */
const ownerCarGoes_ = x => { const h = ownerCarHead_(x && x.title);
  return OWNER_CAR_DROP_.some(t => ownerCarHead_(t) === h) || (/^tools?:/.test(h) && ownerCarNew_.indexOf(h) === -1); };
const ownerCarInstOk_ = x => x.every === OWNER_CAR_INST_.every && x.minutes === OWNER_CAR_INST_.minutes && !x.time && !x.start && !x.repeat && !x.rrule;
/* pure: the cell changed, or null when already so; throws (nothing changed) when Instruments is not there exactly once. */
function ownerCarPure_(got) {
  const all = ownerCarAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const inst = all.filter(a => a.x && ownerCarHead_(a.x.title) === 'instruments');
  if (inst.length !== 1) throw new Error(inst.length + ' "Instruments" task(s) in the owner\'s todo, not 1 - nothing changed');
  const before = JSON.stringify(got), L = all[0].L, have = all.map(a => ownerCarHead_(a.x && a.x.title));
  all.filter(a => ownerCarGoes_(a.x)).forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1));
  const I = inst[0].x; if (!ownerCarInstOk_(I)) { ['time', 'start', 'repeat', 'rrule', 'due'].forEach(k => delete I[k]); I.every = OWNER_CAR_INST_.every; I.minutes = OWNER_CAR_INST_.minutes; }
  OWNER_CAR_.filter(x => have.indexOf(ownerCarHead_(x.title)) === -1).forEach(x => L.items.push(Object.assign({}, x)));
  return JSON.stringify(got) === before ? null : got;
}
const ownerCarDone_ = got => { const all = ownerCarAll_(got), h = all.map(a => ownerCarHead_(a.x && a.x.title)), inst = all.filter(a => a.x && ownerCarHead_(a.x.title) === 'instruments');
  return all.length > 0 && ownerCarNew_.every(t => h.indexOf(t) !== -1) && !all.some(a => ownerCarGoes_(a.x)) && inst.length === 1 && ownerCarInstOk_(inst[0].x); };
function proofOwnerCar_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerCarDone_(g) ? '' : 'the owner\'s 5 Dec Docket changes (car records, prep, Philosophise, Instruments, tool ideas, tax) are not in place yet'; }
const ownerCarJob_ = () => Object.assign(ownerTodoJob_(got => ownerCarPure_(got)), { said: l => l.length + ' todo cell changed (car records, prep, Philosophise, Instruments 8-hourly, old tool ideas out, new ones and tax tasks in)' });
