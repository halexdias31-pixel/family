/* @family. — tools/lib/key-cell.js A KEY IS ITS ANSWER, NOT ITS SCHEME'S PAGE (1 Jan: 14 keys of papers read since, AQA 8582 PE and others,
   held "MARK SCHEME – GCSE PHYSICAL EDUCATION – 8582/2 – JUNE 2025 1 3 . 3 Explain two positive effects …", "Marks for this question: AO3 = 4
   Award one mark for each of the following points …", "Answer key: B – (AO1) …", "B u"; each withheld as a key that does not mark its own answer).
   Run once a paper, on its parts' keys and their questions' words (tools/gen/paper-pdfs.js read), by the scheme's own layout, no word list:
   - a line naming the paper's own code (8582/2, from its id) is the page's header, and the lines under it that come under it on another page
     too (the scheme table's heading, "AO / Question Answers Extra information Mark Spec Ref.", learnt from the paper itself) are the page's head, at a key's end or start too where the header line is not in it (AQA 7357/7367, "Q Marking instructions AO Marks Typical solution");
   - the key's opening lines that are the question's own words, printed again above its answer, go;
   - a leading line that another question's key of the same paper opens with too, its figures aside, and that names the part's own marks
     ("Marks for this question: AO3 = 4" on a 4-mark part), is the scheme's frame for each answer;
   - a key that is one of the question's printed option letters, after a label ("Answer key: B –") or before a stray letter ("B u"), is that letter.
   - an assessment code opening the key ("AO1.1") and a ticked box before its option ("☑ First In First Out") go.
   Nothing is dropped where nothing would be left. tools/checks/key-cell.js */
