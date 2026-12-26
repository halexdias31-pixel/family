/* @family. — tools/checks/logo-home.js THE BRAND PILL GOES HOME; A PATH TAP IS SEEN AT ONCE AND NEVER DROPPED (owner, 26 Dec touch walk: "I tap
   and nothing happens"). On the guest's made-up page at a path four steps deep (tools/lib/site-browser.js): tapping @f. clears the whole path;
   a path pill tapped leaves the path row in the same frame, before any work; and the dimmed choices of a screen that is waiting still take a
   tap (css/030-card.css), so a second quick tap is queued, never swallowed. Planted: @f. taking off one step; the pill staying until the work;
   the dimmed choices untappable again. because: should.now+persons */
'use strict';
const AT = '#type=Task&category=Answer&madeBy=STA&keyStage=KS1';
const PLANTS = { one: t => t.replace("home: () => pathGo_({ t: 'clear' }),", "home: () => pathGo_({ t: 'remove', i: 0 }),"),
  late: t => t.replace("pathSeen_(el); }", '}') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true && STUFF.base.length > 2, timeout: 90000, settle: 4000 });
  try { return await pg.evaluate(async () => { const r = { deep: STUFF.base.length };
      const pill = document.querySelector('#s-stuff [data-do="unfilter"][data-i="1"]'); r.pill = !!pill;
      if (pill) { pill.click(); r.goneAtOnce = pill.hidden === true; tapsNow_(); }
      await new Promise(f => setTimeout(f, 1500)); r.after1 = STUFF.base.length;
      const logo = document.querySelector('#s-stuff .logo'); r.logo = !!(logo && logo.dataset.do);
      if (logo) { logo.click(); tapsNow_(); } await new Promise(f => setTimeout(f, 1500)); r.home = STUFF.base.length; return r; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
const PAGE_PLANTS = ['', 'one', 'late'];
function faults(read, plant) {
  const out = [], css = read('css/030-card.css').replace(require('../lib/gen.js').COMMENT_RE, '');
  const waitRule = (css.match(/#s-stuff\[data-waiting\][^{]*\{[^}]*\}/g) || []).join('');
  if (!waitRule) out.push('no rule dims a waiting screen (css/030-card.css)');
  if (/pointer-events:\s*none/.test(plant === 'drop' ? waitRule + 'pointer-events: none' : waitRule)) out.push('the dimmed choices of a waiting screen take no tap: a quick second tap is dropped');
  if (plant === 'drop') return out;
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  if (!g.pill || g.deep < 3) out.push('no path four steps deep to tap (' + JSON.stringify(g) + ')');
  if (!g.goneAtOnce) out.push('a path pill tapped stays on the path until the work is done');
  if (!g.logo) out.push('the @f. pill is not a tap');
  if (g.home !== 0) out.push('tapping @f. left ' + g.home + ' step(s) on the path instead of going home');
  return out;
}
module.exports = { fail: 'the brand pill does not go home, or a path tap is not seen at once, or is dropped',
  pass: '@f. clears the path, a path pill goes in the same frame, and a dimmed choice still takes a tap',
  run: (read, tr, p) => faults(read, p && p.p),
  breaks: [{ what: '@f. taking off one step', p: 'one' }, { what: 'the pill staying until the work', p: 'late' }, { what: 'the dimmed choices untappable', p: 'drop' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
