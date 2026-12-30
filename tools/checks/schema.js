/* @family. — tools/checks/schema.js THE ONE SCHEMA, A RATCHET (docs/schema-plan.md step 2; read-only). tools/lib/schema.js validates
   (1) a small made-up fixture: the good task and person must pass, and each bad row must be caught by its own rule (so the validator keeps
   looking: minutes, money, datetime, url, ref, list, word from a master list, repeat, entry, object, unknown, required); and
   (2) the repo's built library items (js/kinds.js): the violations by kind, field and rule may only go down. BASE is today's count; when a
   count drops, tools/ratchet-lower.js lowers WORDS on main (a count above BASE, or a new field/rule, fails). The Ledger is never read here
   (tools/schema-report.js --ledger reads a saved copy by hand). Planted: a bad length in the fixture's good task; a new unknown field in
   the library. because: should.once */
'use strict';
const R = require('../lib/ratchet.js');
const V = require('../lib/schema.js');
const BASE = { /* step 3 (13 Dec): 441 -> 2; step 5 (13 Dec): chess's audience became shared_with the guest, its key went after chess-key-13dec (2 -> 0) */
};
/* kinds.json list.details entries whose form type differs from the schema's (step 3b): none since 29 Dec (task `list` and `deleted` once did). */
const OVERRIDES = 0; /* 2 -> 0 (29 Dec: task `list` and `deleted` no longer differ from the schema; the count was stale, so an override could come back unseen). Lowered on main when it drops. */
/* step 4 (labels, 13 Dec): words.json 537 -> 532 keys (people, repeat, notes, deleted, title-2 said the field's label); one left, answer-place
   ("Answer", the answer box's word, aliased by act-answer and your-answer). Lower these when a count drops. */
/* ONE WORDS TOTAL (owner, 14 Dec): words.json keys plus the sentences still typed in code (tools/arbitrary-audit.js `words`), so moving a
   sentence from code into words.json is neutral and reusing an existing key lowers it. Lower WORDS when the total drops. */
