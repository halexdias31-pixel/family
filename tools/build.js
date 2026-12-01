#!/usr/bin/env node
/* @family. — tools/build.js THE ONE BUILD (owner, 17 Nov): every generator's run(), in the order each reads what the last wrote, then the bundles, then the stamp. because: small */
/* It writes, then its checks (rule 1.75, owner 17 Nov) fail it if a child or parent would notice something wrong. Run it last, after any change to a source. The backend deploys by the clasp workflow on merge (pullFromGitHub, backend/sync.gs, the fallback). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
/* THE APP WALKS (facet-hues, finder-tags) hold the whole library in jsdom: one re-run with a bigger heap, not a crash at the default. */
const HEAP = '--max-old-space-size=4096';
if (!process.execArgv.some(a => a.startsWith('--max-old-space-size'))) {
  const r = spawnSync(process.execPath, [HEAP, __filename, ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status === null ? 1 : r.status);
}
/* THE STEPS, A–Z: the order they run in is DERIVED (owner queue 29 Nov, 6), never typed. A step that writes declares `io` (module.exports.io =
   { reads, writes }, path globs, `#part` one generated block of a file, `!x` a read it does not take); a step with no `io` is a check, which reads
   everything and writes nothing. A step runs after every step that writes something it reads; ties go A–Z; a cycle is a stop that names it. */
const STEPS = [
  'aliases_gs',   // question-aliases.json -> js/qaliases.js (cards-gen copies it on)
  'oldest-living', // the earliest birth year of anyone alive (owner, 30 Nov): data/settings/oldest-living.json (fetched weekly) -> js/shared.js BIRTH_YEAR_MIN
  'subjects',     // the one subject list (owner, 30 Nov): data/settings/subjects-register.json (Ofqual, fetched weekly) + every subject the data names mapped onto it -> js/shared.js SUBJECTS
  'arbitrary-scan', // the hand-made decisions (owner, 30 Nov): word lists, magic numbers, label maps, per-name branches, hand-*.json in js/, backend/, data/settings/ -> docs/arbitrary.md; CI (--ci) fails if the count rises
  'archive-move', // the personal-archive check (rule 1.75, owner 27 Nov: PERSONAL ARCHIVE): access.gs archive28NovRun_ in the backend vm makes each made-up library card and notepad an Archive entry of its person (title, free fields, text), none dropped or doubled, backup first, old rows gone, a re-run a no-op, no login in the reply; seen by its person and an admin only, a new one its writer's, no draft, declared once in kinds.json; the Library cards tool and the notepad action gone; --prove; fails the build
  'backend-loads', // the backend loads (22 Nov: the site was down): every .gs file run in Apps Script's A–Z order with Google's services stubbed; a top-level line reading a later file's name fails the build
  'build-stamp',  // everything served -> index.html's BUILD_STAMP; last
  'bundle',       // js/ in index.html's order -> bundle/*.js
  'cards-gen',    // js/ (words, aliases) -> js/core.js and backend/constants.gs SHARED, backend/cards-gen.gs
  'concept-web',  // the concept web, drafted (docs/concept-web.md, owner 28 Nov: philosophy first), and the UK country view data/settings/views/uk.json (a row per heading or statement: src as printed, ISCED:stage, concepts): maths ideas (taxonomy.json Maths.ideaNames) and the UK maths statements no idea covers -> data/settings/concepts.json, each concept its statements and its needs (rule (a), level order under one heading, stages and ISCED from data/settings/isced.json), each need its rule and reason, each concept its patterns (the templates its statements are bound to), a statement's concepts permanent; nothing the site loads reads it yet
  'tree-walk',    // Find's whole tree as code (owner, 30 Nov: no browser walk): every path by nextFacet/facetValues, each chip non-empty, each question a real split, each leaf's first card drawn; ~2 min
  'one-input',    // every text box drawn by js/cards-render.js, its autocomplete from the schema's `means` (owner, 1 Dec); a box built elsewhere fails on a rise over main
  'css-rules',    // layout bugs impossible by design (owner, 30 Nov: no browser check): css/*.css read for fixed sizes, literal sizes, clipped text, unbounded pills, covers over the answer, tracks that do not wrap; reports
  'coverage',     // what a learner can practise (owner, 30 Nov): country → subject → level → spec topic, each cell by generator or questions -> docs/coverage.md; always reporting
  'derive',       // the arbitrariness finder (owner, 29 Nov; mechanical, no AI): data/settings/*.json, style.css, js/, backend/ -> docs/derive-queue.md (duplicated facts, hand orders, hand groupings, typed arithmetic, each typed value classed as given (kinds.json `given_by: "person"`), on/off the style.css scale, or unexplained); report-only: edits no source, never fails the build
  'docket-address', // the private address check (rule 1.75, owner 21 Nov; one list 25 Nov night): the plain-text ?docket= address refuses a wrong or missing token, says the card's order, ticks "done shower" and adds "add milk" to the one list; fails the build
  'docket-render',  // the owner's Docket drawn in jsdom from a made-up owner shaped like the real one (owner, 30 Nov: "I open Docket and see nothing"); empty fails the build
  'docket-onelist', // the one-list Docket (rule 1.75, 1.82, owner 25 Nov night): an 8h item back each third (dkOn_, dkTick_), and docketOneList25NovRun_ in the backend vm merges the two lists into one, names only (a slot item its options' names), backup first, a re-run a no-op; proved by mutation; fails the build
  'english-words', // English Appendix 1 (the stored KS1–2 English programme of study) -> data/settings/english-words.json (the spelling lists, affixed words, contractions) and data/settings/qgen-english.json (one template per list, its words in it)
  'facet-hues',   // walks the app over every js/ write above -> TAG_OF, data/facet-graph.json
  'kinds-schema', // kinds.json fields -> data/settings/kinds.schema.json (JSON Schema, owner meta 29 Nov)
  'file-map',     // each file's first `@family. —` line -> docs/file-map.md (the file map, owner 29 Nov)
  'finder-tags',  // walks it again, TAG_OF included -> js/finder-tags.js
  'gen-questions', // data/settings/qgen.json + every data/settings/curriculum/<country>/<subject>.json -> data/questions.json: each mapped template's fixed ten as @family questions, one set per country sub-topic (owner 25 Nov), words in data-private; first, so every later step sees them
  'guest-all',    // the guest check (rule 1.84 by 1.75, owner 28 Nov): signed out, Find holds what a student's does (never anybody's own), a generated maths answer is marked, no save is posted, no price, no admin; --prove breaks each; fails the build
  'kinds',        // data/settings/kinds.json (its facets and card actions) -> js/kinds.js
  'lesson-book', // booking without payments (rule 1.39, 1.75, owner 27-28 Nov): make-it-a-lesson keeps one item, payer and learner see it, a child no price, a guest's request reaches the owner, bank and school holidays skipped, the paid tick admin-only, no payment path for a lesson, the Join button shows the Meet link, a weekly lesson with no end date runs until stopped (owner 29 Nov); booked at once inside the tutor's free time, live bookings moved (backup first, re-run a no-op); --prove; fails the build
  'lesson-money', // through, places, siblings and money from lessons (rule 1.39, 1.75, owner 28 Nov): another company's lesson shows no price and makes no invoice or pay; a place is one private record (address and leave-by to those it is shared with); Online's Meet link the Join button; siblings share one lesson, one date swaps a learner; the invoice on the booking's first day, the tutor's pay from lessons taught, a cancelled lesson on the next invoice, an open-ended @family lesson (no end date, owner 29 Nov) asks for an end date instead of an invoice, nothing stored; --prove breaks each; fails the build
  'one-action-roles', // the no-widening check (rule 1.75, owner 22 Nov: queue step 6): every old action name, alias of a kind:verb item or not, may be called by no tier it could not before (tools/data/action-roles-before.json); fails the build
  'one-name',     // one top-level name, one thing (owner, 30 Nov): js/ and backend/ each one global scope; a name declared twice fails the build
  'one-price',    // the one-price check (rule 1.75, owner 21 Nov): one price formula in js/core-price.js, No preference by openTutors_ (no open_tutor_rate); a hand rate or second sum fails the build
  'one-role',    // the one-role check (rule 1.75, owner 21 Nov): role words, ranks and may_ rules only in settings.json `roles` and data/settings/roles.js; a twin fails the build
  'concept-web-subjects', // the science and English webs, drafted (owner 30 Nov): statements -> concepts, needs by level order and the documents' words -> data/settings/concepts-<subject>.json, docs/concept-web-premises.md
  'permissions',  // -> permissions.json and backend/*.gs blocks
  'profile-roles', // the profile-roles check (rule 1.75, queue 4h): each role's Settings cards held against permissions.json's see rows; a card out of place fails the build
  'qgen-ranges',  // a generator's numbers from the real papers (owner, 30 Nov): each quantity slot's range read from the board questions of its topics -> data/settings/qgen-ranges.json, laid over qgen.json
  'question-render', // what the student sees (owner, 30 Nov): every question's words and figure checked (slots, float noise, -0, raw LaTeX, 1x, choices, impossible values, a figure against its words) -> data/question-render.json, withheld by validate-questions; --browser in CI checks the page
  'spec-formulas', // the government documents' own equations (data/settings/curriculum/<country>/sources, Appendix 1 and 2 of the GCSE science documents) -> data/settings/qgen-derived.json: one template per quantity of each equation, units solved from the equations, one sentence frame, one list of near-miss rules; a hand template asking the same thing retired; first, so gen-questions serves them
  'spec-facts',   // the facts tables (data/chemistry/*.json) -> data/settings/qgen-facts.json: one template per question form, its row picked from the table, and the rules binding each to the statements naming what it asks
  'spec-links',   // questions' spec_ref -> data/spec/aqa-846x.json q: links, data/specs.json; fails on a tag that opens no card
  'split-library', // data/questions.json + data/question-status.json -> data/q/index.json and one slice per subject/level/source (1 Dec: a screen downloads only what it shows)
  'spec-tree',    // the spec reader (owner 26 Nov: a country's spec in, the tree out mechanically): data/settings/curriculum/<country>/sources (the gov.uk PDFs' stored text, layouts as data) -> <country>/headings.json, the generated tree sources/tree-<subject>.json, docs/curriculum-diff-<country>.md (switched live only if tagging and generated questions do not fall) and docs/curriculum-gaps.md (statements rules.json matches to no generator); the stored text its manifest's, the same bytes twice and in a fresh process, every statement matched or listed; --prove breaks each; fails the build
  'taxonomy',     // the one-taxonomy check (rule 1.75, owner 21 Nov): data/settings/taxonomy.json -> js/find-finder.js TAXONOMY; a History paper or topic part outside it, or a subject case in the engine, fails the build
  'files-order',  // every js/*.js into index.html's FILES in dependency order (owner, 30 Nov: no hand list)
  'css-order',    // a css rule must win by its selector, not its place: ties over main's count fail (owner, 30 Nov)
  'tiers',        // kinds.json `tiers` -> shell piece, js/find-finder.js, index.html's LATER/LAZY/OFF
  'validate-questions', // the questions marked by the site's own marker -> data/question-status.json (ok / tutor / broken), marking again only questions whose row or marker code changed
  'wikidata-link', // each concept's Wikidata item (owner 30 Nov: the world's own name for each idea) -> data/settings/wikidata.json; re-queried only when the concepts' names change, offline the stored links stand
  'word-freq',    // data/pdtexts -> data/word-freq.json
  'words',        // words.json -> js/core.js (cards-gen copies it on)
];
const globRe_ = g => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
/* A READ MEETS A WRITE: the same path (either side a glob), and the same part when both name one (a whole-file read meets every part). */
function meets_(r, w) {
  const [rp, rf] = r.split('#'), [wp, wf] = w.split('#');
  return (globRe_(rp).test(wp) || globRe_(wp).test(rp)) && !(rf && wf && rf !== wf);
}
/* A NOT-READ (`!x`) takes away the writes it meets; `!file#part` only that part. */
function order_(names) {
  const io = {};
  names.forEach(n => { const f = path.join(__dirname, n + '.js'); io[n] = fs.existsSync(f) ? (require(f).io || { reads: ['**'], writes: [] }) : { reads: [], writes: [] }; });
  const reads = (n, w) => { const R = io[n].reads, yes = R.filter(r => r[0] !== '!'), no = R.filter(r => r[0] === '!').map(r => r.slice(1));
    return yes.some(r => meets_(r, w)) && !no.some(x => meets_(x, w)); };
  const need = Object.fromEntries(names.map(n => [n, names.filter(m => m !== n && io[m].writes.some(w => reads(n, w)))])), out = [];
  while (out.length < names.length) {
    const next = names.find(n => !out.includes(n) && need[n].every(m => out.includes(m)));
    if (!next) throw new Error('build: the steps\' reads and writes form a loop among ' + names.filter(n => !out.includes(n)).map(n => n + ' (after ' + need[n].filter(m => !out.includes(m)).join(', ') + ')').join('; '));
    out.push(next);
  }
  return out;
}
const ORDER = order_(STEPS);
if (process.argv.includes('--order')) { console.log(ORDER.join('\n')); process.exit(0); }
/* THE FAST SET (owner, 28 Nov: "switch to that now"): a change ships once its own checks pass with these — every step that writes what is served
   (generators, bundles, the stamp) and the few that prove the whole site still starts. `--fast a,b` runs FAST plus the named checks, in ORDER. */
const FAST = ['split-library', 'taxonomy', 'oldest-living', 'subjects', 'arbitrary-scan', 'kinds-schema', 'file-map', 'kinds', 'files-order', 'css-order', 'tiers', 'aliases_gs', 'words', 'cards-gen', 'permissions', 'facet-hues', 'finder-tags', 'derive', 'backend-loads', 'one-name', 'bundle', 'one-action-roles', 'build-stamp', 'coverage', 'question-render', 'css-rules', 'one-input', 'docket-render'];
/* NO PRIVATE WORDS (the deploy runner, LIB_PRIVATE=absent): a step that reads data-private/ is skipped and its committed output served as is. */
const NO_PRIVATE = process.env.LIB_PRIVATE === 'absent' || !fs.existsSync(path.join(__dirname, '..', 'data-private'));
const fastAt = process.argv.indexOf('--fast');
const PICK = fastAt < 0 ? null : new Set(FAST.concat(String(process.argv[fastAt + 1] || '').split(',').filter(Boolean)));
if (PICK) [...PICK].forEach(n => { if (ORDER.indexOf(n) < 0) throw new Error('build --fast: no step ' + n); });
(async () => {
  const t0 = Date.now();
  /* ONE SERVER AND ONE BROWSER PER ENGINE for every browser check (tools/lib/site-browser.js), closed once at the end. */
  const SB = require('./lib/site-browser.js');
  SB.share();
  for (const name of ORDER) {
    if (PICK && !PICK.has(name)) continue;
    const file = path.join(__dirname, name + '.js');
    if (!fs.existsSync(file)) { console.log(name + ': gone, skipped'); continue; }
    if (NO_PRIVATE && ((require(file).io || {}).reads || []).some(r => /^data-private\//.test(r))) { console.log(name + ': skipped, no private words here (its output stays as committed)'); continue; }
    const t = Date.now();
    await require(file).run();
    console.log('  (' + name + ' ' + ((Date.now() - t) / 1000).toFixed(1) + 's)');
  }
  await SB.closeAll();
  console.log('build: done in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  process.exit(0);
})().catch(e => { console.error('build: ' + (e && e.stack || e)); process.exit(1); });
