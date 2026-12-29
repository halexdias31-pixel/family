/* @family. — tools/checks/question-cards.js A PAPER'S QUESTIONS, AS THE OWNER READS THEM (owner, 14 Dec, first on Task › Maths › KS2 › Corbettmaths ›
   Question › Cube Numbers): on a made-up page (tools/lib/site-browser.js) at that worksheet, every question card
   1. says its number once (9(a), never 9(a) and Q9: js/shell.js card_, numF);
   2. stands in the paper's order, by number then part (js/shell.js orderOf_, byQn): 1 … 8, 9(a), 9(b), 10;
   3. shows its choices as its content where it has them (js/shell.js cardParts_, opts: "Circle all the cube numbers" with its numbers);
   and, pure, a table of one row of numbers is said as a comma-separated list, each value as it was (js/learn.js numList_).
   Planted: the number's parts said again; the words' order; the choices left off; the list left as cells. because: owner */
'use strict';
const vm = require('vm');
/* (a past paper since the company worksheets were retired, 22 Dec: KS2 2025 Paper 3, its 9(a) and 9(b) and question 7) */
const AT = 'type=Task&category=Answer&subject=Maths&madeBy=STA&keyStage=KS2&paperSide=Question&examYear=2025&tier=%E2%88%97&topic=%E2%88%97&set=Paper+3%3A+Reasoning+(STA)&outOf=%E2%88%97&question=%E2%88%97&country=%E2%88%97'; /* a country left open (22 Dec: Country, a view) */
const PLANTS = {
  twice: ['js/shell.js', t => t.replace('if (numF.length) sp.pills =', 'if (false) sp.pills =')],
  order: ['js/shell.js', t => t.replace('(src(a) - src(b)) || byQn(a, b) ||', '(src(a) - src(b)) ||')],
  choices: ['js/shell.js', t => t.replace("const opts = learnAsk_(x) && typeof x.choices === 'string'", "const opts = false && typeof x.choices === 'string'")],
  list: ['js/learn.js', t => t.replace('const learnHtml_ = h => safeHtml_(numRun_(numList_(learnLines_(h))));', 'const learnHtml_ = h => safeHtml_(learnLines_(h));')],
};
async function page(o) {
  const SB = require('../lib/site-browser.js'), P = PLANTS[o.plant];
  const pg = await SB.open({ as: 'none', at: '#' + AT, js: P && P[0] === 'js/shell.js' ? P[1] : undefined, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 120000 });
  await SB.settled(pg).catch(() => {});
  /* the book files left out come after the first screen (js/learn.js learnShelfAsk_) and build the records afresh: in before they are changed */
  for (let i = 0; i < 100 && await pg.evaluate(() => Object.keys(LEARN.shelvesLeft || {}).length > 0); i++) await new Promise(r => setTimeout(r, 100));
  /* words that sort before question 1 by themselves (9(a): "A…"), and question 7's own choices, as the held words have them */
  await pg.evaluate(() => { stuffTasksBuild_().forEach(x => { if (/STA-KS2-2025-P3-9a$/.test(x.row_id || '')) x.html = '<p>A square number</p>';
    if (/STA-KS2-2025-P3-7$/.test(x.row_id || '')) x.choices = '36 | 52 | 100'; }); TRIED_V_++; paint(); });
  await SB.settled(pg).catch(() => {});
  const r = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff .card')].map(c => ({ n: (c.querySelector('[data-f="questionNumber"]') || {}).textContent || '',
    q: !!c.querySelector('[data-f="question"]'), words: (c.querySelector('.words') || {}).textContent || '' })));
  await pg.close(); return r;
}
function listFaults(read, plant) {
  let t = read('js/learn.js'); if (plant === 'list') t = PLANTS.list[1](t);
  const box = { safeHtml_: h => h }; vm.runInNewContext(t.match(/const NUM_CELL_[\s\S]*?\nconst learnHtml_ = [^\n]*/)[0] + '\nthis.H = learnHtml_;', box);
  const got = box.H('<p>Here is a list</p><table><tr><td>6</td><td>8</td><td>1,000</td><td>0.5</td></tr></table>'), want = '<p>Here is a list</p><p>6, 8, 1,000, 0.5</p>';
  const keep = '<table><tr><td>6</td><td>dog</td></tr></table>', run = box.H('<p>8 &nbsp; 24 &nbsp; 27</p>'), big = '<p>1 000 000</p>';
  return [].concat(got === want ? [] : ['a row of numbers is not said as a list: ' + got], box.H(keep) === keep ? [] : ['a row that is not all numbers was changed'],
    run === '<p>8, 24, 27</p>' ? [] : ['a paragraph of numbers apart is not said as a list: ' + run], box.H(big) === big ? [] : ['a number written in groups was split: ' + box.H(big)]);
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = listFaults(read, p); if (p === 'list') return out;
  const SB = require('../lib/site-browser.js'), [cards] = SB.pages(__filename, [{ plant: p }]);
  if (!cards || cards.error) return out.concat(['the worksheet did not open: ' + (cards && cards.error)]);
  if (cards.length < 10) out.push('only ' + cards.length + ' question cards drawn');
  cards.forEach(c => { if (c.n && c.q) out.push('card ' + c.n + ' says its number twice'); });
  const key = n => { const m = /^(\d+)(.*)$/.exec(n); return m ? [Number(m[1]), m[2]] : [Infinity, '']; };
  const numbered = cards.filter(c => c.n); /* a shared start carries no number of its own (it is read with the parts after it) */
  for (let i = 1; i < numbered.length; i++) { const a = key(numbered[i - 1].n), b = key(numbered[i].n); if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) { out.push('card ' + numbered[i].n + ' comes after ' + numbered[i - 1].n); break; } }
  const seven = cards.find(c => c.n === '7'); if (!seven || seven.words.indexOf('36, 52, 100') === -1) out.push('question 7 does not show its choices: ' + JSON.stringify(seven && seven.words));
  return out;
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, fail: 'a worksheet\'s question cards say a number twice, stand out of order, hide their choices, or run a list of numbers together',
  pass: 'each question card says its number once, in the paper\'s order, with its choices, and a row of numbers as a list',
  breaks: [{ what: 'the number\'s parts said again', p: 'twice' }, { what: 'the words\' order', p: 'order' }, { what: 'the choices left off', p: 'choices' }, { what: 'the list left as cells', p: 'list' }] };