const WORDS = 670, LABEL_WORDS = 1; /* 668 -> 670 (30 Dec: reader-pause and reader-play, the speed reader's ‖ and ▷ tags, owner 26 Dec "play and pause as tags"; play itself is a game's "Jogar" in pt-BR).  labels 2 -> 1 (29 Dec: tile-bible-go is a button's verb, exempt by the faces rule; answer-place left, the printed answer line, said on the backend too).  671 -> 668 and labels 5 -> 2 (29 Dec: group, unit and until said the field rule's label; their pt-BR words now settings.json words.derived). 672 -> 671 (28 Dec: margin-gap-px-0-4px, a style not a word, back in card.letter.styles.label). 671 -> 672 (owner, 26 Dec: video lessons inside the lesson task: call-keys). 668 -> 671 (owner, 26 Dec: Email Print to his Epson: epson-print, epson-sent, epson-no-address). 644 -> 668 (owner, 26 Dec: the English web extended to the KS2 grammar gaps, each a derived concept step: rd-c-*-claim for noun, adjective, adverb, pronoun, prefix, suffix, clause, punctuation, tense, voice, standard, and each one's question words rd-noun, rd-adjective, rd-adverb, rd-pronoun, rd-prefix, rd-suffix, rd-clause, rd-comma, rd-tense, rd-voice, rd-standard, with rd-is-passive and rd-is-active its answers). 631 -> 644 (owner, 26 Dec: the English web one tree on its sounds: rd-sounds, the root counting the dictionary's sounds, and rd-c-*-claim, the claim of each concept step born on the chain: alphabet, blend, segment, tricky, rhyme, split, forms, sentence, verb, meaning, days, comprehension). 632 -> 631 (owner, 26 Dec: the room organiser done by pictures: room-how, room-example, room-empty gone; room-smaller, room-bigger in). 621 -> 632 (pt-BR audit, 26 Dec: backend answers a reader gets said through word keys, never English typed in code or joined onto a word: sign-no-pin, too-many-wrong-pins-wait(-one) in place of too-many-wrong-pins-try-again-in, saved-not-all, write-missed, mail-move(-admin)(-none), mail-correct(-admin), mail-keep). 616 -> 621 (owner, 25 Dec: the shop back, things to buy with an Order tag: order, order-place, order-price-unset, order-pay, order-signin). 614 -> 616 (owner, 25 Dec: no UI word typed in js, tools/checks/ui-words.js: adults, untitled; derived by the rule). 611 -> 614 (25 Dec: the LEGO check says its result or "more photos needed": lego-recog-not-yet out; lego-more-photos, -pc, -complete, -no-box in). 614 -> 611 (owner, 25 Dec: action tags named by what tapping does; Share, Read aloud, Draw reuse their keys; derived by tools/ci.js --rule schema.js). 613 -> 614 (owner, 25 Dec: chess for four played by the rules: chess4-out, -win, -mate, -stalemate, -king, side-light-grey, side-dark-grey in place of side-red, -blue, -yellow, -green; Print and E-ink action tags: eink added, print-sign-in, print-pick, eink-choose gone). 571 -> 613 (owner, 25 Dec: every UI word from the word sources: chess, chess for four and read-aloud maths speak words keys, chess-*, side-*, square-empty, say-*, in place of typed English). 568 -> 571 (owner, 25 Dec: the LEGO check and room organiser as tasks with photos: task-photos, photo-n-of, lego-weight-hint, lego-batch, lego-recog-not-yet, room-recog-not-yet; lego-parts-hint, lego-no-list, lego-missing gone). 566 -> 568 (owner, 25 Dec: Print and post says what to do when first opened: print-sign-in, print-pick). 557 -> 566 (owner, 13 Dec / 21 Dec: the LEGO verifier and room organiser finished, English and Portuguese: lego-set-hint, lego-parts-hint, lego-no-set, lego-no-list, lego-missing, room-how, room-example, room-bad, room-empty). 555 -> 557 (owner, 22 Dec: a Portuguese level's two sets: rd-set-sounds, rd-set-words). 548 -> 555 (owner, 22 Dec: the reading web's node names, link sentences, level word and premise from the word table, English and Portuguese: rd-node, rd-link-one, rd-link-many, rd-new, rd-tricky, rd-level, rd-premise). 512 -> 548 (owner, 22 Dec: the reading web's questions say their words from the one word table, English and Portuguese sharing one set of sentence keys: rd-*). 511 -> 512 (owner, 22 Dec: reading aloud marked by speech to text: speakable). 510 -> 511 (owner, 22 Dec: Your mark offers Unanswered: mark-unanswered). 509 -> 510 (owner, 22 Dec: Siri's current tasks with their descriptions: dk-say-described). 507 -> 509 (owner, 22 Dec: a named parent confirms: parent-asks, parent-accepted). 506 -> 507 (security review, 22 Dec: sign-ups capped per hour: msg-signup-busy). 503 -> 506 (owner, 22 Dec: anyone signs up: msg-signup-how, msg-signup-parent-adult, msg-signup-parent-unknown). 507 -> 503 (owner, 22 Dec: no length totals; dk-say-wave, dk-say-wave-one, dk-len-h, dk-len-m gone). 512 -> 507 (owner, 22 Dec: the weekly email deleted; weekly-subject, weekly-due, weekly-shared, notify-weekly-label, notify-weekly-note gone). 509 -> 512 (owner, 22 Dec: the Your mark step's own values, None, Some, All; Can not be marked yet reused).  576 -> 509 (owner, 21 Dec: the wording to the minimum): 67 words nothing says any more (the old booking form's messages and mails, the repeat and length words, unused field names) gone. LABEL_WORDS 1 -> 5 (21 Dec): with schema.json's labels gone, group, unit, until, Open and Answer are said by the name rule too. 562 -> 576 (owner, 21 Dec): the Imposter party game's fourteen words. 559 -> 562 (owner, 20 Dec): the New task card's name, how to use it, and an unread date.  563 -> 559 (14 Dec): four identifiers named in their module tables. 562 -> 563 (owner, 14 Dec): the chosen Does not matter's path tag, "Any {detail}", is a new word */
const GOOD_TASK = { id: 'T-0001', title: 'Made-up lesson', when: '2026-01-05T16:00', length: 60, price: 12.5, place: 'home',
  people: ['P-0002'], madeBy: 'P-0001', repeat: { every: 1, unit: 'week', on: ['MO'] }, notes: 'a\nb',
  files: ['abc123'], link: 'https://example.com', costs: { tutor_pay: 8 }, subject: 'Mathematics', level: 'GCSE Higher',
  entries: [{ by: 'P-0002', at: '2026-01-05T17:00Z', done: true, score: 3 }], sharedWith: ['P-0003'] };
