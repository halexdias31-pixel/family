/* @family. — tools/lib/site-data.js THE SITE'S DATA, FOR A CHECK (UNIFY NEXT 1, 22 Nov): kinds.json, settings.json, words.json, permissions.json and
   the questions (data/questions.json, the words in git-ignored data-private/questions.json), each read one way. tools/one-helper.js fails a check that reads these by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./gen.js');
const KS = require('./kinds-src.js');
/* raw(rel): the parsed file, its derive metas resolved (resolve()), fresh each call (a check may change what it is handed), or null when it is not here. */
function raw(rel) {
  const f = path.join(ROOT, rel);
  if (rel === KS.KINDS) return resolve(KS.kindsJson(), rel);
  if (rel === require('./words-file.js').WORDS) return resolve(JSON.parse(JSON.stringify(require('./words-file.js').of())), rel); /* the words: settings.json words */ /* the kinds: schema.json's model (tools/lib/kinds-text.js) */
  if (rel === require('./schema-text.js').PATH) return resolve(require('./schema-text.js').object(), rel); /* the one schema (tools/lib/schema-text.js) */
  return fs.existsSync(f) ? resolve(JSON.parse(fs.readFileSync(f, 'utf8')), rel) : null;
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
/* THE FILES WHOSE `label` IS A PHRASEBOOK KEY (UNIFY AFTER 1, 23 Nov): kinds.json names each label by its words.json key. A facet carries none:
   its name is its field name by the one rule (js/view.js label_; tools/checks/step-names.js). */
const LABEL_FILES = ['data/settings/kinds.json'];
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
    for (const [k, v] of Object.entries(x)) if (k === 'label' && typeof v === 'string' && typeof w[v] === 'string') x[k] = w[v]; else walk(v);
  })(o);
  return o;
}
/* json(rel): the parsed file, its labels in words when it is one of LABEL_FILES. */
function json(rel) {
  const o = raw(rel);
  if (o && rel === 'data/settings/kinds.json') { audienced(o); tasked(o); }
  return o && LABEL_FILES.includes(rel) ? labelled(o) : o;
}
/* WHO SEES AN ITEM, FROM RELATIONSHIPS (owner, 29 Nov): a kind declares `audience`, the relationships to an item's subject (its `sheet.owner` */
/* columns) that see it: self, parent (family_link), tutor, signedIn (any account), anyone (a guest too), owner (the one owner, no other admin). */
/* An admin sees every item but an owner one. `see.who` is DERIVED here, in the words the site and backend read (taskMaySee_); never hand-written. */
/* Prices are no relationship, and hidden from nobody (owner, 9 Dec). */
const { seeWhoOf } = require('./schema.js'); /* one statement (step 5) */
/* A TASK WITH A WHEN (owner, 9 Dec: kind is just a detail): kinds.json `details.task`, the rules every list of tasks holding a `when` reads
   (its repeat rule, rotations, plans, places, `each`), given to each such list here, so no kind keeps them as its own. */
