/* THE THINGS TAB TIDIED (owner, 4 Dec): a row the same in every cell as one above it goes (the films and notes copied twice); the
   option lists and price rules of features gone go (no code reads the option or price_rule kinds: prices are the agreement's, the
   keeper's own); misspelt words are spelt right and a person's name starts with a capital. The `~moved` marks are left. A migrate_
   job (access-migrate.gs): every row in its backup tab first; a re-run a no-op. because: should.once+should.safe+persons (proper names) */
const TIDY_DEAD_OPTIONS_ = ['job_status', 'job_lifecycle', 'tutor_status', 'possession', 'role', 'participant_status', 'action'];
const TIDY_SPELL_ = [['Comunity', 'Community'], ['Englisht Literiture', 'English Literature'], ['Physical Educations', 'Physical Education'], ['Distinciton', 'Distinction']];
const tidyKinds_ = () => thingsMove_().concat(LESSON_KINDS).filter((k, i, a) => a.indexOf(k) === i);
function tidySpellPure_(s) { let t = S(s); TIDY_SPELL_.forEach(([a, b]) => { t = t.split(a).join(b); }); return t; }
/* a person's name with its first letter a capital (the words cell, a JSON string). */
function tidyNamePure_(w) { return S(w).replace(/^"([a-z])/, (m, c) => '"' + c.toUpperCase()); }
function tidyDeadPure_(r) {
  const k = S(r.kind), id = S(r.id);
  return k === 'price_rule' && id !== STORE_MARK || (k === 'option' && TIDY_DEAD_OPTIONS_.indexOf(id.split(':')[0]) >= 0);
}
/* { row: set } for each row: null (it goes) or the cells to change. */
function tidyPlanPure_(rows) {
  const seen = {}, out = [];
  (rows || []).forEach(r => {
    const cells = THINGS_COLS.map(h => S(r[h])), sig = JSON.stringify(cells);
    if (S(r.id) !== STORE_MARK && seen[sig]) { out.push({ r, set: null }); return; }
    seen[sig] = 1;
    if (tidyDeadPure_(r)) { out.push({ r, set: null }); return; }
    const set = {};
    ['id', 'words', 'fields'].forEach(h => { const v = tidySpellPure_(r[h]); if (v !== S(r[h])) set[h] = v; });
    if (/^(person|tutor)$/.test(S(r.kind))) { const w = tidyNamePure_(set.words !== undefined ? set.words : r.words); if (w !== S(r.words)) set.words = w; }
    if (Object.keys(set).length) out.push({ r, set });
  });
  return out;
}
function proofThingsTidy_() { clearCache(); const n = tidyPlanPure_(storeImg_(TAB.things, tidyKinds_()).rows).length; return n ? n + ' things row(s) still a copy, dead or misspelt' : ''; }
const TIDY_PLAN_ = [];
const thingsTidyJob_ = () => ({ tab: TAB.things, kinds: tidyKinds_(),
  from: t => { TIDY_PLAN_.splice(0, TIDY_PLAN_.length, ...tidyPlanPure_(t.rows)); return TIDY_PLAN_.map(x => x.r); },
  to: r => { const x = TIDY_PLAN_.find(y => y.r === r); return x ? x.set : {}; },
  said: l => l.filter(x => x.drop).length + ' row(s) gone (copies, dead options, price rules), ' + l.filter(x => !x.drop).length + ' spelt right' });
