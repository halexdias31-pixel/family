/* @family. — backend/print-post.gs PRINT AND POST (owner, 6 Dec: docs/print-post.md; owner, 8 Dec: docs/features.md wins — no payments by
   users, no Stripe; the owner approves each order on his Docket and pays through his own Lulu account; children never see prices).
   One mode of the one action `item` (items.gs itemAnswer_, mode `print`):
     ask      anyone signed in: a Finder selection's papers (js/shared-print.js printPapersOf_) become ONE PDF bundle (a cover sheet, page
              numbers, each question with its answer lines, the mark schemes when asked), kept in the script owner's Drive, priced by Lulu's
              /print-job-cost-calculations/, and two tasks: the owner's "Approve print: N papers, P pages, ~£X" (his Docket alone) and the
              requester's "Printed copy: …" whose notes say requested, approved, printing, posted (never a price).
     approve  the owner (or his tick on that task: post-learning.gs postSubmitAnswer_ → printTicked_): the bundle and its cover are shared
              by link, and a Lulu print job is made (A4, black and white, coil or perfect bound by page count: printBinding_), shipped to the
              requester's address from the people data (their own row, else a parent's; never in the repository). Lulu bills the owner's
              account; nothing here pays.
     decline  the owner: the requester's task says so; the bundle is binned.
     status   the requester or the owner: Lulu's job read again; its status said as the four steps; posted carries the tracking. Once Lulu
              has the files (any status past CREATED) the links are unshared.
   LULU: OAuth client credentials from the Script Properties LULU_CLIENT_KEY and LULU_CLIENT_SECRET; the base is the Script Property LULU_API
   (Lulu's sandbox until the owner says otherwise). Never written here: with LULU_API unset nothing runs.
   An order is a Script Property PRINT:<id> (no new tab): what was asked, the files, the job, the step. because: should.once+owner */

const PRINT_PROP_ = 'PRINT:';
const PRINT_TOKEN_PATH_ = '/auth/realms/glasstree/protocol/openid-connect/token';
/* THE PAGE: A4 in points (ISO 216: 210 x 297 mm at 72 pt to the inch), its margins, the words' size and leading. because: world:standards */
const PRINT_A4_ = { w: 595.28, h: 841.89, m: 56, size: 11, lead: 15 };

/* ---------- LULU ---------- */
/* THE BASE, ONLY FROM THE SCRIPT PROPERTY: unset, print and post is off (an error naming it, never a default host). */
function luluBase_() {
  const b = S(PropertiesService.getScriptProperties().getProperty('LULU_API')).replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(b)) throw new Error('print-off: the Script Property LULU_API is not set');
  return b;
}
/* A TOKEN BY CLIENT CREDENTIALS, kept in the script cache until a minute before it runs out. */
function luluToken_() {
  const base = luluBase_(), cache = CacheService.getScriptCache(), kept = cache.get('lulu-token:' + base);
  if (kept) return kept;
  const P = PropertiesService.getScriptProperties(), id = S(P.getProperty('LULU_CLIENT_KEY')), secret = S(P.getProperty('LULU_CLIENT_SECRET'));
  if (!id || !secret) throw new Error('print-off: LULU_CLIENT_KEY or LULU_CLIENT_SECRET is not set');
  const res = UrlFetchApp.fetch(base + PRINT_TOKEN_PATH_, { method: 'post', muteHttpExceptions: true, contentType: 'application/x-www-form-urlencoded',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(id + ':' + secret) }, payload: 'grant_type=client_credentials' });
  let j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) { j = {}; }
  if (!j.access_token) throw new Error('lulu: no token (' + res.getResponseCode() + ')');
  cache.put('lulu-token:' + base, j.access_token, Math.max(60, Math.min(21600, (Number(j.expires_in) || 3600) - 60)));
  return j.access_token;
}
/* ONE CALL: JSON in, JSON out; an answer that is not 2xx is an error carrying Lulu's own words. */
function luluCall_(method, path, body) {
  const res = UrlFetchApp.fetch(luluBase_() + path, { method, muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + luluToken_(), 'Cache-Control': 'no-cache' }, payload: body == null ? undefined : JSON.stringify(body) });
  const code = res.getResponseCode(), text = res.getContentText();
  let j = null; try { j = JSON.parse(text); } catch (e) { j = null; }
  if (code < 200 || code > 299) throw new Error('lulu ' + path + ' ' + code + ': ' + S(text).slice(0, 300));
  return j || {};
}
/* THE PRODUCT FOR A PAGE COUNT (settings.json print.pod), or null over the cap. */
const printPod_ = pages => { const b = printBinding_(pages); return b ? PRINT_().pod[b] : null; };
/* WHAT LULU NEEDS OF AN ADDRESS: the free-text address split at commas and lines (first line the street, the last the town), the postcode as
   it is, the country the setting's. Null without a street, a town or a postcode. */
