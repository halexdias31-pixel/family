/* @family. — tools/checks/card-v4.js CARDS, VERSION 4 (owner approved, 13 Dec; owner.json decisions "Cards"): a card is its details, one rule
   each, each run on made-up cards where it can be: (1) no invented initial: a card with no picture detail has no picture tag (js/view.js
   taskCardOf_, js/shell.js card_); (2) a question's name is its words, its number a detail tag (js/shell.js card_); (3) the mark is two tags,
   "0" and "of 2", after the words (js/shell.js doneTags_); (4) a question's own aids (its `needs`) are its tags, a ruler or protractor tapped
   (js/shell.js aidTags_); (5) no calculator button (kinds.json actions; the calculator is its own task under Task › Tool); (6) a tag is as
   big as what it holds: no tag made wide but a picture and the typeable notes (css/020-base.css). Planted: each undone. because: should.once+site.form */
'use strict';
const ST = require('../lib/schema-text.js');
const vm = require('vm');
const PILL = (is, o) => '<' + is + (o && o.data && o.data.t ? ' t=' + o.data.t : '') + '>' + (o.html != null ? [].concat(o.html).filter(Boolean).join('') : o.text != null ? String(o.text) : '') + '</' + is + '>';
function run(read, tracked, plant) {
  const p = plant && plant.p; let v = read('js/view.js'), sh = read('js/shell.js'), kinds = require('../lib/kinds-text.js').text(read), css = read('css/020-base.css');
  if (p === 'initial') v = v.replace("pic = o.photo || (o.pic ? pill_('photo', { text: o.pic }) : '')", "pic = o.photo || (plain ? pill_('photo', { text: o.pic || Array.from(plain)[0].toUpperCase() }) : '')");
  if (p === 'qname') sh = sh.replace("esc(sp.title || '')", "esc(sp.title || (L && asked ? cardNumber_(x, L) : ''))");
  if (p === 'markone') sh = sh.replace("[c.got || (c.none ? '0' : ''), c.of].filter(Boolean)", "[[c.got || (c.none ? '0' : ''), c.of].filter(Boolean).join(' ')]");
  if (p === 'markfirst') sh = sh.replace("bare ? '' : doneTags_(x), ", '').replace("P.words.length || body.length ? pill_('reading'", "doneTags_(x), P.words.length || body.length ? pill_('reading'");
  if (p === 'aids') sh = sh.replace(' bare ? [] : aidTags_(x),', '');
  if (p === 'calc') kinds = ST.edit(kinds, j => { if (j.actions.value[0].word === 'read-aloud') j.actions.value.unshift({ word: 'calculator', tap: 'calc', ask: true }); });
  if (p === 'wide') css = css.replace('{ flex: 0 1 auto; max-width: 100%;', '{ flex: 1 1 100%; max-width: 100%;');
  const out = [];
  /* (1) NO INVENTED INITIAL */
  const m = require('./card-spec.js').ITEM_CARD_RE.exec(v), ctx = { pill_: PILL };
  try { vm.runInNewContext((m ? m[0] : '') + '\nthis.a = taskCardOf_({ title: "Pay rent", tags: ["<said>Thu</said>"] });', ctx); } catch (e) { return ['js/view.js taskCardOf_ does not run: ' + e.message]; }
  if (/<photo>/.test(ctx.a)) out.push('a card with no picture detail wears an invented picture tag (its initial): ' + ctx.a);
  const card = sh.slice(sh.indexOf('const card_ = '), sh.indexOf('const cardPillHere_ = '));
  if (/charAt\(0\)\.toUpperCase\(\)/.test(card)) out.push('js/shell.js card_ invents an initial for a face with no photo');
  /* (2) A QUESTION'S NAME IS ITS WORDS, ITS NUMBER A DETAIL */
  if (/title:[^\n]*cardNumber_\(x, L\) : ''\)\)/.test(card) || !/L && asked && !bare \? cardNumberParts_\(x, L\)/.test(card)) out.push('js/shell.js card_: a question\'s number is its name tag, not a detail tag');
  /* (3) THE MARK, TWO TAGS, AFTER THE WORDS */
  const dt = (/^const doneTags_ = [^\n]*/m.exec(sh) || [''])[0], D = { pill_: PILL, cardScore_: x => x, pickKey_: () => 'k', CARD_TOOL_: {} };
  try { vm.runInNewContext(dt + '; this.r = [doneTags_({ of: "of 2", got: "", none: true }), doneTags_({ of: "of 2", got: "1" }), doneTags_({ of: "of 2", got: "" }), doneTags_({})].join("|");', D); } catch (e) { D.r = 'throws ' + e.message; }
  if (D.r.replace(/<\/?pair>/g, '') !== '<said>0</said><said>of 2</said>|<said>1</said><said>of 2</said>|<said>of 2</said>|' || !/^<pair>/.test(D.r)) out.push('js/shell.js doneTags_: the mark is not a got tag ("0" before a try) and an "of N" tag: ' + D.r);
  const wi = card.indexOf("P.words.length || body.length ? pill_('reading'"), di = card.indexOf('doneTags_(x)');
  if (di === -1 || wi === -1 || di < wi) out.push('js/shell.js card_ does not draw the mark after the words');
  if (/\|\| f\.attempt \/\*|open\.has\(f\.detail\) \|\| f\.attempt/.test(sh)) out.push('js/shell.js cardSplit_ still draws the mark among the tags before the words');
  /* (4) A QUESTION'S OWN AIDS ARE TAGS */
  const at = (/^const CARD_AIDS_ = [^\n]*\nconst aidTags_ = [^\n]*\n[^\n]*/m.exec(sh) || [''])[0], A = { pill_: PILL, pickKey_: () => 'k', CARD_TOOL_: {} };
  try { vm.runInNewContext(at + '; this.r = aidTags_({ needs: ["Protractor", "Compass"] }).join("") + "|" + aidTags_({}).join("");', A); } catch (e) { A.r = 'throws ' + e.message; }
  if (A.r !== '<choice t=protractor>Protractor</choice><said>Compass</said>|') out.push('js/shell.js aidTags_: a question\'s needs are not one tag each, a tool tapped: ' + A.r);
  if (!/ bare \? \[\] : aidTags_\(x\),/.test(card)) out.push('js/shell.js card_ does not draw a question\'s aids as its tags');
  /* (5) NO CALCULATOR BUTTON */
  let K; try { K = JSON.parse(kinds); } catch (e) { return out.concat('kinds.json does not parse'); }
  if (((K.actions || {}).value || []).some(a => a.tap === 'calc' || a.tap === 'ruler')) out.push('kinds.json actions: a calculator or ruler is a button on every card (aids are tags; the calculator its own task)');
  /* (6) A TAG IS AS BIG AS WHAT IT HOLDS */
  if (!/\.card > div > :not\(p\.item\):not\(\[data-toggles\]\), [^{]*\{ flex: 0 1 auto; max-width: 100%;/.test(css)) out.push('css/020-base.css: a card\'s tags are made wide, not as big as what they hold');
  if (!/\.card > div > figure, \.card > div > \.play \{ flex: 1 1 var\(--w, 100%\); \}/.test(css)) out.push('css/020-base.css: a picture does not fill'); /* the typed place hugs its words (owner, 14 Dec: every pill hugs what it holds; tools/checks/pill-hug.js) */
  return out;
}
module.exports = { run, fail: 'a card breaks a card v4 rule', pass: 'card v4: no invented initial, a question named by its words with its number a tag, the mark two tags after the words, aids as tags, no calculator button, tags as big as they hold',
  breaks: [{ what: 'an invented initial', p: 'initial' }, { what: 'a question named by its number', p: 'qname' }, { what: 'the mark one tag', p: 'markone' }, { what: 'the mark before the words', p: 'markfirst' },
    { what: 'aids not drawn', p: 'aids' }, { what: 'a calculator button', p: 'calc' }, { what: 'every tag wide', p: 'wide' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-v4: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-v4: planted break not caught: ' + missed.join(', '));
  console.log('card-v4: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
