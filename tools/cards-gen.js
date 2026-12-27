#!/usr/bin/env node
/* @step fast — data/settings (settings, words) -> js/settings.js and backend/00-gen-settings.gs (SHARED_SETTINGS, WORDS_FILE), backend/cards-gen.gs because: word:derive (least work: code does it, not a person) */
/* @family. — tools/cards-gen.js ONE CARD RULE, TWO PLACES (owner, 16 Nov): the Sunday email drifted from the site's cards. */
/* run() writes the tables both sides read (kinds, forms, words, hues, inks) into backend/cards-gen.gs; the code itself is shared, not copied. */
'use strict';
const SD = require('./lib/site-data.js');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'backend/cards-gen.gs');
/* THE CODE IS NOT COPIED (owner queue 29 Nov, unification 2): the pure functions both sides run live once (js/shared.js and the site files
   backend/files.json names). What is left here is DATA: the json-made tables below. */
/* THE EMAIL'S LOOK is its own entry (data/settings/settings.json emailLook): the site's CSS is one pill rule and holds no email colours. because: should.once */
function inkOf() { return require('./lib/one-settings.js').values().emailLook.ink; }
function inkParts() {
  return '/* from style.css :root (tools/cards-gen.js DIGEST_INK_TOKENS) */\nconst DIGEST_INK = ' + JSON.stringify(inkOf()).replace(/":"/g, '": "').replace(/","/g, '", "') + ';';
}
/* THE EMAIL'S TAGS, FROM THE SITE'S ONE RULE (owner rule 1.1, 16 Nov): no hand table of facets or colours in the backend. */
/* DIGEST_TAG_FIELDS: kinds.json's facets (site.facets and each kind's, SD.facets()) in its order (the site's one facet list, rule 1.80). */
/* DIGEST_TAG_INK: each hue `hN` as style.css's `--hue-N`, the colour `[data-tag="hN"]` draws. */
const cardTags = () => { const j = require('./lib/kinds-src.js').kindsJson().tagSet; return { kinds: j.kinds }; };
function tagParts() {
  const rows = SD.facets();
  const fields = rows.filter(r => r && r.detail && r.active !== false).map(r => r.detail); /* a set (post-family.gs reads it with indexOf), written order */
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
  const take = (k, v) => { if (v.sheet && v.sheet.tab) kinds[k] = Object.assign({ sheet: v.sheet, see: Object.assign({}, v.see || {}, require('./lib/site-data.js').schemaSee(k) || {}) /* a field the schema hides from all but the site's holder */, edit: v.edit || null }, v.clash ? { clash: v.clash } : {},
    /* THE ONE GENERIC SAVE (items.gs taskSave_): a kind's declared fields and how an item is found, made and taken off. */
    ...['details', 'match', 'toggle', 'idPrefix', 'append', 'world', 'thing'].filter(w => v[w] !== undefined).map(w => ({ [w]: v[w] }))); };
  Object.entries(j.kinds).forEach(([k, v]) => take(k, v));
  Object.entries(j.stored || {}).forEach(([k, v]) => take(k, v));
  /* EACH KIND'S END AND ITS FIELDS' ENDS (tools/kinds.js endsOf, fieldEndsOf): items.gs sends a viewer only the fields their part serves. */
  const KD = require('./kinds.js'), E = KD.endsOf(j.kinds), FE = KD.fieldEndsOf(j.kinds, E.end, (j.ledger || {}).columns, KD.pricesOf(j)), ME = KD.moneyEndsOf(j.kinds);
  Object.keys(kinds).forEach(k => { if (E.end[k]) kinds[k].end = E.end[k]; if (FE[k]) kinds[k].fieldEnd = FE[k]; if (ME[k]) kinds[k].moneyEnd = ME[k]; });
  /* EACH KIND'S ONE THING SHAPE (tools/lib/thing.js): its words, goal, set and time, for items.gs to store a new row in it. because: site.holds */
  Object.keys(kinds).forEach(k => { if (j.kinds[k]) kinds[k].thing = require('./lib/thing.js').itemOf(j.kinds[k], E.end[k], k); });
  /* PRIVATE SYSTEM RECORDS (data/settings/schema.json sees.private): made_by alone sees a row (items.gs taskMaySee_). */
  (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).sees.private || {}).stored.forEach(k => { if (!kinds[k]) throw new Error('schema.json sees.private names ' + k + ', no stored kind'); kinds[k].private = true; });
  const L = j.ledger;
  return '/* from data/settings/kinds.json kinds/stored/ledger: each kind\'s sheet, see and edit */\nconst TASK_STORE_KINDS = '
    + JSON.stringify({ guest: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).sees.guest /* a row shared with it is shared with everyone (schema.json sees.guest) */, moved: L.moved || [], never: L.never, items: L.tasks, events: L.events, prices: KD.pricesOf(j), kinds }) + ';\n'
    /* THE KINDS KEPT IN CELLS (kinds.json `cells`): a column of a person's row, or config rows; saved by items.gs taskCellSave_. */
    + 'const TASK_CELL_KINDS = ' + JSON.stringify(Object.fromEntries(Object.entries(j.cells || {}).filter(([k]) => k !== 'say'))) + ';\n'
    /* THE BUSINESS PROFILE'S CONFIG KEYS, the one list: cells.business.details. */
    + 'const POLICY_KEYS = ' + JSON.stringify(((j.cells || {}).business || { details: [] }).details.map(F => F.f)) + ';\n'
    /* EVERY TAB'S COLUMNS (owner queue 29 Nov, 8: sheet columns from the schema): kinds.json `ledger.columns`, made and widened by setup.gs ensureSchema_. */
    + 'const SCHEMA = ' + JSON.stringify(L.columns || {}) + ';\n'
    /* ONE FACT, ONE CELL (owner, 30 Nov): kinds.json `ledger.refs` (fields holding an id) and `ledger.typed` (free text), read by core.gs writeGuard_. */
    + 'const LEDGER_REFS = ' + JSON.stringify(L.refs || {}) + ';\n'
    + 'const LEDGER_TYPED = ' + JSON.stringify(L.typed || {}) + ';\n'
    /* WHAT A SHARED TASK SENDS (schema.json kinds.task.details `shared: true`): the details everyone on a task receives, read by items.gs sharedRowPure_. */
    + 'const TASK_SHARED = ' + JSON.stringify(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).kinds.task.details).filter(([, v]) => v && v.shared).map(([k]) => k)) + ';\n'
    /* THE EVENTS TAB (schema.json `ledger.events`): its name and columns, read by store-tasks.gs TAB_HEADS. */
    + 'const LEDGER_EVENTS = ' + JSON.stringify(L.events || {}) + ';\n'
    /* THE STORE'S OWN TABS (schema.json `ledger.store`): the things tab's and the old items tab's columns. */
    + 'const LEDGER_STORE = ' + JSON.stringify((({ say, ...o }) => o)(L.store || {})) + ';\n'
    /* THE LEDGER'S LIST DETAILS (data/settings/schema.json, tools/lib/schema.js listFields: a task's and a person's `list` fields): stored and sent as arrays. */
    + 'const LIST_FIELDS = ' + JSON.stringify(require('./lib/schema.js').listFields(null, ['task', 'person'])) + ';\n'
    /* THE MASTER LISTS GIVEN AS VALUES (data/settings/schema.json `lists`: age, sessionHours…), for the backend to offer and check. */
    + 'const SCHEMA_LISTS = ' + JSON.stringify(Object.fromEntries(Object.entries(require('./lib/derived-lists.js').lists(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')))).filter(([, v]) => Array.isArray(v)))) + ';\n'
    /* WHO MAY EDIT A PERSON'S FIELD (data/settings/schema.json kinds.person.details `edit`: tutor, client, student, venue, admin), each audience's
       fields in the schema's order: the backend's PROFILE_EDITABLE, PROFILE_READONLY and venue fields (constants.gs), one rule, no page layout. */
    + 'const PERSON_EDIT = ' + JSON.stringify((F => ['tutor', 'client', 'student', 'venue', 'admin'].reduce((o, a) => (o[a] = Object.keys(F).filter(f => [].concat(F[f].edit || []).includes(a)), o), {}))(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).kinds.person.details)) + ';\n'
    /* THE BOXES ONE VALUE IS TYPED IN (schema.json field `parts`, a nested field's too: phone, date_of_birth, jobs, account.handle), by field name. */
    + 'const PERSON_PARTS = ' + JSON.stringify((function walk(F, o) { Object.entries(F || {}).forEach(([f, v]) => { if (v && v.parts) o[f] = v.parts; if (v && v.details) walk(v.details, o); }); return o; })(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).kinds.person.details, {})) + ';\n'
    /* A KIND'S OWN DETAILS THE BACKEND ASKS BY NAME (`eink`: `plan` for every kind that is one's own ordered list, drawn from the live plan;
       `was`: an old kind word its rows still carry, from its ask's `stamp.keyKind` (the docket folded into task, owner 9 Dec), to the kind
       it now is), so no backend code names a kind. */
    + 'const TASK_KIND_DETAILS = ' + JSON.stringify(Object.assign({ eink: Object.fromEntries(Object.entries(j.kinds).filter(([, v]) => (v.list || {}).order).map(([k]) => [k, 'plan'])) /* THE E-INK SCREEN DRAWS FROM THE LIVE PLAN EVERY KIND THAT IS ONE'S OWN LIST (a `list.order`: one rule, owner 9 Dec: kind is just a detail; was kinds.json task eink) */ },
      { /* an activity's declared fields (a booking's venue, room and level: post-booking-shape.gs holds them to their max) */
        details: Object.fromEntries(Object.entries(j.activities || {}).filter(([a, v]) => a !== 'say' && v && Array.isArray(v.details)).map(([a, v]) => [a, v.details])),
        was: Object.fromEntries(Object.entries(j.kinds).filter(([, v]) => ((v.ask || {}).stamp || {}).keyKind).map(([k, v]) => [v.ask.stamp.keyKind, k])) })) + ';';
}
/* THE OWNER'S LISTS AS ONE LIST KIND (UNIFY NEXT 6): each kind's `list` (its name, storage, fields and rules), read by post-account.gs listTidy_, the one tidy. */
function listParts() {
  const out = {};
  Object.entries(SD.kinds()).forEach(([k, v]) => { if (v.list) { const { say, ...L } = v.list; out[k] = L; } });
  return '/* from data/settings/kinds.json kinds.<kind>.list */\nconst LIST_KINDS = ' + JSON.stringify(out) + ';';
}
/* THE ONE LIBRARY IMPORTER'S FILES (kinds.json `library`, rule 1.80): `libImport_` takes a file or a kind by these. */
function libParts() {
  return '/* from data/settings/kinds.json library (tools/lib/lib-files.js) */\nconst LIB_FILES = ' + JSON.stringify(require('./lib/lib-files.js').libFiles()) + ';';
}
/* EACH KIND'S LETTER (kinds.json `card.letter`, rule 1.80): how each part is said, the labels and inline styles renderCard writes an email's card by. */
function letterParts() {
  const kinds = SD.kinds(), out = {};
  /* AND THE ONE QUESTION CARD'S PARTS IN ORDER (`card.question.parts`, owner 22 Nov): the email draws the site's parts, in the site's order. */
  /* AND A RECORD'S (a booking's) `tags` and `record` (owner 23 Nov: EVERY EMAIL CARD IS THE SITE CARD): `cardSiteParts_` reads the parts and their order off them. */
  Object.keys(kinds).forEach(k => { const c = kinds[k].card; if (c && c.letter) out[k] = { card: Object.assign({ letter: c.letter }, c.question && c.question.parts ? { question: { parts: c.question.parts } } : {},
    c.record ? { record: c.record, tags: c.tags || [] } : {}) }; });
  /* AND EACH KIND'S `answer` (owner, 24 Dec: marking happens on the server): backend/post-marks.gs marks by it, as the site once did. */
  Object.keys(kinds).forEach(k => { if (kinds[k].answer) out[k] = Object.assign(out[k] || {}, { answer: kinds[k].answer }); });
  return '/* from data/settings/kinds.json card.letter, card.question.parts, card.record and card.tags, and each kind\'s answer */\nconst TASK_KINDS = ' + JSON.stringify({ kinds: out, activity: Object.fromEntries(Object.entries(SD.activities()).filter(([, v]) => v.make === true).map(([a]) => [a, { make: true }])) }) + ';'; /* and the activities anyone can make a task of (schema `make`: post-account.gs, Make) */
}
/* EVERY FIELD'S PROPERTIES (kinds.json \`fields\`: bounds, longest text): the server's \`askProps_\`, the same object form.js reads. */
/* EACH KIND'S PROFILE PAGES AND FIELD GROUPS (kinds/<kind>.json `pages`, `groups`): the backend's PROFILE_GROUPS, PRICING_FIELDS, ... come from here. */
function pageParts() {
  const k = SD.kinds(), out = {}, noSay = o => Object.fromEntries(Object.entries(o || {}).filter(([n]) => n !== 'say' && n !== 'because'));
  /* and the stored and cell kinds' (kinds.json stored, cells), the same way. */
  const j = require('./lib/kinds-src.js').kindsJson(), all = Object.assign({}, j.stored || {}, j.cells || {}, k);
  Object.keys(all).forEach(n => { if (all[n] && (all[n].pages || all[n].groups)) out[n] = { pages: noSay(all[n].pages), groups: noSay(all[n].groups) }; });
  /* AND A FIELD'S GROUP IS THE SCHEMA'S (13 Dec): schema.json kinds.<kind>.details `group` (quote, ages, session, dates), each group's fields in
     the schema's order, laid on the kind's groups (PRICING_FIELDS, AGE_FIELDS, LESSON_FIELDS, DATE_COLS read them as before). */
  { const SK = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).kinds;
    Object.keys(SK).forEach(n => Object.entries(SK[n].details || {}).forEach(([f, v]) => { if (!v || !v.group) return;
      const o = out[n] = out[n] || { pages: {}, groups: {} }; (o.groups[v.group] = o.groups[v.group] || []).push(f); })); }
  return '/* from data/settings/kinds.json kinds, stored, cells: pages, groups */\nconst KIND_PAGES = ' + JSON.stringify(out) + ';';
}
function seatFieldParts() {
  const k = SD.kinds();
  const out = Object.assign({}, ...Object.keys(k).map(n => k[n].details || {}));
  return '/* from data/settings/kinds.json fields */\nconst FIELD_PROPS = ' + JSON.stringify(out) + ';\nconst askProps_ = f => FIELD_PROPS[f] || {};';
}
/* THE LISTS A FORM OFFERS, FROM THEIR SOURCES (owner, 30 Nov: no hand-typed option rows): subjects from the specifications the boards publish
   (data/specs.json, derived by tools/gen.js, shape regulator-chain), exam boards from those same specifications, boroughs from the official list
   (data/settings/settings.json londonBoroughs). Days and hours are computed in the backend (AVAIL_DAYS, AVAIL_HOURS). */
