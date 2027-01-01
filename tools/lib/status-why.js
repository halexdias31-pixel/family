/* @family. — tools/lib/status-why.js WHY EACH QUESTION IS WITHHELD (30 Dec: 54,701 live questions withheld as `broken` with no cause kept, so
   the reader's faults could be counted only by paper): each place that sets a question broken names its cause, the first that set it, in
   data/question-status.json's `why` (cause -> the ids it withheld). The site reads only `status` (in the slices); `why` is for counting by cause. */
'use strict';
const seen = new WeakMap();
/* AN INACTIVE QUESTION IS NEVER JUDGED (1 Jan: 1,120 of the live withheld were rows already off, 741 of them the retired worksheets of
   1st Class Maths and Corbett, data/settings/owner.json "Company worksheets retire now", counted as ~fig papers whose figures no read
   will ever bring): a row data/questions.json holds inactive is not offered, so it is set broken by no rule and named under no cause.
   tools/checks/status-inactive.js */
let OFF = null;
const off = () => OFF || (OFF = new Set(require('../lib/import.js').cards('questions') /* (the same from tools/checks, which runs this file's text) */.rows.filter(r => r && r.active === 'False').map(r => String(r.row_id))));
function broken(st, id, cause) {
  if (off().has(String(id))) return false;
  st.why = st.why || {};
  if (!seen.has(st)) seen.set(st, new Set(Object.values(st.why).flat()));
  const had = seen.get(st), was = st.status[id] === 'broken';
  st.status[id] = 'broken';
  if (!had.has(id)) { had.add(id); (st.why[cause] = st.why[cause] || []).push(id); }
  return !was;
}
/* (`fresh`: read again after data/questions.json is written; `offOf`: the inactive rows given, for the check) */
module.exports = { broken, fresh: () => { OFF = null; }, offOf: rows => { OFF = new Set(rows.filter(r => r && r.active === 'False').map(r => String(r.row_id))); } };
