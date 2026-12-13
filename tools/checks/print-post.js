/* @family. — tools/checks/print-post.js PRINT AND POST, RUN AS THE BACKEND RUNS IT WITH LULU STUBBED (owner, 8 Dec: docs/print-post.md, with
   the owner's later word (data/settings/owner.json): no payments by users; the owner approves each order on his Docket and pays through his own Lulu account;
   children never see prices). No network: UrlFetchApp, Drive, the cache and the Script Properties are stand-ins, the people made up.
   (1) LULU_API unset: nothing runs and nothing is fetched. (2) A child asks for a selection: one PDF (A4, a cover, "Page n of N", its
   cross-reference true), the token and the price asked of the base the property names, the owner's task "Approve print: N papers, P pages,
   ~£X", the child's own task and the reply with no price. (3) Coil or perfect bound by page count, none over the cap. (4) The child cannot
   approve; the owner's tick on his task makes the Lulu print job (A4 B&W coil, shipped to the address on the people data) and the child's
   task says approved; his task goes. (5) Lulu's SHIPPED is "posted" with its tracking, and the files' links are taken back. (6) No Lulu
   host is written in the code (the base is the property's alone). Each break is planted and must be caught. because: owner+should.true */
'use strict';
const V = () => require('../lib/backend-vm.js');
const BASE = 'https://lulu.invalid'; /* a stand-in base: the check never names a real host, and nothing leaves this process */
function faults(read, plant) {
  const out = [], props = {}, calls = [], files = {}, cache = {};
  let n = 0;
  const file = id => (files[id] = files[id] || { id, shared: 'private', trashed: false, getId: () => id, setSharing(a) { this.shared = a; }, setTrashed(t) { this.trashed = t; } });
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    Utilities: { base64Encode: s => Buffer.from(String(s)).toString('base64'), newBlob: (bytes, type, name) => ({ bytes, type, name }), formatDate: () => '8 December 2026' },
    DriveApp: { Access: { ANYONE_WITH_LINK: 'link', PRIVATE: 'private' }, Permission: { VIEW: 'view', NONE: 'none' },
      createFile: b => { const f = file('F' + (++n)); f.blob = b; return f; }, getFileById: id => file(id) },
    UrlFetchApp: { fetch: (url, o) => { calls.push({ url, o }); const path = url.slice(BASE.length);
      const json = path.indexOf('/auth/realms/glasstree/protocol/openid-connect/token') === 0 ? { access_token: 'tok', expires_in: 3600 }
        : path === '/print-job-cost-calculations/' ? { total_cost_incl_tax: '12.34', currency: 'GBP' }
        : path === '/cover-dimensions/' ? { width: '1300.00', height: '841.89', unit: 'pt' }
        : path === '/print-jobs/' ? { id: 777, status: { name: 'CREATED' } }
        : path === '/print-jobs/777/' ? { id: 777, status: { name: 'SHIPPED' }, line_items: [{ tracking_id: 'TRK123' }] } : null;
      return { getResponseCode: () => (json ? 200 : 404), getContentText: () => JSON.stringify(json || { detail: 'no' }) }; } } };
  const B = V().load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  /* the made-up people: a child (no address), their parent (the address), the owner */
  $(`const ppl = [{ person_id: 'PKID', handle: 'kid', first_name: 'Made', role: 'student', shared_with: 'PPAR' }, { person_id: 'PPAR', first_name: 'Made', last_name: 'Parent', address: '1 Made Up Road, Nowhere Town', postcode: 'ZZ1 1ZZ', email: 'parent@example.invalid', phone: '00000' },
      { person_id: 'POWN', first_name: 'Made', last_name: 'Owner', email: 'owner@example.invalid', role: 'admin' }];
    globalThis.__tasks = {}; globalThis.__gone = [];
    read = () => ({ rows: ppl }); findPerson = (a, id) => ppl.find(p => p.person_id === (id || a)) || null;
    holdsSite_ = r => !!r && r.person_id === 'POWN'; itemViewer_ = row => ({ row, id: row ? row.person_id : '', admin: holdsSite_(row), site: holdsSite_(row), child: !!row && row.role === 'student' });
    newId_ = p => p + Object.keys(__tasks).length;
    itemWrite_ = (b, v) => { const t = b.item; __tasks[t.task_id] = Object.assign({}, __tasks[t.task_id] || {}, t, { by: v.id }); return { ok: true, kind: 'task', id: t.task_id }; };
    itemDeleteOf_ = (k, b) => { __gone.push(b.task_id); delete __tasks[b.task_id]; return { ok: true }; };
    libContent_ = ids => ({ items: Object.fromEntries(ids.map(t => [t, { html: '<p>Work out 3 &times; 4 &le; &pi;r<sup>2</sup></p>', answer: '12', mark_words: 'B1 cao' }])), missing: [] });`);
  if (plant && plant.code) $(plant.code);
  const kid = 'findPerson("", "PKID")', own = 'findPerson("", "POWN")';
  const ask = { op: 'ask', words: 'Edexcel Higher Maths Past papers', ms: true,
    papers: [{ paper: 'P-MADE-1', name: 'Made-up Paper 1', rows: Array.from({ length: 12 }, (_, i) => ({ id: 'Q-MADE-1-' + (i + 1), marks: 4 })) }] };

  /* (1) no LULU_API: refused, nothing fetched */
  const off = JSON.parse($('return JSON.stringify(printAnswer_(' + JSON.stringify(ask) + ', itemViewer_(' + kid + ')));') || '{}');
  if (off.why !== 'print-off' || calls.length) out.push('with LULU_API unset the order still ran (' + JSON.stringify(off).slice(0, 120) + ', ' + calls.length + ' fetches)');
  props.LULU_API = BASE; props.LULU_CLIENT_KEY = 'k'; props.LULU_CLIENT_SECRET = 's';

  /* (2) a child asks */
  const r = $('return JSON.stringify(printAnswer_(' + JSON.stringify(ask) + ', itemViewer_(' + kid + ')));');
  let got = {}; try { got = JSON.parse(r); } catch (e) { out.push('the ask threw: ' + r); return out; }
  if (!got.ok) { out.push('the ask failed: ' + r); return out; }
  const tasks = JSON.parse($('return JSON.stringify(__tasks);')), list = Object.values(tasks);
  const his = list.find(t => JSON.stringify(t.person_id) === '["POWN"]'), mine = list.find(t => JSON.stringify(t.person_id) === '["PKID"]');
  const order = Object.keys(props).filter(k => k.indexOf('PRINT:') === 0).map(k => JSON.parse(props[k]))[0] || {};
  if (!his || !/^Approve print: 1 paper, \d+ pages, ~£12\.34$/.test(his.title)) out.push('the owner\'s task is not "Approve print: N papers, P pages, ~£X": ' + JSON.stringify(his));
  if (!mine || /£|\d+\.\d\d/.test(JSON.stringify(mine)) || /£|cost|12\.34/.test(r)) out.push('the child is sent a price (their task or the reply): ' + JSON.stringify(mine) + ' ' + r);
  if (mine && !/asked for/.test(mine.notes)) out.push('the child\'s task does not say requested: ' + JSON.stringify(mine));
  const tok = calls.find(c => /\/auth\/realms\/glasstree\/protocol\/openid-connect\/token$/.test(c.url));
  if (!tok || !/^Basic /.test(tok.o.headers.Authorization) || tok.o.payload !== 'grant_type=client_credentials') out.push('no client-credentials token was asked of ${LULU_API}/auth/realms/glasstree/...');
  const cost = calls.find(c => c.url === BASE + '/print-job-cost-calculations/');
  if (!cost || JSON.parse(cost.o.payload).line_items[0].page_count !== order.pages) out.push('the price was not asked of /print-job-cost-calculations/ for the bundle\'s page count');
  if (calls.some(c => c.url.indexOf(BASE) !== 0)) out.push('a call went somewhere other than the LULU_API base: ' + calls.map(c => c.url).join(' '));
  /* the PDF */
  const pdf = files[order.file] && files[order.file].blob ? String.fromCharCode(...files[order.file].blob.bytes.map(b => b & 255)) : '';
  const pages = (pdf.match(/\/Type \/Page /g) || []).length;
  if (!/^%PDF-1\.4/.test(pdf) || pages !== order.pages || pages < 3) out.push('the bundle is not one PDF of the order\'s pages (' + pages + ' vs ' + order.pages + ')');
  if (pdf.indexOf('/MediaBox [0 0 595.28 841.89]') === -1) out.push('the bundle is not A4');
  if (pdf.indexOf('(Page 2 of ' + pages + ')') === -1 || pdf.indexOf('(@family. printed copy)') === -1) out.push('the bundle has no cover sheet or no page numbers');
  if (pdf.indexOf('mark scheme') === -1 || pdf.indexOf('(B1 cao)') === -1) out.push('the mark schemes asked for are not in the bundle');
  if (pdf.indexOf('pi') === -1 || /[^\x00-\xff]/.test(pdf)) out.push('a character the built-in font has not was written as it is');
  const xref = /startxref\n(\d+)/.exec(pdf), offs = xref ? pdf.slice(+xref[1]).split('\n').slice(3).filter(l => / 00000 n $/.test(l)).map(l => +l.slice(0, 10)) : [];
  if (!xref || pdf.slice(+xref[1], +xref[1] + 4) !== 'xref' || offs.some((o, i) => pdf.slice(o, o + String(i + 1).length + 6) !== (i + 1) + ' 0 obj')) out.push('the PDF\'s cross-reference table does not point at its objects');

  /* (3) the binding */
  const bind = JSON.parse($('return JSON.stringify([printBinding_(2), printBinding_(SHARED_SETTINGS.print.coilMaxPages), printBinding_(SHARED_SETTINGS.print.coilMaxPages + 1), printBinding_(SHARED_SETTINGS.print.capPages + 1)]);') || '[]');
  if (JSON.stringify(bind) !== JSON.stringify(['coil', 'coil', 'perfect', null])) out.push('the binding by page count is not coil, then perfect bound, then none over the cap: ' + JSON.stringify(bind));

  /* (4) the child cannot approve; the owner's tick does */
  const no = JSON.parse($('return JSON.stringify(printAnswer_({ op: "approve", order: "' + order.id + '" }, itemViewer_(' + kid + ')));') || '{}');
  const kidTick = $('return JSON.stringify(printTicked_("PKID", [{ key: "habit:task:' + order.ownerTask + '@once" }]));');
  if (!no.error || calls.some(c => /\/print-jobs\/$/.test(c.url)) || kidTick !== 'null') out.push('one who is not the owner approved a print');
  $('printTicked_("POWN", [{ key: "habit:task:' + order.ownerTask + '@once" }]);');
  const job = calls.find(c => c.url === BASE + '/print-jobs/'), jb = job ? JSON.parse(job.o.payload) : {};
  const li = (jb.line_items || [])[0] || {}, ship = jb.shipping_address || {};
  if (!job) out.push('the owner\'s tick made no Lulu print job');
  else {
    if (li.pod_package_id !== 'A4BWCOIL'.replace('A4BWCOIL', $('return SHARED_SETTINGS.print.pod.coil;'))) out.push('the print job is not A4 black and white coil bound: ' + li.pod_package_id);
    if (!/^0827X1169BW/.test(String(li.pod_package_id))) out.push('the product is not A4 (8.27 x 11.69 in) black and white: ' + li.pod_package_id);
    if (ship.postcode !== 'ZZ1 1ZZ' || ship.street1 !== '1 Made Up Road' || ship.city !== 'Nowhere Town') out.push('the job is not shipped to the address on the people data: ' + JSON.stringify(ship));
    const src = li.printable_normalization || {};
    if (!src.interior || !/id=F\d+$/.test(src.interior.source_url) || !src.cover) out.push('the job does not carry the bundle and its cover by link');
    if (files[order.file].shared !== 'link') out.push('the bundle was not shared by link for Lulu to fetch');
  }
  const after = JSON.parse($('return JSON.stringify(__tasks);'));
  if (!after[order.myTask] || !/approved/.test(after[order.myTask].notes)) out.push('the child\'s task does not say approved');
  if (after[order.ownerTask]) out.push('the owner\'s task stayed after he approved');

  /* (5) posted, with tracking; the links taken back */
  const st = JSON.parse($('return JSON.stringify(printAnswer_({ op: "status", key: "' + order.key + '" }, itemViewer_(' + kid + ')));') || '{}');
  if (st.step !== 'posted' || !/TRK123/.test(st.said || '') || !/TRK123/.test((JSON.parse($('return JSON.stringify(__tasks);'))[order.myTask] || {}).notes || '')) out.push('Lulu\'s SHIPPED is not said as posted with its tracking: ' + JSON.stringify(st));
  if (files[order.file] && files[order.file].shared !== 'private') out.push('the bundle stays shared by link after Lulu has it');

  /* (6) no Lulu host written in the code */
  const code = plant && plant.code ? plant.code : ['backend/print-post.gs', 'js/shared-print.js', 'js/learn.js'].map(f => read(f)).join('\n');
  if (/lulu\.com/i.test(code)) out.push('a Lulu host is written in the code: the base must be the Script Property LULU_API alone');
  return out;
}
module.exports = {
  run: (read, tracked, plant) => faults(read, plant),
  fail: 'print and post broke: a price could reach a child, the base is not LULU_API alone, or an order does not move as the owner said',
  pass: 'print and post: one bundle, the owner approves by his tick, Lulu stubbed, no price to the child',
  breaks: [
    { what: 'the base hard-coded', code: 'luluBase_ = function () { return "https://api.lulu.com"; };' },
    { what: 'the child told the price', code: 'const __t = printTell_; printTell_ = function (o) { __t(o); __tasks[o.myTask].notes += " ~£" + (o.cost && o.cost.amount); }; const __a = printAsk_; printAsk_ = function (b, v) { const r = __a(b, v); Object.values(__tasks).filter(t => String(t.person_id) === v.id).forEach(t => { t.notes += " £12.34"; }); return r; };' },
    { what: 'always coil bound', code: 'printBinding_ = function (p) { return p > 0 ? "coil" : null; };' },
    { what: 'anyone\'s tick approves', code: 'printTicked_ = function (pid, items) { const ids = items.map(it => (/^habit:task:([^@]+)@/.exec(it.key) || [])[1]); const o = printOrders_().find(x => x.step === "requested" && ids.indexOf(x.ownerTask) !== -1); return o ? printApprove_(o) : null; };' },
    { what: 'no page numbers', code: 'const __l = printLayPure_; printLayPure_ = function (c, b, p) { return __l(c, b, p).map(pg => pg.filter(d => !/^Page \\d+ of/.test(d.t || ""))); };' },
    { what: 'posted without tracking', code: 'printStepOf_ = function (s) { return s === "SHIPPED" ? "printing" : s ? "approved" : "requested"; };' }
  ]
};
