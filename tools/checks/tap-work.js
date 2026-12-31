/* @family. — tools/checks/tap-work.js A TAP, SIGNED IN AS THE OWNER, DOES NO WORK ALREADY DONE (owner: slow once signed in; 14 Dec, on the
   owner-shaped made-up Ledger, tools/signed-in-cost.mjs: Task 515,455 records' details worked out, Task again 449,619, Task › Questions 259,270):
   every listed row is the same object while its record and occurrence are (learn.js listRowOf_), and what any record answers is kept while its data, viewer, answers and minute are
   (shell.js detailVer_). So after the first look a tap works out again only the
   details a function reads (an answer, the clock, which still go each paint): the first Task, Task again and Task › Questions at most AGAIN_MAX details each. Work is counted, never time (CI's clock is noisy).
   Planted: every listed row made afresh; what a record answers asked again every paint. because: should.now */
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
/* 22 Dec: Task 190000 -> 225000, TaskAsked 520000 -> 570000, QuestionsAsked 280000 -> 295000 (owner: the web's topic steps, the derived level and Your mark are seven more details asked; measured 214557, 553245, 280324) */
/* 22 Dec: Task 225000 -> 240000 (the maths web's decimals and their carried sums are more records: measured 231919) */
/* 22 Dec: the company worksheets retired (fewer records): Task 240000 -> 200000, Task2 10000 -> 8000, Questions 17000 -> 13000, TaskAsked 570000 -> 500000, QuestionsAsked 295000 -> 200000 (measured 185059, 7328, 11488, 454789, 181934; the 'once' break 187245, 8900, 14702) */
/* 25 Dec: an idea's info cards now sit under Questions (owner, 24 Dec: no info-or-questions step), so Task › Questions holds them too: QuestionsAsked 200000 -> 310000 (measured 289141; 195601 without them) */
/* 23 Dec: a school detail kept with its row while nothing it reads is chosen (shell.js schoolStill_): Questions 13000 -> 10000 (measured 8845; the 'once' break 12194) */
/* 25 Dec: Task step = Read / Answer / Use (owner): the info cards walked under Read, where the library rows the tap asks now are. */
/* 26 Dec: a past paper's maker carries its country (tools/cards-gen.js curricula.boards: Edexcel, AQA, OCR... from a country's own chain), so every board paper
   now answers country and the steps after it are asked of it: Task 200000 -> 210000 (measured 200571; 194171 on main without the makers; js/learn.js's
   questions-only rule measured no change, 200571 either way) */
/* 26 Dec: a facet whose words change with the phone's language (country, outOf, yourMark, type) is worked out at each paint, never kept from
   the build's English (pt-BR walk: "of 3" and "United Kingdom" on a pt-BR screen; tools/learn-paths.js, tools/checks/pt-no-english.js): Task 210000 -> 235000 (measured 224975) */
/* 26 Dec: a facet moved only by the reader's language (country, outOf, type; yourMark while no answers) kept with its row by language (js/shell.js detailLang_), and a subject's
   answer kept on the row, shared by every listed copy: Task 235000 -> 210000 (measured 199650; 226171 before) */
/* 26 Dec: the recorded collections and every text of data/texts are library records (owner, owner.json "Taxonomy is knowledge too"): about
   5,100 more rows the first Task and Read ask (the Apocrypha, Mishnah, Fathers ... 3,230 chapters; elements, substances, reactions, manuscripts,
   figures, the timeline, car models 671): Task 210000 -> 380000, Read 10000 -> 15000, TaskAsked 500000 -> 780000, ReadAsked 310000 -> 500000 (measured 368261, 13664, 752379, 479858) */
/* 26 Dec: cut at source, the budgets back as they were: each collection and each writing beyond the Bible is one stand-in at boot, its records a file
   fetched once its step is chosen (tools/split-library.js index.lazy, js/learn.js learnLazyOn_): Task 369499 -> 207375, Read 13622 -> 9284, TaskAsked 755109 -> 468801, ReadAsked 479858 -> 210902 */