function printShipTo_(row) {
  const parts = S(row && row.address).split(/[\n,]+/).map(s => s.trim()).filter(Boolean), pc = S(row && row.postcode);
  if (parts.length < 2 || !pc) return null;
  const name = (S(row.first_name) + ' ' + S(row.last_name)).trim() || S(row.handle) || S(row.title);
  return { name, street1: parts[0], street2: parts.slice(1, -1).join(', ') || undefined, city: parts[parts.length - 1], postcode: pc,
    country_code: PRINT_().country || 'GB', phone_number: S(row.phone || row.mobile || row.phone_number), email: S(row.email) };
}
/* WHERE IT GOES: the requester's own address, else the first parent's who has one (a child's home is their parent's). */
function printHomeOf_(row) {
  if (printShipTo_(row)) return row;
  return (acceptedParents(S(row && row.person_id)) || []).find(p => printShipTo_(p)) || null;
}
/* LULU'S PRICE FOR THE PACK SENT THERE (pounds, with its currency), or null when Lulu would not say. */
function printCost_(pages, ship) {
  try {
    const j = luluCall_('post', '/print-job-cost-calculations/', { line_items: [{ page_count: pages, pod_package_id: printPod_(pages), quantity: 1 }],
      shipping_address: { street1: ship.street1, city: ship.city, postcode: ship.postcode, country_code: ship.country_code }, shipping_option: PRINT_().shipping });
    const v = Number(j.total_cost_incl_tax);
    return isFinite(v) ? { amount: v, currency: S(j.currency) || 'GBP' } : null;
  } catch (e) { return null; }
}

/* ---------- THE PDF (written here, byte by byte: A4, Helvetica, no library and no Docs scope) ---------- */
/* HELVETICA'S WIDTHS, characters 32-126, in thousandths of the size (Adobe's Helvetica AFM); any other character 556. because: world:standards */
const PRINT_HELV_ = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
  1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,
  556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
/* A CHARACTER THE BUILT-IN FONT HAS NOT, said in letters (maths the board prints as symbols); WinAnsi's own kept. */
const PRINT_SAY_ = { '−': '-', '–': '-', '—': '--', '‘': "'", '’': "'", '“': '"', '”': '"', '…': '...', 'π': 'pi',
  '√': 'sqrt', '≤': '<=', '≥': '>=', '≠': '!=', '≈': '~', '∞': 'infinity', '→': '->', 'θ': 'theta', '⁄': '/',
  '′': "'", ' ': ' ', '•': '-', 'α': 'alpha', 'β': 'beta', 'λ': 'lambda', 'μ': 'mu', 'σ': 'sigma', 'Δ': 'Delta' };
const printLatin_ = t => String(t == null ? '' : t).replace(/[^\x20-\x7e\xa1-\xff\n]/g, c => (PRINT_SAY_[c] != null ? PRINT_SAY_[c] : c === '\t' ? ' ' : '?'));
/* AN HTML CARD AS PLAIN LINES: blocks and <br> are new lines, tags dropped, references read (js/shared-text.js HTML_ENT). */
function printPlain_(html) {
  return printLatin_(String(html == null ? '' : html).replace(/<\s*(br|\/p|\/div|\/li|\/tr|\/h\d)\b[^>]*>/gi, '\n').replace(/<li\b[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10))
      : (HTML_ENT[e] != null ? HTML_ENT[e] : m))).split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}
