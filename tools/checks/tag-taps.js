/* @family. — tools/checks/tag-taps.js NO BUTTONS, ONLY TAGS; WHAT A TAP DOES COMES FROM THE VALUE'S TYPE (owner approved, 13 Dec; owner.json
   decisions "Cards", mock tags5): a typeable tag (a card's pill) is typed and Enter saves it, so no card has a Submit tag (kinds.json actions,
   js/sign.js signCard_); on a made-up page a task's pill typed "done" and Enter marks it done; the Sign in card's pill takes Enter (js/sign.js).
   Planted: Enter not saving; Submit back. because: should.once+site.form */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
const PLANTS = { noenter: t => t.replace("e.preventDefault(); learnSubmit_(b); } });", "e.preventDefault(); } });"),
  nowrite: t => t.replace("data: { k: t }, label: { w: 'write' }, hint: { w: 'write' }", "data: { k: t }, label: { w: 'answer-place' }, hint: { w: 'type-done' }"),
  marktap: t => t.replace("map((t, i) => pill_('said', { data: { f: i === 0 && t !== c.of ? 'got' : 'outOf', marked: i === 0 && t !== c.of && c.marked ? '1' : null }, text: t }))", "map((t, i) => pill_('choice', { do: 'card-tool', data: { f: 'got', t: 'tries' }, text: t }))"),
  qnoattempt: t => t.replace("const entryKeyOf_ = x => learnKeyOf_(x) || '';", "const entryKeyOf_ = x => (learnAsk_(x) ? '' : learnKeyOf_(x) || '');"),
  plaintap: t => t.replace(": pill_('said', { data: { f: a.f }, html: esc(a.say) })))", ": pill_('choice', { do: 'filter', data: { f: a.f, v: a.say }, html: esc(a.say) })))") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '#type=Task&whose=Made%20by%20me', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff .card .ans-box[data-task]'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const b = document.querySelector('#s-stuff .card .ans-box[data-task]'), k = b && b.dataset.k; if (!b) return { none: true };
    const marks = document.querySelectorAll('#s-stuff .card [data-f="got"]').length, marksTapped = document.querySelectorAll('#s-stuff .card [data-t="tries"], #s-stuff .card [data-f="got"][data-do]').length, said = document.querySelectorAll('#s-stuff .card [data-f]').length, tapped = document.querySelectorAll('#s-stuff .card [data-do="filter"]').length;
    b.value = 'done'; b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return { k, tried: !!LEARN.tried[k], submits: document.querySelectorAll('#s-stuff [data-t="submit"]').length, said, tapped, marks, marksTapped }; });
  await pg.close(); r.q = await require('../fixtures/rich-cards.js').question(SB, PLANTS[plant]); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noenter', 'plaintap', 'nowrite', 'marktap', 'qnoattempt'];
