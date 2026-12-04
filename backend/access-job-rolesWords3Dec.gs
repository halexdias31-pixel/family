/* THE ROLE CELLS IN THE FACTS' OWN WORDS (owner, 3 Dec): each people row's role cell, where it holds an old id word (admin, tutor, client,
   student, contact), rewritten as roleCell_ gives it (keeper, teacher, carer, child, person); the old cell kept first, read back. */
const rolesWordsTodo_ = () => read(TAB.people).rows.filter(r => S(r.role).split(/[,\n]/).map(x => norm(x)).some(x => ROLE_IDS.indexOf(x) !== -1 && !ROLE_BY_WORD_[x]));
/* a migrate_ job over the rows `todo` gives: each role cell as roleCell_ writes it. because: should.oneway */
const rolesWordsJob_ = todo => ({ tab: TAB.people, from: () => todo(), to: r => ({ role: roleCell_(rolesOf(r)) }), said: l => l.length + ' role cell(s) written in the facts\' words' });
/* THE CARER'S WORD (owner, 3 Dec): a role cell the job above wrote as "look after" (no name) rewritten "carer", the old cell kept first. */
const rolesCarerTodo_ = () => read(TAB.people).rows.filter(r => S(r.role).split(/[,\n]/).map(x => norm(x)).some(x => ROLE_WORD_WAS_[x] && !ROLE_BY_WORD_[x]));
