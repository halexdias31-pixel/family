/* @family. — tools/checks/card-own.js A CARD SAYS ITS OWN DETAILS ONLY (owner, 22 Dec: a one-question set's card showed the whole chain of
   ideas it rests on, "The next number · Adding · Multiplying · Powers · Level 5"): with its set on the path, what the set shares is said by
   the set, never again as pills (js/shell.js cardSplit_ setCard: a pill its set's own card holds is not said). On a made-up page (tools/lib/site-browser.js) the guest opens a derived
   one-question set's question; its card must carry no topic or level pill, and its number and marks still show. Its break takes the rule out. */
'use strict';
const AT = '#type=Task&category=Questions&subject=Maths&madeBy=%40family&keyStage=KS2&set=Roots&paperSide=Question&question=1';
const SET_DETAILS = /^(topic|subTopic|topicPart|topicDetail|topicPoint|webLevel)$/;
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000,
    js: o.plant ? t => t.replace('if (!f.attempt && setCard && ', 'if (false && setCard && ') : undefined });
  await SB.settled(pg, { timeout: 60000 }).catch(() => {});
  const r = await pg.evaluate(() => { const c = document.querySelector('#s-stuff .card'); return c ? [...c.querySelectorAll('[data-f]')].map(e => e.dataset.f) : null; });
  await pg.close(); return r;
}
function run(text, tracked, plant) {
  const SB = require('../lib/site-browser.js'), [g] = SB.pages(__filename, [{ plant: !!(plant && plant.own) }]);
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.length) return ['the one-question set drew no card'];
  const bad = g.filter(f => SET_DETAILS.test(f));
  return (bad.length ? ['the card repeats its set\'s details as pills: ' + bad.join(', ')] : []).concat(g.includes('outOf') ? [] : ['the card lost its marks']);
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, breaks: [{ what: 'a one-question set\'s card saying its set\'s details', own: true }],
  fail: 'a card repeats its set\'s details as pills', pass: 'a one-question set\'s card says only its own details' };
