/* @family. — tools/lib/thing.js THE ONE THING SHAPE (fact `site`: each thing the site holds has the same parts: its words, the goal it is
   for, its set, and a time if it has one). Every kind's four parts, read from its own declarations, never typed twice: its words the one
   column that names it (name, title, heading, label) or its card's name; its goal the end tools/kinds.js endsOf derives, else its `is`;
   its set the columns that name its owners (sheet.owner), else those it is for (`audience`); its time its one time column, or none. A kind
   whose parts cannot be read says them in its own `thing` ({words, set, time}). Its other fields are its own typed fields. because: site.holds */
'use strict';
/* the columns of each shared part are said once, in kinds.json `parts`. */
const { words, time } = require('../../data/settings/kinds.json').parts, PART = { words, time };
const colsOf = K => { const sh = K.sheet || {}, f = Array.isArray(K.fields) ? K.fields.map(x => x.f) : Object.keys(K.fields || {});
  return [].concat(sh.columns || [], f, ((K.list || {}).fields || []).map(x => x.f)); };
/* itemOf(K, end): { words, goal, set, time } for one kind; a part that cannot be read is ''. */
/* A KIND'S WORDS FROM THE SCHEMA (owner, 9 Dec: kind is just a detail; was kinds.json person thing.words): the schema field marked `words`. */
const schemaWords = k => { if (!k) return ''; const S = require('../../data/settings/schema.json').kinds || {}, F = (S[k] || {}).fields || {}; return Object.keys(F).find(f => F[f] && F[f].words === true) || ''; };
function itemOf(K, end, k) {
  const T = K.thing || {}, cols = colsOf(K), card = K.card || {}, nm = (card.record || {}).name || card.name || card.title;
  const words = T.words || schemaWords(k) || cols.find(c => PART.words.indexOf(c) >= 0) || (typeof nm === 'string' && /^[a-z_]+$/i.test(nm) ? nm : '');
  const set = [].concat(T.set || ((K.sheet || {}).owner || []).concat(((K.sheet || {}).owner || []).length ? [] : [].concat(K.audience || []).map(a => 'audience:' + a)));
  const time = T.time !== undefined ? T.time : (cols.find(c => PART.time.indexOf(c) >= 0) || null);
  return { words, goal: end || K.is || '', set: set.length ? set : (Array.isArray(K.audience) ? ['audience:none'] : []), time };
}
/* THE SCHEMA EVERY KIND SHARES (JSON Schema draft 2020-12): the four parts, three required. */
const SCHEMA = { type: 'object', required: ['words', 'goal', 'set'], properties: {
  words: { type: 'string', minLength: 1, description: 'the field that holds its words' },
  goal: { type: 'string', minLength: 1, description: 'the end it is for' },
  set: { type: 'array', minItems: 1, items: { type: 'string' }, description: 'the fields naming its set, or audience:<word>' },
  time: { type: ['string', 'null'], description: 'its one time field, or none' } }, additionalProperties: false };
/* missing(t): the required parts a kind's thing lacks. */
const missing = t => SCHEMA.required.filter(p => !(Array.isArray(t[p]) ? t[p].length : t[p]));
module.exports = { itemOf, SCHEMA, missing, PART };
