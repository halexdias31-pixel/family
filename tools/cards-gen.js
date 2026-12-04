#!/usr/bin/env node
/* @step fast — js/ (words, aliases) -> js/core.js and backend/constants.gs SHARED, backend/cards-gen.gs because: word:derive (least work: code does it, not a person) */
/* @family. — tools/cards-gen.js ONE CARD RULE, TWO PLACES (owner, 16 Nov): the Sunday email drifted from the site's cards. */
/* run() writes the tables both sides read (kinds, forms, words, hues, inks) into backend/cards-gen.gs; the code itself is shared, not copied. */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'backend/cards-gen.gs');
/* THE CODE IS NOT COPIED (owner queue 29 Nov, unification 2: one codebase front and back): the pure functions both sides run live once, in
   js/shared.js and the whole pure site files backend/files.json names (`../js/...`), which the Apps Script workflow pushes as they stand.
   What is left here is DATA: the words table the site keeps in js/core.js, and the json-made tables below. */
const TAKE = [
  ['js/core.js', ['WORDS_FILE']],
];
/* THE EMAIL'S COLOURS, FROM style.css `:root` (20 Nov): DIGEST_INK, each email name as the token it draws; `--email-*` where the email needs its own. */
const DIGEST_INK_TOKENS = { page: 'bg', pane: 'email-pane', paneLine: 'email-pane-line', card: 'raised', line: 'line', ink: 'ink', dim: 'dim',
  faint: 'faint', chip: 'email-chip', gold: 'email-gold', right: 'good', wrong: 'bad', box: 'email-box' };
