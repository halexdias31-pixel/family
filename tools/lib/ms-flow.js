/* @family. — tools/lib/ms-flow.js ONE READER OF A MARK SCHEME'S CELL (owner, 9 Dec: one reader, fewer sources of truth). A cell's printed lines
   as rows [answer, extra information, mark] become "point | note; point" (flow). The one place a cell is bounded is
   rowsOfLayout, over pdftotext's layout as the papers' reader (tools/gen/paper-pdfs.js, its only caller) gives it (the hand-run markscheme step
   and its Python cell bounder went, 9 Dec), and keyOf takes a key only where it is sure: one point worth one mark, a short answer, its "allow" notes as
   alternatives; a cell that holds only notes (a matching question's lines drawn, "do not accept more than one line") gives none, so it says
   "Can not be marked yet", never a wrong score. because: owner */
'use strict';
const NOTE = /^(allow |ignore |do not |accept |reject |max |if |must |dependent|MP\d|or$|an answer|scores |the mark|alternative|approach|correct |ecf|award|credit)/i;
const HEAD = /^(Answers|Extra|information|Mark|Marks|AO|\/|Spec\.|Ref\.|Extra information|\s)*$/;
function flow(rows) {
  const pts = [];
  let cur = null;
  for (let [a, e, m] of rows) {
    a = a.replace(/\s*\bAnswers$/, '').trim();
    e = e.replace(/\s*\b(Extra information|Extra|information)$/, '').replace(/^(Extra information|information)$/, '').trim();
    if (HEAD.test(a) && HEAD.test(e) && HEAD.test(m || '')) continue;
    if (a) {
      const fresh = !cur || /^\d/.test((m || '').trim()) || /^(•|any |or$|either|approach|alternative|\(\w+\):?$)/i.test(a) || /[.:]$/.test(cur.a);
      if (fresh) { cur = { a, e: [] }; pts.push(cur); } else cur.a += ' ' + a;
    }
    if (e) {
      if (!cur) { cur = { a: '', e: [] }; pts.push(cur); }
      if (!cur.e.length || NOTE.test(e)) cur.e.push(e); else cur.e[cur.e.length - 1] += ' ' + e;
    }
  }
  return pts.map(p => [p.a, ...p.e].filter(Boolean).join(' | ')).join('; ')
    .replace(/\( +/g, '(').replace(/ +\)/g, ')').replace(/\s+/g, ' ').trim();
}


/* THE TABLE'S OWN FURNITURE: AO and spec columns, RPA and skill tags, the repeated header, the page title, a question's total */
const FURN = /^(?:AO\s*\d.*|AO\s*\/.*|\d+(?:\.\d+){2,}[a-z]?|RPA\s*\d+|[WM]S\s*\d+(?:\.\d+)*|AT\s*\d+|Spec\.?\s*Ref\.?|Question|Answers|Extra information|Marks?|MARK SCHEME\b.*|Total Question \d+.*)$/;
const STOP = /^\s*(?:Question\s{2,}.*Answers|MARK SCHEME\b|Total Question \d)/;
/* A CELL AS PDFTOTEXT LAID IT OUT (its first line may have lost its question number) to rows [answer, extra, mark]: each line split where 2 or
   more spaces stand; furniture dropped; a lone 1-2 digit figure (or 5–6) is the mark; a piece that opens as a note (allow, ignore, do not …)
   is extra information; of the rest, the first piece of a line is the answer where it starts in the answer column (the leftmost column the
   cell's later lines use), else extra information. Reading stops at the next table header or page title. */
function rowsOfLayout(text) {
  const lines = String(text || '').split('\n'), out = [], segs = [];
  for (const l of lines) { if (STOP.test(l)) break; const s = []; l.replace(/\S+(?: \S+)*/g, (m, at) => { s.push({ t: m.trim(), at }); return m; }); segs.push(s); }
  const MARK = /^\d{1,2}(?:[–-]\d{1,2})?$/, later = segs.slice(1).map(s => s.filter(x => !FURN.test(x.t) && !MARK.test(x.t))).filter(s => s.length).map(s => s[0].at), col = later.length ? Math.min(...later) : 0;
  segs.forEach((s, i) => { let a = '', e = [], m = '';
    s.forEach((x, k) => { if (MARK.test(x.t) && (k > 0 || (i > 0 && x.at > col + 20))) { m = x.t; return; } if (FURN.test(x.t)) return;
      if (NOTE.test(x.t)) { e.push(x.t); return; }
      if (!a && !e.length && (i === 0 || x.at <= col + 3)) a = x.t; else e.push(x.t); });
    if (a || e.length || m) out.push([a, e.join(' '), m]); });
  return out;
}
/* A SURE KEY from a cell's flow: one printed line, one point, one mark, its answer at most three words with no bracket, "…", "any" or "or", its "/" its own
   alternatives, each "allow X" note an alternative too (X as short and plain); an "ignore" note changes nothing; any other note (do not
   accept, max, if …) or more than one point: no key. Returns { answer, accept } or null. `inQ`: for a tick-box, a test that a key is one of the question's own printed options. */
