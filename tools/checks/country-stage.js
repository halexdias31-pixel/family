/* @family. — tools/checks/country-stage.js A STAGE IS ITS OWN COUNTRY'S WORD (owner, 26 Dec: key stage is a UK term, so the Finder never
   offers a key stage before the country): on the guest's page under Maths › @family, where the cards differ by country, no school step (key
   stage, exam, level) is asked before the Country step; with Brazil chosen, every card's stage is one of Brazil's own (settings.json iscedLevels
   school.br: Ensino Fundamental anos iniciais/finais, Ensino Médio) and no UK stage, exam or level is offered or said on a card; with the
   United Kingdom chosen, its key stages are offered as before. Planted: a UK stage on a Brazilian card; a stage step before the country step. because: should.true+persons */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&_guest=1';
const PAGE_MS = 120000;
const PLANTS = { land: t => t.replace(/ *if \(act\.t === 'add' && typeof pathOtherLand_[^\n]*\n/, ''), /* a country chosen under a UK stage keeps it (a dead tap) */
  ukstage: t => t.replace('if (cc) return countryWords_(f, x, cc);', ''), /* a UK stage on a Brazilian card */
  order: t => t.replace('if (step.school && countryFirst()) return;', '').replace("|| (x && !x.dfe && !x.paper_id && stageLand_(x.key_stage || x.keystage || x.level))", '') /* a stage step before the country step (and no stage telling its country, shell.js stageLand_, which alone puts the country first here) */ };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  if (!(await require('../lib/address-slices.js').inHand(pg))) throw new Error('no slice of the library under the address');
  const r = await pg.evaluate(() => {
    const all = stuffTasksBuild_(), base = STUFF.filters.slice();
    /* the steps in the order the Finder asks them, each passed as "Does not matter" to reach the next */
    const steps = () => { const seq = [], had = STUFF.filters; for (let i = 0; i < 14; i++) { const g = nextSteps(kept_(all)), s = g.length && g[0].length && g[0][0]; if (!s) break; seq.push(s.step.detail); STUFF.filters = STUFF.filters.concat([{ detail: s.step.detail, value: ANY_ }]); DETAIL_PAINT_++; } STUFF.filters = had; DETAIL_PAINT_++; return seq; };
    const school = new Set((TASK_KINDS.steps || []).filter(f => f.school).map(f => f.detail)), UKW = new Set(SCHOOL_STAGES.concat(EXAM_ORDER_, LEVEL_TABLE.filter(l => !l.country).map(l => l.level)));
    const first = steps(), ci = first.indexOf('country'), early = first.filter((d, i) => school.has(d) && (ci === -1 || i < ci));
    const own = (cc) => { const name = new Intl.DisplayNames([lang_()], { type: 'region' }).of(cc); STUFF.filters = base.concat([{ detail: 'country', value: name }]); DETAIL_PAINT_++;
      const items = kept_(all), words = {}; school.forEach(d => { const F = detailDef_(d); if (F) words[d] = [...new Set([].concat(...items.map(x => detailOwn_(F, x))))]; });
      const out = { n: items.length, words }; STUFF.filters = base.slice(); DETAIL_PAINT_++; return out; };
    /* Brazil chosen under KS3 lands on Brazil's own stages: the UK stage is taken off, the rest kept; the UK chosen keeps it */
    const nm = cc => new Intl.DisplayNames([lang_()], { type: 'region' }).of(cc), under = [{ detail: 'subject', value: 'Maths' }, { detail: 'keyStage', value: 'KS3' }];
    const onBr = pathReduce_({ base: under }, { t: 'add', detail: 'country', value: nm('BR') }).base.map(c => c.detail).join(), onUk = pathReduce_({ base: under }, { t: 'add', detail: 'country', value: nm('GB') }).base.map(c => c.detail).join();
    const br = own('BR'), uk = own('GB');
    const brUK = [].concat(...Object.values(br.words)).filter(v => UKW.has(v)), brOwn = new Set(SHARED_SETTINGS.school.br.years.map(y => y.stage));
    return { ci, early, onBr, onUk, br: { n: br.n, uk: brUK, stages: br.words.keyStage || [], bad: (br.words.keyStage || []).filter(v => !brOwn.has(v)) }, uk: { n: uk.n, stages: uk.words.keyStage || [] } }; });
  SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (s.ci === -1) out.push('the Country step is not offered under Maths › @family');
  if (s.early.length) out.push('asked before the country: ' + s.early.join(', '));
  if (s.onBr !== 'subject,country') out.push('Brazil chosen under KS3 does not land on Brazil\'s own stages (the path: ' + s.onBr + ')');
  if (s.onUk !== 'subject,keyStage,country') out.push('the United Kingdom chosen under KS3 loses its key stage (the path: ' + s.onUk + ')');
  if (!s.br.n) out.push('choosing Brazil keeps no card');
  if (s.br.uk.length) out.push('a UK school word under Brazil: ' + s.br.uk.join(', '));
  if (!s.br.stages.length) out.push('Brazil\'s cards say no stage of Brazil\'s own'); else if (s.br.bad.length) out.push('a stage under Brazil not Brazil\'s own: ' + s.br.bad.join(', '));
  if (!s.uk.stages.some(v => /^KS\d$/.test(v))) out.push('the United Kingdom offers no key stage (' + JSON.stringify(s.uk.stages) + ')');
  return out;
}
module.exports = { fail: 'a key stage is asked before the country, or a UK stage is said under Brazil', pass: 'Country first; Brazil says its own stages, the UK its key stages',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a UK stage on a Brazilian card', kind: 'ukstage' }, { what: 'a stage step before the country step', kind: 'order' }, { what: 'Brazil under KS3 keeping KS3', kind: 'land' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const pl = process.argv[2] && module.exports.breaks.find(b => b.kind === process.argv[2]); const f = faults(pl); f.forEach(x => console.error('country-stage: ' + x)); console.log('country-stage: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
