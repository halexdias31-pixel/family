/* @family. — tools/lib/status-why.js WHY EACH QUESTION IS WITHHELD (30 Dec: 54,701 live questions withheld as `broken` with no cause kept, so
   the reader's faults could be counted only by paper): each place that sets a question broken names its cause, the first that set it, in
   data/question-status.json's `why` (cause -> the ids it withheld). The site reads only `status` (in the slices); `why` is for counting by cause. */
'use strict';
const seen = new WeakMap();
function broken(st, id, cause) {
  st.why = st.why || {};
  if (!seen.has(st)) seen.set(st, new Set(Object.values(st.why).flat()));
  const had = seen.get(st), was = st.status[id] === 'broken';
  st.status[id] = 'broken';
  if (!had.has(id)) { had.add(id); (st.why[cause] = st.why[cause] || []).push(id); }
  return !was;
}
module.exports = { broken };