'use strict';
const PEARSON_HEAD = /\bQuestion[ \t]+Answer[ \t]+Mark[ \t]+Mark scheme\b/, PEARSON_ROW = /^\s*(\S(?:.*?\S)?)[ \t]{2,}(?:SC ?)?[BMPAC]\d{1,2}\b/;
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const masked = s => norm(s).replace(/\d+/g, '#');
/* the paper's own code as its scheme prints it: P-AQA-8582-2506-2 -> 8582/2 (the subject code, then the paper after the date) */
const codeOf = pid => { const p = String(pid || '').split('-'); return p.length > p.indexOf(p.find(x => /^\d{4}$/.test(x))) + 2 ? p.find(x => /^\d{4}$/.test(x)) + '/' + p[p.length - 1] : ''; };
/* the question a part is of: its place's number (3.3 of 3, 9a of 9) */
const qOf = x => (/^\d+/.exec(String(x.place || '')) || [''])[0];
const options = words => new Set((String(words || '').match(/^\s*\(?([A-H])\)?[ \t]+\S/gm) || []).map(l => /([A-H])/.exec(l)[1]));
/* the page's head: the lines that come under the code line on at least two pages, at the same depth, each page's run to its first line no other has */
function headOf(parts, code) {
  const runs = []; parts.forEach(x => { const L = String(x.answer || '').split('\n'); L.forEach((l, i) => { if (code && l.indexOf(code) !== -1) runs.push(L.slice(i + 1).filter(s => s.trim()).map(masked)); }); });
  const head = new Set(); let live = runs;
  for (let d = 0; live.length > 1; d++) { const seen = new Map(); live.forEach(r => seen.set(r[d], (seen.get(r[d]) || 0) + 1));
    const at = new Set([...seen].filter(([l, n]) => l && n > 1).map(([l]) => l)); at.forEach(l => head.add(l)); live = live.filter(r => at.has(r[d])); }
  /* and, where no header line is left to learn it under (the reader took it), the line that ends more than half the paper's keys,
     of two questions or more: the head of the page each answer runs onto (AQA 7356/7366/7367, "Q Marking Instructions AO Marks Typical solution") */
  /* (the same line word for word, figures too, "Mark scheme June 2025"; peeled a line at a time, the head read as the lines above it end too) */
  const keyed = parts.filter(x => x.answer).length;
  /* never a line ending in a mark the paper's parts can score (a levels table's last band, "… fail to address the question 0", AQA 8145): a
     mark band, not the page; a year ("June 2025") is none */
  const most = Math.max(0, ...parts.map(x => Number(x.marks) || 0)), band = l => { const m = /(\d+)$/.exec(l); return !!m && Number(m[1]) <= most; };
  /* and a page's head is a row of the page's columns, three cells or more ("Q   Marking instructions   AO", "J560/06   Mark Scheme   June 2025"): a line of
     words run on is the answers' own (AQA 7182's "Credit other relevant material.", 7172's "This indicative content is not exhaustive …") */
  const inside = new Set(); parts.forEach(x => String(x.answer || '').split('\n').forEach(l => { if (/\S {2,}\S.* {2,}\S/.test(l.trim())) inside.add(norm(l)); }));
  for (let grew = true; grew;) { grew = false; const ends = new Map();
    parts.forEach(x => { const L = String(x.answer || '').split('\n').filter(s => s.trim()); while (L.length > 1 && (head.has(masked(L[L.length - 1])) || head.has(norm(L[L.length - 1])))) L.pop(); const l = L.length > 1 ? norm(L[L.length - 1]) : ''; if (l) (ends.get(l) || ends.set(l, []).get(l)).push(qOf(x)); });
    ends.forEach((q, l) => { if (q.length * 2 > keyed && new Set(q).size > 1 && !head.has(l) && !band(l) && inside.has(l)) { head.add(l); grew = true; } }); }
  return head;
}
function clean(parts, pid) {
  const pearson = parts.some(x => PEARSON_HEAD.test(String(x.answer || ''))); /* (read before the page's head is taken off) */
  const code = codeOf(pid), lines = x => String(x.answer || '').split('\n'), some = L => L.some(s => s.trim()), head = headOf(parts, code);
  /* the page's header and the question's own words, first */
  parts.forEach(x => { if (!x.answer) return; let L = lines(x);
    if (code) { let under = false; const n = L.filter(l => { if (l.indexOf(code) !== -1) return !(under = true); if (!l.trim()) return true; under = under && head.has(masked(l)); return !under; }); if (some(n)) L = n; }
    /* and the page's head where its page's header line is not in this key (a key ending at the page's foot, the next page's head read onto it) */
    const inHead = l => l !== undefined && (head.has(masked(l)) || head.has(norm(l))); while (L.length && some(L.slice(0, -1)) && (inHead(L[L.length - 1]) || !L[L.length - 1].trim())) L = L.slice(0, -1);
    while (L.length && some(L.slice(1)) && (inHead(L[0]) || !L[0].trim())) L = L.slice(1);
    const q = norm(x.words); while (L.length && some(L.slice(1)) && / /.test(norm(L[0])) && q.indexOf(norm(L[0])) !== -1 /* words, not a lone symbol a formula shares */) L = L.slice(1);
    x.answer = L.join('\n').trim(); });
  /* then the frame every answer opens with, where another question's key opens with it too */
  const heads = new Map(); parts.forEach(x => { const l = lines(x).map(s => s.trim()).filter(Boolean)[0]; if (l) (heads.get(masked(l)) || heads.set(masked(l), new Set()).get(masked(l))).add(x); });
  parts.forEach(x => { if (!x.answer) return; let L = lines(x).filter(s => s.trim());
    const framed = l => [...(heads.get(masked(l)) || [])].some(y => y !== x && qOf(y) !== qOf(x)) && x.marks != null && new RegExp('=\\s*' + x.marks + '(?!\\d)').test(l); /* the marks stated after "=" ("AO3 = 4"), as a frame states them; never "Any two from:   2" */
    while (L.length && some(L.slice(1)) && framed(L[0])) L = L.slice(1);
    /* the scheme's assessment column read into the cell first ("AO1.1", "AO3.2  function pop() …": OCR H046) and a ticked box before the
       option it ticks ("☑ First In First Out"): the answer is what follows */
    const cell = l => l.replace(/^\s*(?:AO\d+\.\d+[a-z]?(?=\s+[^\s=:\u2013\u2014-])\s+)+/, ''), alone = l => !cell(l + ' x').replace(/x$/, '').trim(); /* (a code alone on its line, the answer under it) */
    while (L.length > 1 && alone(L[0])) L = L.slice(1);
    if (L.length) { const a0 = cell(L[0]).replace(/^\s*[\u2611\u2612]\s*/, ''); if (a0.trim() || some(L.slice(1))) L = [a0].concat(L.slice(1)).filter((l, i) => i || l.trim()); }
    let a = L.join('\n').trim(); const O = options(x.words);
    const lab = /^[^:\n]+:\s*\(?([A-H])\)?(?:\s*[–—-]|\s*$)/.exec(a), stray = /^\(?([A-H])\)?\s+[a-z]$/.exec(a);
    if (lab && O.has(lab[1])) a = lab[1]; else if (stray && O.has(stray[1])) a = stray[1];
    /* AN ANSWER BOX AFTER "=" KEYED AS ITS SCHEME PRINTS IT (STA KS2 2018 Paper 2 Q21: each part the box "=", its key "1m / =   36", or the
       follow-through "… (147 – 2 × answer for box 1) ÷ 3 / =   25   OR / …"; each could not be marked): a part whose words end at "=" is keyed
       by the value its scheme prints after "=" */
    const box = /(?:^|\s)=\s*$/.test(String(x.words || '')) && a.split('\n').map(l => /^\s*=\s+([-−]?\d[\d.,/]*)\s*(?:OR)?\s*$/.exec(l)).find(Boolean);
    if (box) a = box[1];
    /* A PEARSON SCHEME ROW (1 Jan: 1MA1's keys held the whole row, "4n – 3    B2    for 4n – 3 oe … Accept un = 4n – 3", so 59 keys in 33
       papers were withheld as maths flattened in the guidance, and none could be marked): a scheme whose table heads "Question  Answer  Mark  Mark scheme"
       (Pearson GCSE maths, 1MA1) prints them side by side; its key is the Answer column, the words before the row's first mark code (B2, M1, P1,
       A1, C1, SC B2) on its first line, where those words hold a figure or a letter of maths. tools/checks/key-cell.js */
    const pr = pearson && PEARSON_ROW.exec(a.split('\n')[0]);
    if (pr && /[\dA-Za-z]/.test(pr[1]) && !/^(?:for|or|eg|and)\b/i.test(pr[1].trim())) a = pr[1].trim();
    x.answer = a; });
  return parts;
}
module.exports = { clean, codeOf, options };
