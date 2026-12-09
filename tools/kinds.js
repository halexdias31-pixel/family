#!/usr/bin/env node
/* @step fast — data/settings/kinds.json (its facets and card actions) -> js/kinds.js because: word:derive (least work: code does it, not a person) */
/* @family. — tools/kinds.js: writes js/kinds.js, the browser's copy of data/settings/kinds.json (every kind, the front doors in order, and every facet and its order: SD.facets()). */
/* Edit the JSON, never js/kinds.js. tools/build.js runs it. */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const { main } = require('./lib/gen.js');
/* WHAT ONE ROOT FIELD GIVES (kinds.json `derive`, owner 6 Dec): each rule with its world file read here, at build, into `names` ({value: {name, theme}}), so the browser names an item by its root and no name is typed on it. because: word:derive */
const deriveOf_ = j => (((j.derive || {}).value) || []).map(r => { let rows = []; try { rows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', r.from), 'utf8')); } catch (e) { rows = []; }
  return Object.assign({}, r, { names: rows.reduce((o, x) => (x && x[r.field] ? (o[x[r.field]] = { name: x.name || '', theme: x.theme || '' }, o) : o), {}) }); });
const ROOT = path.resolve(__dirname, '..');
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
   - then a kind takes the end of the kind that names it (a field of that kind: booking's `tutor`, `venue`; its rotating list, `list.rotate`),
     of the kind its form makes (`forms`), or of the door it shares (`find.label`);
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
   - exchange: a money field of a kind whose rows name their parties (the kind's `see.hide.prices`): an agreement, its parties' and the
     owner's (`pays`). Which it is comes from the row's shape, never a list of kinds;
   - a link: a field named for a kind (`tutor`, `venue`, `subject`, `level`) or its `_id` serves that kind's end;
   - else the field serves its own kind's end. Only fields whose end differs from their kind's are written. because: persons+world+should.private */
const CONTACT = /(^|_)(emails?|phones?|address(es)?|postcode)$/;
/* cols: the ledger's columns per tab (kinds.json ledger.columns), so a column no kind declares still has its end. */
/* WHO MAY TAKE EACH ACTION A KIND OFFERS: its route's roles in posts.actions, the one place the backend gates (owner, 6 Dec: no second list). */
const routesOf_ = j => { const used = new Set(); Object.values(j.kinds || {}).concat([{ actions: ((j.actions || {}).value) || [] }]).forEach(k => [].concat((k && k.actions) || []).forEach(a => a && a.route && used.add(a.route)));
  const out = {}; ((j.posts || {}).actions || []).forEach(a => { if (a && used.has(a.name)) out[a.name] = a.roles == null ? 'admin' : a.roles; }); return out; };
/* A PRICE IS A DETAIL (owner, 9 Dec): kinds.json `details.price`, the fields any item holding them keeps from a child, every kind alike. */
const pricesOf = j => ((((j || {}).details || {}).price || {}).see || {}).hide && j.details.price.see.hide.prices || [];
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
    byEnd().forEach(k => [...F(k)].concat(Object.keys((K[k].list || {}).rotate || {})).forEach(t => { if (K[t] && t !== k) set(t, end[k], 'named by ' + k, 3); }));
    Object.keys(K).filter(k => !end[k]).forEach(k => { const t = [].concat(Object.keys(K[k].forms || {})).find(f => K[f] && end[f]); if (t) set(k, end[t], 'its form makes a ' + t, 4); });
  }
  const door = {}; Object.keys(K).filter(k => end[k]).forEach(k => { const l = (K[k].find || {}).label; if (l && !door[l]) door[l] = k; });
  Object.keys(K).forEach(k => { const l = (K[k].find || {}).label; if (!end[k] && l && door[l]) set(k, end[door[l]], 'shares the door of ' + door[l], 5); });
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
/* WHAT EACH ROLE IS SENT ON ROWS IT IS NO PARTY TO, DERIVED (consequence pass, 2 Dec; because: should.private+persons). `should` names four
   viewers: the person (all their own), those who look after them, those who teach them, the owner. Each site role is the viewer its
   see role is (settings.json roles.see.words: child the person, family looks after, tutor teaches, admin the owner); a role with no see
   role (the guest) is none of them. A viewer's ends are those of the kinds open to anyone, signed in, or to it by name (a kind's
   `audience` word, after the role aliases; `self` is the person); `own` is the person's alone (all their own); `exchange` (money) is
   no viewer's on a row it is no party to: only the parties to the agreement (named in the row, partyTo_) and the owner (`persons`:
   agree in return for something; `should`); `offer` (a public price) is every adult's, a role that is not a child (`roles.guest.as`
   names the child see role; a child cannot agree). The owner is sent all (no list). No list is typed. */
function servesOf(K, end, roles) {
  const ENDS = endsOf(K).ends;
  const ali = {}; Object.keys(roles.ids).forEach(r => { ali[r] = r; (roles.ids[r].aliases || []).forEach(a => { ali[a] = r; }); });
  const seeOf = w => w === 'self' ? 'child' : roles.see.words[ali[w] || w];
  const owner = roles.see.roles[roles.see.roles.length - 1], person = roles.see.words[Object.keys(roles.see.words)[0]];
  const endsFor = (see, signed) => { const s = new Set(); Object.keys(K).forEach(k => { const a = [].concat(K[k].audience || []);
    if (end[k] && a.some(w => w === 'anyone' || signed && w === 'signedIn' || see && seeOf(w) === see)) s.add(end[k]); });
    if (see !== person) s.delete('own'); return s; };
  const out = {};
  Object.keys(roles.ids).concat('guest').forEach(r => { const R = r === 'guest' ? roles.guest : roles.ids[r], see = r === 'guest' ? '' : roles.see.words[r];
    if (see === owner || R.signIn === false) return; const s = endsFor(see, r !== 'guest'); if (r !== 'guest' && see !== roles.guest.as) s.add('offer');
    out[r] = ENDS.concat('offer', 'exchange').filter(e => s.has(e)); });
  return out;
}
/* THE KINDS THE FACT `site` NAMES IN ITS PART holds: in its first sentence, after its colon, each `;`-part's first word after a/an/the. because: site.holds */
const holdsKinds = () => (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).holds || {}).value || [];
function run() {
  const j = SD.json('data/settings/kinds.json');
  /* THE DOORS, DERIVED (root plan, 1 Dec): a kind whose records are somebody's own (its `audience` names people but never `anyone`) stands
     in your account, behind a door named by its Find label; every other kind stands in Find. Nothing in kinds.json lists a door. because: word:derive (least work: a copy is work that helps nobody) */
  const bad = [], byLabel = {};
  Object.keys(j.kinds || {}).sort().forEach(k => { const K = j.kinds[k] || {}, aud = [].concat(K.audience || []), label = (K.find || {}).label;
    if (!aud.length || aud.indexOf('anyone') !== -1 || !label) return; (byLabel[label] = byLabel[label] || []).push(k); });
  const doors = Object.keys(byLabel).map(l => ({ name: l.charAt(0).toUpperCase() + l.slice(1), front: false, account: true, kinds: byLabel[l] }));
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
  /* EVERY PRICE FIELD (owner, 9 Dec): the price detail's fields (kinds.json `details.price`) and any `see.hide.prices` left in kinds.json, cut from a copy kept for a child (js/store.js priceless_). */
  const pricesOf_ = o => { const s = new Set(), w = x => { if (x && typeof x === 'object') { const h = (x.see || {}).hide; if (h && h.prices) [].concat(h.prices).forEach(f => s.add(f)); Object.values(x).forEach(w); } }; w(o); return [...s].sort(); };
  const want = '/* @family. — js/kinds.js: WRITTEN BY tools/kinds.js FROM data/settings/kinds.json; edit that. */\n'
    + 'const ITEM_KINDS = ' + JSON.stringify({ kinds: SD.kindsBare(), doors, facets: SD.facets(), ends: E.ends, endOf: E.end, endSay: endSay(), routes: routesOf_(j), every: ((j.actions || {}).value) || [], parts: { words: j.parts.words, time: j.parts.time }, derive: deriveOf_(j), fieldEnd: fieldEndsOf(j.kinds || {}, E.end, (j.ledger || {}).columns, pricesOf(j)), moneyEnd: moneyEndsOf(j.kinds || {}), prices: pricesOf_(j) }) + ';\n'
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
module.exports = { run, holdsKinds, endsOf, fieldEndsOf, moneyEndsOf, pricesOf, servesOf, factsTeaching };
main(module, () => console.log('kinds: ' + (run() ? 'wrote' : 'unchanged') + ' js/kinds.js; the doors derived from each kind audience'));
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/kinds.json", "data/settings/kinds*/**"], "writes": ["js/kinds.js"]};
