/* @family. — tools/checks/narrowing.js THE OWNER'S QUESTION AND NARROWING RULES (owner, 4 Dec), as facts read back: the question facets
   in the order of what splits (source, subject, topic, paper, month, year, question, part, sub-part, marks); a Doesn't matter pill after
   each facet's values, which keeps every thing; no level name before a question's number ("14", never "Q14"); the reply pill says the
   marks got ("2 of 3"); the Docket narrows by day part, sort and done. Each break is planted and must be caught. because: should+site.form */
'use strict';
const ORDER = ['source', 'subject', 'topic', 'paperId', 'examMonth', 'examYear', 'qNumber', 'qPart', 'qSub', 'marks'];
function faults(text, plant) {
  const out = [], p = plant || {}, SD = require('../lib/site-data.js');
  const fs = p.facets || SD.facets(), at = f => (fs.find(x => x.field === f) || {}).sort_order;
  ORDER.forEach((f, i) => { if (at(f) == null) out.push('facet ' + f + ' missing'); else if (i && !(at(ORDER[i - 1]) < at(f))) out.push('facet ' + f + ' is asked before ' + ORDER[i - 1]); });
  ['dkPart', 'dkKind', 'dkDone'].forEach(f => { if (at(f) == null) out.push('the Docket does not narrow by ' + f); });
  const shell = p.shell != null ? p.shell : text('js/shell.js');
  if (!/putAny\(g\.end, facet\)/.test(shell)) out.push('shell.js: no Doesn\'t matter pill after a facet\'s values');
  if (!/f\.value !== ANY_\)/.test(shell)) out.push('shell.js: Doesn\'t matter narrows what is kept');
  if (fs.some(f => f.field === 'kindEnd')) out.push('the ends are a choice beside the kinds: two first-row systems');
  if (/if \(!listed\) moreOf_\(/.test(shell)) out.push('shell.js: values that do not narrow are offered beside the next choices');
  if (!/const web = \/\^\(topic\|/.test(shell)) out.push('shell.js: a facet that is not a topic sorts by the concept web (not one sort)');
  const parts = p.parts != null ? p.parts : text('js/find-parts.js');
  if (/name: 'Q' \+/.test(parts)) out.push('find-parts.js: a question is named with a level name ("Q14")');
  const learn = p.learn != null ? p.learn : text('js/learn.js');
  if (!/text_\('got-of', G\)/.test(learn)) out.push('learn.js: the reply pill does not say the marks got');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'source asked last', facets: ORDER.map((f, i) => ({ field: f, sort_order: f === 'source' ? 999 : i })).concat(['dkPart', 'dkKind', 'dkDone'].map(f => ({ field: f, sort_order: 1 }))) },
    { what: 'no Doesn\'t matter pill', shell: "f.value !== ANY_) const web = /^(topic|" },
    { what: 'Doesn\'t matter narrows', shell: 'putAny(g.end, facet) const web = /^(topic|' },
    { what: 'ends as choices', facets: ORDER.map((f, i) => ({ field: f, sort_order: i })).concat(['dkPart', 'dkKind', 'dkDone', 'kindEnd'].map(f => ({ field: f, sort_order: 1 }))) },
    { what: 'siblings offered', shell: "putAny(g.end, facet) f.value !== ANY_) const web = /^(topic| if (!listed) moreOf_(all" },
    { what: 'Q before the number', parts: "name: 'Q' + r.q" },
    { what: 'reply pill without marks', learn: 'x' }],
  fail: 'keep the owner\'s question and narrowing rules',
  pass: 'facets in order, Doesn\'t matter everywhere, no level names, marks in the reply pill'
};
