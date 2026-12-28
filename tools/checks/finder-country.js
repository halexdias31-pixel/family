/* @family. — tools/checks/finder-country.js EVERY COUNTRY IS A VIEW, OFFERED IN THE FINDER (owner, 22 Dec: any country, any language;
   owner.json "Universal"): on the guest's page under Maths › @family (the country before any stage: tools/checks/country-stage.js), the Country step offers exactly the countries the views that exist
   give (settings.json curriculumViews' countries and the subject trees' own, data/settings/curriculum/<country>/), each named by Intl in the
   person's language; choosing Brazil keeps only cards a BNCC skill points at, each with its code and statement. On the cards, Brazil's say their
   skills, each tag its code and its statement on a tap, and the UK's none. Planted: the views' countries left out; a skill said under any country; a country typed. because: should.true+persons */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&_guest=1';
const PLANTS = { views: t => t.replace("cs = [...new Set(C.trees.concat(sk.map(s => s.split(' ')[0])))]", "cs = [...new Set(C.trees)]"),
  says: t => t.replace("/^says:/.test(on) ? ", 'false ? '), /* a tapped skill says nothing */
  within: t => t.replace('if (inOf && !inOf(v)) return;', ''), /* a skill said under any country */
  typed: t => t.replace("cs = [...new Set(C.trees.concat(sk.map(s => s.split(' ')[0])))]", "cs = ['uk', 'br', 'fr']") };
function want() { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), dir = path.join(ROOT, 'data/settings/curriculum');
  const trees = fs.readdirSync(dir).filter(c => fs.statSync(path.join(dir, c)).isDirectory() && fs.readdirSync(path.join(dir, c)).some(f => { try { return /\.json$/.test(f) && Array.isArray(JSON.parse(fs.readFileSync(path.join(dir, c, f), 'utf8')).nodes); } catch (e) { return false; } }));
  const V = ((JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).curriculumViews || {}).value) || {};
  const d = new Intl.DisplayNames(['en'], { type: 'region' });
  return [...new Set(trees.concat(Object.keys(V).map(k => k.split('-')[0])))].map(c => d.of(c.toUpperCase())).sort(); }
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  if (!(await require('../lib/address-slices.js').inHand(pg))) throw new Error('no slice of the library under the address');
  const r = await pg.evaluate(() => { const F = detailDef_('country'), S = detailDef_('skill'), all = stuffTasksBuild_(), items = kept_(all);
    const offered = [...new Set([].concat(...items.map(x => detailOwn_(F, x))))].sort(), own = [...new Set([].concat(...items.map(x => curriculumOf_(x).country || [])))].sort(), /* the step's values (counted at build) and the page's own reading */ br = new Intl.DisplayNames([lang_()], { type: 'region' }).of('BR');
    STUFF.filters = STUFF.filters.concat([{ detail: 'country', value: br }]); DETAIL_PAINT_++;
    const kept = kept_(all), bad = kept.filter(x => !detailOwn_(S, x).some(v => /^EF\d{2}MA\d{2}$/.test(v))).length;
    return { offered, own, br: kept.length, bad }; });
  /* A PLANT IN THE STEP ALONE ('views', 'typed': the Country step's own list) is caught above; its page skips the cards' walk, the clean page and
     the cards' plants walk them (CI, 28 Dec: that walk is most of a page) */
  if (STEP_ONLY.indexOf(plant) !== -1) { r.cards = null; SB.closeAll && SB.closeAll(); return r; }
  /* ON THE CARDS: a set some skill points at, drawn under each country: Brazil's cards say their skills, the UK's none (`within`) */
  const set = await pg.evaluate(() => { STUFF.filters = STUFF.base.slice(); const S = detailDef_('set'), K = detailDef_('skill'), n = {}; kept_(stuffTasksBuild_()).forEach(x => { const ks = detailOwn_(K, x); if (ks.length) detailOwn_(S, x).forEach(v => { (n[v] = n[v] || new Set()); ks.forEach(k => n[v].add(k)); }); }); return Object.keys(n).sort((a, b) => n[b].size - n[a].size)[0]; }); /* the set its skills differ most in: a skill every card of the set shares is no card's own tag */
  r.cards = {};
  for (const c of ['BR', 'UK']) {
    await pg.evaluate(([set, c]) => { const name = new Intl.DisplayNames([lang_()], { type: 'region' }).of(c); /* each country's own stage of its years 8 (the country before any stage: Brazil's Anos Finais, the UK's KS3), from settings.json iscedLevels */
      const st = ((SHARED_SETTINGS.school[c === 'BR' ? 'br' : 'uk'] || {}).years || []).find(y => y.year === 8).stage;
      STUFF.base = STUFF.base.filter(f => f.detail !== 'set' && f.detail !== 'country' && f.detail !== 'keyStage').concat([{ detail: 'country', value: name }, { detail: 'keyStage', value: st }, { detail: 'set', value: set }]); paint(); }, [set, c]);
    await SB.settled(pg).catch(() => {});
    for (let i = 0; i < 8; i++) { const any = await pg.evaluate(() => { const b = document.querySelector('#s-stuff .card') ? null : document.querySelector('#s-stuff [data-do="filter"][data-any]'); if (b) b.click(); return !!b; }); if (!any) break; await SB.settled(pg).catch(() => {}); }
    r.cards[c] = await pg.evaluate(() => { const t = document.querySelector('#s-stuff .card [data-f="skill"]'), o = { cards: document.querySelectorAll('#s-stuff .card').length, skill: document.querySelectorAll('#s-stuff .card [data-f="skill"]').length };
      /* the tag is the code alone; tapped, its statement is said under the card, as the document prints it */
      if (t) { const code = t.textContent.trim(), card = t.closest('.card'); o.code = code; t.click(); const c2 = [...document.querySelectorAll('#s-stuff .card')].find(c => c.querySelector('[data-f="skill"]') && c.textContent.indexOf(SHARED_SETTINGS.curricula.say[code] || '\u0000') !== -1); o.said = !!c2 && !!SHARED_SETTINGS.curricula.say[code]; }
      return o; }); }
  SB.closeAll && SB.closeAll(); return r;
}
/* ALL FIVE PAGES AT ONCE (CI, 28 Dec: one page after another, 174-300 s, ran shards out of their 6 minutes): the clean page and every planted
   page are asked for together on the first call (SB.pages, side by side, each kept), so the run and its breaks share that one round. */
