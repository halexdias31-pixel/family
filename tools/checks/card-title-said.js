/* @family. — tools/checks/card-title-said.js A CARD NEVER SAYS AGAIN WHAT THE PATH SAID; A SHARED START HAS NO ANSWER BOX (owner, 26 Dec,
   live: Edexcel › Mathematics › 2017 › Foundation › Paper 1 › May, question 13's shared start titled "Paper 1 (Non-calculator) — May 2017"
   with a Write… box). On the guest's page (tools/lib/site-browser.js) at that address, the shared start's card has
   no title pill and no box; and for every paper card the library holds, its name under a path that chose its set, month and year is said
   by none of them again (js/shell.js cardAllSaid_). Planted: the title said whatever the path holds; a shared start given a box. because: should.once */
'use strict';
const AT = ['#type=Task&category=Answer&madeBy=Edexcel&subject=Mathematics&examYear=2017&tier=Foundation&set=Paper+1+(Non-calculator)&month=May&question=13&outOf=%E2%88%97'];
const PLANTS = { title: t => t.replace('|| cardAllSaid_(nm) ?', '?'), box: t => t.replace('const taskOf_ = x => !!x && !x._stem &&', 'const taskOf_ = x => !!x &&') };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  for (const at of AT) {
    const pg = await SB.open({ as: 'none', at, js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff .card'), timeout: 120000, settle: 8000 });
    try { out.push(await pg.evaluate(() => { const cs = [...document.querySelectorAll('#s-stuff .card')], st = cs.filter(c => !/data-f="outOf"/.test(c.innerHTML)), html = st.map(c => c.outerHTML).join('');
        const names = [...new Set(Object.values((LEARN.index || {}).cards || {}).map(c => String((c && c.name) || '')).filter(n => / — \S+ \d{4}$/.test(n)))], keep = STUFF.filters, loud = [];
        names.forEach(n => { const m = / — (\S+) (\d{4})$/.exec(n); STUFF.filters = [{ detail: 'set', value: n.slice(0, m.index) }, { detail: 'month', value: m[1] }, { detail: 'examYear', value: m[2] }]; if (!cardAllSaid_(n)) loud.push(n); });
        STUFF.filters = keep;
        return { stems: st.length, title: (html.match(/class="pill name"[^>]*>[^<]*/g) || []).map(s => s.replace(/.*>/, '')), box: (html.match(/ans-box/g) || []).length, names: names.length, loud: loud.slice(0, 5) }; }));
    } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
  }
  return out;
}
function faults(plant) {
  const gs = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'title' }, { plant: 'box' }])[['', 'title', 'box'].indexOf(plant || '')], out = [];
  if (!gs || gs.error) return ['the page did not open: ' + ((gs && gs.error) || '')];
  gs.forEach((g, i) => { const at = AT[i];
    if (!g.stems) out.push('no shared start at ' + at);
    if (g.title.length) out.push('a shared start says again what the path said: ' + g.title.join(' | '));
    if (g.box) out.push('a shared start (no marks) has an answer box at ' + at);
    if (!g.names) out.push('no paper names to try');
    if (g.loud.length) out.push('a paper name is said again under a path that chose its set, month and year: ' + g.loud.join(' | ')); });
  return out;
}
module.exports = { fail: 'a card says again what the path said, or a shared start has an answer box', pass: 'no card repeats the path; a shared start is read, not answered',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the title said whatever the path holds', p: 'title' }, { what: 'a shared start given a box', p: 'box' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