const PLAIN = s => /^[^()[\]…/;|]{1,40}$/.test(s) && s.split(/\s+/).length <= 3 && !/\b(?:any|or|and|either|max|e\.g)\b/i.test(s)
  && (!/\d/.test(s) || /^-?\d+(?:\.\d+)?(?::\d+)?$/.test(s)); /* a number bare (or a ratio): a number with a unit or words is the marker's, not a typed key */
function keyOf(rows, marks, inQ) {
  /* one printed line only: its answer, its mark, at most its own notes beside it; any other line (an alternative or a note set below, a list's
     marking, a stray figure) and the cell is not sure */
  if (rows.length !== 1 || !rows[0][0] || !/^1$/.test(String(rows[0][2]).trim())) return null;
  const f = flow(rows); if (!f || /;/.test(f) || +marks !== 1) return null;
  const [a, ...notes] = f.split(' | ').map(x => x.trim()); if (!a) return null;
  const alts = a.split(/\s+\/\s+/).map(x => x.trim());
  for (const n of notes) { if (/^ignore\b/i.test(n)) continue; const m = /^allow\s+(.+)$/i.exec(n); if (!m) return null; alts.push(...m[1].split(/\s+\/\s+/).map(x => x.trim())); }
  if (!alts.every(PLAIN)) return null;
  if (inQ && !inQ(alts[0])) return null;
  return { answer: alts[0], accept: alts.length > 1 ? 'rule: points max 1; ' + alts.join(' / ') : '' };
}
/* AN AQA 8525 CELL (computer science: Question | Part | Marking guidance | Total marks; owner, 9 Dec: a closed answer is sure): a one-mark
   "Mark is for AO…  1" cell whose only body is one answer line closed by ";" and its notes. A multiple choice ("R. if more than one lozenge
   shaded" its only note) is its letter: "C  10;" is C. One exact line with no space in it ("11;", "LEN(film);"), with no note but "I. Case",
   is that line. Anything else (alternatives "/" or "//", "A." accepts, "I. minor spelling errors", a space a typed answer may set otherwise,
   two marks): null, so it says "Can not be marked yet", never a wrong score. */
const CS_HEAD = /^Mark is for AO\d\b[^\n]*?\s{2,}1\s*$/, CS_FURN = /^(?:Total|marks|Question\s+Part\b.*|MARK SCHEME\b.*|\d{1,3})$/;
function keyOf8525(text, marks) {
  if (+marks !== 1) return null;
  const L = String(text || '').split(/\n|\f/).map(l => l.trim()).filter(Boolean);
  if (!L.length || !CS_HEAD.test(L[0])) return null;
  const body = L.slice(1).filter(l => !CS_FURN.test(l)), notes = body.filter(l => /^[RIA]\.\s/.test(l)), ans = body.filter(l => !/^[RIA]\.\s/.test(l));
  if (ans.length !== 1 || !/;$/.test(ans[0])) return null;
  const a = ans[0].slice(0, -1).trim(), loz = notes.length === 1 && /^R\.\s+if more than one lozenge shaded$/i.test(notes[0]);
  if (loz) { const m = /^([A-F])\s+\S/.exec(a); return m && !/\s\/\s|\/\//.test(a) ? { answer: m[1], accept: '' } : null; }
  if (!notes.every(n => /^I\.\s+case$/i.test(n))) return null;
  return /^(?:-?\d+(?:\.\d+)?|[A-Za-z_][\w.]*(?:\([\w.,]*\))?)$/.test(a) && a.length <= 40 ? { answer: a, accept: '' } : null;
}
module.exports = { flow, rowsOfLayout, keyOf, keyOf8525, NOTE, HEAD };
