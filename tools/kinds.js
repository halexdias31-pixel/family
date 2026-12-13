#!/usr/bin/env node
/* @step fast — data/settings/kinds.json (its facets and card actions) -> js/kinds.js because: word:derive (least work: code does it, not a person) */
/* @family. — tools/kinds.js: writes js/kinds.js, the browser's copy of data/settings/kinds.json and data/settings/schema.json (ITEM_KINDS.schema) (every kind and every facet and its order: SD.facets()). */
/* Edit the JSON, never js/kinds.js. tools/build.js runs it. */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const { main } = require('./lib/gen.js');
/* WHAT ONE ROOT FIELD GIVES (kinds.json `derive`, owner 6 Dec): each rule with its world file read here, at build, into `names` ({value: {name, theme}}), so the browser names an item by its root and no name is typed on it. because: word:derive */
const deriveOf_ = j => (((j.derive || {}).value) || []).map(r => { let rows = []; try { rows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', r.from), 'utf8')); } catch (e) { rows = []; }
  return Object.assign({}, r, { names: rows.reduce((o, x) => (x && x[r.field] ? (o[x[r.field]] = { name: x.name || '', theme: x.theme || '' }, o) : o), {}) }); });
const ROOT = path.resolve(__dirname, '..');
/* THE ONE SCHEMA, AS THE BROWSER READS IT (docs/schema-plan.md step 3, 13 Dec): data/settings/schema.json drawn into ITEM_KINDS.schema at
   build, never typed in js/: each kind's fields by the site's own name (js/shared-names.js detailName_: made_by -> madeBy) with its type, its
   list's type (`of`), its master list (`from`), system and secret marks; schema.json `labels` (the few labels the name rule cannot give,
   js/view.js label_), and what a task can do (`can`: the field whose presence gives it) and who sees it (`sees`). tools/checks/schema.js proves the
   built library carries no field it does not declare (a ratchet). because: should.once (every fact once, the rest derived) */
function schemaOf_() {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')), N = require('./lib/names.js'), L = S.labels || {};
  const field = (f, d) => { const v = typeof d === 'string' ? { type: d } : d, o = { type: v.type };
    ['of', 'from', 'to', 'also', 'keys', 'min', 'system', 'secret', 'required', 'unique'].forEach(k => { if (v[k] !== undefined) o[k] = v[k]; });
    if (v.fields) o.fields = Object.fromEntries(Object.keys(v.fields).map(k => [N.detailName(k), field(k, v.fields[k])]));
    return o; };
  const kinds = {};
  Object.keys(S.kinds).forEach(k => { const K = S.kinds[k], F = Object.assign({}, K.is ? S.kinds[K.is].fields : {}, K.fields);
    kinds[k] = Object.assign(K.is ? { is: K.is, adds: Object.keys(K.fields || {}).map(N.detailName) /* what it adds to what it is (a person: a task with an account) */ } : {}, { fields: Object.fromEntries(Object.keys(F).map(f => [N.detailName(f), field(f, F[f])])) }); });
  const can = {}; Object.keys(S.can || {}).filter(k => k !== '_about' && S.can[k].when !== undefined).forEach(k => { can[N.detailName(k)] = S.can[k].when === 'always' ? true : N.detailName(S.can[k].when); });
  return { version: S.version, kinds, can, labels: Object.fromEntries(Object.keys(L).filter(f => f !== '_about').map(f => [f, L[f]])) /* only the overrides: every other label is derived in the browser (js/view.js label_) */, sees: (S.sees.rule || []).map(N.detailName), guest: S.sees.guest };
}
/* EACH KIND'S CARD FIELDS: its own `cardFields` (a kind) or a top `cardFields` row (a name with no kind); `own` is the four own* parts, a missing part ''. */
function cardFields(j) {
  const row = (kind, r) => Object.assign({ kind, cls: '', pic: '', title: '', tags: '', lines: '', tiles: '', notes: '', facts: false, icon: '' },
    r.own ? { pic: 'ownPic', title: 'ownHead', tags: 'ownTags', lines: 'ownLines' } : {}, Object.fromEntries(Object.entries(r).filter(([f]) => f !== 'own' && f !== 'kind')));
  return Object.keys(j.kinds).filter(k => j.kinds[k].cardFields).map(k => row(k, j.kinds[k].cardFields)).concat(j.cardFields.map(r => row(r.kind, r)));
}
/* EACH KIND'S END, DERIVED (`persons`: a person does things for an end; what serves the same end belongs together; root plan, 1 Dec). No
   kind types its end: it follows from the kind's own fields and links, by the first rule that holds; a kind no rule reaches fails the build.
   - teaching: its rows link a teacher and a learner (a `tutor` and a `client` or `learners`);
   - again: its rows are someone's own time items (not for anyone; a `repeat`, `due`, `rrule`, `minutes` or `meal`): what they do again and again;
   - knowing: its rows link a subject, topic, level, key stage, paper or spec topic;
   - then a kind takes the end of the kind that names it (a field of that kind: booking's `tutor`, `venue`),
     or of the kind its form makes (`forms`), or of a kind of the same `is` and `audience`;
   - own: its rows hold a person's id (`person_id`, `personId`, `authorId`): what is known about a person belongs to them;
   - site: it has no rows but the site's own code (its source a js/ file or tiers.json): the site itself, used in the fewest steps (`should`);
   - business: its rows are for no one but the admins (`audience` empty): the business that pays for itself (`pays`). because: should.private+world+persons (keep helping: the site must last, so it pays for itself and obeys the law) */
/* THE ENDS IN ORDER, DERIVED (derive: the main menu from the data's goals, 6 Dec): the goals the kinds hold, those `should` words (settings
   endSay) in its order, then each other goal by the first rule above that gives it. No list of ends is typed: a new goal is an entry. */
const endRank_ = (say, ruleAt) => e => (Object.keys(say).indexOf(e) !== -1 ? Object.keys(say).indexOf(e) : 1000 + (ruleAt[e] == null ? 999 : ruleAt[e]));
/* EACH FIELD'S END, DERIVED (consequence pass, 1 Dec: a viewer sees only the fields that serve their part). No field types its end; by the
   first rule that holds:
   - '' (who it is, every viewer): the row's id or owner columns, a `*_id`, or a column another kind of the same tab shows to anyone (the
     people tab's public face, the tutor card: name, handle, photo);
   - offer: a money field of a kind whose rows name no party (no `sheet.owner` column, not kept in a person's own cell, `store`): a price
     offered, which anyone who could agree to it may see (`persons`: agree in return);
   - exchange: a money field of a kind whose rows name their parties (a price field, kinds.json `details.price.fields`): an agreement, its parties' and the
     owner's (`pays`). Which it is comes from the row's shape, never a list of kinds;
   - a link: a field named for a kind (`tutor`, `venue`, `subject`, `level`) or its `_id` serves that kind's end;
   - else the field serves its own kind's end. Only fields whose end differs from their kind's are written. because: persons+world+should.private */
const CONTACT = /(^|_)(emails?|phones?|address(es)?|postcode)$/;
/* cols: the ledger's columns per tab (kinds.json ledger.columns), so a column no kind declares still has its end. */
/* WHO MAY TAKE EACH ACTION A KIND OFFERS: its route's roles in posts.actions, the one place the backend gates (owner, 6 Dec: no second list). */
const routesOf_ = j => { const used = new Set(); Object.values(j.kinds || {}).concat([{ actions: ((j.actions || {}).value) || [] }]).forEach(k => [].concat((k && k.actions) || []).forEach(a => a && a.route && used.add(a.route)));
  const out = {}; ((j.posts || {}).actions || []).forEach(a => { if (a && used.has(a.name)) out[a.name] = a.roles == null ? 'admin' : a.roles; }); return out; };
/* A PRICE IS A DETAIL (owner, 9 Dec): kinds.json `details.price.fields`, the fields that make a price, every kind alike; hidden from nobody. */
/* step 3b (13 Dec): the money fields data/settings/schema.json declares (a `money` field, the keys of an object `of` money: price and a
   booking's costs) come from it, never restated; `details.price.fields` holds only the older names the schema does not declare. */
const pricesOf = j => { const F = require('./lib/schema.js').load().kinds.task, m = [];
  Object.keys(F).forEach(f => { const s = F[f]; if (s.type === 'money') m.push(f); if (s.type === 'object' && s.of === 'money') m.push(...(s.keys || [])); });
  return [...new Set(m.concat((((j || {}).details || {}).price || {}).fields || []))]; };
/* EACH KIND'S MONEY END: a price field it holds is an exchange when its rows name their parties, else an offer (js/shared-country.js
   fieldEnd_ gives it to any price field the kind does not end by name). */
const moneyEndsOf = K => { const out = {}; Object.keys(K).forEach(k => { const v = K[k] || {}, sh = v.sheet || {};
  out[k] = [].concat(sh.owner || []).length > 0 || !!(v.store || (v.list || {}).store) ? 'exchange' : 'offer'; }); return out; };
function fieldEndsOf(K, end, cols, prices) {
  const fieldsOf = v => { const sh = v.sheet || {}; return [...new Set([].concat(sh.columns || [], (cols || {})[sh.tab] || [], sh.show || [], sh.id || [], sh.owner || [],
    Array.isArray(v.fields) ? v.fields.map(f => f.f) : Object.keys(v.fields || {}), ((v.see || {}).hide || {}).admin || []))]; };
  const open = {}; Object.keys(K).forEach(k => { const v = K[k] || {}, t = (v.sheet || {}).tab; if (t && [].concat(v.audience || []).indexOf('anyone') !== -1)
    ((v.sheet || {}).show || []).forEach(f => { (open[t] = open[t] || new Set()).add(f); }); });
  const out = {};
  Object.keys(K).forEach(k => { const v = K[k] || {}, sh = v.sheet || {}, money = prices || [], own = {}, money0 = moneyEndsOf({ [k]: v })[k];
    fieldsOf(v).forEach(f => {
      const link = String(f).replace(/_ids?$/, '');
      const e = [].concat(sh.id || [], sh.owner || []).indexOf(f) !== -1 || /_id$/.test(f) && !K[link] || (open[sh.tab] && open[sh.tab].has(f)) ? ''
        : money.indexOf(f) !== -1 ? money0
        /* A WAY TO REACH A PERSON (an email, a phone, an address) is theirs: what looking after them needs, not the teaching. because: should.private */
        : CONTACT.test(f) ? 'own' : K[link] && end[link] ? end[link] : end[k];
      if (e !== end[k]) own[f] = e; });
    if (Object.keys(own).length) out[k] = own; });
  return out;
}
/* AN END SAID IN THE ROOT'S OWN WORDS (should): the words of data/settings/axioms.json should.says that name it (knowing: "know", again:
   "do again and again", teaching: "teach", own: "make", from "what they make": a person's own records are what they make), so it is said once; an end the root does not name has none, and shell.js says its kinds instead. because: word:word */
const endSay = () => (JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/settings/settings.json'), 'utf8')).endSay || {}).value || {};
function endsOf(K) {
  const F = k => { const v = K[k] || {}, sh = v.sheet || {};
    return new Set([].concat(sh.columns || sh.cols || [], sh.owner || [], ((v.list || {}).fields || []).map(f => f.f), Object.keys(v.fields || {}), (v.card || {}).tags || [], (v.facets || []).map(f => f.field))); }; /* a kind's fields: every one it declares (its sheet, list, fields, card tags and facets), never a separate Finder list */
  const has = (k, ws) => ws.some(w => F(k).has(w)), aud = k => [].concat((K[k] || {}).audience || []);
  const end = {}, why = {}, ruleAt = {}, rank = endRank_(endSay(), ruleAt);
  const set = (k, e, r, i) => { if (!end[k]) { end[k] = e; why[k] = r; } if (ruleAt[e] == null || i < ruleAt[e]) ruleAt[e] = i; };
  Object.keys(K).forEach(k => {
    if (has(k, ['tutor']) && has(k, ['client', 'learners'])) set(k, 'teaching', 'links a teacher and a learner', 0);
    else if (aud(k).indexOf('anyone') === -1 && has(k, ['repeat', 'due', 'rrule', 'minutes', 'meal'])) set(k, 'again', 'someone\'s own time items', 1);
    else if (has(k, ['subject', 'topic', 'level', 'keystage', 'paperId', 'specTopic'])) set(k, 'knowing', 'links a subject, topic or level', 2);
  });
  const byEnd = () => Object.keys(K).filter(k => end[k]).sort((a, b) => rank(end[a]) - rank(end[b]) || (a < b ? -1 : 1));
  for (let pass = 0; pass < 3; pass++) {
    byEnd().forEach(k => [...F(k)].forEach(t => { if (K[t] && t !== k) set(t, end[k], 'named by ' + k, 3); }));
    Object.keys(K).filter(k => !end[k]).forEach(k => { const t = [].concat(Object.keys(K[k].forms || {})).find(f => K[f] && end[f]); if (t) set(k, end[t], 'its form makes a ' + t, 4); });
  }
  /* A KIND OF THE SAME SORT AND AUDIENCE (a kind of fixed `items` takes the end of a kind of the same `is` and `audience`: an icon and a video, both a thing open to anyone) shares that kind's end. */
  const sort = k => JSON.stringify([(K[k] || {}).is || '', aud(k).slice().sort()]);
  Object.keys(K).forEach(k => { const t = !end[k] && (K[k] || {}).items && Object.keys(K).find(o => o !== k && end[o] && sort(o) === sort(k)); if (t) set(k, end[t], 'is a ' + K[k].is + ' as ' + t + ' is', 5); });
  Object.keys(K).forEach(k => {
    if (has(k, ['person_id', 'personId', 'authorId'])) set(k, 'own', 'holds a person\'s id', 6);
    else if (/^(js\/|tiers\.json)/.test(String(K[k].source || '')) && !(K[k].sheet || {}).tab) set(k, 'site', 'the site\'s own code', 7);
    else if (aud(k).every(a => a === 'owner')) set(k, 'business', 'for the admins alone', 8); /* none named, or the owner alone (kinds.json `feature`) */
  });
  const none = Object.keys(K).filter(k => !end[k]).sort();
  const ends = [...new Set(Object.values(end))].sort((a, b) => rank(a) - rank(b));
  return { end, why, none, ends };
}
/* THE PERSON FACTS THAT SERVE THE TEACHING (owner, 3 Dec; should: those who teach a person see only what serves the teaching): every fact
   about the learner's learning (what, at what stage, towards which exam or grade, with which texts, at which school, with what needs). The
   owner says once, in person.facts `notLearning`, which of his facts are about the person's other doings (a business, ventures, notes);
   all the rest serve the teaching. Word overlap with kind fields hid age, course, school, set texts and target grade (3 Dec). because: should.private+persons */
function factsTeaching(K) {
  const F = (K.person || {}).facts || {}, out = new Set(F.notLearning || []);
  return (F.keys || []).filter(k => !out.has(k));
}
/* WHAT A VIEWER IS SENT ON ROWS THEY ARE NO PARTY TO, DERIVED (consequence pass, 2 Dec; owner, 9 Dec: no roles, every account the same;
   because: should.private+persons). Two viewers besides the owner (sent all, no list): a `member` (anyone signed in) and a `guest`. A
   viewer's ends are those of the kinds open to them (a kind's `audience`: `anyone` for both; any other word, a member's); `own` is the
   person's alone (a party sees it, partyTo_); `exchange` (money) is only the parties' and the owner's; `offer` (a public price) is a
   member's. No list is typed. */
/* A DETAIL THAT OPENS ITS ROW (a facet with an `audience` and an `end`: a person's teaches, a place's bestRate) opens to that audience with its own end, as a kind would. */
const fieldRulesOf = K => [].concat(...Object.keys(K).map(k => ((K[k] || {}).facets || []).filter(f => f && f.end && f.audience)));
function servesOf(K, end, rules = fieldRulesOf(K)) {
  const ENDS = endsOf(K).ends;
  const endsFor = signed => { const s = new Set(); Object.keys(K).forEach(k => { const a = [].concat(K[k].audience || []);
    if (end[k] && a.some(w => w === 'anyone' || signed)) s.add(end[k]); });
    rules.forEach(D => { if ([].concat(D.audience || []).some(w => w === 'anyone' || signed)) s.add(D.end); }); s.delete('own'); if (signed) s.add('offer'); return s; };
  const out = {};
  [['member', true], ['guest', false]].forEach(([r, signed]) => { const s = endsFor(signed); out[r] = ENDS.concat('offer', 'exchange').filter(e => s.has(e)); });
  return out;
}
/* THE KINDS THE FACT `site` NAMES IN ITS PART holds: in its first sentence, after its colon, each `;`-part's first word after a/an/the. because: site.holds */
const holdsKinds = () => (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).holds || {}).value || [];
function run() {
  /* AN ACTIVITY THAT DEFINES ITS ITEMS (kinds.json activities.<a> with `is`: icon, video) is checked and drawn as a kind is, by its activity's name; its rows are tasks carrying it (js/shell.js recOf_). */
  const j = Object.assign({}, SD.json('data/settings/kinds.json')); 
  const bad = [];
  if ('doors' in j) bad.push('kinds.json `doors`: a hand list of doors (root plan, 1 Dec: derived from each kind\'s audience)');
  const placed = (k, f) => { if (f && f.under !== undefined) bad.push(k + ': find.under ' + JSON.stringify(f.under) + ' places it by hand'); };
  /* NO TYPED GROUP (owner, 1 Dec): a kind's group is never a hand-typed label (top level or `find`); who sees it and where it stands come from its own rules. because: word:derive (least work: code does it, not a person) */
  Object.keys(j.kinds || {}).forEach(k => { const K = j.kinds[k] || {}; if ('group' in K || 'group' in (K.find || {})) bad.push(k + ': a typed `group` (owner, 1 Dec: derived from the kind, never typed)'); });
  Object.keys(j.kinds || {}).forEach(k => { const f = (j.kinds[k] || {}).find; placed(k, f); Object.keys((f && f.entries) || {}).forEach(e => placed(k + '.' + e, f.entries[e])); });
  /* ONE SETTINGS CARD (owner, 22 Nov): no settings card says a shape of its own; the card type and its row kinds are setting.cardType and setting.rows (tools/one-settings-card.js). */
  /* A KIND'S `card` IS ITS CARD SPEC (an object): any `card` makes ITEM_MAPS (cards-parts.js) draw the kind from a map, so a string there drew every
     Settings card as its name alone (23 Nov). The settings card type is setting.cardType. */
  Object.keys(j.kinds).forEach(k => { const c = j.kinds[k].card; if (c != null && (typeof c !== 'object' || Array.isArray(c))) bad.push(k + ': card is ' + JSON.stringify(c) + ', not a card spec (the settings card type is setting.cardType)'); });
  /* ONE CARD (owner, 25 Nov): every kind with a shape wears the one card, `Card`; its `bodyAs` names only which body its content draws. */
  const BODIES = ['person', 'item', 'reference', 'record', 'thread', 'question'];
  Object.keys(j.kinds).forEach(k => { const K = j.kinds[k]; if (typeof K.shape === 'string' && K.shape !== 'Card') bad.push(k + ': shape ' + K.shape + ' is not the one card (Card)');
    if (K.shape && BODIES.indexOf(K.bodyAs) < 0) bad.push(k + ': bodyAs ' + K.bodyAs + ' is not one of ' + BODIES.join(', ')); });
  /* EACH KIND IS ONE THE FACTS NAME (fact `holds`, owner 3 Dec): the site holds only the kinds of thing that fact lists, each for its goal; a
     kind says which in its `is`, and a kind whose `is` the fact does not list fails. because: site.holds */
  const HOLDS = holdsKinds();
  Object.keys(j.kinds).forEach(k => { const w = (j.kinds[k] || {}).is; if (HOLDS.indexOf(w) < 0) bad.push(k + ': is ' + JSON.stringify(w) + ', no kind the fact `holds` names (' + HOLDS.join(', ') + ')'); });
  /* ONE RECORD SHAPE (fact `holds`: each thing has the same parts, its words, the goal it is for, those it is for, and a time if it has one): every
     kind says its goal (`is`) and those it is for (`audience`), and no kind keeps two columns for one shared part (two names, or two times): the
     shared one says it. because: site.holds (the site holds things of these kinds only) */
  const PART = { words: j.parts.words, time: j.parts.time };
  Object.keys(j.kinds).forEach(k => { const K = j.kinds[k] || {}, cols = [].concat((K.sheet || {}).columns || []);
    if (!('audience' in K)) bad.push(k + ': says no one it is for (`audience`), a part every thing has (holds)');
    Object.keys(PART).forEach(p => { const h = cols.filter(c => PART[p].indexOf(c) >= 0); if (h.length > 1) bad.push(k + ': ' + h.join(' and ') + ' both keep its ' + p + ', one shared part (holds)'); }); });
  const E = endsOf(j.kinds || {}); E.none.forEach(k => bad.push(k + ': no end derived from its fields or links (persons: a person does things for an end)'));
  if (bad.length) throw new Error('kinds: FAILED\n  ' + bad.join('\n  '));
  /* EVERY PRICE FIELD (owner, 9 Dec): the price detail's fields (kinds.json `details.price.fields`), hidden from nobody. */
  const want = '/* @family. — js/kinds.js: WRITTEN BY tools/kinds.js FROM data/settings/kinds.json; edit that. */\n'
    + 'const ITEM_KINDS = ' + JSON.stringify({ kinds: SD.kindsBare(), library: SD.library().activities || {}, facets: SD.facets(), ends: E.ends, endOf: E.end, endSay: endSay(), routes: routesOf_(j), every: ((j.actions || {}).value) || [], parts: { words: j.parts.words, time: j.parts.time }, derive: deriveOf_(j), fieldEnd: fieldEndsOf(j.kinds || {}, E.end, (j.ledger || {}).columns, pricesOf(j)), moneyEnd: moneyEndsOf(j.kinds || {}), prices: pricesOf(j), settings: ((j.details || {}).setting) || [] /* never added by hand (owner, 13 Dec card spec) */, activity: SD.activities(), schema: schemaOf_() }) + ';\n'
    /* THE ONE TAG SET (owner, 23 Nov): kinds.json `tagSet`, as the backend's CARD_TAGS (tools/cards-gen.js). */
    /* EACH TILE'S FACE (owner, 30 Nov): an kinds.json `posts` row's `word` (a words.json key) and `icon`, which tile_ wears for that act unless a place says otherwise. */
    + 'const ACTION_FACES = ' + JSON.stringify(Object.fromEntries(SD.posts().actions
      .filter(a => a.word != null || a.icon != null).map(a => [a.name, Object.assign({}, a.word != null ? { word: a.word } : {}, a.icon != null ? { icon: a.icon } : {})]))) + ';\n'
    + 'const CARD_TAGS = ' + JSON.stringify((t => ({ max: t.max, kinds: t.kinds }))(j.tagSet)) + ';\n'
    /* EACH KIND'S CARD FIELDS (owner, 8 Nov): kinds.json `cardFields`, read by setCardFields_ (settings-read.js). */
    + 'const CARD_FIELDS = ' + JSON.stringify(cardFields(j)) + ';\n';
  const file = path.join(ROOT, 'js/kinds.js');
  let have = '';
  try { have = fs.readFileSync(file, 'utf8'); } catch (e) { /* not written yet */ }
  if (have !== want) fs.writeFileSync(file, want);
  return have !== want;
}
module.exports = { run, schemaOf_, holdsKinds, fieldRulesOf, endsOf, fieldEndsOf, moneyEndsOf, pricesOf, servesOf, factsTeaching };
main(module, () => console.log('kinds: ' + (run() ? 'wrote' : 'unchanged') + ' js/kinds.js'));
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/kinds.json", "data/settings/kinds*/**", "data/settings/schema.json", "js/shared-names.js"], "writes": ["js/kinds.js"]};