const printWidth_ = (t, size) => { let w = 0; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); w += c >= 32 && c <= 126 ? PRINT_HELV_[c - 32] : 556; } return w * size / 1000; };
/* WORDS WRAPPED TO A WIDTH (a word longer than the line is cut). */
function printWrap_(text, size, width) {
  const out = [];
  printLatin_(text).split('\n').forEach(par => { let line = '';
    par.split(' ').forEach(w => { let word = w;
      while (printWidth_(word, size) > width) { let k = word.length; while (k > 1 && printWidth_(word.slice(0, k), size) > width) k--; if (line) { out.push(line); line = ''; } out.push(word.slice(0, k)); word = word.slice(k); }
      const next = line ? line + ' ' + word : word;
      if (printWidth_(next, size) > width && line) { out.push(line); line = word; } else line = next; });
    out.push(line); });
  return out;
}
const printEsc_ = t => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
/* THE PAGES: a list of draw lists ({ t, x, y, size, bold } words, { rule: y } an answer line), laid from blocks top to bottom; a block that
   does not fit begins a new page. The cover is the first page and carries no number; every other page "Page n of N". Pure. */
function printLayPure_(cover, blocks, page) {
  const P = page || PRINT_A4_, top = P.h - P.m, bottom = P.m + 20, width = P.w - 2 * P.m, pages = [[]];
  let y = top - 40;
  cover.forEach((t, i) => printWrap_(t, i ? P.size + 1 : 22, width).forEach(l => { pages[0].push({ t: l, x: P.m, y, size: i ? P.size + 1 : 22, bold: !i }); y -= i ? P.lead + 4 : 34; }));
  let cur = null;
  const fresh = () => { cur = []; pages.push(cur); y = top; };
  const room = n => { if (!cur || y - n < bottom) fresh(); };
  blocks.forEach(b => {
    if (b.page) { fresh(); }
    if (b.h) { room(P.lead * 3); y -= 6; cur.push({ t: printLatin_(b.h).slice(0, 200), x: P.m, y, size: P.size + 3, bold: true }); y -= P.lead + 8; }
    printWrap_(b.text || '', P.size, width).forEach(l => { room(P.lead); if (l) cur.push({ t: l, x: P.m, y, size: P.size }); y -= P.lead; });
    for (let i = 0; i < (b.lines || 0); i++) { room(P.lead * 1.6); y -= P.lead * 1.6; cur.push({ rule: y + 4 }); }
    if (cur) y -= P.lead / 2;
  });
  const n = pages.length;
  pages.forEach((pg, i) => { if (i) pg.push({ t: 'Page ' + (i + 1) + ' of ' + n, x: P.w / 2 - 30, y: P.m - 20, size: 9 }); });
  return pages;
}
/* THE BYTES OF A PDF (1.4) from laid pages: one character per byte (all Latin-1 by printLatin_), its cross-reference table counted. */
function printPdfPure_(pages, page) {
  const P = page || PRINT_A4_, objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  const kids = [];
  pages.forEach((pg, i) => {
    const pid = 5 + i * 2, cid = pid + 1;
    const s = pg.map(d => d.rule != null ? '0.6 G 0.4 w ' + P.m + ' ' + d.rule.toFixed(2) + ' m ' + (P.w - P.m) + ' ' + d.rule.toFixed(2) + ' l S 0 G'
      : 'BT /' + (d.bold ? 'F2' : 'F1') + ' ' + d.size + ' Tf ' + d.x.toFixed(2) + ' ' + d.y.toFixed(2) + ' Td (' + printEsc_(d.t) + ') Tj ET').join('\n');
    objs[pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + P.w + ' ' + P.h + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>';
    objs[cid] = '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream';
    kids.push(pid + ' 0 R');
  });
  objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const at = [];
  for (let i = 1; i < objs.length; i++) { at[i] = out.length; out += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
  const xref = out.length;
  out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n' + at.slice(1).map(o => ('000000000' + o).slice(-10) + ' 00000 n \n').join('');
  return out + 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
}
/* THE BUNDLE'S BLOCKS from the library's private half (library.gs libContent_): each paper a heading on a new page, each question its label,
   marks, lead and words and its answer lines; the mark scheme (settings print.ms) after the paper when asked. A question the library lacks
   is said as missing, never dropped silently. */
function printBlocksPure_(papers, content, ms) {
  const P = PRINT_(), blocks = [];
  papers.forEach(p => {
    blocks.push({ page: true, h: p.name });
    p.rows.forEach(r => { const c = content['q:' + r.id], label = String(r.id).split('-').pop(), marks = Number(r.marks) || 0;
      blocks.push({ h: label + (marks ? ' (' + marks + (marks === 1 ? ' mark)' : ' marks)') : ''), text: c ? [printPlain_(c.lead), printPlain_(c.html)].filter(Boolean).join('\n') : '(not in the library yet)', lines: c && marks ? marks * (P.linesPerMark || 2) : 0 }); });
    if (ms) { blocks.push({ page: true, h: p.name + ': mark scheme' });
      p.rows.forEach(r => { const c = content['q:' + r.id] || {}; const t = (P.ms || []).map(f => printPlain_(c[f])).filter(Boolean).join('\n');
        if (t) blocks.push({ h: String(r.id).split('-').pop(), text: t }); }); }
  });
  return blocks;
}
/* A STRING OF BYTES AS A BLOB Apps Script takes (signed bytes). */
const printBlob_ = (bytes, name) => Utilities.newBlob(Array.prototype.map.call(bytes, c => { const b = c.charCodeAt(0) & 255; return b > 127 ? b - 256 : b; }), 'application/pdf', name);

/* ---------- AN ORDER ---------- */
const printProps_ = () => PropertiesService.getScriptProperties();
function printOrder_(id) { try { return JSON.parse(printProps_().getProperty(PRINT_PROP_ + id) || 'null'); } catch (e) { return null; } }
function printKeep_(o) { printProps_().setProperty(PRINT_PROP_ + o.id, JSON.stringify(o)); return o; }
function printOrders_() { const all = printProps_().getProperties() || {}; return Object.keys(all).filter(k => k.indexOf(PRINT_PROP_) === 0).map(k => { try { return JSON.parse(all[k]); } catch (e) { return null; } }).filter(Boolean); }
const printOwnerRow_ = () => read(TAB.people).rows.find(r => isOwner_(r)) || null;
/* THE OWNER'S TASK TITLE (his Docket alone): what, how long, and Lulu's price. */
const printTitlePure_ = (papers, pages, cost) => 'Approve print: ' + papers + (papers === 1 ? ' paper, ' : ' papers, ') + pages + ' pages, ~' + (cost ? '£' + Number(cost.amount).toFixed(2) : '£?');
/* THE REQUESTER'S WORDS (their own task's notes): the step, and the tracking once posted. Never a price. */
const printNotesPure_ = (step, tracking) => text_('print-' + (PRINT_STEPS.indexOf(step) === -1 ? 'requested' : step)) + (step === 'posted' && tracking ? ' ' + S(tracking) : '');
/* THE REQUESTER'S TASK MOVES WITH THE ORDER. */
function printTell_(o) {
  const who = findPerson('', o.who);
  if (who && o.myTask) itemWrite_({ kind: 'task', item: { task_id: o.myTask, notes: printNotesPure_(o.step, o.tracking) } }, itemViewer_(who));
}

function printAsk_(body, v) {
  luluBase_();
  const P = PRINT_(), ms = body.ms === true, papers = (Array.isArray(body.papers) ? body.papers : []).slice(0, P.papersMax || 40).map(p => ({
    paper: S(p && p.paper).slice(0, 80), name: S(p && p.name).slice(0, 120) || S(p && p.paper).slice(0, 80),
    rows: (Array.isArray(p && p.rows) ? p.rows : []).slice(0, 400).map(r => ({ id: S(r && r.id).slice(0, 80), marks: Number(r && r.marks) || 0 })).filter(r => /^[\w.:-]+$/.test(r.id)) }))
    .filter(p => p.paper && p.rows.length);
  if (!papers.length) return { error: text_('print-nothing'), why: 'papers' };
  const key = printKey_(papers, ms), open = printOrders_().find(o => o.who === v.id && o.key === key && ['requested', 'approved', 'printing'].indexOf(o.step) !== -1);
  if (open) return { ok: true, key, step: open.step, said: printNotesPure_(open.step, open.tracking) };
  const home = printHomeOf_(v.row), ship = home && printShipTo_(home);
  if (!ship) return { error: text_('print-no-address'), why: 'address' };
  const content = libContent_([].concat(...papers.map(p => p.rows.map(r => 'q:' + r.id)))).items;
  const when = Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'd MMMM yyyy');
  const cover = ['@family. printed copy', 'For: ' + (S(v.row.handle) || S(v.row.first_name)), 'What: ' + (S(body.words).slice(0, 200) || papers.map(p => p.name).join(', ')), 'Date: ' + when,
    papers.length + (papers.length === 1 ? ' paper' : ' papers') + (ms ? ', with mark schemes' : '')].concat(papers.map(p => '- ' + p.name));
  const laid = printLayPure_(cover, printBlocksPure_(papers, content, ms));
  while (laid.length < (P.minPages || 2)) laid.push([]);
  const pages = laid.length;
  if (!printBinding_(pages)) return { error: text_('print-too-long', { n: pages, max: P.capPages }), why: 'pages' };
  const id = 'PR' + Date.now().toString(36), file = DriveApp.createFile(printBlob_(printPdfPure_(laid), id + '.pdf'));
  const cost = printCost_(pages, ship), owner = printOwnerRow_();
  if (!owner) return { error: text_('err-not-found'), why: 'owner' };
  const o = { id, key, who: v.id, home: S(home.person_id), papers: papers.map(p => ({ paper: p.paper, name: p.name, rows: p.rows.length })), ms, pages,
    cost, file: file.getId(), step: 'requested', at: new Date().toISOString() };
  const mine = itemWrite_({ kind: 'task', item: { task_id: newId_('T'), title: 'Printed copy: ' + papers.length + (papers.length === 1 ? ' paper' : ' papers'), notes: printNotesPure_('requested'), item_id: 'print:' + key, person_id: v.id } }, v);
  const his = itemWrite_({ kind: 'task', item: { task_id: newId_('T'), title: printTitlePure_(papers.length, pages, cost), notes: 'Tick to approve; Share, Decline to decline. ' + id, item_id: 'print:' + id, person_id: S(owner.person_id) } }, itemViewer_(owner));
  o.myTask = S(mine && (mine.id || (mine.item && mine.item.task_id))); o.ownerTask = S(his && (his.id || (his.item && his.item.task_id)));
  printKeep_(o);
  return { ok: true, key, step: o.step, said: printNotesPure_(o.step) };
}

function printApprove_(o) {
  if (!o || o.step !== 'requested') return { error: text_('err-not-found'), why: 'order' };
  const who = findPerson('', o.who), home = findPerson('', o.home) || who, ship = home && printShipTo_(home);
  if (!ship) return { error: text_('print-no-address'), why: 'address' };
  const pod = printPod_(o.pages), dim = luluCall_('post', '/cover-dimensions/', { pod_package_id: pod, interior_page_count: o.pages, unit: 'pt' });
  const cw = Number(dim.width), ch = Number(dim.height);
  const cover = DriveApp.createFile(printBlob_(printPdfPure_([[{ t: '@family.', x: cw * 0.75 - 40, y: ch * 0.6, size: 28, bold: true },
    { t: printLatin_(o.papers.map(p => p.name).join(', ')).slice(0, 60), x: cw / 2 + 36, y: ch * 0.5, size: 12 }]], { w: cw, h: ch, m: 36 }), o.id + '-cover.pdf'));
  const link = f => { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); return 'https://drive.google.com/uc?export=download&id=' + f.getId(); };
  const owner = printOwnerRow_();
  const job = luluCall_('post', '/print-jobs/', { contact_email: S(owner && owner.email), external_id: o.id, shipping_level: PRINT_().shipping,
    line_items: [{ external_id: o.id, title: printLatin_('@family. ' + o.papers.map(p => p.name).join(', ')).slice(0, 250), quantity: 1, pod_package_id: pod,
      printable_normalization: { cover: { source_url: link(cover) }, interior: { source_url: link(DriveApp.getFileById(o.file)) } } }],
    shipping_address: Object.assign({}, ship, { email: ship.email || S(owner && owner.email) }) });
  o.cover = cover.getId(); o.job = S(job.id); o.lulu = S(job.status && job.status.name); o.step = 'approved';
  printKeep_(o); printTell_(o); printDone_(o);
  return { ok: true, step: o.step, job: o.job };
}
function printDecline_(o) {
  if (!o || o.step !== 'requested') return { error: text_('err-not-found'), why: 'order' };
  o.step = 'declined'; printKeep_(o); printTell_(o); printDone_(o);
  try { DriveApp.getFileById(o.file).setTrashed(true); } catch (e) { /* already gone */ }
  return { ok: true, step: o.step };
}
/* THE OWNER'S TASK GOES ONCE HE HAS DECIDED. */
function printDone_(o) { const owner = printOwnerRow_(); if (owner && o.ownerTask) itemDeleteOf_('task', { task_id: o.ownerTask }, itemViewer_(owner)); }
function printStatus_(o) {
  if (!o) return { error: text_('err-not-found'), why: 'order' };
  if (o.job && o.step !== 'posted' && o.step !== 'declined') {
    const j = luluCall_('get', '/print-jobs/' + encodeURIComponent(o.job) + '/'), li = (j.line_items || [])[0] || {};
    o.lulu = S(j.status && j.status.name); o.step = printStepOf_(o.lulu);
    o.tracking = S(li.tracking_id || (li.tracking_urls || [])[0] || '');
    /* LULU HAS THE FILES once past CREATED: the links are taken back. */
    if (o.lulu && o.lulu !== 'CREATED' && !o.unshared) { [o.file, o.cover].filter(Boolean).forEach(f => { try { DriveApp.getFileById(f).setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) { /* gone */ } }); o.unshared = true; }
    printKeep_(o); printTell_(o);
  }
  return { ok: true, step: o.step, said: printNotesPure_(o.step, o.tracking) };
}
/* THE OWNER'S TICK ON HIS "Approve print" TASK IS THE APPROVAL (post-learning.gs postSubmitAnswer_): a key `habit:task:<task id>@…`. */
function printTicked_(pid, items) {
  const me = findPerson('', pid);
  if (!me || !isOwner_(me)) return null;
  const ids = [].concat(items || []).map(it => (/^habit:task:([^@]+)@/.exec(S(it && it.key)) || [])[1]).filter(Boolean);
  if (!ids.length) return null;
  const o = printOrders_().find(x => x.step === 'requested' && ids.indexOf(x.ownerTask) !== -1);
  return o ? printApprove_(o) : null;
}

/* THE MODE (items.gs itemAnswer_): signed in; approve and decline the owner's alone; status the requester's or the owner's. */
function printAnswer_(body, v) {
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  try {
    const op = S(body.op);
    if (op === 'ask') return printAsk_(body, v);
    luluBase_();
    const o = body.order ? printOrder_(S(body.order)) : printOrders_().filter(x => x.who === v.id && x.key === S(body.key)).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    if (op === 'status') return o && (o.who === v.id || v.owner) ? printStatus_(o) : { ok: true, step: '' };
    if (!v.owner) return { error: text_('err-not-authorised'), why: 'owner' };
    if (op === 'approve') return printApprove_(o);
    if (op === 'decline') return printDecline_(o);
    return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
  } catch (e) {
    const m = S(e && e.message || e);
    return /^print-off/.test(m) ? { error: text_('print-off'), why: 'print-off' } : { error: m.slice(0, 300), why: 'lulu' };
  }
}