const AGAIN_MAX = { Task: 210000, Task2: 8000, Read: 10000, TaskAsked: 500000, Task2Asked: 60000, ReadAsked: 310000, TaskLists: 2, Task2Lists: 1, ReadLists: 1, TaskDecided: 100, Task2Decided: 20, ReadDecided: 20 }; /* a detail's steadiness decided, 15 Dec: 57, 0 and 1 once decided once a detail (shell.js detailSteady_; before: 249,996, 146,994, 61,328, each ask) */ /* screen lists made, 15 Dec: 2, 0 and 0 once a build at a minute keeps its list (shell.js screenAll_; before: 6, 2 and 2) */ /* records asked a detail, 15 Dec: 470,549, 48,996 and 249,246 once a list of the same records keeps its answers across paints (shell.js detailAnswers_; before: 881,660, 841,101, 257,415) */ /* 15 Dec: first Task 179,732, again 8,544, Questions 14,739 once a listed copy keeps its record's row (learn.js listRowOf_) and no library card is asked a detail none answers (shell.js detailAnswers_); before: 514,262, 26,448, 24,193 */
/* THE MINUTE HELD (CI, #2515: a minute turning between two taps made every detail afresh, shell.js detailVer_ keeps them by the minute too):
   the count is of work, so the clock's one part in the key is fixed here; the page's whole clock held stops it opening */
const MINUTE = ['Date', 'now() / 6e4'].join('.'); /* the page's text, read here as text: this check reads no clock */
const COUNT = t => t.replace('const detailOwnNow_ = (f, x) => {', 'const detailOwnNow_ = (f, x) => { window.DN_ = (window.DN_ || 0) + 1;')
  .replace("stuffWho_(USER) + '|' + Math.floor(" + MINUTE + ")", "stuffWho_(USER) + '|' + 0")
  .replace('NEXT_WARM_NOT_ = false;\n', 'NEXT_WARM_NOT_ = true;\n') /* the tap's own work: the look ahead, which now runs beside the person's own tasks too, is not the tap (tools/checks/paused-tap.js) */
  .replace("k = localMinIso_() + '|'", "k = '' + '|'"); /* and the screen list's minute (shell.js screenAll_; CI, 15 Dec: a minute turning mid-tap made a third list) */