function cssTokens() {
  const css = require('./lib/css-src.js').cssSrc();
  const root = (/:root\s*\{([\s\S]*?)\n\}/.exec(css) || [])[1] || '';
  const t = {}, re = /--([\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g; let m;
  while ((m = re.exec(root))) if (!(m[1] in t)) t[m[1]] = m[2].toLowerCase();
  /* A GREY STEPPED FROM WHITE AND BLACK (owner, 29 Nov): `color-mix(in srgb, var(--white) N%, var(--black))`, written out as hex for mail clients. */
  const hex = v => parseInt(v, 16), mix = /--([\w-]+):\s*color-mix\(in srgb, var\(--([\w-]+)\) (\d+(?:\.\d+)?)%, var\(--([\w-]+)\)\)\s*;/g;
  while ((m = mix.exec(root))) {
    const a = t[m[2]], b = t[m[4]], w = +m[3] / 100;
    if (m[1] in t || !a || !b || a.length !== 7 || b.length !== 7) continue;
    t[m[1]] = '#' + [1, 3, 5].map(i => Math.round(hex(a.slice(i, i + 2)) * w + hex(b.slice(i, i + 2)) * (1 - w)).toString(16).padStart(2, '0')).join('');
  }
  return t;
}
/* THE EMAIL'S SIZES, FROM THE SAME :root (the one scale): each email size as the token it draws, in px since a mail client reads no var();
   a rem is the browser's 16px (CSS Values: the initial font-size is medium, 16px). because: world:standards */
const DIGEST_SIZE_TOKENS = { title: 'fs-title', body: 'fs-body', small: 'fs-small', gap: 'near', pad: 'apart', hair: 'hair', frame: 'email-width' };
function sizeOf() {
  const css = require('./lib/css-src.js').cssSrc(), root = (css.match(/(^|\n):root\s*\{[\s\S]*?\n\}/g) || []).join('\n');
  const raw = {}, re = /--([\w-]+):\s*([^;]+);/g; let m;
  while ((m = re.exec(root))) if (!(m[1] in raw)) raw[m[1]] = m[2].trim();
  const px = v => { v = String(v).trim();
    let f = /^var\(--([\w-]+)\)$/.exec(v); if (f) return px(raw[f[1]]);
    f = /^calc\((.+?)\s*([*/])\s*(\d*\.?\d+)\)$/.exec(v); if (f) return f[2] === '*' ? px(f[1]) * +f[3] : px(f[1]) / +f[3];
    f = /^max\((.*)\)$/.exec(v); if (f) return Math.max(...f[1].split(',').map(px));
    f = /^(-?\d*\.?\d+)(rem|px)$/.exec(v); if (f) return +f[1] * (f[2] === 'rem' ? 16 : 1);
    throw new Error('tools/cards-gen.js: cannot read `' + v + '` as a size'); };
  const out = {};
  for (const [k, tok] of Object.entries(DIGEST_SIZE_TOKENS)) {
    if (!raw[tok]) throw new Error('tools/cards-gen.js: style.css :root has no `--' + tok + '` for the email\'s ' + k);
    out[k] = Math.round(px(raw[tok])) + 'px';
  }
  return out;
}
function inkOf() {
  const t = cssTokens(), ink = {};
  for (const [k, tok] of Object.entries(DIGEST_INK_TOKENS)) {
    if (!t[tok]) throw new Error('tools/cards-gen.js: style.css :root has no `--' + tok + ': #…` for the email\'s ' + k);
    ink[k] = t[tok];
  }
  ink.size = sizeOf();
  return ink;
}
function inkParts() {
  return '/* from style.css :root (tools/cards-gen.js DIGEST_INK_TOKENS) */\nconst DIGEST_INK = ' + JSON.stringify(inkOf()).replace(/":"/g, '": "').replace(/","/g, '", "') + ';';
}
/* THE EMAIL'S TAGS, FROM THE SITE'S ONE RULE (owner rule 1.1, 16 Nov): no hand table of facets or colours in the backend. */
/* DIGEST_TAG_FIELDS: kinds.json's facets (site.facets and each kind's, SD.facets()) in its order (the site's one facet list, rule 1.80). */
/* DIGEST_TAG_INK: each hue `hN` as style.css's `--hue-N`, the colour `[data-tag="hN"]` draws. */
const cardTags = () => { const j = require('./lib/kinds-src.js').kindsJson().tagSet; return { kinds: j.kinds }; };
function tagParts() {
  const rows = SD.facets();
  const fields = rows.filter(r => r && r.field && r.active !== false && isFinite(Number(r.sort_order)) && String(r.sort_order) !== '')
    .map((r, i) => ({ f: r.field, at: Number(r.sort_order), i })).sort((x, y) => x.at - y.at || x.i - y.i).map(o => o.f);
  const css = require('./lib/css-src.js').cssSrc(), ink = {};
  let m;
  const re = /--hue-(\d+):\s*(#[0-9a-fA-F]{3,8})/g;
  while ((m = re.exec(css))) if (!(('h' + m[1]) in ink)) ink['h' + m[1]] = m[2];
  if (!Object.keys(ink).length) throw new Error('tools/cards-gen.js: style.css has no `--hue-N: #…` tokens');
  return '/* from data/settings/kinds.json facets and style.css --hue-N */\n'
    + 'const DIGEST_TAG_FIELDS = ' + JSON.stringify(fields).replace(/","/g, '", "') + ';\n'
    + 'const DIGEST_TAG_INK = ' + JSON.stringify(ink).replace(/":"/g, '": "').replace(/","/g, '", "') + ';\n'
    /* THE ONE TAG SET (owner, 23 Nov): kinds.json `tagSet`, the site's js/kinds.js CARD_TAGS, read by the one picker tagsKept_. */
    + 'const CARD_TAGS = ' + JSON.stringify(cardTags()) + ';';
}
/* THE PERSON FACT KEYS (kinds.json person.facts.keys, rule 1.80): the backend drops any fact whose `what` is not one. */
function factParts() {
  const keys = SD.kinds().person.facts.keys;
  const KJ = SD.json('data/settings/kinds.json').kinds, KD = require('./kinds.js'), teach = KD.factsTeaching(KJ);
  return '/* from data/settings/kinds.json person.facts.keys */\nconst PERSON_FACT_KEYS = ' + JSON.stringify(keys).replace(/","/g, '", "') + ';\n'
    + '/* those that serve the teaching (tools/kinds.js factsTeaching): all a teacher is sent */\nconst PERSON_FACT_TEACHING = ' + JSON.stringify(teach).replace(/","/g, '", "') + ';';
}
/* EVERY KIND'S STORE AND WHO SEES IT (kinds.json `kinds`, `stored`, `ledger`; owner, 16 Nov): the one general action `item` reads this. */
function kindParts() {
  const j = SD.json('data/settings/kinds.json'), kinds = {};
  const take = (k, v) => { if (v.sheet && v.sheet.tab) kinds[k] = Object.assign({ sheet: v.sheet, see: v.see || {}, edit: v.edit || null }, v.clash ? { clash: v.clash } : {},
    /* THE ONE GENERIC SAVE (items.gs itemSave_): a kind's declared fields and how an item is found, made and taken off. */
    ...['fields', 'match', 'toggle', 'idPrefix', 'append', 'world'].filter(w => v[w] !== undefined).map(w => ({ [w]: v[w] }))); };
  Object.entries(j.kinds).forEach(([k, v]) => take(k, v));
  Object.entries(j.stored || {}).forEach(([k, v]) => take(k, v));
  /* EACH KIND'S END AND ITS FIELDS' ENDS (tools/kinds.js endsOf, fieldEndsOf): items.gs sends a viewer only the fields their part serves. */
  const KD = require('./kinds.js'), E = KD.endsOf(j.kinds), FE = KD.fieldEndsOf(j.kinds, E.end, (j.ledger || {}).columns);
  Object.keys(kinds).forEach(k => { if (E.end[k]) kinds[k].end = E.end[k]; if (FE[k]) kinds[k].fieldEnd = FE[k]; });
  /* EACH KIND'S ONE THING SHAPE (tools/lib/thing.js): its words, goal, set and time, for items.gs to store a new row in it. because: site.holds */
  Object.keys(kinds).forEach(k => { if (j.kinds[k]) kinds[k].thing = require('./lib/thing.js').thingOf(j.kinds[k], E.end[k]); });
  const L = j.ledger;
  return '/* from data/settings/kinds.json kinds/stored/ledger: each kind\'s sheet, see and edit */\nconst ITEM_STORE_KINDS = '
    + JSON.stringify({ moved: L.moved || [], never: L.never, items: L.items, events: L.events, kinds }) + ';\n'
    /* THE KINDS KEPT IN CELLS (kinds.json `cells`): a column of a person's row, or config rows; saved by items.gs itemCellSave_. */
    + 'const ITEM_CELL_KINDS = ' + JSON.stringify(Object.fromEntries(Object.entries(j.cells || {}).filter(([k]) => k !== 'say'))) + ';\n'
    /* THE BUSINESS PROFILE'S CONFIG KEYS, the one list: cells.business.fields. */
    + 'const POLICY_KEYS = ' + JSON.stringify(((j.cells || {}).business || { fields: [] }).fields.map(F => F.f)) + ';\n'
    /* EVERY TAB'S COLUMNS (owner queue 29 Nov, 8: sheet columns from the schema): kinds.json `ledger.columns`, made and widened by setup.gs ensureSchema_. */
    + 'const SCHEMA = ' + JSON.stringify(L.columns || {}) + ';\n'
    /* ONE FACT, ONE CELL (owner, 30 Nov): kinds.json `ledger.refs` (fields holding an id) and `ledger.typed` (free text), read by core.gs writeGuard_. */
    + 'const LEDGER_REFS = ' + JSON.stringify(L.refs || {}) + ';\n'
    + 'const LEDGER_TYPED = ' + JSON.stringify(L.typed || {}) + ';';
}
/* THE OWNER'S LISTS AS ONE LIST KIND (UNIFY NEXT 6): each kind's `list` (its name, storage, fields and rules), read by post-account.gs listTidy_, the one tidy. */
function listParts() {
  const out = {};
  Object.entries(SD.kinds()).forEach(([k, v]) => { if (v.list) { const { say, ...L } = v.list; out[k] = L; } });
  return '/* from data/settings/kinds.json kinds.<kind>.list */\nconst LIST_KINDS = ' + JSON.stringify(out) + ';';
}
/* EACH FORM'S GAPS (kinds.json `forms.<id>.gaps`, job G): what the backend refuses a form without, as the phone does. */
function formGapParts() {
  const kinds = SD.kinds(), out = {};
  Object.values(kinds).forEach(k => Object.entries(k.forms || {}).forEach(([id, f]) => { if (f.gaps) out[id] = f.gaps; }));
  return '/* from data/settings/kinds.json forms.<id>.gaps */\nconst FORM_GAPS = ' + JSON.stringify(out) + ';';
}
/* THE FORM SPECS (data/settings/kinds.json formSpecs kinds, rules, cards) as FORM_SPECS in js/form.js: no hand copy to drift. */
const FORMS_RE = /\/\* FORMS:BEGIN[\s\S]*?\/\* FORMS:END \*\//;
function formsBlock() {
  const j = require('./lib/kinds-src.js').kindsJson().formSpecs;
  return '/* FORMS:BEGIN — data/settings/kinds.json formSpecs, written by `node tools/build.js` (tools/cards-gen.js); edit the json, never this. */\n'
    + 'const FORM_SPECS = ' + JSON.stringify({ kinds: j.kinds, rules: j.rules, cards: j.cards }) + ';\n/* FORMS:END */';
}
function formsInto(file) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!FORMS_RE.test(src)) throw new Error(file + ' has no FORMS block');
  fs.writeFileSync(path.join(ROOT, file), src.replace(FORMS_RE, () => formsBlock()));
}
/* THE ONE LIBRARY IMPORTER'S FILES (kinds.json `sheet.lib`, rule 1.80): `libImport_` takes a file or a kind by these. */
function libParts() {
  return '/* from data/settings/kinds.json sheet.lib (tools/lib/lib-files.js) */\nconst LIB_FILES = ' + JSON.stringify(require('./lib/lib-files.js').libFiles()) + ';';
}
/* EACH KIND'S LETTER (kinds.json `card.letter`, rule 1.80): how each part is said, the labels and inline styles renderCard writes an email's card by. */
function letterParts() {
  const kinds = SD.kinds(), out = {};
  /* AND THE ONE QUESTION CARD'S PARTS IN ORDER (`card.question.parts`, owner 22 Nov): the email draws the site's parts, in the site's order. */
  /* AND A RECORD'S (a booking's) `tags` and `record` (owner 23 Nov: EVERY EMAIL CARD IS THE SITE CARD): `cardSiteParts_` reads the parts and their order off them. */
  Object.keys(kinds).forEach(k => { const c = kinds[k].card; if (c && c.letter) out[k] = { card: Object.assign({ letter: c.letter }, c.question && c.question.parts ? { question: { parts: c.question.parts } } : {},
    c.record ? { record: c.record, tags: c.tags || [] } : {}) }; });
  return '/* from data/settings/kinds.json card.letter, card.question.parts, card.record and card.tags */\nconst ITEM_KINDS = ' + JSON.stringify({ kinds: out }) + ';';
}
/* EVERY FIELD'S PROPERTIES (kinds.json \`fields\`: bounds, longest text): the server's \`askProps_\`, the same object form.js reads. */
/* EACH KIND'S PROFILE PAGES AND FIELD GROUPS (kinds/<kind>.json `pages`, `groups`): the backend's PROFILE_GROUPS, PRICING_FIELDS, ... come from here. */
function pageParts() {
  const k = SD.kinds(), out = {}, noSay = o => Object.fromEntries(Object.entries(o || {}).filter(([n]) => n !== 'say' && n !== 'because'));
  /* and the stored and cell kinds' (kinds-stored/, kinds-cells/), the same way: a list a kind keeps is said in its own file. */
  const j = require('./lib/kinds-src.js').kindsJson(), all = Object.assign({}, j.stored || {}, j.cells || {}, k);
  Object.keys(all).forEach(n => { if (all[n] && (all[n].pages || all[n].groups)) out[n] = { pages: noSay(all[n].pages), groups: noSay(all[n].groups) }; });
  return '/* from data/settings/kinds/<kind>.json (and kinds-stored/, kinds-cells/) pages, groups */\nconst KIND_PAGES = ' + JSON.stringify(out) + ';';
}
function seatFieldParts() {
  const k = SD.kinds();
  const out = Object.assign({}, ...Object.keys(k).map(n => k[n].fields || {}));
  return '/* from data/settings/kinds.json fields */\nconst FIELD_PROPS = ' + JSON.stringify(out) + ';\nconst askProps_ = f => FIELD_PROPS[f] || {};';
}
function grab(src, name, file) {
  const lines = src.split('\n');
  const at = lines.findIndex(l => l.startsWith('function ' + name + '(') || l.startsWith('const ' + name + ' ') || l.startsWith('let ' + name + ' '));
  if (at < 0) throw new Error('tools/cards-gen.js: ' + file + ' has no top-level ' + name);
  const out = [];
  if (lines[at].startsWith('function ')) {
    for (let i = at; i < lines.length; i++) { out.push(lines[i]); if (/^}/.test(lines[i]) || (i === at && /\}\s*$/.test(lines[i]))) break; } /* a one-line function ends on its line */
  } else {
    /* A `const` ENDS at an unindented `;` line, or at an indented one that the next statement follows (a three-line arrow). */
    for (let i = at; i < lines.length; i++) { out.push(lines[i]); if (/;\s*$/.test(lines[i]) && (!/^\s/.test(lines[i]) || /^(const |let |function |\/\*|$)/.test(lines[i + 1] || ''))) break; }
  }
  return out.join('\n');
}
/* THE LISTS A FORM OFFERS, FROM THEIR SOURCES (owner, 30 Nov: no hand-typed option rows): subjects from the specifications the boards publish
   (data/specs.json, derived by tools/gen.js, shape regulator-chain), exam boards from those same specifications, boroughs from the official list
   (data/settings/london-boroughs.json). Days and hours are computed in the backend (AVAIL_DAYS, AVAIL_HOURS). */
