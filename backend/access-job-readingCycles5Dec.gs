/* THE DAY'S READINGS (owner, 5 Dec): the owner's three plans made the day's chapter of each cycle, from data/texts (the one texts folder):
   `bible-year` Genesis to Revelation; `wisdom` Job, Psalms, Proverbs, Ecclesiastes, Song of Songs, Wisdom of Solomon, Sirach; `fathers` the
   Fathers in the order they were written (index.json `written`, earliest first; Paradise waits for its text). Each loops, from 2026-12-05, one
   chapter a day (js/shared-time.js tickPlanN_); its reading task carries them in every part of the day. The texts are read from the site
   (index.json), never copied here. A migrate_ job on the owner's todo cell: backup first; a re-run with the plans in place is "nothing to do". because: keeper+should.once */
const READ_FROM_ = '2026-12-05', READ_IDS_ = ['bible-year', 'wisdom', 'fathers'];
const READ_WISDOM_ = ['Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Wisdom of Solomon', 'Sirach'];
const READ_FATHERS_ = ['fathers-en', 'justin-en', 'confessions', 'desert-en'];
/* the three plans from the texts index, pure. */
function readingCyclesPure_(ix) {
  const T = id => ((ix && ix.texts) || []).find(t => t.id === id) || { works: [] };
  const part = w => ['texts/' + w.file, 1, (w.parts || []).length], has = w => (w.parts || []).length > 0;
  const books = [].concat(T('bible').works, T('apocrypha').works);
  const fathers = [].concat(...READ_FATHERS_.map(id => T(id).works)).filter(w => has(w) && w.written).map((w, i) => ({ w, i }))
    .sort((a, b) => a.w.written - b.w.written || a.i - b.i).map(x => x.w);
  return [
    { id: 'bible-year', name: 'Bible', loop: true, from: READ_FROM_, parts: T('bible').works.filter(has).map(part) },
    { id: 'wisdom', name: 'Wisdom', loop: true, from: READ_FROM_, parts: READ_WISDOM_.map(n => books.find(w => w.name === n)).filter(w => w && has(w)).map(part) },
    { id: 'fathers', name: 'Fathers', loop: true, from: READ_FROM_, parts: fathers.map(part) }];
}
const readingCyclesDone_ = got => READ_IDS_.every(id => ((got && got.plans) || []).some(p => p && p.id === id && p.from === READ_FROM_));
function proofReadingCycles_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return readingCyclesDone_(g) ? '' : 'the owner\'s reading plans are not the day\'s cycles yet'; }
const readingCyclesJob_ = () => ownerTodoJob_(got => {
  if (readingCyclesDone_(got)) return null;
  const res = UrlFetchApp.fetch(SITE_URL.replace(/\/$/, '') + '/data/texts/index.json', { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('the texts index did not load (' + res.getResponseCode() + ') - nothing changed');
  const plans = readingCyclesPure_(JSON.parse(res.getContentText()));
  if (plans.some(p => !p.parts.length)) throw new Error('a reading cycle came out empty - nothing changed');
  got.plans = (Array.isArray(got.plans) ? got.plans : []).filter(p => !p || READ_IDS_.indexOf(p.id) < 0).concat(plans);
  /* the task that reads them, in every part of the keeper's day. */
  const bounds = SHARED_SETTINGS.keeperDay.bounds || ['00:00'];
  (got.lists || []).forEach(L => (L && L.items || []).forEach(x => {
    const tr = Array.isArray(x && x.tracks) ? x.tracks : [];
    if (!tr.some(t => READ_IDS_.some(id => String(t).slice(-id.length - 1) === '=' + id))) return;
    const step = (/^(\d+)@/.exec(String(tr[0])) || [])[1] || '1';
    x.tracks = [].concat(...bounds.map(b => READ_IDS_.map(id => step + '@' + b + '=' + id)));
  }));
  return got; });