const KINDS = ['', 'views', 'within', 'says', 'typed'], STEP_ONLY = ['views', 'typed'];
function faults(plant) {
  const k = plant && plant.kind || '', all = require('../lib/site-browser.js').pages(__filename, KINDS.map(p => ({ plant: p })), 3), s = all[KINDS.indexOf(k)];
  if (!s || s.error) return ['the page did not open: ' + String(s && s.error).slice(0, 300)];
  const out = [], w = want();
  [['the Country step offers', s.offered], ['the page reads the countries as', s.own]].forEach(([say, got]) => { if (JSON.stringify(got) !== JSON.stringify(w)) out.push(say + ' ' + JSON.stringify(got) + ', the views that exist give ' + JSON.stringify(w)); });
  if (!s.br) out.push('choosing Brazil keeps no card'); else if (s.bad) out.push(s.bad + ' card(s) kept under Brazil have no BNCC skill');
  if (s.cards === null) return out; /* a step-only plant's page: its cards not walked, so nothing said of them (a no-op plant is not caught by them) */
  const C = s.cards || {}, br = C.BR || {}, uk = C.UK || {};
  if (!br.cards || !br.skill) out.push('Brazil\'s cards say no BNCC skill (' + JSON.stringify(br) + ')');
  if (br.skill && !/^EF\d{2}MA\d{2}$/.test(br.code || '')) out.push('a skill tag says ' + JSON.stringify(br.code) + ', not its code alone'); else if (br.skill && !br.said) out.push('a skill tag tapped does not say its statement');
  if (!uk.cards) out.push('the United Kingdom draws no card of the set'); else if (uk.skill) out.push(uk.skill + ' BNCC skill tag(s) on cards with the United Kingdom chosen');
  return out;
}
module.exports = { fail: 'the Country step is not the views that exist, or Brazil keeps cards no BNCC skill points at', pass: 'Country: the views that exist, each named; Brazil keeps only BNCC-mapped cards',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the views\' countries left out', kind: 'views' }, { what: 'BNCC skills said under the United Kingdom', kind: 'within' }, { what: 'a tapped skill says nothing', kind: 'says' }, { what: 'a country typed', kind: 'typed' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-country: ' + x)); console.log('finder-country: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