function faults(read, plant) {
  const out = []; let kinds = require('../lib/kinds-text.js').text(read); if (plant === 'submitback') kinds = ST.edit(kinds, j => { if (j.actions.value[0].word === 'read-aloud') j.actions.value.unshift({ word: 'submit', tap: 'submit' }); });
  if ((((JSON.parse(kinds).actions) || {}).value || []).some(a => a.tap === 'submit')) out.push('kinds.json actions: a Submit tag on every card (a typeable tag saves on Enter)');
  let sh = read('js/shell.js'), ln = read('js/learn.js');
  if (plant === 'picspan') sh = sh.replace("const cardPicTag_ = u => pill_('picture',", "const cardPicTag_ = u => pill_('photo',");
  let K2 = require('../lib/kinds-text.js').text(read); if (plant === 'verbs') K2 = ST.edit(K2, j => { ST.tag(j, 'send').word = 'sendable'; });
  /* A PLAIN VALUE IS A DESCRIPTION, NOT TAPPED (owner, 13 Dec) */
  /* A PICTURE: full size */
  const pt = (/^const cardPicTag_ = [^\n]*/m.exec(sh) || [''])[0], P = { pill_: (is, o) => is + ' ' + JSON.stringify(o.attrs), sayRaw_: () => 'Full size' };
  try { vm.runInNewContext(pt + '; this.r = cardPicTag_("https://drive.google.com/thumbnail?id=A&sz=w400");', P); } catch (e) { P.r = 'throws ' + e.message; }
  if (!/^picture /.test(P.r) || !/"href":"https:\/\/drive\.google\.com\/thumbnail\?id=A&sz=w2000"/.test(P.r)) out.push('js/shell.js cardPicTag_: a picture tag is not a link to the picture full size: ' + P.r);
  /* THE MARK IS A DESCRIPTION, NOT TAPPED (owner, 13 Dec); AN ACTION TAG IS NAMED BY WHAT TAPPING IT DOES (owner, 25 Dec: Share, Read aloud, Draw; never Shareable) */
  if (/pill_\('choice'[^\n]*t: 'tries'/.test(sh)) out.push('the mark is tapped (a description is not)');
  { const A = ((JSON.parse(K2).actions || {}).value || []).map(a => a.word); ['send', 'read-aloud', 'draw'].forEach(w => { if (A.indexOf(w) === -1) out.push('kinds.json actions: no ' + w + ' (an action tag is named by what tapping it does)'); }); A.filter(w => /able$/.test(w)).forEach(w => out.push('kinds.json actions: ' + w + ' is an adjective, not what tapping it does')); }
  /* A LINK: opens */
  { const jl = plant === 'nohref' ? ln.replace("attrs: { href: u, target: '_blank', rel: 'noopener' }", "attrs: { target: '_blank', rel: 'noopener' }") : ln;
    const src = ['tickHost_', 'TICK_MEET_HOSTS'].map(n => (new RegExp('^const ' + n + ' = [^\\n]*', 'm').exec(jl) || [''])[0]).join('\n') + '\n' + ((/^const tickJoinPill_ = [^\n]*\n[^\n]*/m.exec(jl) || [''])[0]);
    const J = { tickLinkOf_: x => x.link || '', taskDerived_: () => null, pill_: (is, o) => '<' + is + ' ' + JSON.stringify(o.attrs || {}) + '>' };
    try { vm.runInNewContext(src + '; this.r = tickJoinPill_({ link: "https://meet.google.com/abc-defg-hij" });', J); } catch (e) { J.r = 'throws ' + e.message; }
    if (!/^<go [^>]*"href":"https:\/\/meet\.google\.com\/abc-defg-hij"/.test(J.r)) out.push('js/learn.js tickJoinPill_: a link tag does not open its link: ' + J.r); }
  /* ONE LOOK: an action tag looks as every tag (no small, muted action row) */
  let css = read('css/030-card.css'); if (plant === 'actsmall') css = css.replace('.card > div > p:not(.item):not([data-toggles]) {', '.card > div > p:not(.item) {');
  if (!/\.card > div > p?\.item, \.card > div > p\.chips\[data-toggles\] \{ (?:margin: 0|display: contents); \}/.test(css) /* the one ink and weight, no look of its own: no margin, or no box at all (owner, 14 Dec; tools/checks/ink-one.js) */ || !/\.card > div > p:not\(\.item\):not\(\[data-toggles\]\) \{/.test(css)) out.push('css/030-card.css: an action tag (Read aloud, Draw, Share) does not look as every tag');
  /* A QUESTION'S ATTEMPTS: its earlier answers kept as a task's entries, one store */
  if (['picspan', 'verbs', 'actsmall'].indexOf(plant) !== -1) return out;
  const sg = read('js/sign.js');
  if (/t: 'submit'/.test(sg)) out.push('js/sign.js: the Sign in card has a Submit tag');
  /* ITS PILL TAKES ENTER, RUN (js/sign.js keydown): Enter in the sign box sends what is typed; another key does not */
  { const sg2 = plant === 'signenter' ? sg.replace("t.dataset.sign && e.key === 'Enter'", "t.dataset.sign && e.key === 'Tab'") : sg, kd = (/^document\.addEventListener\('keydown', [^\n]*/m.exec(sg2) || [''])[0], sent = [];
    const E = { document: { addEventListener: (n, f) => { if (n === 'keydown') E.h = f; } }, signAnswer_: v => sent.push(v) };
    try { vm.runInNewContext(kd, E); const t = { dataset: { sign: '1' }, value: 'made 1234' }; E.h({ target: t, key: 'a', preventDefault() {} }); E.h({ target: t, key: 'Enter', preventDefault() {} }); } catch (e) { sent.push('throws ' + e.message); }
    if (sent.join() !== 'made 1234') out.push('js/sign.js: the Sign in pill does not take Enter: ' + sent.join()); }
  if (plant === 'submitback') return out;
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  if (g.none) out.push('no task pill on the Docket');
  else { if (!g.tried) out.push('a task\'s pill typed "done" and Enter does not mark it'); if (g.submits) out.push('a card still shows a Submit tag');
    const qb = ((g.q || {}).boxes || []).filter(b => /^q/.test(b.k));
    if (!qb.length || qb.some(b => b.label !== g.q.write || b.hint !== g.q.write)) out.push('js/learn.js: a question\'s answer tag does not say the one word (Write…): ' + JSON.stringify(qb));
    if (!g.marks || g.marksTapped) out.push('the mark is tapped (a description is not): ' + g.marksTapped + ' of ' + g.marks);
    if (!(g.q || {}).keyed || !(g.q || {}).held) out.push('js/learn.js: a question\'s answers are not its attempts (entries, one store): keyed ' + (g.q || {}).keyed + ', held ' + (g.q || {}).held);
    if (!g.said || g.tapped) out.push('js/shell.js cardSplit_: a plain value\'s tag is tapped (a description is not): ' + g.tapped + ' of ' + g.said); }
  return out;
}
module.exports = { fail: 'a typeable tag does not save on Enter, or a Submit tag is back', pass: 'a typeable tag saves on Enter (a task marked done), no Submit tag anywhere, Sign in takes Enter',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'Enter not saving', p: 'noenter' }, { what: 'a link tag with no link', p: 'nohref' }, { what: 'the sign-in pill deaf to Enter', p: 'signenter' }, { what: 'Submit back', p: 'submitback' }, { what: 'a plain value tapped', p: 'plaintap' }, { what: 'the question\'s answer tag not saying Write…', p: 'nowrite' }, { what: 'a picture not a link', p: 'picspan' }, { what: 'the mark tapped', p: 'marktap' }, { what: 'an action named as an adjective', p: 'verbs' }, { what: 'action tags a look of their own', p: 'actsmall' }, { what: 'a question with no attempts', p: 'qnoattempt' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tag-taps: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('tag-taps: a planted break was not caught');
  console.log('tag-taps: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
