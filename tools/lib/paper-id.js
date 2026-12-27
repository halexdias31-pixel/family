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
module.exports = { parse, head, board, ofQuestion };
