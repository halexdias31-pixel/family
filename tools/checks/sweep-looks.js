/* @family. — tools/checks/sweep-looks.js THE SWEEP SEES EVERY FAULT IT NAMES (owner, 22 Dec: correctness before scope; tools/sweep.js walks every
   Finder path in a real browser and looks at each screen with its one `look`). A sweep that stopped seeing a class would pass a broken site, so
   `look` is run here over a made-up screen per class (in jsdom: the words, steps, tags and pictures; layout needs the real browser, which
   the sweep job is) and must say that class, and over a clean screen and say nothing. Planted: each of its word tests taken out. because: owner */
'use strict';
const vm = require('vm');
const CLEAN = '<p class="chips"><span class="pill logo" aria-pressed="true">@f.</span> <button data-do="unfilter" aria-pressed="true">Task</button></p>'
  + '<p class="chips"><button data-do="filter" data-f="set" data-v="∗" data-any="1">Does not matter</button> <button data-do="filter" data-f="set" data-v="A">Angles</button> <button data-do="filter" data-f="set" data-v="B">Bounds</button></p>'
  + '<article class="card"><div><p class="item"><span class="pill" data-f="subject">Maths</span> <span class="pill" data-f="set">Angles</span></p><div class="words"><p>Work out x. In the day of judgment; my fear was altogether undefined and vague.</p></div></div></article>'
  + '<article class="card"><div><p class="item"><span class="pill" data-f="subject">Science</span> <span class="pill" data-f="set">Bounds</span></p><div class="words"><p>Write 3 &lt; 4 in words.</p></div></div></article>';
const step = (...v) => '<p class="chips"><button data-do="filter" data-f="tier" data-v="∗" data-any="1">Does not matter</button> ' + v.map(x => '<button data-do="filter" data-f="tier" data-v="' + x + '">' + x + '</button>').join(' ') + '</p>';
const card = (pills, words, pic) => '<article class="card"><div>' + (pic || '') + '<p class="item">' + pills.map(([f, v]) => '<span class="pill" data-f="' + f + '">' + v + '</span>').join(' ') + '</p><div class="words"><p>' + words + '</p></div></div></article>';
const CASES = {
  marker: CLEAN + card([], 'Shade ⟦fig:3⟧ here.'),
  'bad-value': CLEAN + card([], 'It costs NaN pounds.'),
  'raw-markup': CLEAN + card([], 'Write &lt;p&gt;x&lt;/p&gt; here.'),
  'escape-code': CLEAN + card([], 'Tom &amp;amp; Jerry'),
  language: CLEAN + '<p class="chips"><button data-do="filter" data-f="topic" data-v="c">Color</button> <button data-do="filter" data-f="topic" data-v="d">Shape</button></p>',
  'duplicate-choice': CLEAN.replace('>Bounds<', '>Angles<'),
  'one-choice': CLEAN + step('Higher'),
  'missing-diagram': CLEAN + card([], 'Use the diagram below to find x.'),
  'broken-diagram': CLEAN + card([], 'Reflect the shape.', '<figure class="words"><svg viewBox="0 0 10 10"><line x1="1" y1="1" x2="5" y2="NaN"></line></svg></figure>'),
  'tag-order': CLEAN + card([['set', 'Z'], ['subject', 'Maths']], 'x') + card([['subject', 'Art']], 'y'),
  'tag-same': CLEAN.replace('data-f="subject">Science', 'data-f="subject">Maths'),
};
/* the address beside the screen: a path that shows fewer choices than the address holds; an address holding one choice twice */
const HASHED = [['path-lost', '#type=Task&category=Read&subject=Biology'], ['choice-again', '#type=Task&keyStage=KS1&keyStage=KS1']];
function run(read, tracked, plant) {
  const { JSDOM } = require('jsdom');
  let src = read('tools/sweep.js');
  if (plant) src = src.replace(plant.from, plant.to);
  const box = { module: { exports: {} }, require: n => (n === 'fs' || n === 'path' ? require(n) : {}), process: { argv: [], env: {} }, __dirname: '', console };
  box.exports = box.module.exports; vm.runInNewContext(src.replace(/^#!.*/, '').replace("if (require.main === module)", 'if (false)'), box);
  const { look, US_RE } = box.module.exports; if (typeof look !== 'function') return ['tools/sweep.js exports no look'];
  const say = (html, hash) => { const w = new JSDOM('<!doctype html><body><section id="s-stuff">' + html + '</section></body>', { runScripts: 'outside-only', url: 'http://localhost/' + (hash || '#type=Task') }).window;
    Object.defineProperty(w.HTMLElement.prototype, 'innerText', { get() { return this.textContent; } });
    w.TASK_KINDS = { steps: [{ detail: 'type' }, { detail: 'subject' }, { detail: 'set' }, { detail: 'tier' }, { detail: 'topic' }] };
    return w.eval('(' + look.toString() + ')(' + JSON.stringify({ us: US_RE.source, order: { type: 0, subject: 1, set: 2, tier: 3, topic: 4 } }) + ')').filter(f => !/^(overflow|overlap|small-tap)$/.test(f.cls)); };
  const out = [], clean = say(CLEAN);
  if (clean.length) out.push('a clean screen is said to have faults: ' + clean.map(f => f.cls + ' ' + f.what).join('; '));
  /* a figure that is a table of data, read as its rows, is shown (AQA 7131 June 2023 Paper 2 Q2); one named and neither drawn nor a table is missing */
  { const tab = say(CLEAN + card([], 'Figure 2: BB financial data</p><table><tr><td>Total revenue</td><td>£105 000</td></tr></table><p>Using Figure 2, calculate the contribution.'));
    if (tab.length) out.push('a figure shown as a table is said to be missing: ' + tab.map(f => f.cls).join(', '));
    if (!say(CLEAN + card([], 'Using Figure 2, calculate the contribution.')).some(f => f.cls === 'missing-diagram')) out.push('the sweep does not see a named Figure 2 that is not shown'); }
  HASHED.forEach(([c, h]) => { const got = say(CLEAN, h); if (!got.some(f => f.cls === c)) out.push('the sweep does not see ' + c + ' (said: ' + (got.map(f => f.cls).join(', ') || 'nothing') + ')'); });
  Object.keys(CASES).forEach(c => { const got = say(CASES[c]); if (!got.some(f => f.cls === c)) out.push('the sweep does not see ' + c + ' (said: ' + (got.map(f => f.cls).join(', ') || 'nothing') + ')'); });
  return out;
}
module.exports = { run, fail: 'the sweep (tools/sweep.js look) no longer sees a fault class it names', pass: 'the sweep sees every fault class it names, and none on a clean screen',
  breaks: [{ what: 'markers unseen', from: "test('marker', /⟦[^⟧]*⟧?|⟧/);", to: '' }, { what: 'NaN unseen', from: "test('bad-value', ", to: "0 && test('bad-value', " },
    { what: 'one-choice unseen', from: "if (real.length === 1 && !some) say(", to: 'if (0) say(' }, { what: 'tag-same unseen', from: "first.filter(k => all.every(s => s.has(k)))", to: 'first.filter(k => false)' },
    { what: 'a figure as a table said missing', from: " && !(/\\bFigure \\d+:?\\s/i.test(t) && c.querySelector('table'))", to: '' },
    { what: 'a lost path unseen', from: "if (pills < held.length - folded) say(", to: 'if (0) say(' }] };
