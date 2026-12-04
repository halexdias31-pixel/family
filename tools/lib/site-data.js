/* @family. — tools/lib/site-data.js THE SITE'S DATA, FOR A CHECK (UNIFY NEXT 1, 22 Nov): kinds.json, settings.json, words.json, permissions.json and
   the questions (data/questions.json, the words in git-ignored data-private/questions.json), each read one way. tools/one-helper.js fails a check that reads these by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./gen.js');
const KS = require('./kinds-src.js');
/* raw(rel): the parsed file, its derive metas resolved (resolve()), fresh each call (a check may change what it is handed), or null when it is not here. */
function raw(rel) {
  const f = path.join(ROOT, rel);
  return fs.existsSync(f) ? resolve(rel === KS.KINDS ? KS.kindsJson() : JSON.parse(fs.readFileSync(f, 'utf8')), rel) : null;
}
/* THE DERIVE METAS (owner, 29 Nov; written by hand where wanted: tools/derive.js only reports where one would fit): {"$ref": "file#a.b.0"} is that value; {"$sort": "field" | "-field", "items": [...]} the items
   sorted by it; {"$calc": "a.b * c.d"} the sum/difference/product/ratio of two numbers of the same file. Resolved bottom-up, a $ref followed through its file. */
function resolve(o, rel, seen) {
  seen = seen || new Set();
  const at = (file, p) => { const k = file + '#' + p; if (seen.has(k)) throw new Error('site-data: $ref loop at ' + k);
    const f = path.join(ROOT, file), d = file === rel && root ? root : file === KS.KINDS ? KS.kindsJson() : JSON.parse(fs.readFileSync(f, 'utf8'));
    seen.add(k); const v = p ? p.split('.').reduce((x, s) => x == null ? x : x[s], d) : d; const r = resolve(v, file, seen); seen.delete(k); return r; };
  let root = null;
  const walk = x => {
    if (Array.isArray(x)) return x.map(walk);
    if (!x || typeof x !== 'object') return x;
    if (typeof x.$ref === 'string') { const [file, p] = x.$ref.split('#'); return at(file || rel, p || ''); }
    if (typeof x.$calc === 'string') { const m = /^\s*([\w.]+)\s*([-+*/])\s*([\w.]+)\s*$/.exec(x.$calc); if (!m) throw new Error('site-data: bad $calc ' + x.$calc);
      const n = s => isNaN(Number(s)) ? Number(at(rel, s)) : Number(s), a = n(m[1]), b = n(m[3]);
      return m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '*' ? a * b : a / b; }
    if (typeof x.$sort === 'string' && Array.isArray(x.items)) { const f = x.$sort.replace(/^-/, ''), s = x.$sort[0] === '-' ? -1 : 1;
      return x.items.map(walk).slice().sort((a, b) => s * ((typeof a[f] === 'number' && typeof b[f] === 'number') ? a[f] - b[f] : String(a[f]).localeCompare(String(b[f]), 'en'))); }
    const out = {}; for (const [k, v] of Object.entries(x)) out[k] = walk(v); return out;
  };
  root = o;
  return walk(o);
}
/* THE FILES WHOSE `label` IS A PHRASEBOOK KEY (UNIFY AFTER 1, 23 Nov): labels.json and kinds.json (its facets too) name each label by its words.json key. */
const LABEL_FILES = ['data/settings/labels.json', 'data/settings/kinds.json'];
/* phrasebook(): every key's text, an old key (`aliases`) reading its one key's. */
function phrasebook() {
  const wj = raw('data/settings/words.json') || {}, w = Object.assign({}, wj.words || {});
  for (const [old, to] of Object.entries(wj.aliases || {})) if (old[0] !== '_' && typeof w[to] === 'string') w[old] = w[to];
  return w;
}
/* labelled(o): `o` with every string `label` read through the phrasebook — what a generator writes and the site reads. */
function labelled(o, w) {
  w = w || phrasebook();
  (function walk(x) {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    /* A FACET'S LABEL IS ITS FIELD'S NAME (owner, 29 Nov: labels = field names; words only where a name needs to read better): no `label`
       reads the words.json key the name makes (subTopic -> sub-topic), so a label equal to it is never typed. */
    if (typeof x.field === 'string' && x.label === undefined) { const k = x.field.replace(/_/g, '-').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(); if (typeof w[k] === 'string') x.label = k; }
    for (const [k, v] of Object.entries(x)) if (k === 'label' && typeof v === 'string' && typeof w[v] === 'string') x[k] = w[v]; else walk(v);
  })(o);
  return o;
}
/* json(rel): the parsed file, its labels in words when it is one of LABEL_FILES. */
function json(rel) {
  const o = raw(rel);
  if (o && rel === 'data/settings/kinds.json') audienced(o);
  return o && LABEL_FILES.includes(rel) ? labelled(o) : o;
}
/* WHO SEES AN ITEM, FROM RELATIONSHIPS (owner, 29 Nov): a kind declares `audience`, the relationships to an item's subject (its `sheet.owner` */
/* columns) that see it: self, parent (family_link), tutor, signedIn (any account), anyone (a guest too), owner (the one owner, no other admin). */
/* An admin sees every item but an owner one. `see.who` is DERIVED here, in the words the site and backend read (itemMaySee_); never hand-written. */
/* Prices are no relationship: `see.hide.prices` stays a fact on the fields, never sent to a child or guest. */
const AUDIENCE_WORDS = { self: 'self', parent: 'family', tutor: 'staff', signedIn: 'signedIn', anyone: 'anyone', guest: 'anyone', owner: 'owner' };
function seeWhoOf(aud, at) {
  const w = (aud || []).map(a => { if (!AUDIENCE_WORDS[a]) throw new Error('kinds.json ' + at + ': audience "' + a + '" is not one of ' + Object.keys(AUDIENCE_WORDS).join(', ')); return AUDIENCE_WORDS[a]; });
  if (w.indexOf('owner') !== -1) return 'owner';
  if (w.indexOf('anyone') !== -1) return 'anyone';
  if (w.indexOf('signedIn') !== -1) return 'signedIn';
  return w.concat('admin').join(', ');
}
function audienced(o) {
  Object.entries(o.kinds || {}).forEach(([k, K]) => {
    if (!K || !Array.isArray(K.audience)) return;
    if (K.see && K.see.who !== undefined) throw new Error('kinds.json ' + k + ': see.who is derived from `audience`; do not write it');
    K.see = Object.assign({ who: seeWhoOf(K.audience, k) }, K.see || {});
  });
  return o;
}
const kinds = () => json('data/settings/kinds.json').kinds;
/* EVERY FIND FACET (ONE SCHEMA, 29 Nov): kinds.json `site.facets` and each kind's `facets`, in Find's order (sort_order; a tie by where it is written); facets(true) with labels as written, phrasebook keys. */
const facets = asWritten => { const o = (asWritten ? raw : json)('data/settings/kinds.json');
  const all = [].concat((o.site || {}).facets || [], ...Object.values(o.kinds).map(k => k.facets || []));
  return all.map((f, i) => [f, i]).sort((a, b) => a[0].sort_order - b[0].sort_order || a[1] - b[1]).map(x => x[0]); };