function optionParts() {
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/specs.json'), 'utf8'));
  const uniq = f => [...new Set(specs.map(x => String(x[f] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const o = { subjects: uniq('subject'), boards: uniq('board'),
    boroughs: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/london-boroughs.json'), 'utf8')).boroughs,
    /* the phone codes offered, from data/settings/dialling-codes.json (Wikidata P474, filled by tools/dialling-codes.js) */
    phoneCodes: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/dialling-codes.json'), 'utf8')).countries.map(c => c.code) };
  return '/* from data/specs.json, data/settings/london-boroughs.json and dialling-codes.json: the lists forms offer */\nconst OPTION_SOURCES = ' + JSON.stringify(o) + ';\n';
}
function build() {
  const parts = TAKE.map(([file, names]) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    return '/* from ' + file + ' */\n' + names.map(n => grab(src, n, file)).join('\n');
  }).concat([inkParts(), tagParts(), factParts(), kindParts(), letterParts(), formGapParts(), listParts(), libParts(), pageParts(), seatFieldParts(), optionParts()]);
  return '/* @family. — cards-gen.gs GENERATED by `node tools/build.js` from data/settings/*.json and style.css (and the words and hues tables the site keeps); edit those, never this. */\n'
    + '/* Data only: the code both sides run is js/shared.js and the site files backend/files.json names, never copied (tools/cards-gen.js). */\n'
    + parts.join('\n') + '\n';
}
/* THE ONE SETTINGS FILE (data/settings/settings.json), as SHARED_SETTINGS at the top of the first file each side loads. */
const { SHARED_RE } = require('./lib/gen.js');
function sharedInto(file) {
  const j = SD.settings();
  /* AND OUR PICTURES' NAMES (owner, 20 Nov): data/settings/default-pictures.json, the one list, as `pictures` (PFP_PICTURES, PFP_ART's keys). */
  /* AND THE SCHOOL YEARS (owner, 30 Nov): data/settings/isced.json `school`, the one base fact the Level ladder is derived from. */
  j.school = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/isced.json'), 'utf8')).school;
  /* AND WHAT EACH ROLE IS SENT (tools/kinds.js servesOf, derived from `should` and the kinds' ends): roles.serves, never typed. */
  { const KJ = SD.json('data/settings/kinds.json').kinds, KD = require('./kinds.js'); j.roles.serves = KD.servesOf(KJ, KD.endsOf(KJ).end, j.roles); }
  /* AND THE MAINSTREAM TERM DATES (owner, 2 Dec): data/settings/term-dates.json, read from the councils' pages by tools/gen.js (its card, world:gov-uk). */
  { const f = path.join(ROOT, 'data/settings/term-dates.json'); if (fs.existsSync(f)) j.termDates = JSON.parse(fs.readFileSync(f, 'utf8')); }
  /* AND THE KEEPER'S DAY PARTS (owner, 3 Dec; because: keeper): derived from settings.json keeperDay { first, parts } by tools/keeper-day.js, never typed. */
  j.keeperDay = require('./keeper-day.js').derive(j.keeperDay);
  /* AND THE AGE OF MAJORITY (owner, 2 Dec; because: persons+world:legislation): each laws.json entry with an `age` of majority, by country, never typed twice. */
  { const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/laws.json'), 'utf8')).laws, m = L.majority;
    if (!m || !Number.isInteger(m.age)) throw new Error('laws.json: no majority age'); j.majority = { age: { [m.country]: m.age }, source: m.law }; }
  /* AND HOW LONG A CHANGE TAKES TO BE NOTICED (owner, 3 Dec; because: persons+world:attention): read from the source's own words, "noticed within N s", never typed twice. */
  { const says = require('./lib/one-settings.js').sources()['world:attention'].says, m = /noticed within (\d+(?:\.\d+)?) s\b/.exec(says);
    if (!m) throw new Error('settings.json sources world:attention: no "noticed within N s" in its says'); j.noticeMs = Math.round(+m[1] * 1000); }
  j.pictures = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/default-pictures.json'), 'utf8')).map(r => String(r.picture || '').trim()).filter(Boolean);
  const block = '/* SHARED:BEGIN — data/settings/settings.json (and default-pictures.json as `pictures`), written by `node tools/build.js`; edit the json, never this. */\n'
    + 'const SHARED_SETTINGS = ' + JSON.stringify(j, function (k, v) { return k === '_about' || (this === j && (k === 'choices' || k === 'sources')) ? undefined : v; }) + ';\n'
    /* AND THE ROLE HELPERS BOTH SIDES SHARE (one role check, owner 21 Nov): data/settings/roles.js as it stands. */
    + fs.readFileSync(path.join(ROOT, 'data/settings/roles.js'), 'utf8').replace(/\n*$/, '\n') + '/* SHARED:END */';
  let src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  src = SHARED_RE.test(src) ? src.replace(SHARED_RE, () => block) : src.replace(/^[^\n]*\n/, m => m + block + '\n');
  fs.writeFileSync(path.join(ROOT, file), src);
}
/* THE ONE LIST OF QUESTION TYPES (owner, 17 Nov): data/settings/kinds.json qengine's types, phrases, row and its every-button list (buttons, cut), as QENGINE in js/qtypes.js. */
const QENGINE_RE = /\/\* QENGINE:BEGIN[\s\S]*?\/\* QENGINE:END \*\//;
function qengineInto(file) {
  const j = require('./lib/kinds-src.js').kindsJson().qengine;
  const block = '/* QENGINE:BEGIN — data/settings/kinds.json qengine, written by `node tools/build.js`; edit the json, never this. */\n'
    + 'const QENGINE = ' + JSON.stringify({ types: j.types, phrases: j.phrases, row: j.row, buttons: j.buttons, cut: j.cut }) + ';\n/* QENGINE:END */';
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (!QENGINE_RE.test(src)) throw new Error(file + ' has no QENGINE block');
  fs.writeFileSync(path.join(ROOT, file), src.replace(QENGINE_RE, () => block));
}
function run() {
  const body = build();
  sharedInto('js/core.js');
  sharedInto('backend/constants.gs');
  /* THE BACKEND'S VERSION, FROM ITS CODE (owner queue 29 Nov, 9): a hash of every file Apps Script runs (this one's body included), so a
     deploy that changes behaviour changes it and one that does not, does not; never bumped by hand. */
  const h = require('crypto').createHash('sha256').update(body);
  /* every file Apps Script runs, found as it finds them (backend/*.gs by the glob, the shared js/ files backend/files.json names), A–Z */
  const files = ['appsscript.json'].concat(require('./lib/backend-vm.js').files(path.join(ROOT, 'backend'))).filter(f => f !== 'cards-gen.gs' && f !== 'ci-key.gs');
  files.forEach(f => { const p = path.join(ROOT, 'backend', f); h.update(f + '\0' + (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '')); });
  fs.writeFileSync(OUT, body + '/* the code\'s own version (tools/cards-gen.js) */\nconst BACKEND_VERSION = "v-' + h.digest('hex').slice(0, 12) + '";\n');
  console.log('cards-gen: backend/cards-gen.gs written (' + TAKE.reduce((n, t) => n + t[1].length, 0) + ' names)');
}
module.exports = { cardTags, run, build, formsBlock, FORMS_RE, inkOf, cssTokens, DIGEST_INK_TOKENS };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/**", "data/specs.json", "css/**", "js/core.js#words", "tools/lib/lib-files.js", "backend/*.gs", "backend/files.json", "js/shared*.js", "!js/shared.js#tag_of", "js/cards-render.js", "js/core-price.js", "js/qaliases.js", "js/find-parts*.js", "js/library*.js", "js/predicates-fig.js"], "writes": ["js/core.js#shared", "backend/constants.gs#shared", "backend/cards-gen.gs"]};
