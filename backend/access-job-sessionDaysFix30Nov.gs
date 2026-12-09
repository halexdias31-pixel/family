/* THE REGULAR CLIENTS' SESSION ROWS (owner, 29 Nov): who a session row teaches, read by names-to-ids-30nov. The jobs that once turned
   them into lessons in each person's old `lessons` field are retired (person-lessons-gone-9dec: the lesson rows are the only truth). */
/* WHO A SESSION ROW TEACHES AND WHO PAYS: a row on a parent naming `learners` teaches those children (not the parent), the parent paying;
   otherwise its person, paid by their first parent. ids[0] is the main learner. */
function sessLearners_(d, person) {
  const parents = acceptedParents(S(person.person_id)), payer = parents[0] || person;
  const kids = acceptedChildren(S(payer.person_id)), names = S(d.learners).split(/[,&\n]|\band\b/).map(x => key(x)).filter(Boolean);
  /* `learners` holds ids (names-to-ids-30nov); a name is still read for a row not yet moved */
  const named = names.map(nm => kids.find(c => key(c.person_id) === nm || key(personDisplayName(c)) === nm || key(c.first_name) === nm || key(S(c.first_name) + ' ' + S(c.last_name)) === nm))
    .filter(Boolean).map(c => S(c.person_id)).filter((x, i, a) => a.indexOf(x) === i);
  const teachesKids = !parents.length && named.length && named.indexOf(S(person.person_id)) === -1;
  const ids = teachesKids ? named : [S(person.person_id)].concat(named.filter(x => x !== S(person.person_id)));
  return { payer, ids };
}
