/* @family. — backend/print-post.gs PRINT AND POST (owner, 6 Dec: docs/print-post.md; owner, 8 Dec: data/settings/owner.json wins — no payments by
   users, no Stripe; the owner approves each order on his Docket and pays through his own Lulu account; children never see prices).
   One mode of the one action `item` (tasks.gs taskAnswer_, mode `print`):
     ask      anyone signed in: a Finder selection's papers (js/shared-print.js printPapersOf_), drawn as the site's own cards (js/learn.js
              printHtml_), become ONE PDF (printPdf_; owner, 13 Dec), kept in the script owner's Drive, priced by Lulu's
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
/* PRINT AND POST'S OWN LIMITS, ONE TABLE (owner, 14 Dec: a module's numbers named once): a token kept for Lulu's `expires_in` (`tokenS` when
   it says none), at most `tokenMaxS` (the script cache's longest); a sent page at most `htmlMax` characters; a selection at most `papers`
   papers of `rows` rows, a paper's id and a row's id `idMax` characters, a name `PRINT_SHARED_.nameMax` (js/shared-print.js); Lulu's title `titleMax`; an error said in
   `saidMax`; an order's id in base `idBase` (letters and digits). */
const PRINT_LIMITS_ = { tokenS: 3600, tokenMaxS: 21600, htmlMax: 20e6, papers: 40, rows: 400, idMax: 80, titleMax: 250, saidMax: LINE_MAX, idBase: 36 };

/* ---------- LULU ---------- */
/* THE PLACEHOLDER (access-job-luluPlaceholders26Dec.gs) is not a key: a key or secret still PASTE_HERE counts as not set. */
const PRINT_KEY_PLACEHOLDER_ = 'PASTE_HERE';
function printKeySet_(v) { return !!S(v) && S(v).trim() !== PRINT_KEY_PLACEHOLDER_; }
/* THE BASE, ONLY FROM THE SCRIPT PROPERTY: unset, print and post is off (an error naming it, never a default host). AND ONLY LULU'S SANDBOX
   (owner, 14 Dec: test keys only; nothing is printed or charged): a base whose host is not a sandbox one is refused, nothing fetched, until
   the owner switches settings.json print `live` on. The switch is his alone. */
const printBaseOk_ = b => /^https:\/\/[a-z0-9.-]+$/i.test(S(b));
function printSandboxPure_(base) { return /^https:\/\/([a-z0-9-]+\.)*sandbox\.[a-z0-9.-]+$/i.test(S(base)); }
function luluBase_() {
  const b = S(PropertiesService.getScriptProperties().getProperty('LULU_API')).replace(/\/+$/, '');
  if (!printBaseOk_(b)) throw new Error('print-off: the Script Property LULU_API is not set');
  if (!printSandboxPure_(b) && PRINT_().live !== true) throw new Error('print-off: LULU_API is not Lulu\'s sandbox, and print is not switched live');
  return b;
}
/* WHAT A TOKEN IS ASKED WITH (client credentials), one shape for the order and the price. */
const printTokenAsk_ = (id, secret) => ({ method: 'post', muteHttpExceptions: true, contentType: 'application/x-www-form-urlencoded',
  headers: { Authorization: 'Basic ' + Utilities.base64Encode(id + ':' + secret) }, payload: 'grant_type=client_credentials' });