const GOOD_PERSON = { id: 'P-0002', title: 'Made-up Person', account: { handle: 'made1', born: '2015-03-01' }, address: 'x' };
const BAD = [ /* [row change, field, rule] */
  [{ length: 1.5 }, 'length', 'type'], [{ length: -5 }, 'length', 'min'], [{ price: '12' }, 'price', 'type'], [{ price: 1.234 }, 'price', 'pattern'],
  [{ when: 'next Tuesday' }, 'when', 'type'], [{ link: 'ftp://x' }, 'link', 'pattern'], [{ place: 'The Hall' }, 'place', 'pattern'],
  [{ people: 'P-0002' }, 'people', 'type'], [{ subject: 'Basket weaving' }, 'subject', 'allowed'], [{ level: 'Grade Z' }, 'level', 'allowed'],
  [{ repeat: { every: 8, unit: 'hours' } }, 'repeat.unit', 'allowed'], [{ repeat: { unit: 'day' } }, 'repeat', 'required'],
  [{ entries: [{ by: 'P-1', mood: 'x' }] }, 'entries[].mood', 'unknown'], [{ costs: { tip: 3 } }, 'costs.tip', 'unknown'],
  [{ venue: 'x' }, 'venue', 'unknown'], [{ title: undefined }, 'title', 'required'], [{ notes: '' }, 'notes', 'empty']
];
function fixture(M, plant) {
  const out = [], good = Object.assign({}, GOOD_TASK, plant && plant.p === 'fixture' ? { length: '1 h' } : {});
  const g = V.validate(M, good, 'task').concat(V.validate(M, GOOD_PERSON, 'person'));
  if (g.length) out.push('the good fixture rows fail: ' + g.slice(0, 3).map(x => x.detail + ' ' + x.rule).join(', '));
  BAD.forEach(([ch, field, rule]) => { const r = Object.assign({}, GOOD_TASK, ch); Object.keys(r).forEach(k => r[k] === undefined && delete r[k]);
    if (!V.validate(M, r, 'task').some(x => x.detail === field && x.rule === rule)) out.push('the validator missed ' + field + ' ' + rule + ' in ' + JSON.stringify(ch)); });
  return out;
}
function run(read, tracked, plant) {
  const out = [];
  try {
    const M = V.load(JSON.parse(read('data/settings/schema.json')));
    fixture(M, plant).forEach(x => out.push(x));
    const ks = read('js/kinds.js'), a = ks.indexOf('{'), K = JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).kinds, rows = [];
    Object.keys(K).forEach(k => (K[k].items || []).forEach(x => rows.push({ kind: k === 'person' ? 'person' : 'task', row: x })));
    if (plant && plant.p === 'library') rows.push({ kind: 'task', row: { id: 'x', title: 'x', plantedField: 1 } });
    /* (3) step 3: js/kinds.js carries the schema as tools/kinds.js draws it from schema.json (TASK_KINDS.schema), never a hand copy. */
    const want = JSON.stringify(require('../kinds.js').schemaOf_()), got = JSON.stringify(JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).schema || null);
    if (want !== got) out.push('js/kinds.js TASK_KINDS.schema is not settings.json oneSchema as tools/kinds.js draws it (run node tools/build.js --fast)');
    /* (4) step 3b: kinds.json never restates a field fact the schema holds: a list.details entry naming a declared field says no type (it is
       derived, tools/lib/schema.js formFields) unless it differs (an override, a ratchet), and details.price.details names no money field. */
    const KJ = JSON.parse(require('../lib/kinds-text.js').text(read)), N = require('../lib/names.js');
    if (plant && plant.p === 'restate') KJ.kinds.task.list.details.find(d => d.f === 'title').type = 'text';
    if (plant && plant.p === 'override') KJ.kinds.task.list.details.find(d => d.f === 'title').type = 'number';
    let over = 0;
    Object.keys(KJ.kinds || {}).forEach(k => (((KJ.kinds[k] || {}).list || {}).details || []).forEach(d => { const sp = d && M.kinds.task[N.colName(d.f)]; if (!sp || d.type === undefined) return;
      const f = V.formOf(sp); if (f.type === d.type && (f.unit || '') === (d.unit || '')) out.push('kinds.json ' + k + ' list.details ' + d.f + ' restates its type (' + d.type + '): settings.json oneSchema says it'); else over++; }));
    if (!plant && over < OVERRIDES) R.js('tools/checks/schema.js', /const OVERRIDES = (\d+)/, over);
    if (over > OVERRIDES) out.push('kinds.json list.details overrides of the schema\'s type went up: ' + OVERRIDES + ' -> ' + over);
    const money = require('../kinds.js').pricesOf({}); (((KJ.details || {}).price || {}).details || []).forEach(f => { if (money.indexOf(f) !== -1) out.push('kinds.json details.price.details restates ' + f + ', a money field of settings.json oneSchema'); });
    /* (5) step 4, labels: a field's label is its name in words (js/view.js label_), no exceptions (owner, 21 Dec), and no words.json key says what the rule gives for a schema field (a ratchet: WORDS keys in all, LABEL_WORDS left). */
    const SJ = JSON.parse(read('data/settings/schema.json')), WJ = JSON.parse(read('data/settings/words.json')), rule = f => (f.charAt(0).toUpperCase() + f.slice(1)).replace(/_/g, ' ');
    if (plant && plant.p === 'label') WJ.words['planted-notes'] = 'Notes';
    if (plant && plant.p === 'restated') SJ.labels = { made_by: 'Who made it' };
    /* LABELS FROM ONE PLACE (owner, One schema: "Labels come from field names", 28 Dec): no `label` or `labels` anywhere in the schema holds
       wording of its own: a `label` is a words.json key (the word said once, there), never English typed in the schema nor what the name rule gives. */
    if (plant && plant.p === 'hand-label') SJ.qengine.types.value.label = 'Single value';
    (function walk(o, at) { if (!o || typeof o !== 'object') return;
      if (o.labels && typeof o.labels === 'object' && at) out.push('schema.json ' + at + ' has hand-written labels: say each through a words.json key');
      if (typeof o.label === 'string' && !/(^|\.)styles$/.test(at) && (!Object.prototype.hasOwnProperty.call(WJ.words || {}, o.label))) out.push('schema.json ' + at + ' label ' + JSON.stringify(o.label) + ' is not a words.json key: derive it from the name, or say it once in words.json');
      Object.keys(o).forEach(k => walk(o[k], at ? at + '.' + k : k)); })(SJ, '');
    /* WORDS ARE WORDS (28 Dec): a words.json value (English or a translation) is said to a reader, never CSS or markup; a style is the schema's
       `styles` (card.letter) or the site's CSS. A value with a CSS declaration (name:value;), a px size or a tag is refused. */
    if (plant && plant.p === 'css-word') WJ.words['planted-style'] = 'margin:{gap}px 0 4px;color:{faint}';
    const cssy = v => typeof v === 'string' && (/(^|;)\s*[a-z-]+\s*:\s*[^;\s][^;]*;/i.test(v) || /\d\s*px\b|\}px\b/.test(v) || /<\/?(p|div|span|b|i|a|br|em|strong|style|script|img)\b[^>]*>/.test(v));
    [['', WJ.words || {}]].concat(Object.entries(WJ.translations || {}).map(([l, t]) => [l + ' ', t || {}])).forEach(([l, t]) => Object.keys(t).forEach(k => { if (cssy(t[k])) out.push('words.json ' + l + k + ' is CSS or markup, not words: put the style in the schema\'s styles or the site\'s CSS'); }));
    if (SJ.labels !== undefined) out.push('schema.json has hand-written labels: every label is the name of its detail in words (owner, 21 Dec); rename a detail that reads badly');
    const fields = new Set([].concat(...Object.values(SJ.kinds).map(k => Object.keys(k.details || {})))), said = new Set([...fields].map(rule));
    /* a button's word (a posts action's face, `word`) is a verb said on a button (Open), never a field's label: exempt by that rule, never by name */
    const faces = new Set(((KJ.posts || {}).actions || []).map(a => a && a.word).filter(Boolean));
    if (plant && plant.p === 'face-label') WJ.words['planted-group'] = 'Group';
    const asLabel = Object.keys(WJ.words || {}).filter(k => typeof WJ.words[k] === 'string' && said.has(WJ.words[k]) && !faces.has(k));
    if (!plant && asLabel.length < LABEL_WORDS) R.js('tools/checks/schema.js', /LABEL_WORDS = (\d+)/, asLabel.length);
    if (asLabel.length > LABEL_WORDS) out.push('words.json keys saying a schema field\'s label went up: ' + LABEL_WORDS + ' -> ' + asLabel.length + ' (' + asLabel.join(', ') + '; js/view.js label_ says it)');
    { const A = require('../arbitrary-audit.js'), code = Object.values(A.audit(read, A.tracked()).words).reduce((n, c) => n + c, 0) + (plant && plant.p === 'sentence' ? 1 : 0), total = Object.keys(WJ.words || {}).length + code;
      if (total > WORDS) out.push('the words went up (words.json keys plus sentences typed in code): ' + WORDS + ' -> ' + total); else if (!plant && total < WORDS) R.js('tools/checks/schema.js', /const WORDS = (\d+)/, total); }
    /* label_ runs (js/view.js): a schema.json label first, else the name in words */
    { let vw = read('js/view.js'); if (plant && plant.p === 'labels') vw = vw.replace('return capFirst_(sayWords_(s));', 'return ((TASK_KINDS.schema || {}).labels || {})[p] || capFirst_(s);');
      const i = vw.indexOf('const label_ = '), src = i < 0 ? '' : vw.slice(i, vw.indexOf('};\n', i) + 3), C = { TASK_KINDS: { schema: { labels: { made_by: 'Who made it' } } }, colName_: f => f, detailUnit_: () => '', detailSuffix_: () => '', capFirst_: t => t ? t[0].toUpperCase() + t.slice(1) : t, sayWords_: t => t };
      try { require('vm').runInNewContext(src + 'this.r = [label_("task", "made_by"), label_("task", "examBoard")].join("|");', C); } catch (e) { C.r = 'throws ' + e.message; }
      if (C.r !== 'Made by|Exam board') out.push('js/view.js label_ does not say the name in words, and only that: ' + C.r); }
    /* (5) step 5: who each kind is for is said once, in schema.json sees.audience: kinds.json says no kind's or activity's `audience` and no
       stored kind's see.who (tools/lib/kinds-src.js lays them on as it is read). */
    if (plant && plant.p === 'audience') KJ.kinds.task.audience = ['self'];
    [['kinds', KJ.kinds], ['activities', KJ.activities]].forEach(([w, o]) => Object.keys(o || {}).forEach(k => { if (o[k] && typeof o[k] === 'object' && 'audience' in o[k]) out.push('kinds.json ' + w + '.' + k + ' says its audience: settings.json oneSchema sees.audience says it'); }));
    [].concat(((KJ.site || {}).facets) || [], ...Object.values(KJ.kinds || {}).map(K => (K && K.facets) || []), ...Object.values(KJ.activities || {}).map(K => (K && K.facets) || [])).forEach(x => { if (x && 'audience' in x) out.push('kinds.json facet ' + x.detail + ' says its audience: settings.json oneSchema sees.audience.details says it'); });
    if (plant && plant.p === 'roles') KJ.posts.actions[0].roles = 'anyone';
    (((KJ.posts || {}).actions) || []).forEach(a => { if (a && a.roles !== undefined) out.push('kinds.json posts action ' + a.name + ' says its roles: settings.json oneSchema can.posts says it'); });
    Object.keys(((KJ.posts || {}).items) || {}).forEach(k => { if (KJ.posts.items[k].roles !== undefined) out.push('kinds.json posts item ' + k + ' says its roles: settings.json oneSchema can.posts says it'); });
    [KJ.kinds, KJ.activities].forEach(o => Object.keys(o || {}).forEach(k => Object.keys(((o[k] || {}).verbs) || {}).forEach(v => { if (o[k].verbs[v].roles !== undefined) out.push('kinds.json ' + k + ' verb ' + v + ' says its roles: settings.json oneSchema can.posts says it'); })));
    Object.keys(KJ.stored || {}).forEach(k => { if ((((KJ.stored[k] || {}).see) || {}).who !== undefined) out.push('kinds.json stored.' + k + ' says see.who: settings.json oneSchema sees.audience.stored says it'); });
    const t = V.tally(M, rows), now = {};
    Object.keys(t.by).forEach(k => { now[k.replace(/\t/g, ' ')] = t.by[k].n; });
    Object.keys(now).forEach(k => { if (now[k] > (BASE[k] || 0)) out.push('library schema violations went up: ' + k + ' ' + (BASE[k] || 0) + ' -> ' + now[k] + ' (tools/schema-report.js)'); });
  } catch (e) { out.push(e && e.message || String(e)); }
  return out;
}
module.exports = { run, breaks: [{ what: 'a words value that is CSS', p: 'css-word' }, { what: 'label_ reading a hand-written label', p: 'labels' }, { what: 'a schema field with an English label of its own', p: 'hand-label' }, { what: 'a sentence typed in code beside the words', p: 'sentence' }, { what: 'a bad length in the good fixture task', p: 'fixture' }, { what: 'a new unknown field in the library', p: 'library' }, { what: 'a list field restating its schema type', p: 'restate' }, { what: 'a list field overriding its schema type', p: 'override' }, { what: 'a words.json key saying a field\'s label', p: 'label' }, { what: 'a label word that is no button\'s face', p: 'face-label' }, { what: 'a hand-written schema label', p: 'restated' }],
  fail: 'bring the data no further from settings.json oneSchema', pass: 'the schema validator catches its fixture and the library is no further from the schema' };
