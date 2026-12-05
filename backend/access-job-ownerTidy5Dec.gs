/* THE OWNER'S DOCKET TIDY (owner, 5 Dec; every delete approved by him): one migrate_ job on his todo cell alone, backup first. The Bible plan
   moves back one day (its `from` 2026-12-04, so 5 Dec is Genesis 2; wisdom and Fathers untouched); "Minox" is "Minoxidil"; Laundry and
   Shopping lose their fixed times and join the routine cycle (every: 1); the approved deletes; "Lego circuit" added; two renames; two tool
   ideas as "Tool: " tasks (the Docket is one list: no other set exists). Every title is matched on its FIRST LINE, trimmed (his titles are often
   multi-line: a heading, then notes), exactly (case and spaces aside), the business plan by its prefix; each must be found as often as said, else the
   job stops and nothing changes. A rename changes only the first line and keeps the lines after it. Re-run as owner-tidy-5dec-b, then -c with the Catechumen class (the first
   run matched whole titles and stopped, nothing changed). A re-run with all in place is "nothing to do". Pure part: ownerTidyPure_ (tools/checks/owner-tidy.js on a book()).
   Not here, said in the PR: water as a Food group (the food rows' list is no kind any more, so there is no Food pool to add a group to; the
   "Glass of water" task stays until there is), and the stock-up parent (the site has no parent-and-steps form since 4 Dec: tickUnparent_). because: keeper */
const OWNER_TIDY_BIBLE_ = { id: 'bible-year', from: '2026-12-04' };
/* TITLES THAT NAME A PERSON are never written here (CLAUDE.md: no real name in the repository): such a task is found by its title's hash
   (ownerTidyHash_, FNV-1a of the tidied title), and its new title made from its own. */