/* A TOKEN BY CLIENT CREDENTIALS, kept in the script cache until a minute before it runs out. */
function luluToken_() {
  const base = luluBase_(), cache = CacheService.getScriptCache(), kept = cache.get('lulu-token:' + base);
  if (kept) return kept;
  const P = PropertiesService.getScriptProperties(), id = S(P.getProperty('LULU_CLIENT_KEY')), secret = S(P.getProperty('LULU_CLIENT_SECRET'));
  if (!printKeySet_(id) || !printKeySet_(secret)) throw new Error('print-off: fill in LULU_CLIENT_KEY and LULU_CLIENT_SECRET in Script Properties');
  const res = urlFetch_(base + PRINT_TOKEN_PATH_, printTokenAsk_(id, secret));
  let j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) { j = {}; }
  if (!j.access_token) throw new Error('lulu: no token (' + res.getResponseCode() + ')');
  cache.put('lulu-token:' + base, j.access_token, Math.max(60, Math.min(PRINT_LIMITS_.tokenMaxS, (Number(j.expires_in) || PRINT_LIMITS_.tokenS) - 60)));
  return j.access_token;
}
/* ONE CALL: JSON in, JSON out; an answer that is not 2xx is an error carrying Lulu's own words. */
function luluCall_(method, path, body) {
  const res = urlFetch_(luluBase_() + path, { method, muteHttpExceptions: true, contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + luluToken_(), 'Cache-Control': 'no-cache' }, payload: body == null ? undefined : JSON.stringify(body) });
  const code = res.getResponseCode(), text = res.getContentText();
  let j = null; try { j = JSON.parse(text); } catch (e) { j = null; }
  if (!urlFetchOk_(code)) throw new Error('lulu ' + path + ' ' + code + ': ' + S(text).slice(0, PRINT_LIMITS_.saidMax)); /* any 2xx is an answer */
  return j || {};
}
/* THE PRODUCT FOR A PAGE COUNT (settings.json print.pod), or null over the cap. */
const printPod_ = pages => { const b = printBinding_(pages); return b ? PRINT_().pod[b] : null; };
/* WHAT LULU NEEDS OF AN ADDRESS: the free-text address split at commas and lines (first line the street, the last the town), the postcode as
   it is, the country the setting's. Null without a street, a town or a postcode. */
function printShipTo_(row) {
  const parts = S(row && row.address).split(/[\n,]+/).map(s => s.trim()).filter(Boolean), pc = S(row && row.postcode);
  if (parts.length < 2 || !pc) return null;
  const name = (firstNameOf_(row) + ' ' + lastNameOf_(row)).trim() || S(row.handle) || S(row.title);
  return { name, street1: parts[0], street2: parts.slice(1, -1).join(', ') || undefined, city: parts[parts.length - 1], postcode: pc,
    country_code: PRINT_().country || 'GB', phone_number: S(row.phone || row.mobile || row.phone_number), email: S(row.email) };
}
/* WHERE IT GOES: the requester's own address, else the first of those their profile is shared with who has one. */
function printHomeOf_(row) {
  if (printShipTo_(row)) return row;
  return profileSharers_(row).find(p => printShipTo_(p)) || null;
}
/* THE ADDRESS A PRICE IS ASKED FOR (street, town, postcode, country). */
const printAddr_ = ship => ({ street1: ship.street1, city: ship.city, postcode: ship.postcode, country_code: ship.country_code });
/* WHAT A PRICE IS ASKED WITH: one copy of each book ({ pages, pod }), posted to addr by the setting's shipping. */
const printCostAsk_ = (books, addr) => ({ line_items: books.map(b => ({ page_count: b.pages, pod_package_id: b.pod, quantity: 1 })), shipping_address: addr, shipping_option: PRINT_().shipping });
/* LULU'S PRICE FOR THE PACK SENT THERE (pounds, with its currency), or null when Lulu would not say. */
function printCost_(pages, ship) {
  try {
    const j = luluCall_('post', '/print-job-cost-calculations/', printCostAsk_([{ pages, pod: printPod_(pages) }], printAddr_(ship)));
    const v = Number(j.total_cost_incl_tax);
    return isFinite(v) ? { amount: v, currency: S(j.currency) || SHARED_SETTINGS.currency } : null;
  } catch (e) { return null; }
}

/* ---------- OUTSIDE PDFS: A PRICE (owner, 26 Dec: "print PDFs with it as well … the original PDF") ----------
   Each PDF its own book, A4 black and white: padded to a multiple of four and saddle-stitched (pod.saddle) while Lulu takes it,
   else coil or perfect as printBinding_. This asks Lulu's cost calculation alone, on Lulu's live base (LULU_API without its sandbox label; a price charges
   nothing, so print.live does not gate it); no print job is made here (tools/checks/lulu-quote.js). Ordering stays the approve path above,
   behind print.live. The key, the secret and the token are never kept or said. */