const PLANTS = {
  rows: t => COUNT(t).replace('if (k && k.t === t && k.m === m) return k.row;', '').replace('c = !STUFF_BUILDING_ && SCREEN_ALL_.get(b);', 'c = null;'), /* listed rows made afresh, the list made again at each ask (as when the minute turns) */
  turn: t => COUNT(t).replace("stuffWho_(USER) + '|' + 0", "stuffWho_(USER) + '|' + (window.TURN_ = (window.TURN_ || 0) + 1)"), /* the minute turning at every tap, as on CI once */
  decide: t => COUNT(t).replace('let v = STEADY_[4].get(f);', 'let v; STEADY_[4].delete(f);'), /* each ask decides afresh, as before */
  listagain: t => COUNT(t).replace('c = !STUFF_BUILDING_ && SCREEN_ALL_.get(b);', 'c = null;'), /* the screen's list made afresh at every ask, as before */
  asklast: t => COUNT(t).replace('keep = DETAIL_ANS_LAST_.find(', 'keep = false && DETAIL_ANS_LAST_.find('), /* each paint asks its records afresh, as before */
  listsrc: t => COUNT(t).replace("if (e.src) recE_(row).src = e.src;", ''), /* a listed copy's row forgotten, as before */
  once: t => COUNT(t).replace("const o = s.v[i]; return o !== undefined ? o : (s.v[i] = detailOwnNow_(f, x)); }", "return detailOwnNow_(f, x); }"),
  lang: t => COUNT(t).replace('const a = m[lang_()] || (m[lang_()] = []), o = a[i];', 'const a = [], o = a[i];'), /* a language-moved facet worked out afresh at each ask, as before */
  specrow: t => COUNT(t).replace('const sp = h.sp && h.sp.at === k ? h.sp :', 'const sp = false ? h.sp :'), /* a subject asked again at each ask */
  paint: t => COUNT(t).replace("DETAIL_VER_N_++; DETAIL_VER_ = stuffKey_()", "DETAIL_VER_N_++; DETAIL_VER_ = DETAIL_PAINT_ + stuffKey_()"),
};
async function page(plant, file) {
  const SB = require('../lib/site-browser.js'), own = JSON.parse(fs.readFileSync(file, 'utf8'));
  const pg = await SB.open({ as: 'admin', payload: JSON.stringify(Object.assign(JSON.parse(SB.PAYLOAD()), own)), js: PLANTS[plant] || COUNT,
    answer: q => (own.asks && q.action === 'task' && own.asks[q.what + ':' + q.door]) || null,
    ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000, settle: 2000 });
  const n = {};
  for (const step of ['Task', 'clear', 'Task', 'Read']) {
    /* WHOSE FIRST, WHEN THE DOCKET IS IN (tools/checks/made-me-first.js): signed in, Task may ask whose it is before Read; passed by Any, untimed */
    if (step === 'Read' && await pg.evaluate(() => !document.querySelector('#s-stuff [data-do="filter"][data-v="Read"]') && !!document.querySelector('#s-stuff [data-do="filter"][data-f="whose"][data-any]'))) {
      await pg.evaluate(() => document.querySelector('#s-stuff [data-do="filter"][data-f="whose"][data-any]').click()); await SB.settled(pg, { timeout: 60000 }).catch(() => {}); }
    await pg.evaluate(t => { window.DN_ = 0; ANS_ASKED_ = 0; LIST_RUNS_ = 0; DETAIL_DECIDE_N_ = 0; if (t === 'clear') { pathGo_({ t: 'clear' }); return; } const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(e => e.textContent.trim() === t); if (b) b.click(); }, step);
    await SB.settled(pg, { timeout: 60000 }).catch(() => {});
    const k = step + (n[step] != null ? '2' : ''); [n[k], n[k + 'Asked'], n[k + 'Lists'], n[k + 'Decided']] = await pg.evaluate(() => [window.DN_ || 0, ANS_ASKED_, LIST_RUNS_, DETAIL_DECIDE_N_]); /* the records asked a detail too (shell.js detailAnswers_): each paint of a tap asking them all again counts */
    if (plant && Object.keys(AGAIN_MAX).some(q => n[q] > AGAIN_MAX[q])) break; /* a planted page stops at its first count over (caught; the taps after it are not needed) */
  }
  await pg.close(); return n;
}
function run(text, tracked, plant) {
  const file = path.join(os.tmpdir(), 'tap-work-' + process.pid + '.json');
  const d = spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')], { env: Object.assign({}, process.env, { SIGNED_COST_DUMP: file }), encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(file)) return ['the owner-shaped payload was not made: ' + String(d.stderr || d.stdout).slice(0, 300)];
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '', file }, [{ plant: '', file }].concat(module.exports.breaks.map(b => ({ plant: b.p, file })))); /* every page at once */
  try { fs.unlinkSync(file); } catch (e) {}
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('tap-work: details worked out ' + JSON.stringify(o));
  return Object.keys(AGAIN_MAX).filter(k => o[k] > AGAIN_MAX[k]).map(k => k.replace('2', ' again').replace(/Asked|Lists|Decided/, '') + ': ' + o[k] + (/Asked$/.test(k) ? ' records asked a detail' : /Lists$/.test(k) ? ' screen lists made' : /Decided$/.test(k) ? ' details\' steadiness decided' : ' details worked out') + ', over ' + AGAIN_MAX[k]);
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const o = JSON.parse(s); page(o.plant, o.file).then(x => process.stdout.write(JSON.stringify(x), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }); });
}
module.exports = { run, fail: 'a tap as the owner works out again what nothing changed', pass: 'after the first look, a tap as the owner works out only what changed',
  breaks: [{ what: 'every listed row made afresh', p: 'rows' }, { what: 'a record\'s answers asked again every paint', p: 'paint' }, { what: 'a record\'s answers never kept, even on the first look', p: 'once' }, { what: 'the minute turning between taps', p: 'turn' }, { what: 'a listed copy\'s row forgotten', p: 'listsrc' }, { what: 'each paint asking its records afresh', p: 'asklast' }, { what: 'the screen\'s list made afresh at every ask', p: 'listagain' }, { what: 'a detail\'s steadiness decided at every ask', p: 'decide' }, { what: 'a facet moved by the language worked out at each ask', p: 'lang' }, { what: 'a subject worked out at each ask', p: 'specrow' }] };
