/* @family. — tools/checks/card-spec.js ONE RULE SET FOR EVERY CARD (owner approved, 13 Dec; owner.json decisions "Cards"): js/view.js taskCardOf_,
   run on made-up cards, draws one row of tags: the picture tag first (a photo given, else the name's initial, or the icon given), then the
   name tag, then the card's tags, and no title line of its own; js/sign.js draws Sign in as an ordinary card (a key picture tag, its name
   tag, a text tag saying how). The rest of the spec (PR 2, owner 13 Dec): a date is four tags (weekday, day, month, time) and "A & B" one tag
   per value (js/shell.js cardSplit_); text, pictures and the pill are wide tags in the one row (css: the title and action rows flow into the
   card's one row, the rest the full width); the pill shows on a card alone, on a list only when due now or today (js/shell.js cardPillHere_),
   a note on what cannot be done; Submit and Share at the end, the other tools behind the more tag; no history, default, code or id. Planted:
   each undone. because: should.once+site.form */
'use strict';
const vm = require('vm');
const tagSplit = sh => { try { return vm.runInNewContext((/split = (\/[^\n]*?\/);/.exec(sh) || [])[1] || 'null'); } catch (e) { return null; } }; /* js/shell.js cardSplit_'s one tag split (tools/checks/card-order.js reads it too) */
const CARD_SCORE_RE = /^function cardScore_\([^)]*\) \{[\s\S]*?\n\}/m; /* js/shell.js cardScore_, whole (tools/checks/done-row.js reads it too) */
const ITEM_CARD_RE = /^const taskCardOf_ = [\s\S]*?\n  return pill_\('card'[^\n]*\n[^\n]*$/m; /* js/view.js taskCardOf_, whole (tools/checks/card-v4.js reads it too) */
/* THE CARD'S TAGS AS THE SITE DRAWS THEM (14 Dec: these were demands for lines of js/shell.js by their text): cardSplit_ run in the page on a
   made-up tutor, alone and beside a second card. Its planted breaks are the same edits, made to the served scripts. */
const PAGE_PLANTS = {
  nosplit: t => t.replace('String(say).split(split)', '[String(say)]'),
  listone: t => t.replace(': detailOwn_(f, x)))(x && x[f.detail])).forEach(', ': [detailOwn_(f, x)[0]]))(x && x[f.detail])).forEach('),
  qualraw: t => t.replace("raw.some(o => o && typeof o === 'object' && !Array.isArray(o)) ? raw :", 'false ? raw :'),
  qualsplit: t => t.replace('if (ps.length) pills.push(', 'ps.forEach(t => pills.push({ f: f.detail, v: t, say: t })); if (false) pills.push('),
  qualboard: t => t.replace('const CARD_REC_MORE_ = /^(board|', 'const CARD_REC_MORE_ = /^(none|'),
  fieldword: t => t.replace('const cardDetailWord_ = ', 'const cardDetailWord_ = () => false, cardFieldWordAll_ = '),
  alike: t => t.replace(' && cardAlike_(f, v, view)) return;', ' && false) return;'),
  nonote: t => t.replace("data: { k: t }, label: { w: 'write' }, hint: { w: 'write' }", "data: { k: t }, label: { w: 'answer-place' }, hint: { w: 'type-done' }") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', js: PAGE_PLANTS[plant], ready: () => typeof cardSplit_ === 'function' && typeof DATA === 'object', timeout: 120000 });
  const r = await pg.evaluate(RICH_ => { const said = o => o.pills.map(h => h.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'"));
    const p = { kind: 'person', person_id: 'PX1', first_name: 'Made', last_name: 'Up', role: 'Role', teaches: ['Maths', 'English'],
      qualsParts: [{ subject: 'Bible and Theology', level: "Bachelor's degree", kind: 'subject' }, { subject: 'Physics', level: 'A-Level', grade: 'B', board: 'Made-up Board', received: '2019', kind: 'subject' }] };
    const q = { kind: 'person', person_id: 'PX2', first_name: 'Other', teaches: ['Maths'] };
    return { one: said(cardSplit_(p, null, [p, q], [p])), two: said(cardSplit_(p, null, [p, q], [p, q])), lesson: said(cardSplit_(RICH_[0], null, RICH_, [RICH_[0]])) }; }, require('../fixtures/rich-cards.js').RECORDS);
  await pg.close(); r.q = await require('../fixtures/rich-cards.js').question(SB, PAGE_PLANTS[plant]); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_LIST = ['', 'nosplit', 'listone', 'qualraw', 'qualsplit', 'qualboard', 'fieldword', 'alike', 'nonote'];
const pageGot = p => require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(x => ({ plant: x })))[PAGE_LIST.indexOf(PAGE_PLANTS[p] ? p : '')];
function pageFaults(p) {
  const g = pageGot(p); if (!g || g.error || !g.one) return ['the card page did not open: ' + ((g && g.error) || '')];
  const out = [], one = g.one, two = g.two;
  if (!g.lesson || !['Fri', '8th', 'Jan'].every(t => g.lesson.includes(t))) out.push('js/shell.js cardSplit_ does not draw one tag per value (a date is four): ' + (g.lesson || []).join(' | '));
  if (!(one.includes('Maths') && one.includes('English'))) out.push('js/shell.js cardSplit_ does not give a list one tag per item: ' + one.join(' | '));
  /* ONE TAG PER QUALIFICATION (owner, 24 Dec; replaces the 13 Dec split): subject, level and grade one tag; board and year only on tap */
  if (!(one.includes("Bible and Theology Bachelor's degree") && one.includes('Physics A-Level B'))) out.push('js/shell.js cardSplit_: a qualification is not one tag (subject, level, grade): ' + one.join(' | '));
  if (one.some(t => /Made-up Board|2019/.test(t))) out.push('js/shell.js cardSplit_: a qualification\'s board or year is a tag, not shown on tap: ' + one.join(' | '));
  if (one.includes('Role')) out.push('js/shell.js cardSplit_ keeps a value that is only a field\'s own name ("Role")');
  const qb = ((g.q || {}).boxes || []).filter(b => /^q/.test(b.k));
  if (!qb.length || qb.some(b => b.label !== g.q.write)) out.push('js/learn.js tickAnswer_: the writable tag does not say the one word (Write…): ' + JSON.stringify(qb));
  if (two.includes('Maths')) out.push('js/shell.js cardSplit_ does not ask cardAlike_: a value every card in view shares is still a tag: ' + two.join(' | '));
  return out;
}
function run(read, tracked, plant) {
  const p = plant && plant.p; let v = read('js/view.js'), sg = read('js/sign.js'), sh = read('js/shell.js'), ln = read('js/learn.js'), css = read('css/030-card.css') + read('css/020-base.css');
  if (p === 'onedate') ln = ln.replace(require('../lib/date-tags.js').LINE, "const dateTags_ = (m, x, t0, d0) => fmtWhen_(m * 6e4, { weekday: 'short', day: 'numeric', timeZone: 'UTC' });");
  if (p === 'ampsplit') sh = sh.replace('split = /\\s+\\u00b7\\s+/;', 'split = /\\s+(?:\\u00b7|&|and)\\s+/;');
  if (p === 'history') sh = sh.replace("tk ? tickBody_(x) : '',", "tk ? tickBody_(x) : '', tk ? entriesPart_(x) : '',");
  if (p === 'pillall') sh = sh.replace('const cardPillHere_ = () => true;', 'const cardPillHere_ = (x, view) => !view || view.length < 2;');
  if (p === 'alltools') v = v.replace("T.filter(may)", "T.filter(may).slice(0, 2).concat([{ tap: 'more', word: 'more-tools' }])");
  if (p === 'actrow') css = css.replace('.card > div > p.item, .card > div > p.chips[data-toggles] { display: contents; }', '');
  if (p === 'narrow') css = css.replace('.card > div > :not(p.item):not([data-toggles]), ', '');
  if (p === 'facemark') sh = sh.replace(' || !cardDoable_(x))) return {};', ')) return {};');
  if (p === 'productmark') sh = sh.replace("up = b => (A[b] || {}).does || (A[b] || {}).group,", "up = b => (A[b] || {}).group,"); /* a product (does: tool) answerable again */
  if (p === 'alike') sh = sh.replace('.filter(o => o.length && o.some(w => w != null && w !== \'\'))', '');
  if (p === 'wordsedge') css += '\n.card > div > figure.words { border: 0; }';
  if (p === 'wordsname') css = css.replace(/:not\(:has\(> \.name\)\) \+ \.words \{/, ' + .words {');
  if (p === 'line') v = v.replace("[pic, name, head].filter(Boolean)", "[head].filter(Boolean)").replace("pill_('title', { html: [", "o.title ? pill_('line', { html: o.title }) : '', pill_('title', { html: [");
  if (p === 'nopic') v = v.replace("[pic, name, head]", "[name, head]");
  if (p === 'nokey') sg = sg.replace("pic: '\\u{1F511}', ", '');
  const m = ITEM_CARD_RE.exec(v); if (!m) return ['js/view.js taskCardOf_ not found'];
  const ctx = { pill_: (is, o) => '<' + is + '>' + (o.html != null ? [].concat(o.html).filter(Boolean).join('') : o.text != null ? String(o.text) : '') + '</' + is + '>' };
  try { vm.runInNewContext(m[0] + '\nthis.a = taskCardOf_({ title: "Pay rent", tags: ["<said>Thu</said>", "<said>0 of 1</said>"] }); this.b = taskCardOf_({ title: "Sign in", pic: "K" });', ctx); } catch (e) { return ['taskCardOf_ does not run: ' + e.message]; }
  const out = [];
  if (!/^<card><body><title><name-tag>Payrent<\/name-tag><said>Thu<\/said><said>0of1<\/said><\/title><\/body><\/card>$/.test(ctx.a.replace(/\s+/g, ''))) out.push('a card is not one row of tags (its picture if it has one, name, then its tags): ' + ctx.a);
  if (!/<title><photo>K<\/photo><name-tag>Signin<\/name-tag>/.test(ctx.b.replace(/\s+/g, ''))) out.push('a card given an icon does not wear it as its picture tag: ' + ctx.b);
  const sc = (/^const signCard_ = [^\n]*\n[^\n]*/m.exec(sg) || [''])[0];
  if (!/pic: '\\u\{1F511\}'/.test(sc) || !/'sign-in-how'/.test(sc)) out.push('js/sign.js signCard_ is not an ordinary card (a key picture tag, a text tag saying how)');
  /* A DATE IS FOUR TAGS; ONE TAG PER VALUE */
  const S = tagSplit(sh);
  if (!S || 'Thu \u00b7 13 \u00b7 Dec \u00b7 09:00'.split(S).length !== 4 || 'Maths & English'.split(S).length !== 1 || 'Bible and Theology'.split(S).length !== 1) out.push('js/shell.js cardSplit_ does not keep a written string one value (only a date\'s worked-out parts split)');
  const qp = (/^const CARD_PART_NOT_ = [^\n]*\nconst cardParts_v_ = [^\n]*/m.exec(sh) || [''])[0], QP = {};
  try { vm.runInNewContext(qp + '; this.r = cardParts_v_({ subject: "Bible and Theology", level: "Bachelor\'s degree", grade: "", kind: "subject" }).join("|");', QP); } catch (e) { QP.r = 'throws ' + e.message; }
  if (QP.r !== "Bible and Theology|Bachelor's degree") out.push('js/shell.js cardParts_v_: a record\'s parts are not read in order without kind or id: ' + QP.r);
  const fw = (/^const cardDetailWord_ = [^\n]*/m.exec(sh) || [''])[0], FW = { spellKey_: w => String(w).toLowerCase().replace(/[^a-z0-9]/g, '') };
  try { vm.runInNewContext(fw + '; this.r = [cardDetailWord_({ account: {} }, { detail: "type" }, "Account"), cardDetailWord_({}, { detail: "role" }, "Role"), cardDetailWord_({ account: {} }, { detail: "subject" }, "Bible and Theology")].join();', FW); } catch (e) { FW.r = 'throws ' + e.message; }
  if (FW.r !== 'true,true,false') out.push('js/shell.js cardSplit_ keeps a value that is only a field\'s own name ("Account"): ' + FW.r);
  { const t = require('../lib/date-tags.js').tags(ln, JSON.parse(read('data/settings/words.json')).words, Date.UTC(2027, 0, 7)); if (t instanceof Error || t.join('|') !== 'Thu|7th|Jan') out.push('js/learn.js a date is not its weekday, day and month, each its own tag: ' + JSON.stringify(t instanceof Error ? t.message : t)); }
  /* NO HISTORY, NO CODE OR ID */
  const card = sh.slice(sh.indexOf('const card_ = '), sh.indexOf('const cardPillHere_ = ')); /* card_, up to the pill's rule after it */
  if (!card || /entriesPart_\(/.test(card)) out.push('js/shell.js card_ lists what was typed before (history) on the card');
  /* NO ID OR CODE ON A CARD (owner, 13 Dec card spec): a card's tags are its steps' details (cardSplit_ draws only facets), and no step is an id or a code (15 Dec: the branch that skipped one was dead, so it went; this holds the data to it) */
  { const fs = []; const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.detail === 'string') fs.push(o.detail); Object.values(o).forEach(walk); } };
    walk(require('../lib/site-data.js').facets().concat(p === 'ids' ? [{ detail: 'venue_id', read: { by: 'row', col: 'venue_id' } }] : []));
    const bad = fs.filter(f => /^(id|code)$|_id$/.test(f)); if (bad.length) out.push('a step is an id or a code, so a card could draw it as a tag: ' + bad.join(', ')); }
  if (/o\.code \?/.test(v)) out.push('js/view.js taskCardOf_ draws a code tag');
  /* WHERE THE PILL SHOWS: alone always; on a list only when due now or today */
  const ph = (/^const cardPillHere_ = [^\n]*/m.exec(sh) || [''])[0], C = { TICK_DAY_MIN: 1440, tickMin_: () => 1440 * 10 + 600, tickDueAt_: x => x.m };
  try { vm.runInNewContext(ph + '; this.r = [cardPillHere_({}, [1], 0), cardPillHere_({ m: null }, [1, 2], 0), cardPillHere_({ m: 1440 * 10 + 1200 }, [1, 2], 0), cardPillHere_({ m: 1440 * 9 }, [1, 2], 0), cardPillHere_({ m: 1440 * 12 }, [1, 2], 0)].join();', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'true,true,true,true,true') out.push('js/shell.js cardPillHere_: not every card has the one writable tag (owner, 13 Dec) (' + C.r + ')');
  if (!/cardPillHere_\(x, view, now\)/.test(card)) out.push('js/shell.js card_ does not draw the pill by cardPillHere_');
  { const fn = (CARD_SCORE_RE.exec(sh) || [''])[0], SC = { learnAsk_: () => null, learnKeyOf_: () => 'k1', learnWire_: () => '', cardDoable_: () => false };
    try { vm.runInNewContext(fn + '; this.r = JSON.stringify(cardScore_({ kind: "person" }));', SC); } catch (e) { SC.r = 'throws ' + e.message; }
    if (SC.r !== '{}') out.push('js/shell.js cardScore_ gives a mark tag (of 1) to what cannot be done (a person, a place): ' + SC.r); }
  /* WHAT CAN BE DONE, FROM THE SCHEMA: a person (a task that adds an account) cannot; an icon (a task) can */
  /* NO MARK ON A TOOL, HOWEVER IT GETS THERE (owner, 26 Dec: a product is not answered or ticked): an activity whose `does` or `group` leads to can.no_mark, to its end */
  const dd = (/^const activityEnd_ = [^\n]*\n[^\n]*/m.exec(sh) || [''])[0] + '\n' + (/^const cardDoable_ = [^\n]*/m.exec(sh) || [''])[0], DC = { TASK_KINDS: { schema: { can: { signIn: 'account', noMark: 'tool' }, kinds: { task: {}, person: { is: 'task', adds: ['account', 'address'] } } },
    activity: { tool: { plural: 'use' }, icon: { does: 'reading' }, game: { does: 'tool' }, shop: { does: 'tool' }, lego: { group: 'tool' } } } };
  try { vm.runInNewContext(dd + '; this.r = [cardDoable_({ kind: "person" }), cardDoable_({ kind: "task", activity: "icon" }), cardDoable_({ kind: "task", activity: "shop" }), cardDoable_({ kind: "task", activity: "lego" })].join();', DC); } catch (e) { DC.r = 'throws ' + e.message; }
  if (DC.r !== 'false,true,false,false') out.push('js/shell.js cardDoable_ is not derived from the schema (a person not done, an icon done, a product or tool never marked): ' + DC.r);
  /* ONE VALUE OVER ALL IN VIEW: a blank is no value (the owner's own row among the people he made, tools/fixtures/made-up.js MADE_BY) */
  const al = (/^const cardAlike_ = [^\n]*\n[^\n]*/m.exec(sh) || [''])[0], { MADE_BY } = require('../fixtures/made-up.js'), AC = { MADE_BY, detailOwn_: (f, y) => (y.made_by ? [y.made_by] : []), spellKey_: w => String(w).toLowerCase() };
  try { vm.runInNewContext(al + '; this.r = [cardAlike_({}, MADE_BY[1].made_by, MADE_BY), cardAlike_({}, "P001", MADE_BY.slice(0, 2)), cardAlike_({}, "P001", MADE_BY.concat({ made_by: "P002" }))].join();', AC); } catch (e) { AC.r = 'throws ' + e.message; }
  if (AC.r !== 'true,false,false') out.push('js/shell.js cardAlike_: a value every card holding one shares is still a tag beside a card holding none (' + AC.r + ')');
  /* TEXT IS A WIDE TAG: words are the card's bold title only where no name tag names it */
  if (!/\.item:has\(> \.pill\):not\(:has\(> \.name\)\) \+ \.words \{/.test(css)) out.push('css: a named card\'s words (an icon\'s description) are drawn as its title, not a wide text tag');
  if (/(^|[,}\s])[^{}]*(\.words|figure)[^{},]*\{[^}]*border: (0|none)/.test(css)) out.push('css: a card\'s words or picture have no tag edge (text and pictures are wide tags)');
  /* ACTIONS AT THE END: Submit and Share, the rest behind the more tag */
  const ac = (/^function actsPart_[\s\S]*?\n\}/m.exec(v) || [''])[0];
  if (!/T\.filter\(may\)\.map/.test(ac) || /'more'/.test(ac)) out.push('js/view.js actsPart_ hides tools behind a more tag (card v4: every tool an ordinary tag)');
  /* ONE ROW: the title and action rows flow into the card's row; every other part a wide tag */
  if (!/\.card > div > p\.item, \.card > div > p\.chips\[data-toggles\] \{ display: contents; \}/.test(css)) out.push('css: the card\'s tags and its action tags are not one row');
  if (!/\.card > div > :not\(p\.item\):not\(\[data-toggles\]\), [^{]*\{ flex: 0 1 auto; max-width: 100%/.test(css) || !/\.chips, \.card > div \{ display: flex;/.test(css)) out.push('css: text, pictures and the pill are not wide tags in the card\'s one row');
  return out.concat(PAGE_PLANTS[p] || !p ? pageFaults(p) : []);
}
module.exports = { run, ITEM_CARD_RE, CARD_SCORE_RE, tagSplit, fail: 'a card breaks the one card rule set (picture tag, name tag, then its tags)', pass: 'every card one row of tags: picture, name, its tags (a date four, one per value), wide text and pill, Submit, Share and the more tag; the pill alone or due today; no history, code or id; Sign in an ordinary card',
  breaks: [{ what: 'the name a line of its own', p: 'line' }, { what: 'no picture tag', p: 'nopic' }, { what: 'the sign card without its key', p: 'nokey' },
    { what: 'a date one tag', p: 'onedate' }, { what: 'a date\'s parts one tag', p: 'nosplit' }, { what: '"Bible and Theology" split', p: 'ampsplit' }, { what: 'a list one tag', p: 'listone' }, { what: 'a bare field name kept', p: 'fieldword' }, { what: 'a qualification split into tags', p: 'qualsplit' }, { what: 'a qualification\'s board as a tag', p: 'qualboard' }, { what: 'records read as words', p: 'qualraw' }, { what: 'history under a task', p: 'history' }, { what: 'the writable tag only on some cards', p: 'pillall' },
    { what: 'tools behind a more tag', p: 'alltools' }, { what: 'the actions a row of their own', p: 'actrow' }, { what: 'a tag not sized to what it holds', p: 'narrow' }, { what: 'the writable tag a word of its own', p: 'nonote' }, { what: 'an id as a tag', p: 'ids' }, { what: 'of 1 on a person', p: 'facemark' }, { what: 'of 1 on a product (does: tool)', p: 'productmark' }, { what: 'a blank counted as a value', p: 'alike' }, { what: 'an icon\'s words its title', p: 'wordsname' }, { what: 'words without a tag edge', p: 'wordsedge' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-spec: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('card-spec: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
