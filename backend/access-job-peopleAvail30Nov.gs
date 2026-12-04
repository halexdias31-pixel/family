
/* THE PEOPLE'S `availability` CELLS DROPPED FROM EACH PERSON'S STORED DATA (a moved kind: never a sheet column deleted). A migrate_ job. because: should.oneway */
const peopleAvailJob_ = () => ({ tab: TAB.people, from: t => t.rows.filter(r => r.availability !== undefined && r.availability !== ''), to: () => ({ availability: undefined }),
  said: l => l.length + ' availability cell(s) cleared' });
