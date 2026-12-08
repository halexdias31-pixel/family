/* @family. — js/shared-print.js PRINT AND POST, THE PART BOTH SIDES RUN (owner, 6 Dec: docs/print-post.md; owner, 8 Dec: docs/features.md — no
   payments by users; the owner approves each order on his Docket and pays through his own Lulu account; children never see prices). A Finder
   selection is the order: its papers, by paper id, each with the question rows in view ({ id, marks }). Its key, its binding and the four words a requester
   sees are worked out here once, so the phone and the backend (backend/files.json takes js/shared*.js by the glob) never disagree.
   Pure: no screen, no sheet, no network. because: should.once */
const PRINT_ = () => (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.print) || {};
/* A SELECTION'S PAPERS: each record with a paper id, grouped by it in the order met, its rows' ids in order. Records without one (a task, a
   book) are not printed. A paper's name is the first one its rows give. */
function printPapersOf_(items) {
  const at = {}, out = [];
  [].concat(items || []).forEach(x => { const p = x && x.paper_id != null ? String(x.paper_id) : ''; const id = x && x.row_id != null ? String(x.row_id) : '';
    if (!p || !id) return;
    if (!at[p]) { at[p] = { paper: p, name: String(x.name || x.title || p).slice(0, 120), rows: [] }; out.push(at[p]); }
    if (!at[p].rows.some(r => r.id === id)) at[p].rows.push({ id, marks: Number(x.marks) || 0 }); });
  return out;
}
/* THE SELECTION'S KEY: its paper ids sorted, and whether it carries the mark schemes; the same selection asked twice is one key, so its status
   shows on it (a short FNV-1a hash, base 36). */
function printKey_(papers, ms) {
  const s = [].concat(papers || []).map(p => String(p && p.paper != null ? p.paper : p)).sort().join('|') + (ms ? '+ms' : '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}
/* THE BINDING BY PAGE COUNT (spec): coil up to coilMaxPages, perfect bound beyond; null over the cap or under one page. */
function printBinding_(pages) {
  const P = PRINT_(), n = Number(pages) || 0;
  if (n < 1 || n > (P.capPages || 0)) return null;
  return n <= (P.coilMaxPages || 0) ? 'coil' : 'perfect';
}
/* WHAT THE REQUESTER IS TOLD (owner, 8 Dec): requested, approved, printing, posted; or declined. Lulu's own status names, read into these
   (Lulu's API documentation: CREATED, UNPAID, PAYMENT_IN_PROGRESS, PRODUCTION_DELAYED, PRODUCTION_READY, IN_PRODUCTION, SHIPPED, REJECTED, CANCELED). */
const PRINT_STEPS = ['requested', 'approved', 'printing', 'posted', 'declined'];
function printStepOf_(lulu) {
  const s = String(lulu || '').toUpperCase();
  if (s === 'SHIPPED') return 'posted';
  if (s === 'IN_PRODUCTION' || s === 'PRODUCTION_READY' || s === 'PRODUCTION_DELAYED') return 'printing';
  if (s === 'REJECTED' || s === 'CANCELED' || s === 'CANCELLED' || s === 'ERROR') return 'declined';
  return s ? 'approved' : 'requested';
}
