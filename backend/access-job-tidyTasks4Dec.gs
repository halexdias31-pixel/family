/* EACH TASK ITS NAME (owner, 4 Dec: "tidy up my tasks"): on the owner's todo cell, each task's words start with its name only. The first line
   is cut at its first " — " or " - "; a time in it ("from 09:00", "at 7:30", "until 10:00", or a part that is only a time) leaves it, and goes into the
   task's time when it has none; the rest becomes one sentence-case line, no dashes, on the next line of the words (the typed form's one words
   field: a new line between kinds, never a dash), kept once if the words already hold it. Times, repeats, ids, done records, sharing, readings
   and every line after the first are untouched; a task with readings (a prayer's text) or a first line too long to be a name is left as it is.
   Backup tab first (migrate_), read back; a re-run finds nothing to do. because: should.word+persons (each person's thing, its words and time) */
const TIDY_NAME_MAX_ = 80; /* a first line longer than this is prose, not a name. because: persons (see clearly only what stands out) */
const TIDY_HM_ = /\b(?:from|at)\s+([01]?\d|2[0-3])[:.]([0-5]\d)\b/i; /* only a time said as one: "John 3:16" is a name */
const TIDY_TIME_ = /^(?:(from|at|by|until|till|to|starts?|ends?)\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*(?:-|–|—|to)\s*([01]?\d|2[0-3])[:.]([0-5]\d))?$/i;
const tidyHm_ = (h, m) => ('0' + Number(h)).slice(-2) + ':' + m;
/* pure: the tidied task, or null when it is already tidy. */
function tidyTask_(x) {
  if (!x || typeof x !== 'object' || typeof x.title !== 'string' || (Array.isArray(x.tracks) ? x.tracks.length : x.tracks)) return null;
  const lines = x.title.split('\n'), first = lines[0].trim();
  if (!first || first.length > TIDY_NAME_MAX_ || !/ [—-] /.test(first) && !TIDY_HM_.test(first)) return null;
  const parts = first.split(/ [—-] /).map(s => s.trim()).filter(Boolean);
  let time = '';
  const words = [];
  parts.forEach((p, i) => {
    const m = TIDY_TIME_.exec(p);
    if (m) { if (!time && !/^(until|till|to|by|ends?)$/i.test(m[1] || '')) time = tidyHm_(m[2], m[3]); return; }
    if (i === 0) { const h = /^(.*?)\s+(?:from|at)\s+(([01]?\d|2[0-3])[:.]([0-5]\d))$/i.exec(p); if (h && h[1]) { time = time || tidyHm_(h[3], h[4]); words.push(h[1]); return; } }
    words.push(p);
  });
  if (!words.length) return null; /* a first line that is only a time: nothing to name it by, left as it is */
  const name = words[0], note = words.slice(1).join(', ').replace(/\s*[—–]\s*/g, ', ').trim(), Note = note ? note[0].toUpperCase() + note.slice(1) : '';
  const rest = lines.slice(1), has = rest.some(l => l.trim().toLowerCase() === Note.toLowerCase());
  const title = [name].concat(Note && !has ? [Note] : [], rest).join('\n');
  const out = Object.assign({}, x, { title });
  if (time && !S(x.time)) out.time = time;
  return title === x.title && out.time === x.time ? null : out;
}
let TIDY_COUNT_ = null;
function tidyTasksOf_(got) { const c = { tasks: 0, tidied: 0, timed: 0, noted: 0 };
  (got && Array.isArray(got.lists) ? got.lists : []).forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items = L.items.map(x => { if (x && typeof x === 'object') c.tasks++; const y = tidyTask_(x); if (!y) return x;
      c.tidied++; if (y.time !== x.time) c.timed++; if (y.title.split('\n').length > String(x.title).split('\n').length) c.noted++; return y; }); });
  return c; }
function proofTidyTasks_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const n = tidyTasksOf_(g).tidied; return n ? n + ' task(s) on the owner\'s Docket still with more than its name in its first line' : ''; } /* because: persons (the owner reads what the job did) */
const tidyTasksJob_ = () => Object.assign(ownerTodoJob_(got => { const c = tidyTasksOf_(got); TIDY_COUNT_ = c; return c.tidied ? got : null; }),
  { said: () => { const c = TIDY_COUNT_ || {}; return 'before: ' + c.tasks + ' task(s), ' + c.tidied + ' with more than a name in the first line; after: ' + c.tasks
    + ' task(s), 0 untidy (' + c.timed + ' time(s) moved into the time field, ' + c.noted + ' note line(s) added)'; } }); /* a migrate_ job. */