/* the live base is LULU_API with its sandbox label taken out (no host written here) */
const printQuoteBase_ = () => S(PropertiesService.getScriptProperties().getProperty('LULU_API')).replace(/\/+$/, '').replace(/\bsandbox\./i, '');
const PRINT_QUOTE_PATHS_ = [PRINT_TOKEN_PATH_, '/print-job-cost-calculations/', '/cover-dimensions/'];
function printPdfBindPure_(pages, P, noSaddle) {
  const n = Number(pages) || 0; if (n < 1) return null;
  const s = Math.max(P.minPages || 2, Math.ceil(n / 4) * 4);
  if (!noSaddle && P.pod && P.pod.saddle && s <= (P.capPages || 0)) return { binding: 'saddle', pages: s, pod: P.pod.saddle };
  const m = Math.max(n, P.minPages || 2), b = printBinding_(m);
  return b ? { binding: b, pages: m, pod: P.pod[b] } : null;
}
function printQuoteFetch_(path, opts) {
  if (PRINT_QUOTE_PATHS_.indexOf(path) === -1) throw new Error('print-quote: ' + path + ' is not a path a price may ask');
  const base = printQuoteBase_();
  if (!printBaseOk_(base)) throw new Error('print-off: the Script Property LULU_API is not set');
  return urlFetch_(base + path, Object.assign({ muteHttpExceptions: true }, opts));
}
/* pages: each PDF's page count; ship: printShipTo_. Returns numbers and Lulu's words (address words blanked), never a secret. */
function printPdfQuote_(pages, ship) {
  const P = PropertiesService.getScriptProperties(), id = S(P.getProperty('LULU_CLIENT_KEY')), secret = S(P.getProperty('LULU_CLIENT_SECRET'));
  const js = r => { try { return JSON.parse(r.getContentText()); } catch (e) { return {}; } }, num = v => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
  if (!printKeySet_(id) || !printKeySet_(secret)) return { accepted: false, why: 'fill in LULU_CLIENT_KEY and LULU_CLIENT_SECRET in Script Properties' };
  const tr = printQuoteFetch_(PRINT_QUOTE_PATHS_[0], printTokenAsk_(id, secret));
  const token = js(tr).access_token;
  if (!token) return { accepted: false, code: tr.getResponseCode() };
  if (!ship) return { accepted: true, why: 'no address' };
  const call = (path, body) => { const r = printQuoteFetch_(path, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + token, 'Cache-Control': 'no-cache' } }); return { code: r.getResponseCode(), j: js(r), text: S(r.getContentText()) }; };
  const bare = t => [ship.street1, ship.street2, ship.city, ship.postcode, ship.phone_number, ship.email, ship.name].filter(x => S(x).length > 2)
    .reduce((s, x) => s.split(S(x)).join('…'), S(t)).slice(0, PRINT_LIMITS_.saidMax);
  let books = pages.map(n => printPdfBindPure_(n, PRINT_()));
  if (books.some(b => !b)) return { accepted: true, why: 'a PDF is over the page cap' };
  const addr = Object.assign(printAddr_(ship), ship.street2 ? { street2: ship.street2 } : {}, ship.phone_number ? { phone_number: ship.phone_number } : {});
  const ask = () => call(PRINT_QUOTE_PATHS_[1], printCostAsk_(books, addr));
  let cost = ask(); const refused = [];
  /* Lulu's own saddle-stitch limit decides: refused, the books are coil or perfect bound instead (no limit typed here) */
  if (!urlFetchOk_(cost.code) && books.some(b => b.binding === 'saddle')) { refused.push({ code: cost.code, said: bare(cost.text) }); books = pages.map(n => printPdfBindPure_(n, PRINT_(), true)); cost = ask(); }
  const pods = books.map(b => b.pod).filter((x, i, a) => a.indexOf(x) === i);
  const covers = books.map(b => b.pages).filter((x, i, a) => a.indexOf(x) === i).map(n => { const c = call(PRINT_QUOTE_PATHS_[2], { pod_package_id: books.find(b => b.pages === n).pod, interior_page_count: n, unit: 'pt' });
    return { pages: n, code: c.code, width: num(c.j.width), height: num(c.j.height) }; });
  const j = cost.j || {}, sc = j.shipping_cost || {}, ok = urlFetchOk_(cost.code);
  return { accepted: true, code: cost.code, ok, pods, pages: books.map(b => b.pages), bindings: books.map(b => b.binding), currency: S(j.currency),
    total_incl_tax: num(j.total_cost_incl_tax), total_excl_tax: num(j.total_cost_excl_tax), total_tax: num(j.total_tax),
    shipping_incl_tax: num(sc.total_cost_incl_tax), shipping_excl_tax: num(sc.total_cost_excl_tax), shipping_tax: num(sc.total_tax),
    fulfillment_incl_tax: num((j.fulfillment_cost || {}).total_cost_incl_tax),
    covers, refused, said: ok ? '' : bare(cost.text) };
}