function ownerTidyHashes_() { return { dropReply: 852855774, renameReply: 1267138718 }; }
const ownerTidyHash_ = t => { let h = 2166136261; const s = ownerTidyKey_(t); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const OWNER_TIDY_DROP_ = [['Buy Christmas presents for cousins', 1],
  ['Fix the site', 1], ['Portfolio Part 1: Reference focus', 1], ['Portfolio Part 2: Essay', 2]];
const OWNER_TIDY_DROP_START_ = [['Write out business plan', 1], ['Essay:', 3]];
const OWNER_TIDY_RENAME_ = [['Minox', 'Minoxidil'],
  ['Book Brazil flights for January (London → Goiânia)', 'Book Brazil flights for April (London → Goiânia)']];
const OWNER_TIDY_CYCLE_ = ['Laundry', 'Shopping'];
const OWNER_TIDY_ADD_ = 'Lego circuit';
/* CATECHUMEN CLASS (owner, 5 Dec; -c): weekly on Tuesdays at 19:30, its subline the second line. It overlaps his Tuesday lesson; he knows and
   keeps it. Added by itself when the rest of the tidy is already in place (a -b run that succeeded). */
const OWNER_TIDY_CLASS_ = { title: 'Catechumen class\nJoin link: in Gmail that morning', start: '2026-12-08T19:30', rrule: 'FREQ=WEEKLY;BYDAY=TU' };
const OWNER_TIDY_TOOL_MOVE_ = ['Use ai for organising bedroom, and organising todos', 'Tool: AI bedroom and to-do organiser'];
const OWNER_TIDY_TOOL_NEW_ = 'Tool: compile information from an outside organisation (e.g. a university) into one place';
/* a title's first line, trimmed; the key every match uses. */
const ownerTidyHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim();
const ownerTidyKey_ = t => ownerTidyHead_(t).replace(/\s+/g, ' ').toLowerCase();
/* the first line replaced, every following line kept. */
const ownerTidyRetitle_ = (t, head) => { const s = String(t == null ? '' : t).replace(/^\s+/, ''), i = s.search(/\r?\n/); return i === -1 ? head : head + s.slice(i); };
/* every item with its list, in order. */
const ownerTidyAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
/* the job's end state reached: nothing to do. */
function ownerTidyDone_(got) {
  const all = ownerTidyAll_(got), has = t => all.some(a => a.x && ownerTidyKey_(a.x.title) === ownerTidyKey_(t)), P = ((got && got.plans) || []).find(p => p && p.id === OWNER_TIDY_BIBLE_.id);
  return !!P && P.from === OWNER_TIDY_BIBLE_.from && has('Minoxidil') && has(OWNER_TIDY_ADD_) && has(OWNER_TIDY_TOOL_NEW_) && !has('Fix the site');
}
/* THE REPLY TASK IS DELETED, NOT RENAMED (owner, 5 Dec; -d: he has now messaged that person): found by the hash of its first line, or of
   that line less " to meet up" (an earlier run may have renamed it). */
const ownerTidyReplyOf_ = got => ownerTidyAll_(got).filter(a => a.x && [ownerTidyHead_(a.x.title), ownerTidyHead_(a.x.title).replace(/\s+to meet up$/i, '')]
  .some(t => ownerTidyHash_(t) === ownerTidyHashes_().renameReply));
/* THE TYRES (owner, 5 Dec; -d): both checks done, so deleted (exactly one each); and a one-off, no date, to tell a person. That person is
   named only by an initial here (no real name in the repository); the owner can write the name in. */
const OWNER_TIDY_TYRE_DROP_ = ['Check all four tyre pressures against the door-frame sticker', 'Look at each tyre for bulges, cuts or uneven wear'];
const OWNER_TIDY_TELL_ = "Tell T. I've pumped up the car tyres";
/* the one-offs -d adds, no date, each found 0 times before and once after. */
const OWNER_TIDY_ONEOFF_ = [OWNER_TIDY_TELL_, 'Tool: send past papers by post (print-and-post service)'];
const ownerTidyCount_ = (got, t) => ownerTidyAll_(got).filter(a => a.x && ownerTidyKey_(a.x.title) === ownerTidyKey_(t));
/* the -d changes, after the counts hold: the tyre checks out, the one-off in. Throws (nothing changed) on any other count. */
function ownerTidyTyres_(got, L) {
  const d = OWNER_TIDY_TYRE_DROP_.map(t => { const f = ownerTidyCount_(got, t); if (f.length !== 1) throw new Error(f.length + ' "' + t + '" task(s) in the owner\'s todo, not 1 - nothing changed'); return f[0]; });
  OWNER_TIDY_ONEOFF_.forEach(t => { const n = ownerTidyCount_(got, t).length; if (n !== 0) throw new Error(n + ' "' + t + '" task(s) in the owner\'s todo, not 0 - nothing changed'); });
  return () => { d.forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1)); OWNER_TIDY_ONEOFF_.forEach(t => L.items.push({ title: t })); };
}
const ownerTidyClassIn_ = got => ownerTidyAll_(got).filter(a => a.x && ownerTidyKey_(a.x.title) === ownerTidyKey_(OWNER_TIDY_CLASS_.title)).length === 1;
const ownerTidyClassAdd_ = L => L.items.push(JSON.parse(JSON.stringify(OWNER_TIDY_CLASS_)));
/* the whole end state: the tidy and the class, once. */
const ownerTidyAllDone_ = got => ownerTidyDone_(got) && ownerTidyClassIn_(got) && !ownerTidyReplyOf_(got).length && OWNER_TIDY_ONEOFF_.every(t => ownerTidyCount_(got, t).length === 1) && OWNER_TIDY_TYRE_DROP_.every(t => !ownerTidyCount_(got, t).length);
/* pure: the cell's object tidied, or null when already so; throws (nothing changed) when a title is not found as often as said. */
function ownerTidyPure_(got) {
  if (ownerTidyAllDone_(got)) return null;
  if (ownerTidyDone_(got)) { const all0 = ownerTidyAll_(got), n = all0.filter(a => a.x && ownerTidyKey_(a.x.title) === ownerTidyKey_(OWNER_TIDY_CLASS_.title)).length, r = ownerTidyReplyOf_(got);
    if (n > 1 || !all0.length) throw new Error(n + ' "Catechumen class" task(s) in the owner\'s todo, not 0 or 1 - nothing changed');
    if (r.length > 1) throw new Error(r.length + ' reply task(s) in the owner\'s todo, not 0 or 1 - nothing changed');
    const ty = ownerTidyTyres_(got, all0[0].L); r.forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1)); if (!n) ownerTidyClassAdd_(all0[0].L); ty(); return got; }
  const all = ownerTidyAll_(got), find = (t, start) => all.filter(a => a.x && (start ? ownerTidyKey_(a.x.title).indexOf(ownerTidyKey_(t)) === 0 : ownerTidyKey_(a.x.title) === ownerTidyKey_(t)));
  const byHash = h => all.filter(a => a.x && ownerTidyHash_(a.x.title) === h);
  const wantHash = (h, what) => { const f = byHash(h); if (f.length !== 1) throw new Error(f.length + ' ' + what + ' task(s) in the owner\'s todo, not 1 - nothing changed'); return f[0]; };
  const want = (t, n, start) => { const f = find(t, start); if (f.length !== n) throw new Error(f.length + ' "' + t + '" task(s) in the owner\'s todo, not ' + n + ' - nothing changed'); return f; };
  const P = ((got && got.plans) || []).find(p => p && p.id === OWNER_TIDY_BIBLE_.id);
  if (!P) throw new Error('no ' + OWNER_TIDY_BIBLE_.id + ' plan in the owner\'s todo - nothing changed');
  const H = ownerTidyHashes_();
  const drop = [].concat(...OWNER_TIDY_DROP_.map(([t, n]) => want(t, n)), ...OWNER_TIDY_DROP_START_.map(([t, n]) => want(t, n, true)), [wantHash(H.dropReply, 'done reply')], [wantHash(H.renameReply, 'reply')]);
  const ren = OWNER_TIDY_RENAME_.map(([a, b]) => [want(a, 1)[0], b]), cyc = OWNER_TIDY_CYCLE_.map(t => want(t, 1)[0]), mv = want(OWNER_TIDY_TOOL_MOVE_[0], 1)[0];
  const ty = ownerTidyTyres_(got, mv.L);
  P.from = OWNER_TIDY_BIBLE_.from;
  ren.forEach(([a, b]) => { a.x.title = ownerTidyRetitle_(a.x.title, b); });
  cyc.forEach(a => { delete a.x.time; delete a.x.repeat; delete a.x.rrule; a.x.every = 1; });
  drop.forEach(a => { const i = a.L.items.indexOf(a.x); if (i !== -1) a.L.items.splice(i, 1); });
  /* THE TOOLS ARE THE "Tool: " TASKS (the Docket is one list, post-account.gs taskOneList_; there is no other set): the idea renamed in place, the new one added. */
  mv.x.title = ownerTidyRetitle_(mv.x.title, OWNER_TIDY_TOOL_MOVE_[1]);
  const dk = mv.L;
  if (!find(OWNER_TIDY_TOOL_NEW_).length) dk.items.push({ title: OWNER_TIDY_TOOL_NEW_ });
  if (!find(OWNER_TIDY_ADD_).length) dk.items.push({ title: OWNER_TIDY_ADD_ });
  if (!find(OWNER_TIDY_CLASS_.title).length) ownerTidyClassAdd_(dk);
  ty();
  return got;
}
function proofOwnerTidy_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerTidyAllDone_(g) ? '' : 'the owner\'s Docket tidy is not in place yet'; }
const ownerTidyJob_ = () => Object.assign(ownerTodoJob_(got => ownerTidyPure_(got)), { said: l => l.length + ' todo cell tidied (Bible plan from 4 Dec, renames, deletes, Lego circuit, tool ideas, Laundry and Shopping in the cycle, Catechumen class)' });