function optionParts() {
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/specs.json'), 'utf8'));
  const uniq = f => [...new Set(specs.map(x => String(x[f] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const o = { subjects: uniq('subject'), boards: uniq('board'),
    boroughs: require('./lib/one-settings.js').values().londonBoroughs, /* settings.json londonBoroughs (was london-boroughs.json) */
    /* the phone codes offered, from settings.json phoneCodes (Wikidata P474, filled by tools/dialling-codes.js) */
    phoneCodes: require('./lib/one-settings.js').values().phoneCodes.countries.map(c => c.code) }; /* settings.json phoneCodes (was dialling-codes.json) */
  return '/* from data/specs.json, settings.json londonBoroughs and phoneCodes: the lists forms offer */\nconst OPTION_SOURCES = ' + JSON.stringify(o) + ';\n';
}
function build() {
  const parts = [inkParts(), tagParts(), factParts(), kindParts(), letterParts(), listParts(), libParts(), pageParts(), seatFieldParts(), optionParts()];
  return '/* @family. — cards-gen.gs GENERATED by `node tools/build.js` from data/settings/*.json and style.css; edit those, never this. */\n'
    + '/* Data only: the code both sides run is js/shared.js and the site files backend/files.json names, never copied (tools/cards-gen.js). */\n'
    + parts.join('\n') + '\n';
}
/* THE ONE SETTINGS FILE (data/settings/settings.json), as SHARED_SETTINGS in one generated module per side (js/settings.js, backend/00-gen-settings.gs). */
const { writeIfChanged } = require('./lib/gen.js');
/* WHAT THE MODULE SHIPS (owner, 14 Dec: one rule): every settings entry but its `_about`s, the build's own lists (choices, sources, emailLook)
   and any entry marked BUILD-ONLY (`"site": false`: world data only the build reads, such as the subject register), which never reaches a page or the backend. */
const shipped = (j, raw = require('./lib/one-settings.js').settings()) => JSON.parse(JSON.stringify(j, function (k, v) { return k === '_about' || (this === j && (k === 'choices' || k === 'sources' || k === 'words' || k === 'emailLook' || (raw[k] && raw[k].site === false))) ? undefined : v; }));
function settingsOut() {
  const j = SD.settings();
  /* OUR PICTURES' NAMES (owner, 20 Nov) are settings.json `pictures`, the one list (PFP_PICTURES, PFP_ART's keys). */
  /* AND THE SCHOOL YEARS (owner, 30 Nov): data/settings/isced.json `school`, the one base fact the Level ladder is derived from. */
  j.school = require('./lib/one-settings.js').values().iscedLevels.school;
  /* AND THE DAYS OF THE WEEK (25 Dec audit: never typed): [id, name] from Intl, tools/lib/derived-lists.js days. */
  j.days = require('./lib/derived-lists.js').days();
  /* AND EACH SCHOOL LEVEL'S RUNG AND KEY STAGES (owner, 6 Dec: fewer sources of truth, docs/ssot.md D4): a level the school years name (an exam that
     ends a stage, or a stage with none) is not typed in settings.json levels; its stages are those it ends and its rung its place on that ladder. */
  j.levels = require('./lib/one-settings.js').deriveLevels(j.levels, j.school.uk);
  /* AND WHAT A MEMBER AND A GUEST ARE SENT (tools/kinds.js servesOf, derived from `should` and the kinds' ends): `serves`, never typed. */
  { const J = SD.json('data/settings/kinds.json'), KJ = J.kinds, KD = require('./kinds.js'); j.serves = KD.servesOf(KJ, KD.endsOf(KJ).end); }
  /* THE MAINSTREAM TERM DATES are settings.json termDates, already in j (tools/gen.js fills them from the councils' pages). */
  /* AND THE AGE OF MAJORITY (owner, 2 Dec; because: persons+world:legislation): each settings.json `laws` entry with an `age` of majority, by country, never typed twice. */
  { const L = require('./lib/one-settings.js').values().laws || {}, m = L.majority; /* settings.json `laws` (was laws.json) */
    if (!m || !Number.isInteger(m.age)) throw new Error('settings.json laws: no majority age'); j.majority = { age: { [m.country]: m.age }, source: m.law }; }
  /* AND HOW LONG A CHANGE TAKES TO BE NOTICED (owner, 3 Dec; because: persons+world:attention): read from the source's own words, "noticed within N s", never typed twice. */
  { const says = require('./lib/one-settings.js').sources()['world:attention'].says, m = /noticed within (\d+(?:\.\d+)?) s\b/.exec(says);
    if (!m) throw new Error('settings.json sources world:attention: no "noticed within N s" in its says'); j.noticeMs = Math.round(+m[1] * 1000); }
  /* AND EACH COUNTRY'S CURRICULUM AS A VIEW (owner, 22 Dec: any country; a country is a view over the one store): `curricula`, derived, never
     typed. `trees`: the countries whose own subject trees hold the nodes (data/settings/curriculum/<country>/<subject>.json with nodes);
     `views`: each node -> the 'country code' skills of settings.json curriculumViews that point at it; `say`: each skill's statement as its
     document prints it. js/shell.js curriculumOf_ reads it (the Finder's Country and Skill). */
  { const dir = path.join(ROOT, 'data/settings/curriculum'), trees = fs.readdirSync(dir).filter(c => fs.statSync(path.join(dir, c)).isDirectory()
      && fs.readdirSync(path.join(dir, c)).some(f => { if (!/\.json$/.test(f)) return false; try { return Array.isArray(JSON.parse(fs.readFileSync(path.join(dir, c, f), 'utf8')).nodes); } catch (e) { return false; } })).sort();
    const V = (require('./lib/one-settings.js').values().curriculumViews) || {}, views = {}, say = {};
    Object.keys(V).sort().forEach(k => { const c = k.split('-')[0]; (V[k].skills || []).forEach(sk => { say[sk.code] = sk.statement; });
      Object.keys(V[k].views || {}).forEach(code => (V[k].views[code] || []).forEach(id => (views[id] = views[id] || []).push(c + ' ' + code))); });
    /* `boards`: each exam maker -> the country whose exam it sets (a paper source's `country`, that country's ISO code in settings.json
       examCountries): a past paper belongs to its own country's view, whatever its nodes (owner, 26 Dec: Brazil's papers under Brazil) */
    const EC = (require('./lib/one-settings.js').values().examCountries || {}).countries || {}, boards = {};
    require('./lib/sources.js').load().list.filter(s => s.kind === 'paper' && s.country && (EC[s.country] || {}).iso).forEach(s => { [(s.card || {}).exam_board || s.id, (s.card || {}).company].filter(Boolean).forEach(b => { boards[b] = EC[s.country].iso; }); }); /* (its maker too, `company`: INEP sets ENEM; owner, 27 Dec. tools/checks/paper-stage.js) */
    /* (and every maker whose papers a country's own chain lists, data/settings/curriculum/<country>/chain.json `papers`: its papers' cards name
       the maker (exam_board); live, 26 Dec: Edexcel 1MA1 was carded Brazil, a Brazilian skill pointing at its nodes, the paper's maker no country) */
    Object.keys(EC).filter(c => EC[c].iso).forEach(c => { const f = path.join(dir, c, 'chain.json'); if (!fs.existsSync(f)) return;
      const specs = new Set((JSON.parse(fs.readFileSync(f, 'utf8')).papers || []).map(x => String(x.paper_id).split('-').slice(0, -2).join('-')));
      JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')).forEach(r => { if (r && r.kind === 'document' && r.exam_board && specs.has(String(r.paper_id).split('-').slice(0, -2).join('-')) && !boards[r.exam_board]) boards[r.exam_board] = EC[c].iso; }); });
    j.curricula = { trees, views, say, boards }; }
  const body = 'const SHARED_SETTINGS = ' + JSON.stringify(shipped(j)) + ';\n'
    /* AND THE WORDS (data/settings/words.json through tools/words.js, read by text_): the same module, never a block copied into core.js. */
    + 'const WORDS_FILE = ' + JSON.stringify(require('./words.js').words()) + ';\n';
  /* ONE READ-ONLY MODULE PER SIDE, BUILT, NEVER COMMITTED (js/.gitignore, backend/.gitignore): the site's js/settings.js (bundled first by
     tools/files-order.js, so no extra request) and Apps Script's 00-gen-settings.gs (A-Z first, before constants.gs reads it). */
  SETTINGS_OUT.forEach(f => writeIfChanged(path.join(ROOT, f), '/* GENERATED by tools/cards-gen.js from data/settings/settings.json (and the files above): never edit, never commit. */\n' + body));
}
const SETTINGS_OUT = ['js/settings.js', 'backend/00-gen-settings.gs'];
const MARK_ROWS = () => require('./lib/marking-rows.js')(f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
function run() {
  /* AND THE MARKING DATA (owner, 9 Dec: an emailed sheet marks exactly as the site): settings.json markRows and data/word-freq.json, as the
     site fetches them (js/learn.js learnMarkData_), so the backend's markAnswer_ reads levels and PEEL rules too. */
  const body = build() + '\n/* from settings.json markRows and data/word-freq.json (tools/cards-gen.js): the marker\'s data, as the site loads it */\nconst MARK_DATA = '
    + JSON.stringify({ rows: MARK_ROWS(), words: JSON.parse(fs.readFileSync(path.join(ROOT, 'data/word-freq.json'), 'utf8')).words }) + ';\n';
  settingsOut();
  /* THE SITE'S COPY of the marker's rows (settings.json markRows, build-only), fetched when marking: never committed (data/.gitignore). */
  writeIfChanged(path.join(ROOT, 'data/mark-rows.json'), JSON.stringify(MARK_ROWS()) + '\n');
  /* THE BACKEND'S VERSION, FROM ITS CODE (owner queue 29 Nov, 9): a hash of every file Apps Script runs (this one's body included), so a
     deploy that changes behaviour changes it and one that does not, does not; never bumped by hand. */
  const h = require('crypto').createHash('sha256').update(body);
  /* every file Apps Script runs, found as it finds them (backend/*.gs by the glob, the shared js/ files backend/files.json names), A–Z */
  const files = ['appsscript.json'].concat(require('./lib/backend-vm.js').files(path.join(ROOT, 'backend'))).filter(f => f !== 'cards-gen.gs' && f !== 'ci-key.gs');
  files.forEach(f => { const p = path.join(ROOT, 'backend', f); h.update(f + '\0' + (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '')); });
  fs.writeFileSync(OUT, body + '/* the code\'s own version (tools/cards-gen.js) */\nconst BACKEND_VERSION = "v-' + h.digest('hex').slice(0, 12) + '";\n');
  console.log('cards-gen: backend/cards-gen.gs written');
}
module.exports = { cardTags, run, build, inkOf, shipped };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/**", "data/questions.json", "data/word-freq.json", "data/specs.json", "tools/lib/lib-files.js", "backend/*.gs", "backend/files.json", "js/shared*.js", "!js/shared.js#tag_of", "js/cards-render.js", "js/core-price.js", "js/qaliases.js", "js/predicates-fig.js"], "writes": ["data/mark-rows.json", "js/settings.js", "backend/00-gen-settings.gs", "backend/cards-gen.gs"]};
