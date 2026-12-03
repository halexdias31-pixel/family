#!/usr/bin/env node
/* @family. — tools/one-fact.js ONE BASE FACT, STORED ONCE (owner, 30 Nov: the backstop; the write path refuses a copy, this catches one in the schema).
   Each kind's sheet (data/settings/kinds.json `sheet`: tab, columns, also, show, and the kind's own fields) says which tab owns which fact.
   A column in one tab that holds another record's fact fails: a person fact (name, email, phone, date of birth) outside `people`, or a column
   spelled <record><fact> (tutorName, venueCity, clientEmail) where <record> lives in another tab and <fact> is one of its columns. Ids are links, not copies.
   CI runs it (the Checks workflow). because: word:derive (least work: a copy is work that helps nobody) */
'use strict';
const { read, report, main } = require('./lib/gen.js');
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const PERSON = ['first', 'last', 'firstname', 'lastname', 'surname', 'fullname', 'email', 'phone', 'dob', 'dateofbirth'];
const ROLE = ['person', 'tutor', 'client', 'learner', 'child', 'parent', 'student', 'author', 'booker', 'staff', 'who'];
function run() {
  const K = read('data/settings/kinds.json').kinds, tabs = {}, bad = [];
  const fieldNames = f => Array.isArray(f) ? f.map(F => F && F.f).filter(Boolean) : (f && typeof f === 'object' ? Object.keys(f) : []);
  Object.keys(K).forEach(k => {
    const s = K[k].sheet; if (!s || typeof s !== 'object' || !s.tab) return;
    const t = tabs[s.tab] || (tabs[s.tab] = { names: new Set(), cols: new Set() });
    t.names.add(norm(k));
    [].concat(s.columns || [], s.also || [], s.show || [], fieldNames(K[k].fields)).forEach(c => t.cols.add(c));
  });
  if (tabs.people) ROLE.forEach(r => tabs.people.names.add(r));
  const facts = t => [...t.cols].map(norm).filter(f => f && !/id$/.test(f));
  Object.keys(tabs).forEach(T => tabs[T].cols.forEach(c => {
    const n = norm(c); if (/id$/.test(n)) return;
    if (T !== 'people' && PERSON.includes(n)) { bad.push(T + '.' + c + ' copies a person fact (people owns it; keep person_id)'); return; }
    Object.keys(tabs).forEach(U => {
      if (U === T) return;
      tabs[U].names.forEach(p => {
        if (n.length <= p.length || n.indexOf(p) !== 0) return;
        const rest = n.slice(p.length);
        if (rest === 'name' || facts(tabs[U]).includes(rest)) bad.push(T + '.' + c + ' copies ' + U + "'s " + rest + ' (keep the ' + U + ' id, read the fact there)');
      });
    });
  }));
  console.log('one-fact: ' + Object.keys(tabs).length + ' tabs; each base fact lives in its owning tab');
  report('one-fact', bad);
}
module.exports = { run };
main(module, run);
// @check (tools/check.js runs it in CI)