/* ONE KIND'S OWN PARTS LEFT OUT (facets, actions): what the browser's ITEM_KINDS.kinds carries, each part reassembled (facets(), actionCards()). */
const OWN_PARTS = ['facets', 'actions', 'cardFields', 'tier', 'verbs'];
/* EVERY POSTED ACTION AND ITEM DOOR (one schema, 30 Nov): kinds.json `posts`, with each kind's own `verbs` as its kind:verb items. */
function posts() {
  const j = json('data/settings/kinds.json'), P = JSON.parse(JSON.stringify(j.posts)), items = Object.assign({}, P.items);
  Object.keys(j.kinds).forEach(k => Object.keys(j.kinds[k].verbs || {}).forEach(v => { items[k + ':' + v] = JSON.parse(JSON.stringify(j.kinds[k].verbs[v])); }));
  return Object.assign(P, { items });
}
/* THE CARDS' ACTIONS (ONE SCHEMA, 29 Nov): each kind's `actions` tiles (as written: their labels are words, not keys), as js/kinds.js ACTION_CARDS
   {act, name, kinds, ...}; a tile on another kind's card (docket-line) says its `kinds`. Its posting row, if any, is kinds.json `posts`'s of the same name. */
const actionCards = () => Object.entries(raw('data/settings/kinds.json').kinds).flatMap(([k, K]) => (K.actions || [])
  .map(a => { const c = Object.assign({}, a); delete c.name; return Object.assign({ act: a.name, name: a.name }, { kinds: [k] }, c); }));
const kindsBare = () => Object.fromEntries(Object.entries(json('data/settings/kinds.json').kinds).map(([k, K]) => [k, Object.fromEntries(Object.entries(K).filter(([p]) => !OWN_PARTS.includes(p)))]));
const labels = () => json('data/settings/labels.json');
const settings = () => { const j = require('./one-settings.js').values(); require('./roles-derive.js').derived(j.roles); return j; };
const permissions = () => json('data/settings/permissions.json');
const words = () => (json('data/settings/words.json') || {}).words || {};
/* textOf(): the site's own word lookup (js/core.js text_(key, vars)) on words.json as it is now; a key with no word is itself. */
function textOf() {
  const w = words();
  return (k, v) => { const s = typeof w[k] === 'string' ? w[k] : k; return v ? s.replace(/\{(\w+)\}/g, (a, x) => (v[x] == null ? a : String(v[x]))) : s; };
}
const questions = () => json('data/questions.json') || [];
const hasPrivate = () => fs.existsSync(path.join(ROOT, 'data-private', 'questions.json'));
/* A GENERATED QUESTION'S WORDS (S2, 30 Nov): made from its template, in data/gen/<set>.json (tools/gen-questions.js), never in data-private. */
const genWords = () => { const d = path.join(ROOT, 'data', 'gen'), o = {}; if (fs.existsSync(d)) fs.readdirSync(d).filter(f => f.endsWith('.json')).forEach(f => Object.assign(o, json('data/gen/' + f) || {})); return o; };
const privateQuestions = () => { const p = json('data-private/questions.json'); return p ? Object.assign(genWords(), p) : p; };
module.exports = { posts, raw, resolve, json, LABEL_FILES, phrasebook, labelled, kinds, kindsBare, facets, actionCards, labels, settings, permissions, words, textOf, questions, hasPrivate, privateQuestions, genWords };
