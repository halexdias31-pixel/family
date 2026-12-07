/* @family. — tools/checks/card-row.js ONE BOTTOM ROW, NOTHING ELSE (owner, 7 Dec): kinds.json's one list (`actions.value`) is exactly
   Submit, Calculator, Read aloud, Share, Draw, Ruler, and no kind keeps card actions of its own; on a made-up child's Docket (tools/lib/site-browser.js,
   jsdom) every tappable thing on a card is a pill that narrows the Finder, its tick or answer, or one of those tools, in that order, once.
   Planted: a Docket button back on the card. because: should.once+site.form */
'use strict';
const { spawnSync } = require('child_process');
const WANT = ['submit', 'calculator', 'read-aloud', 'share', 'draw', 'ruler', 'delete', 'sign-out', 'change-pin'];
const PLANTS = { anydel: t => t.replace('const ownItem_ = x => !!(USER && x && ', 'const ownItem_ = x => true || !!(USER && x && '), tappable: t => t.replace("pill_('said', { data: { f: a.f }, html: esc(a.say) })", "pill_('choice', { do: 'filter', data: { f: a.f, v: a.v }, html: esc(a.say) })"), nosubmit: t => t.replace("(t.tap !== 'submit' || itemAct_(x) !== 'read')", "(t.tap !== 'submit')"), tick: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'tick', data: { k }, text: 'o' }) + (on ? cardToolPart_(x, k, on) : '');"), docket: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'dk-item', data: { k }, text: 'Docket' }) + (on ? cardToolPart_(x, k, on) : '');") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 60000 });
  await require('../lib/site-browser.js').settled(pg);
  const r = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff .card')].map(c => { const k = (c.querySelector('[data-do="card-tool"]') || { dataset: {} }).dataset.k, x = stuffItemsBuild_().find(y => pickKey_(y) === k) || {};
    return { own: x.kind === 'docket' && !x.learners && !x.agreement, ask: !!c.querySelector('.ans-box'), does: [...c.querySelectorAll('[data-do]')].filter(b => b !== c).map(b => b.dataset.do + (b.dataset.t ? ':' + b.dataset.t : '')) }; }));
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(read, plant) {
  const out = [], K = JSON.parse(read('data/settings/kinds.json'));
  const words = ((K.actions || {}).value || []).map(a => a.word);
  if (JSON.stringify(words) !== JSON.stringify(WANT)) out.push('kinds.json actions are not the one row ' + JSON.stringify(WANT) + ': ' + JSON.stringify(words));
  Object.keys(K.kinds || {}).forEach(k => { if ((K.kinds[k].actions || []).some(a => a && a.route)) out.push('kind ' + k + ' keeps card actions of its own'); });
  /* THE ROW IS SMALL ON EVERY CARD (owner, 7 Dec: a card with no answer kept the old big buttons): the one small-size rule (css/030-card.css)
     takes the row by its own mark, the data-toggles every card's row has (js/view.js actsPart_), never by sitting after an answer. */
  let css = read('css/030-card.css'); if (plant && plant.p === 'big') css = css.replace('.card [data-toggles] > button {', '.card .ans + .chips > button {');
  const small = (/^([^{\n]*\.ans-box[^{]*)\{[^}]*font-size: var\(--fs-small\)/m.exec(css) || [])[1] || '';
  if (!/\.card \[data-toggles\] > button/.test(small) || /\.ans \+/.test(small)) out.push('the one small size does not take every card\'s row by its own mark (css/030-card.css): ' + small.trim());
  if (!/pill_\('row', \{ data: \{ toggles: true \}/.test(read('js/view.js'))) out.push('a card\'s row (js/view.js actsPart_) carries no data-toggles mark');
  /* each page beside the others (tools/lib/site-browser.js pages): the run and every break, opened once, two at a time */
  /* a break with no page plant (the css one) reads the unplanted page, never a page of its own that is the same */
  const ins = [{ plant: null }].concat(module.exports.breaks.filter(b => PLANTS[b.p]).map(b => ({ plant: b.p }))), at = Math.max(0, ins.findIndex(i => plant && i.plant === plant.p));
  const got = require('../lib/site-browser.js').pages(__filename, ins)[at], r = got && got.error ? { stdout: '', stderr: got.error } : { stdout: JSON.stringify(got) };
  let cards; try { cards = JSON.parse(r.stdout); } catch (e) { return out.concat('the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)); }
  if (!cards.length) out.push('no card on the Docket');
  const taps = WANT.map(w => 'card-tool:' + { 'sign-out': 'signout', 'change-pin': 'pin', delete: 'delete', submit: 'submit', calculator: 'calc', 'read-aloud': 'read', share: 'share', draw: 'draw', ruler: 'ruler' }[w]);
  cards.forEach(C => { const c = C.does, want = taps.filter(w => (w !== 'card-tool:delete' || C.own) && (w !== 'card-tool:submit' || C.ask) && w !== 'card-tool:signout' && w !== 'card-tool:pin' /* Sign out, Change PIN: one's own People card only, never a Docket card */), tools = c.filter(d => /^card-tool:/.test(d)), other = c.filter(d => !/^(link|card-tool:)/.test(d)); /* no filter: a card pill is never tapped (owner, 7 Dec) */ /* no tick ring (owner, 7 Dec): a task is answered in its answer pill */
    if (JSON.stringify(tools) !== JSON.stringify(want)) out.push('a card\'s bottom row is not the one list: ' + JSON.stringify(tools));
    if (other.length) out.push('a card shows an action outside the one row: ' + JSON.stringify(other)); });
  return [...new Set(out)].slice(0, 6);
}
module.exports = {
  fail: 'a card shows an action outside the one bottom row', pass: 'every card: its pills, its answer, then Submit, Calculator, Read aloud, Share, Draw, Ruler, nothing else',
  run: (read, tracked, plant) => faults(read, plant),
  breaks: [{ what: 'the small row only after an answer', p: 'big' }, { what: 'Delete on an item not one\'s own', p: 'anydel' }, { what: 'a card pill tappable again', p: 'tappable' }, { what: 'no Submit pill on a card that asks', p: 'nosubmit' }, { what: 'a Docket button back on the card', p: 'docket' }, { what: 'a tick ring back', p: 'tick' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('card-row: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('card-row: a planted break was not caught');
  console.log('card-row: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
