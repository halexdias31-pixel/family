/* THE READING TASK'S NAME (owner, 5 Dec): his "Read 5 minutes" task, whose title was spoilt, named "Read 5 minutes: Bible, wisdom and Church
   Fathers". One item in one cell: the owner's todo cell, the one item whose title starts "Read 5 minutes" (any case); none or more than one
   stops the job, nothing changed. Only its title is set; every other field and item stays as it was. A migrate_ job: backup first; a re-run
   with the name in place is "nothing to do". because: keeper */
const READ_TITLE_ = 'Read 5 minutes: Bible, wisdom and Church Fathers';
const readTitleItems_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : [])))
  .filter(x => x && /^\s*read\s+5\s+minutes/i.test(String(x.title || '')));
/* pure: the cell's object with the one title set, or null when it is already so; throws unless exactly one item is the reading task. */
function readTitlePure_(got) {
  const hit = readTitleItems_(got);
  if (hit.length !== 1) throw new Error(hit.length + ' "Read 5 minutes" tasks in the owner\'s todo, not one - nothing changed');
  if (hit[0].title === READ_TITLE_) return null;
  hit[0].title = READ_TITLE_; return got;
}
function proofReadTitle_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const hit = readTitleItems_(g); return hit.length === 1 && hit[0].title === READ_TITLE_ ? '' : 'the reading task is not yet named "' + READ_TITLE_ + '"'; }
const readTitleJob_ = () => Object.assign(ownerTodoJob_(got => readTitlePure_(got)), { said: l => l.length + ' task renamed "' + READ_TITLE_ + '"' });
