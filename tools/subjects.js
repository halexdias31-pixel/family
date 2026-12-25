#!/usr/bin/env node
/* @step fast — the one subject list (owner, 30 Nov): settings.json subjectsRegister (Ofqual, fetched weekly) + every subject the data names mapped onto it -> js/shared.js SUBJECTS */
/* @family. — tools/subjects.js THE ONE SUBJECT LIST (owner, 30 Nov): from the regulators, never typed. The ladder has two sources:
     KS1–KS3  the DfE national curriculum: its programmes of study (gov.uk's "national-curriculum" collection, "National curriculum in
              England: <subject> programmes of study"), the subject read from each document's address;
     KS4 up   Ofqual's public register: every GCSE, AS and A level available to learners, the subject read from its title
              ("… GCSE (9-1) in Physics A (Gateway Science)" → Physics).
   A DfE subject the register names under a longer title of its own (Citizenship → Citizenship Studies) is that subject; the display
   name is the register's. Off-ladder subjects come from their own regulator or publisher (`OFF_LADDER`, each with its source).
   tools/gen.js writes settings.json subjectsRegister from its card (world:dfe; weekly in CI, .github/workflows/subjects.yml).
   Every build: each subject a question or book is tagged with mapped onto the list mechanically —
     exact (any case); an abbreviation of exactly one listed subject (Maths → Mathematics) is in the list and keeps its name;
     "Subject content – X" → X; a topic name → the one subject that owns the spec-tree nodes of that name (or, for a word, the nodes
     whose words start with it): the nearest ancestor, by parent or id prefix, whose name is a subject, else the subject its source
     document's title names; a generated set tagged with a ladder subject the register splits (English at GCSE) → the one subject its
     statements' documents name (`papers`).
   `short`: the curriculum's own short name where it abbreviates a listed subject (taxonomy.json and the spec trees: Maths), for the KS views.
   No mapping → `unmapped` (docs/arbitrary.md counts it), never guessed. -> js/shared.js SUBJECTS block (both sides). because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged } = require('./lib/gen.js');
const OUT = path.join(ROOT, 'js/shared-subjects.js');
const SUBJECT_AT = /"subject":"([^"]+)"/, BOARD_AT = /"exam_board":"([^"]*)"/; /* a question line's subject and board, as the library writes them */
function trees() {
  const cdir = path.join(ROOT, 'data/settings/curriculum'), out = [];
  fs.readdirSync(cdir).filter(c => fs.statSync(path.join(cdir, c)).isDirectory()).forEach(c => fs.readdirSync(path.join(cdir, c)).filter(f => /\.json$/.test(f)).forEach(f => {
    const t = JSON.parse(fs.readFileSync(path.join(cdir, c, f), 'utf8')); if (!t.nodes) return;
    out.push({ name: f.replace(/\.json$/, ''), docs: t.docs || {}, nodes: Array.isArray(t.nodes) ? t.nodes : Object.keys(t.nodes).map(id => Object.assign({ id }, t.nodes[id])) });
  }));
  return out;
}

/* EVERY SUBJECT THE DATA NAMES, mapped onto the list. */
/* THE LIST AND ITS SHORT NAMES, from the register and the curriculum only (never the questions, which are built from them): what the question
   build reads (tools/lib/library-schema.js SUBJECT_LIST) before SUBJECTS is written. */
function base() {
  const snap = require('./lib/one-settings.js').values().subjectsRegister, reg = Object.keys(snap.subjects), low = s => s.toLowerCase();
  const says = {};
  /* ONE SUBJECT, TWO SOURCES: the DfE's name is the register's when it is the same words, or the start of exactly one register title. */
  const ladder = (snap.dfe || []).map(d => { const same = reg.find(r => low(r) === low(d)); if (same) return same;
    const longer = reg.filter(r => low(r).startsWith(low(d) + ' ')); if (longer.length === 1) { says[d] = longer[0]; return null; } return d; }).filter(Boolean);
  const list = [...new Set(reg.concat(ladder, snap.offLadder.map(o => o.subject)))].sort(), has = new Map(list.map(l => [low(l), l]));
  const abbrev = s => { if (s.length < 4) return null; const st = low(s).replace(/s$/, ''); const c = list.filter(l => low(l) !== low(s) && low(l.split(' ')[0]).startsWith(st.split(' ')[0]) && l.split(' ').length === s.split(' ').length); return c.length === 1 ? c[0] : null; };
  return { snap, reg, low, says, ladder, list, has, abbrev };
}
function shortOf(b, T) { const { has, low, abbrev } = b;
  const short = {};
  Object.keys(require('./lib/one-settings.js').values().taxonomy).filter(k => k[0] !== '_').concat(T.map(t => t.name))
    .forEach(k => { const a = !has.has(low(k)) && abbrev(k); if (a) short[a] = k.replace(/^./, c => c.toUpperCase()); });
  return short; }