/* ---------- THE PDF: THE SITE'S OWN CARDS (owner, 13 Dec: exactly the site's cards, nothing invented; no PDF engine of our own) ----------
   The page sends the selection drawn by the one card function (js/learn.js printHtml_ → js/shell.js card_) with the site's stylesheet and
   its @media print set (A4, each paper from a new page). Here it is made safe, each picture inlined as a data: address (the converter fetches
   nothing), and Apps Script's own converter writes the PDF (Blob.getAs). because: should.once */
const PRINT_HTML_MAX_ = PRINT_LIMITS_.htmlMax;
/* NOTHING THAT COULD RUN: scripts, frames, forms and handlers out. Pure. */
function printSafePure_(html) { return String(html == null ? '' : html).slice(0, PRINT_HTML_MAX_).replace(/<(script|iframe|object|embed|form)\b[\s\S]*?<\/\1\s*>/gi, '')
  .replace(/<(script|iframe|object|embed|link|meta http-equiv)\b[^>]*>/gi, '').replace(HTML_ON_RE, '').replace(/javascript:/gi, ''); }
/* EACH PICTURE AS DATA: a site path read from the site, a Drive file read as the script owner; one that will not come stays as it was. */
function printInline_(html) {
  const got = {};
  return html.replace(/(<img\b[^>]*\bsrc\s*=\s*["'])(?!data:)([^"']+)/gi, (m, a, src) => {
    const url = /^https?:/i.test(src) ? src : SITE_URL + src.replace(/^\.?\//, ''), id = (/drive\.google\.com\/(?:thumbnail\?id=|file\/d\/|uc\?(?:export=\w+&)?id=|open\?id=)([\w-]+)/.exec(url) || [])[1];
    if (got[url] == null) { try { const b = id ? DriveApp.getFileById(id).getBlob() : urlFetch_(url, { muteHttpExceptions: true }).getBlob();
      got[url] = 'data:' + (b.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) { got[url] = src; } }
    return a + got[url]; });
}
/* THE PDF OF THE PRINT DOCUMENT, and its page count (its page objects). */
function printPdf_(html, name) {
  const blob = Utilities.newBlob(printInline_(printSafePure_(html)), 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf');
  return { blob, pages: printPagesPure_(blob.getDataAsString('ISO-8859-1')) };
}
const printPagesPure_ = pdf => (String(pdf).match(/\/Type\s*\/Page(?!s)\b/g) || []).length;

/* ---------- AN ORDER ---------- */
const printProps_ = () => PropertiesService.getScriptProperties();
function printOrder_(id) { try { return JSON.parse(printProps_().getProperty(PRINT_PROP_ + id) || 'null'); } catch (e) { return null; } }
function printKeep_(o) { printProps_().setProperty(PRINT_PROP_ + o.id, JSON.stringify(o)); return o; }
function printOrders_() { const all = printProps_().getProperties() || {}; return Object.keys(all).filter(k => k.indexOf(PRINT_PROP_) === 0).map(k => { try { return JSON.parse(all[k]); } catch (e) { return null; } }).filter(Boolean); }
/* THE OWNER'S TASK TITLE (his Docket alone): what, how long, and Lulu's price. */
const printTitlePure_ = (papers, pages, cost) => 'Approve print: ' + papers + (papers === 1 ? ' paper, ' : ' papers, ') + pages + ' pages, ~' + (cost ? '£' + Number(cost.amount).toFixed(2) : '£?');
/* THE REQUESTER'S WORDS (their own task's notes): the step, and the tracking once posted. Never a price. */
const printNotesPure_ = (step, tracking) => text_('print-' + (PRINT_STEPS.indexOf(step) === -1 ? 'requested' : step)) + (step === 'posted' && tracking ? ' ' + S(tracking) : '');
/* THE REQUESTER'S TASK MOVES WITH THE ORDER. */
function printTell_(o) {
  const who = findPerson('', o.who);
  if (who && o.myTask) taskWrite_({ kind: 'task', item: { task_id: o.myTask, notes: printNotesPure_(o.step, o.tracking) } }, taskViewer_(who));
}

/* A SELECTION AS SENT (js/shared-print.js printPapersOf_), held to its shape: print and post and an emailed sheet read it the same. */
function printPapersIn_(body) {
  return (Array.isArray(body.papers) ? body.papers : []).slice(0, PRINT_().papersMax || PRINT_LIMITS_.papers).map(p => ({
    paper: S(p && p.paper).slice(0, PRINT_LIMITS_.idMax), name: S(p && p.name).slice(0, PRINT_SHARED_.nameMax) || S(p && p.paper).slice(0, PRINT_LIMITS_.idMax),
    rows: (Array.isArray(p && p.rows) ? p.rows : []).slice(0, PRINT_LIMITS_.rows).map(r => ({ id: S(r && r.id).slice(0, PRINT_LIMITS_.idMax), marks: Number(r && r.marks) || 0 })).filter(r => /^[\w.:-]+$/.test(r.id)) }))
    .filter(p => p.paper && p.rows.length);
}
function printAsk_(body, v) {
  luluBase_();
  const P = PRINT_(), ms = body.ms === true, papers = printPapersIn_(body);
  if (!papers.length) return { error: text_('print-nothing'), why: 'papers' };
  if (!/^[\w-]+$/.test(S(body.task))) return { error: text_('print-nothing'), why: 'task' }; /* an order is made from a task alone (printTask_) */
  if (!taskRows_('task').some(it => it.id === S(body.task))) return { error: text_('err-not-found'), why: 'task' };
  const key = printKey_(papers, ms), open = printOrders_().find(o => o.who === v.id && o.key === key && PRINT_OPEN.indexOf(o.step) !== -1);
  if (open) return { ok: true, key, step: open.step, said: printNotesPure_(open.step, open.tracking) };
  const home = printHomeOf_(v.row), ship = home && printShipTo_(home);
  if (!ship) return { error: text_('print-no-address'), why: 'address' };
  if (!S(body.html)) return { error: text_('print-nothing'), why: 'html' };
  const id = 'PR' + Date.now().toString(PRINT_LIMITS_.idBase), pdf = printPdf_(body.html, id), pages = Math.max(pdf.pages, P.minPages || 2);
  if (!printBinding_(pages)) return { error: text_('print-too-long', { n: pages, max: P.capPages }), why: 'pages' };
  const file = DriveApp.createFile(pdf.blob);
  const cost = printCost_(pages, ship), owner = siteHolderRow_(), quote = printPriceOf_(pages, config()); /* the bundle's price by the Ledger's own rows (js/shared-print.js), from the PDF's own pages */
  if (!owner) return { error: text_('err-not-found'), why: 'owner' };
  const o = { id, key, who: v.id, home: pidOf_(home), papers: papers.map(p => ({ paper: p.paper, name: p.name, rows: p.rows.length })), ms, pages,
    cost, quote, file: file.getId(), step: 'requested', at: new Date().toISOString() };
  /* THE ORDER IS THE REQUESTER'S OWN TASK (owner, 26 Dec: "you make a task, and that task is how you order a bundle"): the printed-copy task
     they made (js/learn.js printTask_) follows the order; written through the one task write as them, so only their own task. */
  const mine = taskWrite_({ kind: 'task', item: { task_id: S(body.task).slice(0, PRINT_LIMITS_.idMax), notes: printNotesPure_('requested'), target_id: 'print:' + key } }, v);
  if (!mine || mine.error) return { error: (mine && mine.error) || text_('err-not-found'), why: 'task' };
  const his = taskWrite_({ kind: 'task', item: { task_id: newId_('T'), title: printTitlePure_(papers.length, pages, cost), notes: (quote != null ? 'Price £' + quote.toFixed(2) + '. ' : '') + 'Tick to approve; Share, Decline to decline. ' + id, target_id: 'print:' + id + '@' + file.getId(), person_id: [pidOf_(owner)] } }, taskViewer_(owner));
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
  /* LULU'S COVER (it asks for one): the site's name and the papers' names, on a page of the size Lulu gives, by the same converter. */
  const cover = DriveApp.createFile(printPdf_('<!doctype html><html><head><meta charset="utf-8"><style>@page { size: ' + cw + 'pt ' + ch + 'pt; margin: 36pt; } body { font-family: sans-serif; text-align: right; }</style></head><body><h1>'
    + esc(BRAND_NAME) + '</h1><p>' + esc(o.papers.map(p => p.name).join(', ')) + '</p></body></html>', o.id + '-cover').blob);
  const link = f => { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); return 'https://drive.google.com/uc?export=download&id=' + f.getId(); };
  const owner = siteHolderRow_();
  const job = luluCall_('post', '/print-jobs/', { contact_email: S(owner && owner.email), external_id: o.id, shipping_level: PRINT_().shipping,
    line_items: [{ external_id: o.id, title: (BRAND_NAME + ' ' + o.papers.map(p => p.name).join(', ')).slice(0, PRINT_LIMITS_.titleMax), quantity: 1, pod_package_id: pod,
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
function printDone_(o) { const owner = siteHolderRow_(); if (owner && o.ownerTask) taskDeleteOf_('task', { task_id: o.ownerTask }, taskViewer_(owner)); }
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
function printTicked_(pid, tasks) {
  const me = findPerson('', pid);
  if (!me || !holdsSite_(me)) return null;
  const ids = [].concat(tasks || []).map(it => (/^habit:task:([^@]+)@/.exec(S(it && it.key)) || [])[1]).filter(Boolean);
  if (!ids.length) return null;
  const o = printOrders_().find(x => x.step === 'requested' && ids.indexOf(x.ownerTask) !== -1);
  return o ? printApprove_(o) : null;
}

/* THE MODE (tasks.gs taskAnswer_): signed in; approve and decline the owner's alone; status the requester's or the owner's. */
function printAnswer_(body, v) {
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  try {
    const op = S(body.op);
    if (op === 'ask') return printAsk_(body, v);
    luluBase_();
    const o = body.order ? printOrder_(S(body.order)) : printOrders_().filter(x => x.who === v.id && x.key === S(body.key)).sort((a, b) => (a.at < b.at ? 1 : -1))[0];
    if (op === 'status') return o && (o.who === v.id || v.site) ? printStatus_(o) : { ok: true, step: '' };
    if (!v.site) return { error: text_('err-not-authorised'), why: 'owner' };
    if (op === 'approve') return printApprove_(o);
    if (op === 'decline') return printDecline_(o);
    return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
  } catch (e) {
    const m = S(e && e.message || e);
    return /^print-off/.test(m) ? { error: text_('print-off'), why: 'print-off' } : { error: m.slice(0, PRINT_LIMITS_.saidMax), why: 'lulu' };
  }
}
