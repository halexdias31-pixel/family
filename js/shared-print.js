/* @family. — js/shared-print.js PRINT AND POST, THE PART BOTH SIDES RUN (owner, 6 Dec: docs/print-post.md; owner, 8 Dec: data/settings/owner.json — no
   payments by users; the owner approves each order on his Docket and pays through his own Lulu account; children never see prices). A Finder
   selection is the order: its papers, by paper id, each with the question rows in view ({ id, marks }). Its key, its binding and the four words a requester
   sees are worked out here once, so the phone and the backend (backend/files.json takes js/shared*.js by the glob) never disagree.
   Pure: no screen, no sheet, no network. because: should.once */
/* The longest paper name a pack or an emailed sheet carries (backend/print-post.gs reads it too). § */
const PRINT_SHARED_ = { nameMax: 120 };
const PRINT_ = () => (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.print) || {};
/* A SELECTION'S PAPERS: each record with a paper id, grouped by it in the order met, its rows' ids in order. Records without one (a task, a
   book) are not printed. A paper's name is the first one its rows give. */
function printPapersOf_(tasks) {
  const at = {}, out = [];
  [].concat(tasks || []).forEach(x => { const p = x && x.paper_id != null ? String(x.paper_id) : ''; const id = x && x.row_id != null ? String(x.row_id) : '';
    if (!p || !id) return;
    if (!at[p]) { at[p] = { paper: p, name: String(x.name || x.title || p).slice(0, PRINT_SHARED_.nameMax), rows: [] }; out.push(at[p]); }
    { const n = Math.floor(Number(x.pages)); if (n > 0 && !(at[p].pages >= n)) at[p].pages = n; } /* the paper's own PDF page count (its joined `pages`) */
    if (!at[p].rows.some(r => r.id === id)) at[p].rows.push({ id, marks: Number(x.marks) || 0 }); });
  return out;
}
/* THE SELECTION'S KEY: its paper ids sorted, and whether it carries the mark schemes; the same selection asked twice is one key, so its status
   shows on it (a short FNV-1a hash, base 36). */
