/* @family. — tools/checks/kind-derived.js KIND IS JUST A DETAIL (owner, 9 Dec; owner.json order of work): what a kind's own settings said is
   derived from the schema, one rule for every kind. Here: one's own card is a row of a kind that signs in (schema.json `can.sign_in`, the kind
   adding `account`), never a kind's `find.self` (js/shell.js kindSignsIn_, run on made-up schema); no kind keeps a setting that says nothing
   (a `see` with only a note, an empty `find`). Planted: find.self back; the rule read by kind name. because: should.once */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let kinds = require('../lib/kinds-text.js').text(read), sh = read('js/shell.js');
  if (p === 'owncard') sh = sh.replace('kindSignsIn_(x.kind) && ', '');
  if (p === 'self') kinds = ST.edit(kinds, j => ST.first(j.kinds.person, 'find', { self: true }));
  if (p === 'byname') sh = sh.replace("const kindSignsIn_ = k => { const S", "const kindSignsIn_ = k => k === 'person' || { const S".replace(' || {', ' ? true : (() => {')) ;
  let schema = read('data/settings/schema.json'), sd = read('tools/lib/site-data.js'), cg = read('tools/cards-gen.js');
  if (p === 'leak') schema = ST.edit(schema, j => { delete j.kinds.person.details.note.hide; });
  if (p === 'nowords') schema = ST.edit(schema, j => { delete j.kinds.person.details.first_name.words; });
  if (p === 'einkkind') cg = cg.replace("filter(([, v]) => (v.list || {}).order).map(([k]) => [k, 'plan'])", "filter(([k]) => k === 'task').map(([k]) => [k, 'plan'])");
  if (p === 'pinsent') kinds = JSON.stringify(Object.assign(JSON.parse(kinds), { ledger: Object.assign({}, JSON.parse(kinds).ledger, { never: ['token'] }) }));
  if (p === 'noids') schema = ST.edit(schema, j => { delete j.ids.suffix; });
  if (p === 'nosetting') schema = ST.edit(schema, j => { delete j.kinds.setting.details.name.words; });
  if (p === 'nocols') schema = ST.edit(schema, j => { (function walk(o) { if (!o || typeof o !== 'object') return; if (typeof o.column === 'number' && Object.keys(o)[0] !== 'column') delete o.column; Object.values(o).forEach(walk); })(j); });
  if (p === 'listneed') kinds = ST.edit(kinds, j => ST.first(j.kinds.person, 'list', { need: ['title'] }));
  if (p === 'listfields') { const o = JSON.parse(kinds); (o.kinds.task.list = o.kinds.task.list || {}).details = []; kinds = JSON.stringify(o); }
  if (p === 'frontleak') sd = sd.replace(', schemaSee(k))]));', ', null)]));');
  const out = []; let K; try { K = JSON.parse(kinds).kinds; } catch (e) { return ['kinds.json does not parse']; }
  Object.keys(K).forEach(k => { const F = K[k].find, S = K[k].see;
    if (F && F.self) out.push('kinds.json ' + k + ' says find.self (one\'s own card is derived from the schema)');
    if (F && typeof F === 'object' && !Object.keys(F).length) out.push('kinds.json ' + k + ' keeps an empty find');
    if (S && typeof S === 'object' && Object.keys(S).every(x => x === 'say' || (S[x] && typeof S[x] === 'object' && Object.keys(S[x]).every(y => y === 'say')))) out.push('kinds.json ' + k + ' keeps a see that says nothing'); });
  const src = (/^const kindSignsIn_ = [^\n]*/m.exec(sh) || [''])[0], C = { TASK_KINDS: { schema: { can: { signIn: 'account' }, kinds: { task: {}, person: { adds: ['account'] }, venue: { adds: ['account'] } } } } };
  try { vm.runInNewContext(src + '; this.r = [kindSignsIn_("person"), kindSignsIn_("venue"), kindSignsIn_("task")].join();', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'true,true,false') out.push('js/shell.js kindSignsIn_ is not read from the schema (a kind adding the sign-in field): ' + C.r);
  { const oc = (/^const ownCardOf_ = [^\n]*/m.exec(sh) || [''])[0], O = { USER: { personId: 'P1' }, kindSignsIn_: k => k === 'person' };
    try { vm.runInNewContext(oc + '; this.r = [ownCardOf_({ kind: "person", person_id: "P1" }), ownCardOf_({ kind: "task", person_id: "P1" }), ownCardOf_({ kind: "person", person_id: "P2" })].join();', O); } catch (e) { O.r = 'throws ' + e.message; }
    if (O.r !== 'true,false,false') out.push('js/shell.js ownCardOf_ does not read kindSignsIn_ (one\'s own card is a kind that signs in, holding one\'s id): ' + O.r); }
  /* A FIELD ONLY THE SITE'S HOLDER SEES, FROM THE SCHEMA (was kinds.json person see.hide.admin): person `note` is `hide: "admin"`, and both
     the phone's kinds (site-data kindsBare) and the backend's (cards-gen TASK_STORE_KINDS) carry it as see.hide.admin. */
  let SC; try { SC = JSON.parse(schema); } catch (e) { return out.concat('schema.json does not parse'); }
  if (((((SC.kinds || {}).person || {}).details || {}).note || {}).hide !== 'admin') out.push('schema.json person note is not hidden from all but the site\'s holder (a leak)');
  if (!/, schemaSee\(k\)\)\]\)\);/.test(sd) || !/require\('\.\/lib\/site-data\.js'\)\.schemaSee\(k\)/.test(cg)) out.push('the phone or the backend does not read the schema\'s hidden fields (schemaSee): a leak');
  /* A KIND'S WORDS FROM THE SCHEMA (was kinds.json person thing.words): the field marked `words` (tools/lib/thing.js schemaWords). */
  if (((((SC.kinds || {}).person || {}).details || {}).first_name || {}).words !== true || !/T\.words \|\| schemaWords\(k\) \|\|/.test(read('tools/lib/thing.js'))) out.push('a person\'s words are not read from the schema field marked words');
  /* THE E-INK SCREEN'S LIVE PLAN: every kind that is one's own ordered list (`list.order`), never a kind's own `eink` (tools/cards-gen.js). */
  if (Object.keys(K).some(k => K[k].eink !== undefined) || !/filter\(\(\[, v\]\) => \(v\.list \|\| \{\}\)\.order\)\.map\(\(\[k\]\) => \[k, 'plan'\]\)/.test(cg)) out.push('the e-ink live plan is a kind\'s own setting, not one rule (a kind\'s own ordered list)');
  /* NEVER SENT, ONE LIST (ledger.never: a PIN for every kind, items.gs taskHidden_): no kind repeats it in its own sheet. */
  if (Object.keys(K).some(k => ((K[k].sheet || {}).never))) out.push('a kind repeats ledger.never in its own sheet.never');
  if ((JSON.parse(kinds).ledger || {}).never.indexOf('pin') === -1) out.push('ledger.never does not hold the PIN');
  /* A KIND'S ROW ID FROM THE SCHEMA (ids.suffix: person_id, task_id; tools/lib/schema.js idInto, laid on as kinds.json is read). */
  if ((SC.ids || {}).suffix !== '_id' || !/require\('\.\/schema\.js'\)\.idInto\(j, S\)/.test(read('tools/lib/kinds-src.js'))) out.push('a kind\'s row id is not read from the schema (ids)');
  Object.keys(SC.kinds || {}).forEach(k => { if (((K[k] || {}).sheet || {}).id) out.push('kinds.json ' + k + ' says its sheet id (the schema derives it)'); });
  if (Object.keys(SC.kinds || {}).some(k => (K[k] || {}).thing)) out.push('a kind the schema has still says its thing (its words are the schema field marked words)');
  if ((((SC.kinds || {}).setting || {}).details || {}).name === undefined || SC.kinds.setting.details.name.words !== true) out.push('schema.json has no setting kind named by its words');
  /* A KIND'S STORED COLUMNS FROM THE SCHEMA (fields marked `column`, in order; tools/lib/schema.js columnsInto): no kind lists its own. */
  Object.keys(SC.kinds || {}).forEach(k => { if (((K[k] || {}).sheet || {}).columns) out.push('kinds.json ' + k + ' lists its sheet columns (the schema says them)'); });
  { const F = ((SC.kinds || {}).task || {}).details || {}, cols = Object.keys(F).filter(f => F[f] && typeof F[f].column === 'number'); if (cols.length < 20 || cols.indexOf('task_id') === -1) out.push('schema.json task does not mark its stored columns (column)'); }
  /* A LIST'S STORE AND NEEDS ARE THE KIND'S (its sheet's tab; the schema's required fields: tools/lib/schema.js listInto) */
  Object.keys(SC.kinds || {}).forEach(k => { const L = Object.assign({}, ((SC.kinds || {})[k] || {}).list, (K[k] || {}).list); if (L.details) out.push('kinds.json ' + k + ' lists its list fields (one schema: schema.json fields with a form)'); });
  { const F = ((SC.kinds || {}).task || {}).details || {}; if (Object.keys(F).filter(f => F[f] && F[f].form).length < 40) out.push('schema.json task fields carry no list forms (form)'); }
  Object.keys(K).forEach(k => { const L = Object.assign({}, ((SC.kinds || {})[k] || {}).list, K[k].list); if (L.store || L.need) out.push('kinds.json ' + k + ' says its list store or needs (the kind\'s sheet and the schema say them)'); });
  if (p !== 'noreq' && !/"title":\s*\{[^}]*"required": true/.test(schema)) out.push('schema.json task title is not required (a list needs it)');
  if ((K.person || {}).thing) out.push('kinds.json person still says its thing (the schema says its words)');
  if (((K.person || {}).see || {}).hide) out.push('kinds.json person still says see.hide (the schema says it)');
  return out;
}
module.exports = { run, fail: 'a kind keeps a setting the schema derives', pass: 'one\'s own card from the schema (a kind that signs in); no empty kind settings',
  breaks: [{ what: 'find.self back', p: 'self' }, { what: 'one\'s own card not by the kind that signs in', p: 'owncard' }, { what: 'the rule read by kind name', p: 'byname' }, { what: 'a person\'s note leaked (schema hide dropped)', p: 'leak' }, { what: 'the phone not reading the schema\'s hide', p: 'frontleak' }, { what: 'the words flag dropped', p: 'nowords' }, { what: 'the e-ink plan by kind name', p: 'einkkind' }, { what: 'the PIN not in the one never list', p: 'pinsent' }, { what: 'the schema\'s id rule dropped', p: 'noids' }, { what: 'setting not named by the schema', p: 'nosetting' }, { what: 'the column marks dropped', p: 'nocols' }, { what: 'a list says its needs', p: 'listneed' }, { what: 'list fields back in kinds.json', p: 'listfields' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('kind-derived: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('kind-derived: planted break not caught: ' + missed.join(', '));
  console.log('kind-derived: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