const listShort = () => { const b = base(); return { list: b.list, short: shortOf(b, trees()) }; };
function build() {
  const { snap, reg, low, says, ladder, list, has, abbrev } = base();
  const canon = s => has.get(low(s)) || says[s] || abbrev(s);
  const T = trees(), by = {}; T.forEach(t => t.nodes.forEach(n => { by[n.id] = Object.assign({ tree: t }, n); }));
  const clean = s => String(s || '').replace(/^Subject content\s*[–-]\s*/i, '').trim();
  /* THE SUBJECT A SOURCE DOCUMENT'S TITLE NAMES: the longest listed subject in it (whole words), when only one is that long. */
  const named = title => { const hit = list.filter(l => new RegExp('\\b' + l.replace(require('./lib/gen.js').RE_SPECIAL, '\\$&') + '\\b', 'i').test(title || ''));
    const top = hit.filter(h => h.length === Math.max(0, ...hit.map(x => x.length))); return top.length === 1 ? top[0] : null; };
  const ofDocs = n => { const o = [...new Set((n.src || []).map(s => named(((n.tree.docs[s.doc] || {}).title))).filter(Boolean))]; return o.length === 1 ? o[0] : null; };
  const owner = n => { const seen = new Set(); let id = n.id;
    while (id && !seen.has(id)) { seen.add(id); const a = by[id]; if (a && a !== n && canon(clean(a.name))) return canon(clean(a.name));
      id = a && a.parent ? a.parent : id.replace(/\.[^.]*$/, '') === id ? '' : id.replace(/\.[^.]*$/, ''); }
    return ofDocs(n); };
  const nodes = Object.values(by);
  const raw = new Set(), papers = {}, setNodes = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => {
    const m = SUBJECT_AT.exec(l), p = /"paper_id":"([^"]+)"/.exec(l), d = /"dfe":"([^"]+)"/.exec(l);
    if (m) { raw.add(m[1]); if (p) papers[p[1]] = m[1]; }
    if (p && d) (setNodes[p[1]] = setNodes[p[1]] || new Set()).add(d[1].split(/[\s,]+/)[0]);
  });
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data/textbooks.json'), 'utf8')).forEach(b => String(b.subject || '').split(/,\s*/).forEach(s => s.trim() && raw.add(s.trim())));
  const unmapped = [];
  [...raw].sort().forEach(s => {
    if (has.has(low(s)) || says[s] || abbrev(s)) return;
    const c = canon(clean(s)); if (c) { says[s] = c; return; }
    const w = low(s).replace(/s$/, ''), re = new RegExp('\\b' + w.replace(require('./lib/gen.js').RE_SPECIAL, '\\$&'), 'i');
    const named_ = nodes.filter(n => low(clean(n.name)) === low(s)), worded = named_.length ? named_ : nodes.filter(n => re.test(n.name || ''));
    const owners = [...new Set(worded.map(owner).filter(Boolean))];
    if (owners.length === 1) says[s] = owners[0]; else unmapped.push(s);
  });
  /* A SET THE REGISTER SPLITS: its subject a ladder name, its statements' documents naming one register subject instead. */
  const bySet = {};
  Object.keys(papers).forEach(p => { const s = papers[p], nodesOf = [...(setNodes[p] || [])].map(id => by[id]).filter(Boolean); if (!nodesOf.length) return;
    const o = [...new Set(nodesOf.map(ofDocs))]; if (o.length === 1 && o[0] && o[0] !== (canon(s) || s) && (low(o[0]).startsWith(low(s)) || unmapped.includes(s))) bySet[p] = o[0]; });
  /* A TOPIC NAME WHOSE EVERY SET IS PLACED IS MAPPED THROUGH ITS SETS. */
  for (let i = unmapped.length - 1; i >= 0; i--) { const ps = Object.keys(papers).filter(p => papers[p] === unmapped[i]); if (ps.length && ps.every(p => bySet[p])) unmapped.splice(i, 1); }
  /* THE CURRICULUM'S OWN SHORT NAMES (taxonomy.json and the spec trees) that abbreviate exactly one listed subject. */
  const short = shortOf({ has, low, abbrev }, T);
  /* SUBJECTS BELONG TO THEIR MAKER (owner, 25 Dec): under an exam board, the register's name for a subject that board offers (its English
     Language and English Literature apart, as it lists them); under @family (no board), one subject per real distinction: the national
     curriculum's own subject a register subject falls under (English Language -> English), said by its short name (Maths). Each maker's
     names, from the data and the register only (`makers`: board, '' for @family -> stored name -> said). js/view.js subjectOne_. */
  const regBoards = [...new Set(Object.values(snap.subjects).flatMap(v => v.boards || []))];
  const bare = t => String(t || '').split(':')[0].trim().replace(/ [AB]$/, '');
  const sayIn = (m, t) => { const r = canon(t) || t;
    if (!m) { const d = (snap.dfe || []).find(d => low(r) === low(d) || low(r).startsWith(low(d) + ' ')), n = d ? (has.get(low(d)) || d) : r; return short[n] || n; }
    const bs = regBoards.filter(b => b === m || b.split(' ').includes(m)), e = snap.subjects[r];
    return e && (!bs.length || bs.some(b => e.boards.includes(b))) ? r : t; };
  const makers = {}, put = (m, t) => { t = bare(t); if (!t) return; const o = makers[m] = makers[m] || {}; o[t] = sayIn(m, t); };
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => { const m = SUBJECT_AT.exec(l); if (!m) return;
    const b = BOARD_AT.exec(l); put(b ? b[1].trim() : '', m[1]); });
  raw.forEach(t => put('', t)); list.forEach(t => put('', t));
  const body = '/* GENERATED by tools/subjects.js from settings.json subjectsRegister (DfE KS1–KS3, Ofqual KS4 up, off-ladder from their own sources):\n   the one subject list, every other subject name the data uses mapped onto it (`says`), a generated set the register splits (`papers`),\n   the curriculum\'s own short names (`short`); `unmapped` waits for its source. Never edit by hand. */\n'
    + 'const SUBJECTS = ' + JSON.stringify({ list, says, papers: bySet, short, makers, unmapped }) + ';\n'
    + '/* A ROW\'S SUBJECT, ON THE ONE LIST: its set\'s, else its mapped name, else itself. */\nfunction subjectOn_(s, paper) { const t = String(s == null ? \'\' : s).trim(); return (paper && SUBJECTS.papers[paper]) || SUBJECTS.says[t] || t; }\n';
  /* ITS OWN BUILT PIECE (js/shared-subjects.js, never committed: js/.gitignore), found by the shared*.js glob on both sides, so the register's names
     live once, in settings.json, and are never typed again in a tracked file (tools/checks/settings-once.js). */
  writeIfChanged(OUT, body);
  console.log(`subjects: ${list.length} listed, ${Object.keys(says).length} mapped, ${Object.keys(bySet).length} sets placed, ${unmapped.length} unmapped${unmapped.length ? ' (' + unmapped.join(', ') + ')' : ''}`);
  return { list, says, papers: bySet, short, makers, unmapped };
}
async function run() { return build(); }
module.exports = { run, build, listShort };
module.exports.io = { reads: ['data/settings/settings.json', 'data/settings/curriculum/**', 'data/settings/settings.json', 'data/questions.json', 'data/textbooks.json'], writes: ['js/shared-subjects.js'] };
if (require.main === module) Promise.resolve(build()).catch(e => { console.error('subjects: ' + (e.stack || e)); process.exit(1); });
