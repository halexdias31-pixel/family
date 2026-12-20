/* @family. — tools/checks/never-deleted.js A DELETED THING IS NEVER SHOWN (owner, 13 Dec: no Deleted choice, no restore; every kind alike):
   js/shell.js kept_, what every path keeps, run on made-up records of several kinds with and without a `deleted` time, keeps no deleted one
   whatever the path; and no Finder step (tools/lib/site-data.js facets) reads the deleted detail, so no step, value, tag or count offers it.
   Its break keeps deleted things again. A rule of tools/ci.js. */
'use strict';
const vm = require('vm');
function run(text, tracked, plant) {
  let sh = text('js/shell.js'); if (plant && plant.keep) sh = sh.replace('!isDeleted_(x) && defs.every(', 'defs.every(');
  const out = [], grab = re => (re.exec(sh) || [''])[0];
  const src = [grab(/^const DELETED_F_ = [^\n]*$/m), grab(/^const isDeleted_ = [^\n]*$/m), grab(/^const kept_ = [\s\S]*?\n  return \w+\.filter\([^\n]*/m)].join('\n');
  if (!/const kept_/.test(src)) return ['js/shell.js has no kept_'];
  const recs = [{ kind: 'task', id: 'a', subject: 'Maths' }, { kind: 'task', id: 'b', subject: 'Maths', deleted: '2026-12-01T10:00:00Z' }, { kind: 'person', id: 'c' }, { kind: 'person', id: 'd', deleted: '2026-12-02T10:00:00Z' }];
  const paths = [[], [{ detail: 'subject', value: 'Maths' }], [{ detail: 'subject', value: '∗' }]];
  paths.forEach(filters => { const c = { STUFF: { filters }, ANY_: '∗', spellKey_: v => String(v).toLowerCase(), detailDef_: f => ({ detail: f }),
      detailAnswers_: (items, F) => items.map(x => (x[F.detail] == null ? [] : [x[F.detail]])) };
    try { vm.runInNewContext(src + '\nthis.kept = kept_(' + JSON.stringify(recs) + ');', c); } catch (e) { out.push('kept_ does not run: ' + e.message); return; }
    const shown = (c.kept || []).filter(x => x.deleted).map(x => x.id); if (shown.length) out.push('a path (' + JSON.stringify(filters) + ') keeps deleted thing(s) ' + shown.join(', ')); });
  const F = require('../lib/site-data.js').facets().filter(f => f.detail === 'state' || f.of === 'deleted' || f.detail === 'deleted' || /stateOf_|isDeleted_/.test(JSON.stringify(f.read || {})));
  if (F.length) out.push('a Finder step reads the deleted detail: ' + F.map(f => f.detail).join(', '));
  return out;
}
module.exports = { run, breaks: [{ what: 'deleted things kept again', keep: true }],
  fail: 'a deleted thing can be shown or offered', pass: 'no path keeps a deleted thing, and no step reads the deleted detail' };
