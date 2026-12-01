#!/usr/bin/env node
/* @step fast — data/settings/kinds.json (its facets and card actions) -> js/kinds.js because: derived */
/* @family. — tools/kinds.js: writes js/kinds.js, the browser's copy of data/settings/kinds.json (every kind, the front doors in order, and every facet's label and order: SD.facets()). */
/* Edit the JSON, never js/kinds.js. tools/build.js runs it. */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const { main } = require('./lib/gen.js');
const ROOT = path.resolve(__dirname, '..');
/* EACH KIND'S CARD FIELDS: its own `cardFields` (a kind) or a top `cardFields` row (a name with no kind); `own` is the four own* parts, a missing part ''. */
function cardFields(j) {
  const row = (kind, r) => Object.assign({ kind, cls: '', pic: '', title: '', tags: '', lines: '', tiles: '', notes: '', facts: false, icon: '' },
    r.own ? { pic: 'ownPic', title: 'ownHead', tags: 'ownTags', lines: 'ownLines' } : {}, Object.fromEntries(Object.entries(r).filter(([f]) => f !== 'own' && f !== 'kind')));
  return Object.keys(j.kinds).filter(k => j.kinds[k].cardFields).map(k => row(k, j.kinds[k].cardFields)).concat(j.cardFields.map(r => row(r.kind, r)));
}
function run() {
  const j = SD.json('data/settings/kinds.json');
  /* TWO DOORS, NOTHING PLACED BY HAND (owner, 28 Nov): the front doors are exactly Docket and Find, each named once; exactly one door claims nothing
     (the rest stand behind it); and no kind or entry says where it stands (`find.under` is gone: kindUnder_ generates it). */
  const doors = (j.doors || []).map(d => d && d.name), bad = [];
  doors.forEach((d, i) => { if (!d || doors.indexOf(d) !== i) bad.push('doors[' + i + '] ' + JSON.stringify(d) + ' is blank or twice'); });
  const front = (j.doors || []).filter(d => d && d.front !== false).map(d => d.name);
  if (front.join(',') !== 'Find') bad.push('the front doors are ' + front.join(', ') + ', not exactly Find (owner, 30 Nov: Find is one door; the Docket is in your account)');
  if ((j.doors || []).filter(d => d && !d.kinds && !d.groups).length !== 1) bad.push('kinds.json doors: not exactly one door that claims nothing (where every other kind stands)');
  const placed = (k, f) => { if (f && f.under !== undefined) bad.push(k + ': find.under ' + JSON.stringify(f.under) + ' places it by hand'); };
  /* NO TYPED GROUP (owner, 1 Dec): a kind's group is never a hand-typed label (top level or `find`); who sees it and where it stands come from its own rules. because: derived */
  Object.keys(j.kinds || {}).forEach(k => { const K = j.kinds[k] || {}; if ('group' in K || 'group' in (K.find || {})) bad.push(k + ': a typed `group` (owner, 1 Dec: derived from the kind, never typed)'); });
  Object.keys(j.kinds || {}).forEach(k => { const f = (j.kinds[k] || {}).find; placed(k, f); Object.keys((f && f.entries) || {}).forEach(e => placed(k + '.' + e, f.entries[e])); });
  /* THE SETTINGS REGISTRY IS ONE LIST (unify batch 9, setting-for.json folded in): each id once; a `type:` row names its group's col and label
     (a type with no col is a tag only); every `under` is a type it names, so a card is never filed under a type Find has no menu for. */
  const reg = ((j.kinds.setting || {}).cards || []), ids = {}, types = reg.filter(r => /^type:/.test(r.id || '')).map(r => r.id.slice(5));
  reg.forEach((r, i) => { if (!r.id || ids[r.id]) bad.push('setting.cards[' + i + '] ' + JSON.stringify(r.id) + ' is blank or twice'); ids[r.id] = 1;
    if (/^type:/.test(r.id) && r.col && !r.label) bad.push('setting.cards ' + r.id + ' has a col and no label');
    if (r.under != null && !Array.isArray(r.under)) bad.push('setting.cards ' + r.id + ': under is a list');
    [].concat(r.under || []).forEach(t => { if (types.indexOf(t) < 0) bad.push('setting.cards ' + r.id + ': under ' + t + ' is not a type: row'); }); });
  if (!types.length) bad.push('setting.cards has no type: rows');
  /* ONE SETTINGS CARD (owner, 22 Nov): no settings card says a shape of its own; the card type and its row kinds are setting.cardType and setting.rows (tools/one-settings-card.js). */
  /* A KIND'S `card` IS ITS CARD SPEC (an object): any `card` makes ITEM_MAPS (cards-parts.js) draw the kind from a map, so a string there drew every
     Settings card as its name alone (23 Nov). The settings card type is setting.cardType. */
  Object.keys(j.kinds).forEach(k => { const c = j.kinds[k].card; if (c != null && (typeof c !== 'object' || Array.isArray(c))) bad.push(k + ': card is ' + JSON.stringify(c) + ', not a card spec (the settings card type is setting.cardType)'); });
  reg.forEach(r => { if (r.shape) bad.push('setting ' + r.id + ': shape ' + r.shape + ' (a settings card is the one card; its rows are setting.rows)'); });
  /* ONE CARD (owner, 25 Nov): every kind with a shape wears the one card, `Card`; its `bodyAs` names only which body its content draws. */
  const BODIES = ['person', 'item', 'reference', 'record', 'thread', 'question'];
  Object.keys(j.kinds).forEach(k => { const K = j.kinds[k]; if (typeof K.shape === 'string' && K.shape !== 'Card') bad.push(k + ': shape ' + K.shape + ' is not the one card (Card)');
    if (K.shape && BODIES.indexOf(K.bodyAs) < 0) bad.push(k + ': bodyAs ' + K.bodyAs + ' is not one of ' + BODIES.join(', ')); });
  if (bad.length) throw new Error('kinds: FAILED\n  ' + bad.join('\n  '));
  const want = '/* @family. — js/kinds.js: WRITTEN BY tools/kinds.js FROM data/settings/kinds.json; edit that. */\n'
    + 'const ITEM_KINDS = ' + JSON.stringify({ kinds: SD.kindsBare(), doors: j.doors, facets: SD.facets() }) + ';\n'
    /* THE ONE TAG SET (owner, 23 Nov): kinds.json `tagSet`, as the backend's CARD_TAGS (tools/cards-gen.js). */
    /* THE CARDS' ACTIONS (UI derive, owner 29 Nov, axiom 4): each kind's kinds.json `actions` {name, icon, label, audience, tone}, drawn by kcActRow_. */
    + 'const ACTION_CARDS = ' + JSON.stringify(SD.actionCards()) + ';\n'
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
module.exports = { run };
main(module, () => console.log('kinds: ' + (run() ? 'wrote' : 'unchanged') + ' js/kinds.js; the front doors are Docket and Find, no kind placed by hand; the settings registry is whole'));
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/kinds.json", "data/settings/kinds*/**"], "writes": ["js/kinds.js"]};
