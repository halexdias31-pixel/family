
/* THE PROFILE FIELDS NO BOOKING DECISION USES, and the people who still have one. */
const PROFILE_DROPPED = ['headline', 'adjective_1', 'adjective_2', 'adjective_3', 'years_experience'];
const profileDropTodo_ = () => read(TAB.people).rows.filter(r => PROFILE_DROPPED.some(f => r[f] !== undefined && S(r[f]) !== ''));
/* a migrate_ job: each dropped field removed from each person's stored data. because: should.oneway */
const profileDropJob_ = () => ({ tab: TAB.people, from: () => profileDropTodo_(), to: () => { const o = {}; PROFILE_DROPPED.forEach(f => { o[f] = undefined; }); return o; },
  said: l => l.length + ' person(s) without the dropped profile fields' });
