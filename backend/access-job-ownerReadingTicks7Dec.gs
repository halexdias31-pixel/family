/* THE OWNER'S READING PLACES AS CHAPTERS READ, 7 DEC (owner-reading-ticks-7dec): a plan now moves only when its card is ticked
   (js/shared-time.js tickPlanN_: `read`, the chapters read before, plus the plan's ticks since), so each plan's place is written once as
   `read`: Genesis 1-2 (2), Job 1 (1) and Didache 1-9 (its place in the plan), so his cards read Genesis 3, Job 2 and Didache 10 until he
   ticks them. Its `from` is left as it was (read by no code now; owner-reading-7dec's proof still holds). One migrate_ job on his todo cell
   alone, backup first; a re-run is "nothing to do". Proven on a book() by tools/checks/owner-reading.js. because: owner+persons */
/* pure: each plan's chapters read (the place of the chapter he reads next), or an error naming the plan whose chapter it lacks. */
function ownerReadingReads_(got) {
  const plans = got && Array.isArray(got.plans) ? got.plans : [], out = {};
  OWNER_READING_.plans.forEach(w => { const p = plans.find(x => x && String(x.id) === w.id);
    if (!p) throw new Error('the owner\'s todo has no plan ' + w.id + ' - nothing changed');
    const k = tickChapters_(p).findIndex(c => w.file.test(String(c[0])) && +c[1] === w.ch);
    if (k < 0) throw new Error('plan ' + w.id + ' has no chapter ' + w.ch + ' of its book - nothing changed');
    out[w.id] = k; });
  return out;
}
/* pure: the cell changed, or null when every plan already says so. */
function ownerReadingTicksPure_(got) {
  const r = ownerReadingReads_(got), plans = got.plans.filter(p => p && r[String(p.id)] !== undefined && p.read !== r[String(p.id)]);
  if (!plans.length) return null;
  plans.forEach(p => { p.read = r[String(p.id)]; });
  return got;
}
function proofOwnerReadingTicks_() { const g = ownerReadingCell_(); let r = null; try { r = ownerReadingReads_(g); } catch (e) { return e.message; }
  const off = g.plans.filter(p => p && r[String(p.id)] !== undefined && p.read !== r[String(p.id)]).map(p => p.id);
  return off.length ? 'the owner\'s plans without their chapters read: ' + off.join(', ') : ''; }
const ownerReadingTicksJob_ = () => Object.assign(ownerTodoJob_(got => ownerReadingTicksPure_(got)), { said: l => l.length + ' todo cell changed (his plans\' chapters read: Genesis 3, Job 2 and Didache 10 next, moving only when ticked)' });
