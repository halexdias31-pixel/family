/* @family. — tools/checks/list-unique.js ONE LIST, EACH NUMBER ONCE, EACH QUESTION ONCE (owner, 14 Dec: Task › Maths › KS2 › @family › Question ›
   Geometry – position and direction showed eight cards numbered 1, eight numbered 2 …, and two questions twice): the site's own generated
   questions (tools/lib/qgen.js emit), grouped as the site lists them (by their set's name, one list however many sets share it): within a list
   no question number (with its part) is used twice and no question's words are shown twice; and for every public library row the build
   holds (data/questions.json), within its own paper, a ratchet (PAPER_REPEATS) on numbers its import read without their parts. Planted: each set numbered from 1 again; a repeated question let through. because: owner */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
/* IMPORTED PAPERS' NUMBERS USED TWICE (14 Dec: 254 in 28 papers, AQA 7037 and others: a question's parts read without their letters, so two rows
   say "1"). A ratchet: only ever lower it as those imports are read again with their parts. The site's own lists are held at 0. */
const PAPER_REPEATS = 254;
function lists(rows, words, byPaper) {
  const name = {}, out = [], by = new Map();
  rows.forEach(r => { if (r.kind === 'document') name[r.paper_id] = r.name || r.paper_id; });
  rows.filter(r => r.kind === 'question').forEach(r => { const n = byPaper ? r.paper_id : name[r.paper_id] || r.paper_id, L = by.get(n) || by.set(n, { nums: new Map(), said: new Map() }).get(n);
    const k = String(r.question) + (r.part ? '(' + r.part + ')' : ''); if (r.question != null) { if (L.nums.has(k)) out.push(n + ': number ' + k + ' used twice (' + L.nums.get(k) + ', ' + r.row_id + ')'); else L.nums.set(k, r.row_id); }
    const w = words && words[r.row_id] && String(words[r.row_id].html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (w) { if (L.said.has(w)) out.push(n + ': the same question twice (' + L.said.get(w) + ', ' + r.row_id + '): ' + w.slice(0, 60)); else L.said.set(w, r.row_id); } });
  return out;
}
function run(read, tracked, plant) {
  const p = plant && plant.p; let src = read('tools/lib/qgen.js');
  if (p === 'restart') src = src.replace("question: String(count.get(said.name)),", "question: String(j + 1),");
  if (p === 'repeat') src = src.replace("if (seen.has(said1)) return; seen.add(said1);", "seen.add(said1);");
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'qgen.js')), path.join(ROOT, 'tools', 'lib'));
  const R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'qgen.js')), E = R('./curriculum.js').entries();
  const G = m.exports.emit(undefined, p ? E.filter(e => /maths/.test(e.file)) : E), out = lists(G.rows, G.words).slice(0, 12); /* a planted break on the maths sets alone (time) */
  if (!p) { let pub = null; try { pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'questions.json'), 'utf8')); } catch (e) { /* not built here */ }
    if (pub) { const d = lists((Array.isArray(pub) ? pub : pub.rows || Object.values(pub)).filter(r => !/^P-FAM-GEN/.test(r.paper_id || '')), null, true); /* a paper's own list, its tier a step of its own */
      if (d.length > PAPER_REPEATS) out.push(d.length + ' numbers used twice within an imported paper (at most ' + PAPER_REPEATS + ': lower it as imports give their parts)', ...d.slice(0, 8)); } }
  return out;
}
module.exports = { run, fail: 'a list shows a number twice or the same question twice', pass: 'in every list each number is used once and each question shown once',
  breaks: [{ what: 'each set numbered from 1 again', p: 'restart' }, { what: 'a repeated question let through', p: 'repeat' }] };
