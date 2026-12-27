/* @family. — tools/checks/stage-country.js A STAGE IS ASKED ONLY ONCE ITS COUNTRY IS CHOSEN (owner, 27 Dec, a screenshot: Task › Read › Maths
   offered KS1–KS5 with no country chosen; key stages are the UK's alone). On the guest's page there, before any choice: wherever a school step
   (key stage, exam, level) is offered, every card in view has a country (its nodes, its exam maker, or its stage's own country: shell.js
   stageLand_, settings.json iscedLevels school), so the stages said are that country's. Planted: a stage's country not derived. because: should.true+persons */
'use strict';
const AT = '#type=Task&category=Read&subject=Maths&_guest=1';
const PAGE_MS = 120000;
const PLANTS = { paperland: t => t.replace('!x.dfe && !x.paper_id && stageLand_', '!x.dfe && stageLand_'), noland: t => t.replace("|| (x && !x.dfe && !x.paper_id && stageLand_(x.key_stage || x.keystage || x.level))", ''),
  notfirst: t => t.replace('f.some || f.first || aside.has(f)', 'f.some || aside.has(f)') /* a lone country no step, as before */ };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  const r = await pg.evaluate(() => { const school = new Set((TASK_KINDS.steps || []).filter(f => f.school).map(f => f.detail)), items = kept_(stuffTasksBuild_());
    const g = nextSteps(items), offered = [].concat(...g.map(row => row.map(c => c.step.detail)));
    const stage = offered.filter(d => school.has(d)), staged = x => detailOwn_(detailDef_('keyStage'), x).length > 0;
    const bareL = items.filter(x => { const c = curriculumOf_(x).country; return !(c && c.length) && staged(x); }), bare = bareL.length, eg = bareL.slice(0, 3).map(x => [x.kind, x.level, x.key_stage || x.keystage, x.title || x.name || x.book_id].join('/'));
    return { stage, bare, n: items.length, eg, offered, country: offered.indexOf('country') !== -1 }; });
  /* AND A PAPER'S CARD NEVER CARDED BY ITS STAGE (sweep, 27 Dec: under @family › Maths › Level 12 › Geometry and measures, Brazil changed
     nothing: the sets' cards, carded the UK by their key stage, put out the slices Brazil's questions are in, so the screen emptied and stepped back) */
  const pg2 = await SB.open({ as: 'none', at: '#type=%E2%88%97&category=Answer&madeBy=%40family&subject=Maths&webLevel=Level+12&topic=Geometry+and+measures&_guest=1', ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg2); await pg2.evaluate(() => learnLoad_()); await pg2.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  await pg2.evaluate(() => pathGo_({ t: 'add', detail: 'country', value: 'Brazil' })); await SB.settled(pg2).catch(() => {});
  r.brazil = await pg2.evaluate(() => STUFF.base.some(c => c.detail === 'country' && c.value === 'Brazil'));
  SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!s.n) return ['no card under Task › Read › Maths'];
  if (!s.brazil) return ['under @family › Maths › Level 12 › Geometry and measures, Brazil changed nothing (a paper carded by its stage)'];
  if (s.stage.length) return ['a stage step (' + s.stage.join(', ') + ') offered before a country is chosen'];
  if (!s.country) return ['no Country step offered first under Task › Read › Maths'];
  return s.stage.length && s.bare ? ['a stage step (' + s.stage.join(', ') + ') offered while ' + s.bare + ' of ' + s.n + ' cards with a stage have no country (' + s.eg.join('; ') + ')'] : [];
}
module.exports = { fail: 'a stage is offered before its country is known', pass: 'a stage is offered only once its country is known',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a stage\'s country not derived', kind: 'noland' }, { what: 'a lone country no step', kind: 'notfirst' }, { what: 'a paper carded by its stage', kind: 'paperland' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const pl = process.argv[2] && module.exports.breaks.find(b => b.kind === process.argv[2]); const f = faults(pl); f.forEach(x => console.error('stage-country: ' + x)); console.log('stage-country: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
