#!/usr/bin/env node
/* @step fast — what a learner can practise (owner, 30 Nov): country → subject → level → spec topic, each cell by generator or questions -> docs/coverage.md; always reporting */
/* @family. — tools/coverage.js WHAT A LEARNER CAN PRACTISE, ALWAYS REPORTING (owner, 30 Nov: "every topic reachable and every question
   practisable, all derived"). The grid is derived, never typed: country → subject → level → spec topic, from every tree the spec reader writes
   (data/settings/curriculum/<country>/<subject>.json `nodes`, each leaf with its `levels`), and the school subjects the library teaches at
   KS1–KS4 (data/textbooks.json `keystage`) that have no tree yet. A cell is practisable by
     a generator  the tree's `templates` names a qgen skill for the leaf whose questions are in Find's pool (tools/lib/find-pool.js) (wired by tools/spec-tree.js from data/settings/curriculum/rules.json)
                  and the leaf's level is one the tree generates at (`gen.level`);
     a paper      questions of data/questions.json tagged with the leaf itself (`dfe`; strict: a sub-topic tag covers no statement) that are not broken (data/question-status.json).
   Out: docs/coverage.md (generated: the summary per country, subject and level, then each gap); the summary also on stdout, and in CI's run
   summary. THE GENERATOR QUEUE: a gap whose statement a rule matches is wired by spec-tree on the next build; the rest are listed here, by
   subject, for a generator family to be written. Nothing here is filled by hand. because: should.grow (what a person can practise, made known) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'coverage.md');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const LEVELS = /^(KS1|KS2|KS3|KS4|GCSE)/;
/* A GENERATOR COVERS A CELL ONLY WHEN FIND HOLDS ITS QUESTIONS (owner, 30 Nov: only what a student can reach). */
const FP = require('./lib/find-pool.js');

function run() {
  const status = (J('data/question-status.json').status) || {};
  /* THE QUESTIONS PER LEAF: a practisable question counts once under every node it names */
  const per = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => {
    const m = require('./lib/patterns.js').ROW_ID_JSON.exec(l); if (!m || !require('./lib/patterns.js').KIND_QUESTION_JSON.test(l) || require('./lib/patterns.js').INACTIVE_JSON.test(l)) return;
    if (status[m[1]] === 'broken') return;
    const d = require('./lib/patterns.js').DFE_JSON.exec(l); if (!d) return;
    d[1].split(/[\s,]+/).filter(Boolean).forEach(n => { per[n] = (per[n] || 0) + 1; });
  });
  const cdir = path.join(ROOT, 'data/settings/curriculum'), rows = [], gaps = [];
  const countries = fs.readdirSync(cdir).filter(c => fs.statSync(path.join(cdir, c)).isDirectory()).sort();
  const treed = new Set();
  countries.forEach(country => fs.readdirSync(path.join(cdir, country)).filter(f => /\.json$/.test(f)).sort().forEach(f => {
    const t = JSON.parse(fs.readFileSync(path.join(cdir, country, f), 'utf8'));
    if (!t.nodes) return;
    const subject = f.replace(/\.json$/, ''); treed.add(subject);
    const nodes = Array.isArray(t.nodes) ? t.nodes : Object.keys(t.nodes).map(id => Object.assign({ id }, t.nodes[id]));
    const genAt = new Set((t.gen && t.gen.level) || []), tpl = t.templates || {};
    /* STRICT, BY STATEMENT (30 Nov): a question counts only for the statement it names; one tagged at a sub-topic covers no statement under it */
    const under = id => per[id] || 0;
    const cell = {};
    nodes.filter(n => Array.isArray(n.levels) && n.levels.length).forEach(n => n.levels.filter(l => LEVELS.test(l)).forEach(level => {
      const c = cell[level] || (cell[level] = { country, subject, level, topics: 0, gen: 0, paper: 0, none: 0 });
      c.topics++;
      const g = !!(tpl[n.id] && tpl[n.id].some(x => FP.reach(n.id, x, (t.gen || {}).row_prefix)) && genAt.has(level)), p = under(n.id);
      if (g) c.gen++; if (p) c.paper++;
      if (!g && !p) { c.none++; gaps.push({ country, subject, level, id: n.id, name: String(n.name || '').replace(/\s+/g, ' ').trim() }); }
    }));
    Object.keys(cell).sort().forEach(k => rows.push(cell[k]));
  }));
  /* THE SUBJECTS TAUGHT WITH NO TREE YET: every topic a gap until its government document is read */
  const taught = {};
  J('data/textbooks.json').forEach(b => { if (/^KS[1-4]$/.test(String(b.keystage))) String(b.subject).split(/,\s*/).forEach(s => { taught[s.trim()] = taught[s.trim()] || new Set(); taught[s.trim()].add(b.keystage); }); });
  const root = s => s.toLowerCase().replace(/^english.*$/, 'english').replace(/^(biology|chemistry|physics)$/, 'science');
  const untreed = [...new Set(Object.keys(taught).map(root))].filter(s => !treed.has(s) && /^(maths|english|science)$/.test(s)).sort();
  const line = r => '| ' + [r.country, r.subject, r.level, r.topics, r.gen, r.paper, r.topics - r.none, r.none].join(' | ') + ' |';
  const sum = {};
  rows.forEach(r => { const s = sum[r.subject] || (sum[r.subject] = { topics: 0, none: 0 }); s.topics += r.topics; s.none += r.none; });
  const md = ['# What a learner can practise', '',
    'GENERATED by tools/coverage.js on every build — never edit by hand. Each spec topic at each level, practisable by a generator (the tree\'s `templates`) or by questions tagged with that statement itself (strict) that are not broken. The gaps feed the generator queue: a statement data/settings/curriculum/rules.json matches is wired by tools/spec-tree.js; the rest wait for a generator family.', '',
    '| Country | Subject | Level | Topics | By generator | By questions | Practisable | Gaps |', '|---|---|---|---|---|---|---|---|']
    .concat(rows.map(line), untreed.map(s => '| uk | ' + s + ' | KS1–KS4 | no tree yet | | | 0 | all |'), ['',
      '## Gaps by subject', ''], Object.keys(sum).sort().map(s => '- ' + s + ': ' + sum[s].none + ' of ' + sum[s].topics + ' topic-levels'),
      untreed.map(s => '- ' + s + ': no spec tree yet (the government\'s programme of study is not read)'), ['']);
  let at = '';
  gaps.forEach(g => { const h = g.country + ' — ' + g.subject + ' — ' + g.level; if (h !== at) { md.push('', '## ' + h, ''); at = h; } md.push('- `' + g.id + '` ' + g.name); });
  fs.writeFileSync(OUT, md.join('\n') + '\n');
  const say = 'coverage: ' + Object.keys(sum).sort().map(s => s + ' ' + (sum[s].topics - sum[s].none) + '/' + sum[s].topics).join(', ')
    + (untreed.length ? '; no tree: ' + untreed.join(', ') : '') + ' (topic-levels practisable; gaps in docs/coverage.md)';
  console.log(say);
  rows.forEach(r => console.log('  ' + [r.subject, r.level].join(' ').padEnd(28) + String(r.topics - r.none).padStart(4) + ' / ' + r.topics));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.slice(0, 6 + rows.length + untreed.length).join('\n') + '\n');
  return { rows, gaps, untreed };
}
if (require.main === module) run();
module.exports = { run };
module.exports.io = { reads: ['data/questions.json', 'data/question-status.json', 'data/settings/curriculum/**', 'data/textbooks.json'], writes: ['docs/coverage.md'] };
