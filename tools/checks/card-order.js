/* @family. — tools/checks/card-order.js ONE ORDER ON EVERY CARD, AND A VALUE'S PARTS (owner approved, 13 Dec; owner.json decisions "Cards" v4):
   kinds.json details.cardOrder is the one order (picture, name, when, length, people, place, subject, link, words, done, notes, share);
   js/shell.js cardOrdered_, run on made-up tags given out of order, puts them in it (a detail it does not name is a subject-place one);
   a card's pictures lead it (card_ `lead`, view.js taskCardOf_); a length's parts are one tag each, each number with its unit (js/learn.js);
   every tool an ordinary tag, Share last (kinds.json actions). Planted: each undone. because: should.once+site.form */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
/* THE ORDER AS THE SITE DRAWS IT (14 Dec: these were demands for lines of code by their text): the rich made-up cards (tools/fixtures/rich-cards.js)
   drawn by card_ in a page: their tags in the one order (cardRank_ never falls before the mark), a photo first, no how-soon tag. The planted
   breaks are edits to the served scripts, each by a name the fault names. */
const PAGE_PLANTS = {
  unordered: t => t.replace('.concat(cardOrdered_(', '.concat(((a, ...r) => a)('),
  nolead: t => t.replace('lead: [P.parts, play].filter(Boolean)', 'lead: []'),
  leadlast: t => t.replace('o.lead || []', '[]'),
  soonback: t => t.replace(/\bin: ''(?=\s*,\s*place: tickMeetOf_)/, "in: sayRaw_({ w: 'dk-in', vars: { in: tickDur_(m - t0) } })") };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js');
  const pg = await SB.open({ as: 'family', js: PAGE_PLANTS[plant], ready: () => typeof card_ === 'function' && typeof DATA === 'object', timeout: 120000 });
  const cards = await F.draw(pg), ranks = await pg.evaluate(fs => fs.map(f => cardRank_(f)), [...new Set([].concat(...cards.map(c => c.tags.map(t => t.f))))]);
  const R = {}; [...new Set([].concat(...cards.map(c => c.tags.map(t => t.f))))].forEach((f, i) => { R[f] = ranks[i]; });
  const soon = await pg.evaluate(() => text_('dk-in', { in: 'XX' }).replace('XX', '').trim());
  await pg.close(); SB.closeAll && SB.closeAll(); return { cards, R, soon };
}
const PAGE_LIST = ['', 'unordered', 'soonback', 'nolead', 'leadlast'];
function pageFaults(p) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(x => ({ plant: x })))[PAGE_LIST.indexOf(PAGE_PLANTS[p] ? p : '')];
  if (!g || g.error || !g.cards) return ['the rich cards did not draw: ' + ((g && g.error) || '')];
  const out = [];
  g.cards.forEach(c => { const fs = c.tags.map(t => t.f), end = fs.indexOf('got') < 0 ? fs.length : fs.indexOf('got'), r = fs.slice(0, end).map(f => g.R[f]);
    if (r.some((x, i) => i && x < r[i - 1])) out.push('js/shell.js card_ does not order its tags by cardOrdered_ (' + c.id + ': ' + fs.join(', ') + ')'); });
  const lesson = g.cards.find(c => c.id === 'rc-lesson');
  if (!lesson || !lesson.picFirst) out.push('a card\'s photo is not its first tag');
  const video = g.cards.find(c => c.id === 'rc-video'); /* its player leads the card (card_ `lead`, view.js taskCardOf_ draws it first) */
  if (!video || !video.lead || !/\u25b6/.test(video.lead.text)) out.push('a card\'s pictures do not lead it (picture first): ' + JSON.stringify(video && video.lead));
  if (g.soon && g.cards.some(c => c.tags.some(t => t.say.indexOf(g.soon) === 0))) out.push('js/learn.js still says how soon ("in 1 d 7 h"): it repeats the date');
  return out;
}
function run(read, tracked, plant) {
  const p = plant && plant.p; let sh = read('js/shell.js'), v = read('js/view.js'), ln = read('js/learn.js'), kinds = require('../lib/kinds-text.js').text(read);
  if (p === 'finder') sh = sh.replace('.sort((a, b) => a.r - b.r || a.i - b.i)', '');
  if (p === 'lenone') ln = ln.replace("length: tickDur_(len).replace(/ (?=\\d)/g, ' \\u00b7 ')", 'length: tickDur_(len)');
  if (p === 'soonfirst') sh = sh.replace(' + (((O.of || {})[g] || []).indexOf(f) + 1) / 1000;', ';');
  if (p === 'noweekword') ln = ln.replace("x ? tickDayWord_(x, m, t0, d0) : ", '');
  if (p === 'unitdrop') sh = sh.replace('const kept = /^\\d/.test(a.say) ? a.say /*', 'const kept = false ? a.say /*').replace('while (i < ts.length && gone(ts[i])) i++; return ts.slice(i).join', 'return ts.filter(t => !gone(t)).join') /* a said unit cut from anywhere */;
  if (p === 'sharefirst') kinds = ST.edit(kinds, j => { const L = j.actions.value, i = L.findIndex(a => JSON.stringify(a) === '{"word":"send","tap":"send"}'); if (i === L.length - 1) { L.pop(); if (L[0] && L[0].word === 'read-aloud') L.unshift({ word: 'send', tap: 'send' }); } });
  const out = []; let K; try { K = JSON.parse(kinds); } catch (e) { return ['kinds.json does not parse']; }
  const O = (K.details || {}).cardOrder || {};
  if (JSON.stringify(O.order) !== JSON.stringify(['picture', 'name', 'when', 'length', 'people', 'place', 'subject', 'link', 'words', 'done', 'notes', 'share'])) out.push('kinds.json details.cardOrder is not the one order');
  const src = (/^const cardRank_ = [^\n]*\n(?:const tagDetail_ = [^\n]*\n)?const cardOrdered_ = [^\n]*/m.exec(sh) || [''])[0], C = { TASK_KINDS: { cardOrder: O } };
  const t = f => '<span data-f="' + f + '">' + f + '</span>';
  try { vm.runInNewContext(src + '; this.r = cardOrdered_([' + ['join', 'topic', 'withWho', 'howSoon', 'place', 'length', 'whenDue', 'subject'].map(f => JSON.stringify(t(f))).join(',') + ']).map(h => /data-f="([^"]+)"/.exec(h)[1]).join();', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'whenDue,howSoon,length,withWho,place,topic,subject,join') out.push('js/shell.js cardOrdered_ does not put a card\'s tags in the one order (when, length, people, place, subject, link): ' + C.r);
  const tf = (/^const tickDur_ = [^\n]*/m.exec(ln) || [''])[0], L = { TICK_DAY_MIN: 1440 }, le = ((/length: (tickDur_\(len\)[^\n]*?) \/\*/.exec(ln) || [])[1] || "''");
  try { vm.runInNewContext(tf + '; const len = 90; this.r = ' + le + ';', L); } catch (e) { L.r = 'throws ' + e.message; }
  const S = require('./card-spec.js').tagSplit(sh); /* the one tag split, read from js/shell.js cardSplit_ */
  const parts = S ? String(L.r).split(S) : [];
  if (JSON.stringify(parts) !== JSON.stringify(['1 h', '30 min'])) out.push('js/learn.js a length is not one tag per part, each number with its unit: ' + JSON.stringify(parts));
  const at = (/^const CARD_WORD_GAP_ = [^\n]*\nconst cardAtoms_ = [^\n]*\n[^\n]*\n[^\n]*/m.exec(sh) || [''])[0], A = {};
  try { vm.runInNewContext(at + '; this.r = cardAtoms_([{ say: "in 7 h" }, { say: "2 h" }, { say: "Past paper" }, { say: "Paper 1" }, { say: "Bible & Theology" }, { say: "Bible & Theology (A-Level)" }]).map(a => a.say).join("|");', A); } catch (e) { A.r = 'throws ' + e.message; }
  if (A.r !== 'in 7 h|2 h|Past paper|1|Bible & Theology|(A-Level)') out.push('js/shell.js cardAtoms_ drops a number\'s unit said before ("2 h" -> "2"), or leaves a lone "&" tag (live 25 Dec): ' + A.r);
  /* NO HOW SOON; THE WEEKDAY SAYS TODAY, TOMORROW OR OVERDUE (owner, 13 Dec) */
  if ((t => t instanceof Error || t[0] !== 'DAYWORD')(require('../lib/date-tags.js').tags(ln, JSON.parse(read('data/settings/words.json')).words, Date.UTC(2027, 0, 7), { kind: 'task' }))) out.push('js/learn.js: the weekday tag does not say Today, Tomorrow or Overdue when true');
  /* THE DAY WORD, RUN (js/learn.js tickDayWord_): on day 10 at 10:00, yesterday overdue, later today today, the next day tomorrow, else its weekday */
  { const tw = (/^const tickDayWord_ = [^\n]*\n[^\n]*/m.exec(p === 'noday' ? ln.replace("d === d0 ? sayRaw_({ w: 'today' })", 'false ? 0') : ln) || [''])[0], W = { TICK_DAY_MIN: 1440, sayRaw_: o => o.w, learnKeyOf_: () => 'k', fmtWhen_: (ms, o) => new Intl.DateTimeFormat('en-GB', o).format(new Date(ms)) };
    try { vm.runInNewContext(tw + '; const D = 1440, t0 = 10 * D + 600; this.r = [9 * D, 10 * D + 700, 11 * D, 13 * D].map(m => tickDayWord_({}, m, t0, 10)).join();', W); } catch (e) { W.r = 'throws ' + e.message; }
    if (W.r !== 'overdue,today,tomorrow-tag,Wed') out.push('js/learn.js tickDayWord_ does not say overdue, today, tomorrow, else the weekday: ' + W.r); }
  const acts = ((K.actions || {}).value || []).map(a => a.tap);
  if (acts[acts.length - 1] !== 'send') out.push('kinds.json actions: Send is not the last tag');
  return out.concat(PAGE_PLANTS[p] || !p ? pageFaults(p) : []);
}
module.exports = { run, fail: 'a card\'s tags are not in the one order, or a value\'s parts are one tag', pass: 'one order on every card (pictures first, when, length, people, place, subject, link, …, Send last); a length one tag per part with its unit',
  breaks: [{ what: 'the Finder\'s order kept', p: 'finder' }, { what: 'today said as its weekday', p: 'noday' }, { what: 'a card not ordered by cardOrdered_', p: 'unordered' }, { what: 'pictures not passed first', p: 'nolead' }, { what: 'pictures not drawn first', p: 'leadlast' }, { what: 'a length one tag', p: 'lenone' }, { what: 'Send first', p: 'sharefirst' }, { what: 'a unit dropped', p: 'unitdrop' }, { what: 'how soon before the date', p: 'soonfirst' }, { what: 'how soon back', p: 'soonback' }, { what: 'the weekday never Today', p: 'noweekword' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-order: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-order: planted break not caught: ' + missed.join(', '));
  console.log('card-order: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
