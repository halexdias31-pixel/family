/* @family. — tools/checks/schema.js THE ONE SCHEMA, A RATCHET (docs/schema-plan.md step 2; read-only). tools/lib/schema.js validates
   (1) a small made-up fixture: the good task and person must pass, and each bad row must be caught by its own rule (so the validator keeps
   looking: minutes, money, datetime, url, ref, list, word from a master list, repeat, entry, object, unknown, required); and
   (2) the repo's built library items (js/kinds.js): the violations by kind, field and rule may only go down. BASE is today's count; when a
   count drops, lower it here in the same PR (a count above BASE, or a new field/rule, fails). The Ledger is never read here
   (tools/schema-report.js --ledger reads a saved copy by hand). Planted: a bad length in the fixture's good task; a new unknown field in
   the library. because: should.once */
'use strict';
const V = require('../lib/schema.js');
const BASE = { /* step 3 (13 Dec): 441 -> 2; step 5 (13 Dec): chess's audience became shared_with the guest (2 -> 1); its key goes once chess-key-13dec is proven live */
  'task key unknown': 1
};
/* kinds.json list.fields entries whose form type differs from the schema's (step 3b): task `list` (titles; the schema: a word) and task
   `deleted` (text; the schema: a datetime). */
const OVERRIDES = 2;
const GOOD_TASK = { id: 'T-0001', title: 'Made-up lesson', when: '2026-01-05T16:00', length: 60, price: 12.5, place: 'home',
  people: ['P-0002'], category: 'lesson', madeBy: 'P-0001', repeat: { every: 1, unit: 'week', on: ['MO'] }, notes: 'a\nb',
  files: ['abc123'], link: 'https://example.com', costs: { tutor_pay: 8 }, subject: 'Mathematics', level: 'GCSE Higher',
  entries: [{ by: 'P-0002', at: '2026-01-05T17:00Z', done: true, score: 3 }], sharedWith: ['P-0003'] };
const GOOD_PERSON = { id: 'P-0002', title: 'Made-up Person', account: { handle: 'made1', born: '2015-03-01' }, address: 'x' };
const BAD = [ /* [row change, field, rule] */
  [{ length: 1.5 }, 'length', 'type'], [{ length: -5 }, 'length', 'min'], [{ price: '12' }, 'price', 'type'], [{ price: 1.234 }, 'price', 'pattern'],
  [{ when: 'next Tuesday' }, 'when', 'type'], [{ link: 'ftp://x' }, 'link', 'pattern'], [{ place: 'The Hall' }, 'place', 'pattern'],
  [{ people: 'P-0002' }, 'people', 'type'], [{ subject: 'Basket weaving' }, 'subject', 'allowed'], [{ level: 'Grade Z' }, 'level', 'allowed'],
  [{ repeat: { every: 8, unit: 'hours' } }, 'repeat.unit', 'allowed'], [{ repeat: { unit: 'day' } }, 'repeat', 'required'],
  [{ entries: [{ by: 'P-1', mood: 'x' }] }, 'entries[].mood', 'unknown'], [{ costs: { tip: 3 } }, 'costs.tip', 'unknown'],
  [{ venue: 'x' }, 'venue', 'unknown'], [{ title: undefined }, 'title', 'required'], [{ notes: '' }, 'notes', 'empty']
];
function fixture(M, plant) {
  const out = [], good = Object.assign({}, GOOD_TASK, plant && plant.p === 'fixture' ? { length: '1 h' } : {});
  const g = V.validate(M, good, 'task').concat(V.validate(M, GOOD_PERSON, 'person'));
  if (g.length) out.push('the good fixture rows fail: ' + g.slice(0, 3).map(x => x.field + ' ' + x.rule).join(', '));
  BAD.forEach(([ch, field, rule]) => { const r = Object.assign({}, GOOD_TASK, ch); Object.keys(r).forEach(k => r[k] === undefined && delete r[k]);
    if (!V.validate(M, r, 'task').some(x => x.field === field && x.rule === rule)) out.push('the validator missed ' + field + ' ' + rule + ' in ' + JSON.stringify(ch)); });
  return out;
}
function run(read, tracked, plant) {
  const out = [];
  try {
    const M = V.load(JSON.parse(read('data/settings/schema.json')));
    fixture(M, plant).forEach(x => out.push(x));
    const ks = read('js/kinds.js'), a = ks.indexOf('{'), K = JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).kinds, rows = [];
    Object.keys(K).forEach(k => (K[k].items || []).forEach(x => rows.push({ kind: k === 'person' ? 'person' : 'task', row: x })));
    if (plant && plant.p === 'library') rows.push({ kind: 'task', row: { id: 'x', title: 'x', plantedField: 1 } });
    /* (3) step 3: js/kinds.js carries the schema as tools/kinds.js draws it from schema.json (ITEM_KINDS.schema), never a hand copy. */
    const want = JSON.stringify(require('../kinds.js').schemaOf_()), got = JSON.stringify(JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).schema || null);
    if (want !== got) out.push('js/kinds.js ITEM_KINDS.schema is not data/settings/schema.json as tools/kinds.js draws it (run node tools/build.js --fast)');
    /* (4) step 3b: kinds.json never restates a field fact the schema holds: a list.fields entry naming a declared field says no type (it is
       derived, tools/lib/schema.js formFields) unless it differs (an override, a ratchet), and details.price.fields names no money field. */
    const KJ = JSON.parse(read('data/settings/kinds.json')), N = require('../lib/names.js');
    if (plant && plant.p === 'restate') KJ.kinds.task.list.fields.find(d => d.f === 'title').type = 'text';
    let over = 0;
    Object.keys(KJ.kinds || {}).forEach(k => (((KJ.kinds[k] || {}).list || {}).fields || []).forEach(d => { const sp = d && M.kinds.task[N.colName(d.f)]; if (!sp || d.type === undefined) return;
      const f = V.formOf(sp); if (f.type === d.type && (f.unit || '') === (d.unit || '')) out.push('kinds.json ' + k + ' list.fields ' + d.f + ' restates its type (' + d.type + '): data/settings/schema.json says it'); else over++; }));
    if (over > OVERRIDES) out.push('kinds.json list.fields overrides of the schema\'s type went up: ' + OVERRIDES + ' -> ' + over);
    const money = require('../kinds.js').pricesOf({}); (((KJ.details || {}).price || {}).fields || []).forEach(f => { if (money.indexOf(f) !== -1) out.push('kinds.json details.price.fields restates ' + f + ', a money field of data/settings/schema.json'); });
    const t = V.tally(M, rows), now = {};
    Object.keys(t.by).forEach(k => { now[k.replace(/\t/g, ' ')] = t.by[k].n; });
    Object.keys(now).forEach(k => { if (now[k] > (BASE[k] || 0)) out.push('library schema violations went up: ' + k + ' ' + (BASE[k] || 0) + ' -> ' + now[k] + ' (tools/schema-report.js)'); });
  } catch (e) { out.push(e && e.message || String(e)); }
  return out;
}
module.exports = { run, breaks: [{ what: 'a bad length in the good fixture task', p: 'fixture' }, { what: 'a new unknown field in the library', p: 'library' }, { what: 'a list field restating its schema type', p: 'restate' }],
  fail: 'bring the data no further from data/settings/schema.json', pass: 'the schema validator catches its fixture and the library is no further from the schema' };
