/* @family. — tools/checks/card-no-topic.js A QUESTION SAYS NO TOPIC AND NO COUNTRY (owner, 25 Dec, live on an Edexcel GCSE 2025 Paper 2: a country
   step offered Brazil after Question, and each card said its topic, "Negative Numbers", and "Brazil EF08MA11"): on a guest's page, under a
   chosen paper no country step is offered (schema.json country `before: set`, js/view.js nextStepsNow_), and no question card carries a tag of
   a web topic, a country or a country's skill (js/shell.js cardSplit_). Planted: the country asked under a paper; a question's topic said on its card. because: word:shows */
'use strict';
const AT = 'type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question';
/* The country gate is asserted on itself (26 Dec): boards now make a board paper's questions UK-only, so no page under a paper can show the gate
   working; the step must say `before: set` (schema.json) and the step scan must honour a step's `before` (js/view.js nextStepsNow_). */
const GATE = "if (step.before && STUFF.filters.some(c => c.detail === step.before && c.value !== ANY_)) return;";
const PLANTS = { country: t => t.replace(GATE, ''),
  topic: t => t.replace("&& !(f.web && !!(defOf_(x) || {}).answer)", '') };
async function page(o) {
  const SB = require('../lib/site-browser.js'), out = {};
  for (const [k, at] of [['row', AT + '&question=%E2%88%97&topic=%E2%88%97'], ['cards', AT + '&question=%E2%88%97&topic=%E2%88%97&outOf=%E2%88%97']]) {
    const pg = await SB.open({ as: 'none', at: '#' + at, js: PLANTS[o.plant], timeout: 90000 });
    try { await SB.settled(pg, { timeout: 40000 });
      out[k] = await pg.evaluate(() => { const web = new Set((TASK_KINDS.steps || []).filter(f => f.web || f.before || f.within).map(f => f.detail));
        return { before: ((TASK_KINDS.steps || []).find(f => f.detail === 'country') || {}).before, country: document.querySelectorAll('#s-stuff [data-do="filter"][data-f="country"]').length, cards: document.querySelectorAll('#s-stuff article.card').length,
          tags: [...document.querySelectorAll('#s-stuff article.card [data-f]')].map(e => e.dataset.f).filter(f => web.has(f)).slice(0, 3),
          words: [...document.querySelectorAll('#s-stuff article.card')].some(a => /\bBrazil\b|\bBrasil\b/.test(a.textContent)) }; });
    } finally { await pg.close(); } }
  SB.closeAll && SB.closeAll(); return out;
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'topic' }])[plant && plant.p === 'topic' ? 1 : 0];
  if (!r || r.error || !r.cards) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [], view = plant && plant.p === 'country' ? PLANTS.country(read('js/view.js')) : read('js/view.js');
  if (r.row.before !== 'set') out.push('the country step is not asked only before a paper (schema.json dfe part country `before: set`)');
  if (view.indexOf(GATE) === -1) out.push('the step scan no longer honours a step\'s `before` (js/view.js nextStepsNow_)');
  if (r.row.country) out.push('a country step is offered under a chosen Edexcel paper');
  if (!r.cards.cards) out.push('the paper drew no question card');
  if (r.cards.tags.length || r.cards.words) out.push('a question card says a topic or a country: ' + (r.cards.tags.join(', ') || 'Brazil'));
  return out;
}
module.exports = { run, fail: 'a question card says its topic or a country, or a country is asked under a paper', pass: 'no country step under a paper; no topic or country on a question card',
  breaks: [{ what: 'the country asked under a paper', p: 'country' }, { what: 'a question\'s topic said on its card', p: 'topic' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
