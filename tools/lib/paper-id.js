/* @family. — tools/lib/paper-id.js ONE PAPER ID (owner, 9 Dec: one path per job): a paper's id is P-[BOARD-]SPEC-YYMM-PAPER (BOARD a
   source's id in capitals, absent for the first sources; SPEC letters and digits with at least one digit); its questions are Q-<the same>-<place>.
   Every reader parses it here; held by tools/checks/paper-id.js. because: owner */
'use strict';
/* (a source's own SPEC may be letters only when the id names its source: ENEM's MT, P-ENEM-MT-2411-2; 27 Dec) */
const BOARD = '(?:([A-Z]+)-)?', SPEC = '([0-9A-Z]*\\d[0-9A-Z]*|(?<=^[PQ]-[A-Z]+-)[A-Z]+)', PAPER = '([0-9A-Z]+)';
const FULL = new RegExp('^P-' + BOARD + SPEC + '-(\\d\\d)(\\d\\d)-' + PAPER + '$'), HEAD = new RegExp('^P-' + BOARD + SPEC + '-\\d{4}-');
const OF_Q = new RegExp('^Q-((?:[A-Z]+-)?(?:[0-9A-Z]*\\d[0-9A-Z]*|(?<=^Q-[A-Z]+-)[A-Z]+)-\\d{4}-[0-9A-Z]+)-');
const fill = m => { if (m) m[1] = m[1] || ''; return m; };
/* [, board ('' none), spec, yy, mm, paper] or null */
const parse = pid => fill(FULL.exec(String(pid || '')));
/* [, board, spec] of an id that starts as a paper's, or null */
const head = pid => fill(HEAD.exec(String(pid || '')));
/* the source id an id names ('' none) */
const board = pid => { const m = /^P-([A-Z]+)-/.exec(String(pid || '')); return m ? m[1] : ''; };
/* the paper a question's id belongs to, or null */
const ofQuestion = qid => { const m = OF_Q.exec(String(qid || '')); return m ? 'P-' + m[1] : null; };
/* ONE PAPER UNDER ANY ID OF ITS SERIES (1 Jan: Pearson 9MA0's "(9MA0/01) Paper 1", held as P-9MA0-2306-01 and named P-9MA0-2306-P1 by
   Medly's layout, so no papers run read its held rows): its board, spec, year, season (a June paper held as 05 or 06) and paper, "P<n>" and
   "0<n>" one paper -- unless `ids` (the ids a list holds) names both, then two (Medly's 9BS0 June 2018: its "P1" Paper 1, its "01" Paper 3,
   each with its own files). `printed`, if given, the paper as its cover prints it (1SC0/1BH). '' where the id is no paper's. tools/checks/paper-key.js */
const key = (pid, printed, ids) => { const m = parse(pid); if (!m) return '';
  let paper = (/\//.test(printed || '') ? String(printed).split('/').pop() : m[5]).toUpperCase();
  const n = /^[P0](\d)$/.exec(paper), twin = n && pid.replace(/-[P0]\d$/, '-' + (paper[0] === 'P' ? '0' : 'P') + n[1]);
  if (n && !(ids && ids.has(pid) && ids.has(twin))) paper = '0' + n[1];
  return [m[1], m[2], m[3], m[4] === '05' ? '06' : m[4], paper].join('|'); };
module.exports = { parse, head, board, ofQuestion, key };
