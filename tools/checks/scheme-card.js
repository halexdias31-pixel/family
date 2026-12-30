/* @family. — tools/checks/scheme-card.js A MARK SCHEME IS READ ON ITS QUESTION'S CARD (owner, 24 Dec, owner.json "One shape for every question":
   a mark scheme is not a separate card, it is the question's own marking data, read on the same card through a Mark scheme action tag). On a
   made-up page (tools/lib/site-browser.js) the guest opens a generated worksheet's question 1: its card has the one Mark scheme tag, tapping it
   opens the scheme inside that card (more of the card read, no new card, no answer box), tapping again closes it; and an address asking the Mark scheme side
   draws no card under that choice (the path lets it go: no scheme card anywhere). Planted: scheme rows put back into the list (js/learn.js learnRows_); the tag
   never drawn (js/view.js schemeTag_). A rule of tools/ci.js. */
'use strict';
const BASE = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS1&set=Counting&question=1&paperSide=';
const SIDES = ['Question', 'Mark+scheme'];
const PLANT = {
  card: t => t.replace('return out.filter(x => !learnShort_(x)', 'return out.flatMap(x => [x, (LEARN_SCHEME_.get(x) || {}).m]).filter(Boolean).filter(x => !learnShort_(x)'),
  tag: t => t.replace("if (!S) return ''; const open", "return ''; const open"),
  under: t => t.replace("on === 'scheme' ? '' :", "on === 'scheme' ? schemePart_(x) :").replace("html: open ? [", "html: false ? [")
};
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: BASE + o.side, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000,
    js: o.plant ? PLANT[o.plant] : undefined });
  await SB.settled(pg, { timeout: 60000 }).catch(() => {});
  const look = () => pg.evaluate(() => { const cs = [...document.querySelectorAll('#s-stuff .card')], c = cs[0];
    return { cards: cs.length, tags: c ? c.querySelectorAll('[data-do="card-tool"][data-t="scheme"]').length : 0, len: c ? c.textContent.length : 0,
      boxes: c ? c.querySelectorAll('input:not([type=hidden]), textarea').length : 0,
      tag: (t => t ? { text: t.textContent.replace(/\ufe0e/g, '').trim(), name: t.getAttribute('aria-label') || '' } : null)(c && c.querySelector('[data-do="card-tool"][data-t="scheme"]')) }; });
  const a = await look(); a.side = await pg.evaluate(() => STUFF.filters.filter(f => /side/i.test(f.detail)).map(f => f.value).join()); let b = a, z = a;
  if (a.tags === 1) { await pg.evaluate(() => document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="scheme"]').click()); await SB.settled(pg).catch(() => {}); await new Promise(r => setTimeout(r, 800)); b = await look();
    await pg.evaluate(() => document.querySelector('#s-stuff .card [data-do="card-tool"][data-t="scheme"]').click()); await SB.settled(pg).catch(() => {}); await new Promise(r => setTimeout(r, 800)); z = await look(); }
  await pg.close(); return { a, b, z };
}
function run(text, tracked, plant) {
  const SB = require('../lib/site-browser.js'), p = plant && plant.p, got = SB.pages(__filename, SIDES.map(side => ({ side, plant: p || '' }))), out = [];
  const q = got[0], m = got[1];
  if (q.error) out.push('Question side: the page did not open: ' + q.error);
  else if (!q.a.cards) out.push('Question side: question 1 drew no card');
  else if (q.a.tags !== 1) out.push('Question side: the card has ' + q.a.tags + ' Mark scheme tags, not one');
  else { if (!(q.b.cards === q.a.cards && q.b.len > q.a.len)) out.push('Question side: tapping Mark scheme opened nothing inside the card');
    /* THE § TAG GROWS IN PLACE (owner, 27 Dec): shut, only § with its word as its name; open, the scheme inside the tag itself */
    if (!q.a.tag || q.a.tag.text !== '\u00a7' || !/\S/.test(q.a.tag.name)) out.push('Question side: the shut Mark scheme tag is not § with its word as its name: ' + JSON.stringify(q.a.tag));
    if (!q.b.tag || q.b.tag.text.length <= 1 + (q.b.len - q.a.len) / 2) out.push('Question side: the opened scheme is not inside the § tag (it grew by ' + (q.b.tag ? q.b.tag.text.length : 0) + ' of ' + (q.b.len - q.a.len) + ' letters)');
    if (q.b.boxes > q.a.boxes) out.push('Question side: the opened mark scheme has an answer box');
    if (q.z.len !== q.a.len) out.push('Question side: tapping Mark scheme again did not close it'); }
  if (m.error) out.push('Mark scheme side: the page did not open: ' + m.error);
  else if (/Mark scheme/.test(m.a.side) && m.a.cards) out.push('Mark scheme side: a mark scheme drew its own card (' + m.a.cards + ')');
  return out;
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, breaks: [{ what: 'mark schemes drawn as their own cards', p: 'card' }, { what: 'no Mark scheme tag on the question card', p: 'tag' }, { what: 'the scheme opened under the card, not inside the § tag', p: 'under' }],
  fail: 'a mark scheme is its own card, or a question card cannot open its mark scheme', pass: 'each question card opens its own mark scheme; no mark scheme card is drawn' };