function printKey_(papers, ms) {
  const s = [].concat(papers || []).map(p => String(p && p.paper != null ? p.paper : p)).sort().join('|') + (ms ? '+ms' : '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(TEXT_.idBase);
}
/* A BUNDLE'S PAGES AND PRICE (owner, 26 Dec: past paper bundles; data/settings/owner.json): a bundle is a Finder selection's papers, never a typed
   list; each paper's pages are the real paper's: its PDF's page count (`pages`, joined from the paper's row), else its questions laid out as
   printed (print.questionLines for each question's head, print.linesPerMark answer lines a mark, print.linesPerPage a page, and a front page;
   owner, 26 Dec: a full AQA Biology paper is never "2 pages"); each paper from a new page, at least print.minPages in all; and
   its price from its pages by the Ledger's config rows (print_rate_per_page, print_minimum, postage_flat: read, never written here): the larger
   of pages x rate and the minimum, then one postage for the whole bundle. No rate set: null, said "Price to be set". tools/checks/print-bundle.js */
function printPagesOf_(papers) {
  const P = PRINT_(), page = Math.max(1, Number(P.linesPerPage) || 1), head = Number(P.questionLines) || 0, per = Number(P.linesPerMark) || 0;
  const laid = p => 1 + Math.ceil(((p && p.rows) || []).reduce((a, r) => a + head + per * (Number(r.marks) || 0), 0) / page);
  const n = [].concat(papers || []).reduce((a, p) => a + (p && p.pages > 0 ? p.pages : laid(p)), 0);
  return n ? Math.max(n, Number(P.minPages) || 1) : 0;
}
function printPriceOf_(pages, vars) {
  const K = PRINT_().priceRows || {}, v = k => { const x = parseFloat(vars && vars[K[k]]); return isFinite(x) && x >= 0 ? x : null; }, rate = v('rate');
  if (!pages || rate == null || rate <= 0) return null;
  return Math.round((Math.max(pages * rate, v('minimum') || 0) + (v('postage') || 0)) * 100) / 100;
}
/* THE BINDING BY PAGE COUNT (spec): coil up to coilMaxPages, perfect bound beyond; null over the cap or under one page. */
function printBinding_(pages) {
  const P = PRINT_(), n = Number(pages) || 0;
  if (n < 1 || n > (P.capPages || 0)) return null;
  return n <= (P.coilMaxPages || 0) ? 'coil' : 'perfect';
}
/* WHAT THE REQUESTER IS TOLD (owner, 8 Dec): requested, approved, printing, posted; or declined. Lulu's own status names, read into these
   (Lulu's API documentation: CREATED, UNPAID, PAYMENT_IN_PROGRESS, PRODUCTION_DELAYED, PRODUCTION_READY, IN_PRODUCTION, SHIPPED, REJECTED, CANCELED). */
const PRINT_STEPS = SHARED_SETTINGS.print.steps;
/* AN ORDER STILL OPEN: each step before it is posted (in PRINT_STEPS' order), never listed again. */
const PRINT_OPEN = PRINT_STEPS.slice(0, PRINT_STEPS.indexOf('posted'));
function printStepOf_(lulu) {
  const s = String(lulu || '').toUpperCase();
  if (s === 'SHIPPED') return 'posted';
  if (s === 'IN_PRODUCTION' || s === 'PRODUCTION_READY' || s === 'PRODUCTION_DELAYED') return 'printing';
  if (s === 'REJECTED' || s === 'CANCELED' || s === 'CANCELLED' || s === 'ERROR') return 'declined';
  return s ? 'approved' : 'requested';
}
/* AN HTML CARD AS PLAIN LINES (the PDF's words, an email's text part): blocks and <br> are new lines, tags dropped, references read
   (js/shared-text.js HTML_ENT). An emailed sheet's text part. */
function printText_(html) {
  return String(html == null ? '' : html).replace(/<\s*(br|\/p|\/div|\/li|\/tr|\/h\d)\b[^>]*>/gi, '\n').replace(/<li\b[^>]*>/gi, '- ').replace(/<\/t[dh]>/gi, ' ')
    .replace(/<[^>]+>/g, '').replace(new RegExp(HTML_ENTITY_REF_RE.source, 'gi'), (m, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? TEXT_.hex : 10))
      : (HTML_ENT[e] != null ? HTML_ENT[e] : m)).split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

/* ---------- EMAIL A SHEET (owner, 8 Dec, queue 3: docs/owner-queue.md): the owner sends any Finder selection of papers or worksheets to a
   student, under the card's Share (js/learn.js sheetPills_). The email reproduces the sheet (numbered questions with their marks, fractions
   and powers set as on the site, tables, a working box and an answer line each), asks for the answers one per line, credits the source and
   carries the printable PDF (backend/print-post.gs, never with the mark scheme). The entry is marked by the one marker (js/mark-levels.js
   markAnswer_, the site's one marker) and kept as an answer in the site is. Pure here: the backend (backend/email-sheet.gs) sends and reads. because: should.once */
/* WHAT OF A QUESTION THE EMAIL SHOWS: these details of its words alone (kinds.json question form.parts.before, its words), never what marks it
   (kinds.json question answer: key, accept, unseen): the key cannot reach a child because it is never read. */
const SHEET_SHOWS = ['lead', 'html'];
/* THE SUBJECT'S TAG: a entry keeps it, so the entry finds its send. */
const SHEET_TAG = /\[ES([a-z0-9]{4,24})\]/i;
const sheetTag_ = id => '[ES' + id + ']';
/* AN EMAIL READS NO STYLESHEET: each look js/shared-typeset.js gives (css/030-card.css .frac, .vec) said inline, a table ruled. */
const SHEET_LOOKS = { frac: 'display:inline-block;vertical-align:middle;text-align:center;line-height:1.1;margin:0 2px',
  'frac-n': 'display:block;padding:0 2px', 'frac-d': 'display:block;padding:0 2px', 'frac-s': 'display:block;font-size:0;line-height:0;height:0;overflow:hidden;border-top:1px solid currentColor',
  'frac-ix': 'display:inline-block;vertical-align:super;text-align:center;font-size:70%;line-height:1', 'frac-ix-n': 'display:block', 'frac-ix-d': 'display:block', 'frac-mixed': 'white-space:nowrap',
  vec: 'display:inline-block;vertical-align:middle;text-align:center;line-height:1.1;border-left:1px solid currentColor;border-right:1px solid currentColor;border-radius:6px;padding:0 4px', 'vec-e': 'display:block' };
const SHEET_RULE = '1px solid currentColor';
/* A HANDLER IN MARKUP (on…=): taken out of anything sent on (an email here, the printed copy: backend/print-post.gs printSafePure_). */
const HTML_ON_RE = /\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
/* A CARD'S HTML FOR AN EMAIL: nothing that could run, pictures from the site's address, typeset (typeset_), its looks inline, tables ruled. */
function sheetInline_(html, base) {
  const s = String(html == null ? '' : html).replace(/<(script|style|iframe|object|embed|form)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<(script|iframe|object|embed|input|button)\b[^>]*>/gi, '')
    .replace(HTML_ON_RE, '')
    .replace(/(<img\b[^>]*\bsrc\s*=\s*["'])(?!https?:|data:)\/?([^"']*)/gi, (m, a, p) => a + String(base || '') + p);
  return typeset_(s).replace(/class="([\w-]+)"/g, (m, c) => (SHEET_LOOKS[c] != null ? 'style="' + SHEET_LOOKS[c] + '"' : m))
    .replace(/<table\b(?![^>]*style=)/gi, '<table style="border-collapse:collapse;margin:4px 0"').replace(/<(td|th)\b(?![^>]*style=)/gi, '<$1 style="border:' + SHEET_RULE + ';padding:2px 6px;text-align:center"');
}
/* THE SHEET'S QUESTIONS, numbered 1 to N across its papers in order: each { n, id, key (the answer's key on the done record, js/learn.js
   learnWire_), marks, c (its words) }. */
const sheetRows_ = (papers, content) => { let n = 0; return [].concat(...[].concat(papers || []).map(p => (p.rows || []).map(r => ({ n: ++n, id: r.id, key: 'q:' + r.id, marks: Number(r.marks) || 0, paper: p.name, c: (content || {})['q:' + r.id] || null })))); };
/* THE EMAIL'S PARTS (backend/email.gs emailOf_ frames them): one card per question, its text and its html. `say(w, vars)` gives the words
   (words.json sheet-*), `base` the site's address for pictures. */
function sheetEmailPure_(papers, content, say, base) {
  const P = PRINT_(), cards = sheetRows_(papers, content).map(q => {
    const body = q.c ? SHEET_SHOWS.map(f => q.c[f]).filter(v => v != null && String(v).trim() !== '') : [], ms = q.marks ? ' (' + say(q.marks === 1 ? 'one-mark' : 'n-marks-say', { n: q.marks }) + ')' : '';
    const html = '<div style="margin:0 0 18px;padding:0 0 12px;border-bottom:1px solid currentColor"><p style="margin:0 0 6px"><b>' + q.n + '.</b>' + ms + '</p>'
      + (body.length ? body.map(h => '<div style="margin:0 0 6px">' + sheetInline_(h, base) + '</div>').join('') : '<p>' + say('sheet-missing') + '</p>')
      + '<p style="margin:6px 0 2px;font-size:small">' + say('sheet-working') + '</p><div style="border:' + SHEET_RULE + ';height:' + (24 * Math.max(2, q.marks * (P.linesPerMark || 2))) + 'px"></div>'
      + '<p style="margin:8px 0 0">' + say('answer-place') + ' ' + q.n + ') ____________________</p></div>';
    return { text: q.n + '.' + ms + '\n' + (body.length ? body.map(printText_).join('\n') : say('sheet-missing')) + '\n' + say('answer-place') + ' ' + q.n + ') ', html };
  });
  return { cards, n: cards.length };
}
/* A REPLY'S ANSWERS BY NUMBER: "1) 9", "1. 9", "1: 9", "Q1 9" or "Question 1: 9"; with no numbered line, each line in turn is the next
   answer. The quoted email (lines from "On … wrote:", "From:", or starting ">") is not the entry. */
function sheetEntryPure_(text) {
  const mine = [];
  for (const l of String(text == null ? '' : text).replace(/\r/g, '').split('\n')) {
    if (/^\s*On\b.*\bwrote:\s*$/.test(l) || /^\s*-{2,}\s*Original Message/i.test(l) || /^\s*From:\s/.test(l) || /^\s*Sent from my\b/i.test(l)) break;
    if (!/^\s*>/.test(l) && l.trim()) mine.push(l.trim());
  }
  const NUM = /^(?:q(?:uestion)?\s*)?(\d{1,3})\s*(?:[):]|\.(?=\s|$)|\s+(?=\S))\s*(.*)$/i, out = {};
  const numbered = mine.filter(l => NUM.test(l));
  if (numbered.length) numbered.forEach(l => { const m = NUM.exec(l); if (m[2].trim()) out[+m[1]] = m[2].trim(); });
  else mine.forEach((l, i) => { out[i + 1] = l; });
  return out;
}
/* EACH ANSWER MARKED BY THE SITE'S ONE MARKER (js/mark-levels.js markAnswer_, as js/learn.js learnMarkOf_ marks a typed answer): right or
   wrong where it is sure; `sent` (never a made-up verdict: "Can not be marked yet") for a drawn answer or where the marker is not sure. `D` the
   marking data (the backend's from backend/cards-gen.gs MARK_DATA, backend/email-sheet.gs sheetMarkData_), so it marks exactly as the site. */
function sheetMarkPure_(papers, content, answers, A, D) {
  const a = A || { key: 'answer', accept: 'accept', or: '|' };
  return sheetRows_(papers, content).filter(q => answers[q.n] != null && String(answers[q.n]).trim()).map(q => {
    const c = q.c || {}, given = String(answers[q.n]).trim(), drawn = !!c.draw_answer || /^(drawing|annotate)$/i.test(String(c.answer_type || ''));
    const ok = drawn ? null : markAnswer_(c, given, 'sent', a, D || null);
    return { n: q.n, id: q.id, key: q.key, label: q.paper, given, verdict: ok === true ? 'right' : ok === false ? 'wrong' : 'sent' };
  });
}
