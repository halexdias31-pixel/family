/* @family. — tools/checks/kind-fields.js A FIELD'S FORM IS THE SCHEMA'S (kind is just a detail, 13 Dec): no kind in data/settings/kinds.json
   declares its own `fields` object; a field's label, default, options and limits are data/settings/schema.json's, laid on the kind by
   tools/lib/schema.js fieldsInto. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const KJ = require('../lib/kinds-src.js').layOn(JSON.parse(require('../lib/kinds-text.js').text(read)), JSON.parse(read('data/settings/schema.json'))), K = KJ.kinds || {}, LC = (KJ.ledger || {}).columns || {};
  if (plant && plant.back) K.person.details = { travel_mode: { def: 'driving' } };
  if (plant && plant.forms) K.task.forms = { x: { details: [] } };
  if (plant && plant.pages) K.person.pages = { tutor: { About: ['first_name'] } };
  if (plant && plant.order) K.task.list.order = { sections: ['open'] };
  if (plant && plant.columns) K.person.sheet.columns = ['personId'];
  if (plant && plant.shape) K.task.shape = 'Card';
  if (plant && plant.because) K.person.facts.because = 'should';
  if (plant && plant.facts) K.person.facts.row = { who: 'person id' };
  return Object.keys(K).filter(k => K[k] && K[k].details && typeof K[k].details === 'object' && !Array.isArray(K[k].details))
    .map(k => 'kinds.json ' + k + '.details says a field\'s form kind by kind: put it in schema.json kinds.' + k + '.details')
    /* NO HAND-LAID FORMS (owner: one card for everything, edited by "Add a detail"; 13 Dec: none was read): a kind's `forms` stay gone. */
    /* A FACT'S ROW IS THE FACTS TAB'S COLUMNS (ledger.columns.facts), never said again on the kind; where it is kept, the ledger's. */
    .concat(Object.keys(K).filter(k => K[k] && K[k].facts && (K[k].facts.row || K[k].facts.store)).map(k => 'kinds.json ' + k + '.facts says its row or store again: ledger.columns.facts and ledger.moved say it'))
    /* NO PAGE LAYOUTS (13 Dec): who may edit a field is schema.json `edit` (tools/checks/person-edit.js). */
    /* AN OWN LIST'S ORDER IS A FLAG (13 Dec: its sections were read by nothing; the list sorts itself, tools/checks/list-order.js). */
    .concat(Object.keys(K).filter(k => K[k] && K[k].list && K[k].list.order !== undefined && typeof K[k].list.order !== 'boolean').map(k => 'kinds.json ' + k + '.list.order lays out sections by hand: it is a flag'))
    /* A `because` IS A NOTE (13 Dec): it goes in the `say`, never a property of its own (the cards' and facets' own are the card and Finder agents'). */
    .concat([].concat(...Object.keys(K).map(k => Object.keys(K[k] || {}).filter(p => p !== 'card' && p !== 'facets' && K[k][p] && typeof K[k][p] === 'object').map(p => [k, p, K[k][p]])))
      .filter(([, , v]) => v.because !== undefined || Object.values(v).some(w => w && typeof w === 'object' && !Array.isArray(w) && w.because !== undefined))
      .map(([k, p]) => 'kinds.json ' + k + '.' + p + ' keeps a `because` of its own: put it in the say'))
    /* A TAB'S COLUMNS ARE THE LEDGER'S (ledger.columns, SCHEMA): a kind whose tab is there says none of its own (13 Dec). */
    .concat(Object.keys(K).filter(k => K[k] && K[k].sheet && K[k].sheet.columns && LC[K[k].sheet.tab]).map(k => 'kinds.json ' + k + '.sheet.columns says again the columns ledger.columns.' + K[k].sheet.tab + ' says'))
    /* ONE CARD (13 Dec): no kind names its shape, body or loader; a kind's description is its `say`. */
    .concat([].concat(...Object.keys(K).map(k => ['shape', 'bodyAs', 'loader'].filter(p => K[k] && K[k][p] !== undefined).map(p => 'kinds.json ' + k + '.' + p + ' is back: one card draws every kind'))))
    .concat(Object.keys(K).filter(k => K[k] && K[k].pages).map(k => 'kinds.json ' + k + '.pages lays out pages by hand: schema.json fields `edit` says who edits what'))
    .concat(Object.keys(K).filter(k => K[k] && K[k].forms).map(k => 'kinds.json ' + k + '.forms lays a form out by hand: the one card and Add a detail edit every item'));
}
module.exports = { run, breaks: [{ what: 'a person field declared on the kind again', back: true }, { what: 'a hand-laid form again', forms: true }, { what: 'a fact row said on the kind again', facts: true }, { what: 'a page layout again', pages: true }, { what: 'list sections by hand again', order: true }, { what: 'a because property again', because: true }, { what: 'a tab\'s columns said on its kind again', columns: true }, { what: 'a kind\'s shape again', shape: true }], fail: 'a kind declares its own fields or forms in kinds.json', pass: 'every declared field\'s form is the schema\'s' };
