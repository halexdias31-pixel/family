/* @family. — js/shared-names.js NAMES AND LEVEL ORDER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once (the glob finds each piece, not a person) */
/* A title cut to this many characters (its last one the ellipsis), and the place of a name not in the list (after every one). § */
const NAMES_ = { titleCut: 80, last: 999 };
/* ---------- from js/data.js ---------- */
/* ---------- A NAME PRINTED ABOVE ITS OWN HANDLE DOES NOT SAY THE HANDLE TOO § */
function nameBesideHandle_(name, handle) {
  const n = String(name || ''), h = String(handle || '').replace(/^@/, '');
  if (!h) return n;
  const tail = ' (@' + h + ')';
  return n.slice(-tail.length).toLowerCase() === tail.toLowerCase() ? n.slice(0, -tail.length) : n;
}
/* A LESSON'S HEADING, worked out on each read, never stored: who learns, and what; an id is never what a card is called. The backend titles
   each lesson it sends with it (post-booking.gs); the front end works the same out from a row that comes without one. because: persons (a person means what they say by marks: proper names) */
const lessonHeading_ = (learner, subject) => [learner, subject].map(s => String(s == null ? '' : s).trim()).filter(Boolean).join(' — ');
/* THE ONE DETAIL<->COLUMN NAME RULE (owner direction, 9 Dec; schema step 3, 13 Dec: one mapping, used everywhere): a task's detail (firstName)
   is its store column and its schema.json name (first_name). The site, the backend (by files.json's glob) and the tools (tools/lib/names.js)
   all take these two; nobody writes the replace again. because: should.once */
const colName_ = f => String(f).replace(/[A-Z]/g, c => '_' + c.toLowerCase());
const detailName_ = c => String(c).replace(/_([a-z0-9])/g, (m, x) => x.toUpperCase());
/* A LIBRARY TASK'S TITLE (schema step 3: title is never optional, and never typed twice): derived from its content, its own title or
   name, else its text's first line, cut to 80 characters; else its activity and id. Said here once for the backend's write (library-tasks.gs)
   and the schema's reading of the Ledger (tools/lib/schema.js). */
function libTitle_(content, fallback) {
  const c = content && typeof content === 'object' ? content : {}, pick = [c.title, c.name, c.heading, c.text, c.body].find(v => typeof v === 'string' && v.trim());
  const t = pick ? pick.trim().split('\n')[0].trim() : '';
  return t ? (t.length > NAMES_.titleCut ? t.slice(0, NAMES_.titleCut - 1).trim() + '\u2026' : t) : String(fallback || '');
}
/* NAMES (owner, 8 Nov): § */
/* A NAME TYPED IN LOWER CASE ("fin") IS STILL SHOWN WITH ITS CAPITAL; a handle keeps its own case. */
const capFirst_ = s => (/^@/.test(String(s || '')) ? String(s) : String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1));
/* ONE PERSON NAME (owner, 4 Dec; 25 Dec): the name the server sent (an adult whole, an under-18 first name only), or the handle when there is none. because: should.word+persons */
function fmtName_(person) {
  const p = person && typeof person === 'object' ? person : { name: person };
  const h = String(p.handle || '').trim().replace(/^@/, ''); /* a handle is written without the "@" marks because: should.word */
  const full = nameBesideHandle_(String(p.first_name || p.firstName || p.name || p.title || '').trim(), p.handle);
  const w = full.split(/\s+/).filter(Boolean);
  if (!w.length) return h;
  /* THE NAME AS THE SERVER SAID IT (owner, 25 Dec: an adult's whole name, an under-18's first name only, backend people.gs nameToOthers_). */
  return /^@/.test(w[0]) ? w[0].slice(1) : capFirst_(w.join(' ').replace(/\s*\($/, ''));
}
function qualLevel_(v) {
  const t = String(v == null ? '' : v).trim(), k = x => String(x).toLowerCase().replace(/[^a-z0-9+]/g, '');
  if (!t) return '';
  const Q = SHARED_SETTINGS.levels.quals, want = k(t);
  const inList = Q.list.find(x => k(x) === want);
  if (inList) return inList;
  const say = Object.keys(Q.says).find(x => k(x) === want);
  if (say) return Q.says[say];
  const lib = SHARED_SETTINGS.levels.list.find(l => k(l.level) === want || (l.says || []).some(x => k(x) === want));
  return lib && Q.list.indexOf(lib.level) >= 0 ? lib.level : t;
}
/* ITS PLACE, HIGHEST FIRST; a level off the list goes last. */
/* because: world:isced (levels in their ladder order) */
function qualRank_(v) {
  const i = SHARED_SETTINGS.levels.quals.list.indexOf(qualLevel_(v));
  return i < 0 ? NAMES_.last : i;
}