function tasked(o) {
  const R = Object.fromEntries(Object.entries((o.details || {}).task || {}).filter(([k]) => k !== 'say'));
  Object.values(o.kinds || {}).forEach(K => { const L = K && K.list; if (L && (L.details || []).some(f => f && f.f === 'when')) K.list = Object.assign({}, R, L); });
  return o;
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
/* THE LIBRARY, KEYED BY ACTIVITY (step 3a): kinds.json `library`. */
/* THE ONE ACTIVITY TABLE (owner, 10 Dec): kinds.json `activities`, every activity an item may carry; library() its learning ones (`library: true`). */
/* AN INFO CARD IS DERIVED (owner, 21 Dec; schema.json details.read): a row whose `lib_has` names a word detail and no answer detail is read,
   not answered; an activity with no noun of its own whose file's rows are all read is said by the read noun ("info card"). */
const isRead = (r, R) => { const has = String((r && r.lib_has) || '').split(/\s+/).filter(Boolean); return has.some(h => R.words.includes(h)) && !has.some(h => R.answers.includes(h)); };
const readNoun = (a, R) => { if (!R || a.noun || !a.file) return a; let rows; try { rows = raw(a.file); } catch (e) { return a; }
  const held = Array.isArray(rows) ? rows.filter(r => r && String(r.lib_has || '').trim()) : [];
  return held.length && held.every(r => isRead(r, R)) ? Object.assign({}, a, { noun: R.noun }) : a; };
const activities = () => { const K = json('data/settings/kinds.json'), R = (K.details || {}).read;
  return Object.fromEntries(Object.entries(K.activities || {}).filter(([k]) => k !== 'say').map(([k, a]) => [k, readNoun(a, R)])); };
const library = () => ({ activities: Object.fromEntries(Object.entries(activities()).filter(([, v]) => v.library)) });
/* EVERY FIND FACET (ONE SCHEMA, 29 Nov): kinds.json `site.facets` and each kind's `facets`, in the order written (no typed number: js/shell.js stepOrder_ orders them by rule); facets(true) as written. */
/* A FIELD'S DERIVED PARTS ARE FACETS (owner, 13 Dec: field types declare their derived parts once): each schema.json field's `parts`, read
   through its kind's one `parts.from` (a task's: js/learn.js tickDetail_), one facet a part, carried by that kind. */
const partFacets = () => { const S = json('data/settings/schema.json').kinds || {};
  return [].concat(...Object.keys(S).map(k => { const from = (S[k].parts || {}).from, F = S[k].details || {}; if (!from) return [];
    /* EVERYTHING IS A TASK (owner, 13 Dec): a part applies to every record that carries it, no kind listed; a part may name its own reader
       (`from`); a field whose type comes last (schema.json types `last`: a score) has parts that come last too (`attempt`, js/view.js attemptLast_). */
    const T = json('data/settings/schema.json').types || {};
    return [].concat(...Object.keys(F).map(fd => Object.entries(F[fd].parts || {}).map(([name, p]) => { const f = Object.assign({ detail: name }, p, { read: Object.assign({ by: 'fn', col: (p.from || from) + (p.part ? '.' + p.part : '') }, p.choose ? { choose: true } : {}), of: fd }, (T[F[fd].type] || {}).last ? { attempt: true } : {}); delete f.part; delete f.from; delete f.choose; return f; }))); })); };
/* A FACET'S NATURE FROM ITS FIELD'S TYPE (owner, 13 Dec: flags become schema field types, one rule each): a facet on a schema field of type
   money is a price (`money`: said only where the viewer may see it, js/shell.js detailOwnNow_). */
const fieldTypes = () => { const S = json('data/settings/schema.json').kinds || {}, t = {}; Object.keys(S).forEach(k => Object.entries(S[k].details || {}).forEach(([fd, d]) => { if (d && d.type && !t[fd]) t[fd] = d.type; })); return t; };
const FIELD_PROPS = ['school', 'primary', 'cut', 'spec', 'also', 'belongs']; /* a detail's sense (school), its first value alone (primary), its bracketed note cut (cut), its spec after it (spec), whose its values are (belongs): said once on the schema field */
const fieldProps = () => { const S = json('data/settings/schema.json').kinds || {}, t = {}; Object.keys(S).forEach(k => Object.entries(S[k].details || {}).forEach(([fd, d]) => FIELD_PROPS.forEach(p => { if (d && d[p] != null) (t[fd] = t[fd] || {})[p] = d[p]; }))); return t; };
const typed = fs => { const T = fieldTypes(), P = fieldProps(); return fs.map(f => { const p = Object.assign({}, P[f.detail] || {}), also = p.also; delete p.also;
  /* a field's other column (schema.json `also`: a library tab's own spelling) is read where its own is empty */
  return Object.assign({}, f, T[f.detail] === 'money' ? { money: true } : {}, p, also && !f.read ? { read: { by: 'row', col: also } } : {}); }); };
/* EVERY DETAIL THE SCHEMA DECLARES IS A STEP (owner, 13 Dec: "get rid of all the arbitrary steps"): a field whose value is a word from a set
   (type word, a repeat, a list of words), not the system's own, and beyond a task a shown detail (`show`), is a Finder step of its kind,
   unless a facet already says it (its extras). Free text, ids, times and money are never steps by this rule. */
const STEP_TYPE = d => d && !d.system && (d.type === 'word' || d.type === 'repeat' || (d.type === 'list' && d.of === 'word'));
const ruleFacets = have => { const S = json('data/settings/schema.json').kinds || {};
  return [].concat(...Object.keys(S).map(k => Object.entries(S[k].details || {}).filter(([fd, d]) => STEP_TYPE(d) && (k === 'task' || d.show) && !have.has(fd)).map(([fd]) => (k === 'task' ? { detail: fd } /* everything is a task: every record may carry it */ : { detail: fd, kinds: [k] })))); };
const facets = asWritten => { const o = (asWritten ? raw : json)('data/settings/kinds.json');
  /* AND EACH LIBRARY ACTIVITY'S (step 3a): a kind folded into task keeps its facets on its activity, carried by rows of that activity. */
  const acts = Object.fromEntries(Object.entries(o.activities || {}).filter(([k]) => k !== 'say'));
  if (asWritten) { const w = [].concat((o.site || {}).facets || [], ...Object.keys(o.kinds).filter(k => !acts[k]).map(k => o.kinds[k].facets || []), ...Object.values(acts).map(a => a.facets || []), partFacets()); return typed(w.concat(ruleFacets(new Set(w.map(f => f.detail))))); }
  /* WHICH KINDS CARRY IT (owner, 7 Dec: counts over every record that can carry it): a kind's own facet is carried by that kind and by every
     kind that names it in its `facetsRead` (a place reads minHours, the tutor's); a site facet by every kind (no `kinds`). js/shell.js counts a
     facet over those kinds' records only; tools/checks/finder-values.js proves no other record answers it. */
  const own = Object.keys(o.kinds).filter(k => !acts[k]); /* an activity read as a kind (tools/lib/kinds-src.js) says its facets once, as an activity */
  const reads = {}; own.forEach(k => [].concat(o.kinds[k].facetsRead || []).forEach(f => { (reads[f] = reads[f] || []).push(k); }));
  Object.keys(acts).forEach(a => [].concat(acts[a].facetsRead || []).forEach(f => { (reads[f] = reads[f] || []).push(a); })); /* an activity's own reads (a folded libcard reads writing, madeBy) */
  const all = [].concat((o.site || {}).facets || [], ...own.map(k => (o.kinds[k].facets || []).map(f => Object.assign({}, f, { kinds: [k].concat(reads[f.detail] || []) }))),
    ...Object.keys(acts).map(a => (acts[a].facets || []).map(f => Object.assign({}, f, { kinds: [a].concat(reads[f.detail] || []) }))), partFacets());
  return typed(all.concat(ruleFacets(new Set(all.map(f => f.detail))).map(f => (f.kinds ? Object.assign(f, { kinds: f.kinds.concat(reads[f.detail] || []) }) : f))));; }; /* in the order written; the site orders them by rule (js/shell.js stepOrder_: fewer distinct values first). */
/* ONE KIND'S OWN PARTS LEFT OUT (facets): what the browser's TASK_KINDS.kinds carries, each part reassembled (facets()). */
const OWN_PARTS = ['facets', 'verbs']; /* a kind's `actions` ride with it (view.js kindActs_) */
/* EVERY POSTED ACTION AND ITEM DOOR (one schema, 30 Nov): kinds.json `posts`, with each kind's own `verbs` as its kind:verb items. */
function posts() {
  const j = json('data/settings/kinds.json'), P = JSON.parse(JSON.stringify(j.posts)), items = Object.assign({}, P.items);
  Object.keys(j.kinds).forEach(k => Object.keys(j.kinds[k].verbs || {}).forEach(v => { items[k + ':' + v] = JSON.parse(JSON.stringify(j.kinds[k].verbs[v])); }));
  return Object.assign(P, { items });
}
/* A KIND'S ITEMS FROM A FILE (kinds.json `items: { from, as }`, icons, owner 8 Dec): each row of `from` one item, each field of `as` a template
   whose `{field}` is the row's own; an empty field is left off. Read here, at build, so the browser holds them as it holds chess's own. */
/* `path` reads one list inside the file (owner.json `features`); `only` keeps the rows whose fields hold those values (status idea). */
const kindRows_ = I => [].concat(((I.path ? String(I.path).split('.').reduce((o, k) => (o || {})[k], json(I.from)) : json(I.from))) || [])
  .filter(r => Object.entries(I.only || {}).every(([f, v]) => r[f] === v));
/* `items` may be a list of sources (owner, 10 Dec: everything is a task): each a file read as above, or one row as written (its `say` its note, left off). */
const kindFill_ = (t, r) => String(t).replace(/\{(\w+)\}/g, (m, n) => (r[n] == null ? '' : /^</.test(t) ? String(r[n]).replace(/[<>"&]/g, c => '&#' + c.charCodeAt(0) + ';') : String(r[n])));
/* A FACT WITH MANY VALUES IS A LIST AT THE SOURCE (sweep, 26 Dec: "Byzantine, Cretan" showed as its own chip): a field filled whole from one
   field (`{tradition}`) that the row holds as a list stays a list, so each value is its own tag. tools/checks/source-lists.js. because: site.form */
const kindListed_ = (t, r) => { const m = /^\{(\w+)\}$/.exec(String(t)); return m && Array.isArray(r[m[1]]) ? r[m[1]].map(String).filter(Boolean) : null; };
/* THE BUILD REFUSES A JOINED LIST (owner, 12 Dec "One schema": the schema refuses bad data at import, so no check guards the rows): a row
   whose `{field}` is a string of two or more of that field's own values joined by ", " or "; " throws, naming the row. tools/checks/source-lists.js. */
const kindJoined_ = (I, rows) => Object.values(I.as || {}).map(t => /^\{(\w+)\}$/.exec(String(t))).filter(Boolean).map(m => m[1]).forEach(f => {
  const whole = new Set(); rows.forEach(r => [].concat(r[f] == null ? [] : r[f]).forEach(v => { if (!/[,;] /.test(String(v))) whole.add(String(v).trim()); }));
  rows.forEach(r => { if (typeof r[f] !== 'string') return; const parts = r[f].split(/[,;] /).map(x => x.trim());
    if (parts.length > 1 && parts.every(x => whole.has(x))) throw new Error(I.from + ': ' + (r.id || r.title) + ' holds its ' + f + ' "' + r[f] + '" as one value; make it a list'); }); });
const kindSource_ = I => (I && I.from ? ((rows) => (kindJoined_(I, rows), rows))(kindRows_(I)).map(r => Object.fromEntries(Object.entries(I.as || {})
  .map(([f, t]) => [f, Array.isArray(t) ? t.map(u => kindFill_(u, r)) : kindListed_(t, r) || kindFill_(t, r)]) /* a list (sharedWith) filled value by value */
  .filter(([, v]) => v !== ''))) : [Object.fromEntries(Object.entries(I).filter(([f]) => f !== 'say'))]); /* a value put into markup is escaped; words stay as written */
const kindItems_ = I => (Array.isArray(I) && I.some(s => s && s.from) ? I.flatMap(kindSource_) : I && !Array.isArray(I) && I.from ? kindSource_(I) : I);
/* WHO MAY SEE A FIELD, FROM THE SCHEMA (owner, 9 Dec: kind is just a detail; was kinds.json person see.hide.admin): a schema field marked
   `hide: "admin"` (its own or what its kind is) is sent to the site's holder alone; the phone (js/access.js kindHides_) and the backend
   (items.gs taskHidden_) both read it as the kind's `see.hide.admin`. tools/checks/sees-matrix.js, sees-matrix-backend.js. because: should.private */
const schemaSee = k => { const S = json('data/settings/schema.json').kinds || {}, K = S[k]; if (!K) return null;
  const F = Object.assign({}, K.is && S[K.is] ? S[K.is].details : {}, K.details || {}), admin = Object.keys(F).filter(f => F[f] && F[f].hide === 'admin');
  return admin.length ? { hide: { admin } } : null; };
const kindsBare = () => Object.fromEntries(Object.entries(json('data/settings/kinds.json').kinds).map(([k, K]) => [k, ((o, sv) => (sv ? Object.assign(o, { see: Object.assign({}, o.see, sv) }) : o))(Object.fromEntries(Object.entries(K).filter(([p]) => !OWN_PARTS.includes(p)).map(([p, v]) => [p, p === 'items' ? kindItems_(v) : v])), schemaSee(k))]));
const settings = () => require('./one-settings.js').values();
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
/* ITS KEY IS APART (owner, 24 Dec: marking happens on the server): data/gen/keys/<set>.json, read by the backend alone (backend/post-marks.gs);
   the words a phone loads hold none. A tool that marks reads both, joined here. */
const genWords = () => { const d = path.join(ROOT, 'data', 'gen'), o = {}; if (fs.existsSync(d)) fs.readdirSync(d).filter(f => f.endsWith('.json')).forEach(f => {
  const w = json('data/gen/' + f) || {}, k = json('data/gen/keys/' + f) || {}; Object.keys(w).forEach(id => { o[id] = Object.assign({}, w[id], k[id] || {}); }); }); return o; };
const privateQuestions = () => { const p = json('data-private/questions.json'); return p ? Object.assign(genWords(), p) : p; };
module.exports = { kindJoined_, isRead, schemaSee, posts, raw, resolve, json, LABEL_FILES, phrasebook, labelled, kinds, activities, library, kindsBare, facets, settings, permissions, words, textOf, questions, hasPrivate, privateQuestions, genWords };
