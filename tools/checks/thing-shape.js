/* @family. — tools/checks/thing-shape.js ONE THING SHAPE (owner, 4 Dec; fact `site`: each thing the site holds has the same parts, its
   words, the goal it is for, its set, and a time if it has one): every kind's four parts are read by tools/lib/thing.js, the one schema
   (kinds.schema.json $defs.thing) the build checks; the backend stores a new row only with its words (items.gs itemWrite_), and the one-off
   job thing-shape-4dec proves the old rows have them. Run in-process by tools/check.js, which first plants each break and fails unless caught. because: site.holds */
'use strict';
const path = require('path');
const T = require('../lib/thing.js');
function judge(K, items, jobs) {
  const out = [], E = require('../kinds.js').endsOf(K);
  Object.keys(K).forEach(k => { const m = T.missing(T.thingOf(K[k], E.end[k])); if (m.length) out.push(k + ': no ' + m.join(', ')); });
  if (!/!have && words && t\.headers\.indexOf\(words\) !== -1 && !S\(given\[words\]\)\) return \{ error/.test(items)) out.push('items.gs stores a new row without its words');
  if (!/id: 'thing-shape-4dec'/.test(jobs) && !/thingShapeTodo_/.test(jobs)) out.push('no job proves the old rows have their words');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => {
    const K = JSON.parse(JSON.stringify(require(path.join(__dirname, '../lib/site-data.js')).json('data/settings/kinds.json').kinds));
    const S = { K, items: text('backend/items.gs'), jobs: text('backend/access-jobs.gs') };
    const P = plant ? plant.plant(S) : S;
    return judge(P.K, P.items, P.jobs);
  },
  breaks: [
    { what: 'a kind with no words', fn: S => { const K = Object.assign({}, S.K); K.zz = { is: 'thing', audience: ['anyone'], sheet: { tab: 'zz', columns: ['zz_id', 'body'] } }; return Object.assign({}, S, { K }); } },
    { what: 'a kind with no set', fn: S => { const K = Object.assign({}, S.K); K.zz = { is: 'thing', thing: { words: 'name' } }; return Object.assign({}, S, { K }); } },
    { what: 'a new row without words stored', fn: S => Object.assign({}, S, { items: S.items.replace('!S(given[words])) return', '!S(given[words])) void') }) },
    { what: 'no job for the old rows', fn: S => Object.assign({}, S, { jobs: S.jobs.replace(/thing-shape-4dec|thingShapeTodo_/g, 'x') }) }].map(b => ({ what: b.what, plant: b.fn })),
  fail: 'every kind has the one thing shape (words, goal, set, time), and a new row is stored in it',
  pass: 'every kind has the one thing shape; new rows are stored in it'
};
