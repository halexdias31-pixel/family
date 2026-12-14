/* @family. — tools/checks/email-sheet.js EMAIL A SHEET, RUN AS THE BACKEND RUNS IT (owner, 8 Dec, queue 3: backend/email-sheet.gs, js/shared-print.js).
   No network: MailApp, Gmail (inboxGet_), the Script Properties and the done record are stand-ins, the people made up.
   (1) Only the owner sends. (2) The child's email reproduces the sheet: numbered questions with marks, fractions drawn over their line and
   powers raised (inline, no stylesheet), tables ruled, a working box and an answer line each, how to reply, the source credited, the PDF
   attached; NO ANSWER KEY (key, accepts, mark words) anywhere in it or its PDF. (3) To the child's own email, else a parent's. (4) A reply
   "1) 9" is read by number, the quoted email ignored, each answer marked by the one marker and kept as an answer in the site is: right, wrong,
   or unmarked ("sent": Can not be marked yet) where no key marks it; read once. Each break is planted and must be caught. because: owner+should.true */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(read, plant) {
  const out = [], props = {}, sent = [];
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
    MailApp: { sendEmail: o => { sent.push(o); }, getRemainingDailyQuota: () => 100 },
    /* Apps Script's converter, stood in: the PDF of an html blob carries the html it was made from */
    Utilities: { newBlob: (data, type, name) => ({ data, type, name, getDataAsString: () => (Array.isArray(data) ? Buffer.from(data.map(b => b & 255)).toString('utf8') : String(data)), getAs: t => ({ type: t, html: String(data), setName(x) { this.name = x; return this; }, getDataAsString: () => '%PDF-1.4\n<< /Type /Page >>' }) }), formatDate: () => '8 December 2026',
      base64DecodeWebSafe: s => Array.from(Buffer.from(s, 'base64url')) } };
  const B = V().load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('SHARED_SETTINGS.mail = { send: true };'); /* the sheet's own words are checked as if the one mail switch were on (owner, 9 Dec: it is off) */
  $(`const ppl = [{ person_id: 'PKID', handle: 'kid', first_name: 'Made', role: 'student', shared_with: 'PPAR' }, { person_id: 'PPAR', first_name: 'Made', email: 'parent@example.invalid' },
      { person_id: 'POWN', first_name: 'Made', email: 'owner@example.invalid', role: 'admin' }, { person_id: 'PTEEN', handle: 'teen', email: 'teen@example.invalid', role: 'student' }];
    globalThis.__subs = [];
    read = () => ({ rows: ppl }); findPerson = (a, id) => ppl.find(p => p.person_id === (id || a)) || null;
    holdsSite_ = r => !!r && r.person_id === 'POWN'; taskViewer_ = row => ({ row, id: row ? row.person_id : '', admin: holdsSite_(row), site: holdsSite_(row), child: !!row && row.role === 'student' });
    withWriteLock_ = fn => { fn(); }; clearCache = () => {}; submissionsTouched_ = () => {};
    submissionsAppend_ = (pid, items) => { items.forEach(it => __subs.push(Object.assign({ pid }, it))); return { wrote: items.length, saved: {} }; };
    const C = { 'q:Q-1': { html: '<p>Work out 3&frasl;4 + 1&frasl;8 and 2^3</p>', answer: '9', accept: 'nine', mark_words: 'B1 SECRET-MW' },
      'q:Q-2': { lead: '<p>The table</p>', html: '<table><tr><td>x</td><td>1</td></tr></table>', answer: 'SECRET-KEY-77', accept: 'SECRET-ACC' },
      'q:Q-3': { html: '<p>Explain why.</p>' }, 'q:Q-4': { html: '<p>Draw it.</p>', answer: '5', answer_type: 'drawing' }, 'q:Q-5': { html: '<p>Half of 10?</p>', answer: '5' } };
    libContent_ = ids => ({ items: Object.fromEntries(ids.filter(t => C[t]).map(t => [t, C[t]])), missing: [] });
    globalThis.__mail = { messages: [] };
    inboxGet_ = path => { if (/^messages\\?/.test(path)) return { messages: __mail.messages.map(m => ({ id: m.id })) };
      const m = __mail.messages.find(x => path.indexOf('messages/' + x.id) === 0); return { internalDate: '1765180800000', payload: { mimeType: 'multipart/alternative', parts: [{ mimeType: 'text/plain', body: { data: m.data } }] } }; };`);
  if (plant && plant.code) $(plant.code);
  const papers = [{ paper: 'P-MADE', name: 'Made-up Worksheet', rows: [1, 2, 3, 4, 5].map(i => ({ id: 'Q-' + i, marks: i === 2 ? 2 : 1 })) }];
  const call = (who, b) => { const r = $('return JSON.stringify(sheetAnswer_(' + JSON.stringify(b) + ', taskViewer_(findPerson("", "' + who + '"))));'); try { return JSON.parse(r); } catch (e) { return { threw: r }; } };

  /* (1) only the owner */
  const no = call('PTEEN', { op: 'send', who: 'PKID', papers });
  if (!no.error || sent.length) out.push('one who is not the owner emailed a sheet: ' + JSON.stringify(no));

  /* (2) and (3) the owner sends to a child with no email of their own */
  const r = call('POWN', { op: 'send', who: 'PKID', papers, words: 'Maths' });
  const m = sent[0];
  if (!r.ok || !m) { out.push('the owner\'s send failed: ' + JSON.stringify(r)); return out; }
  if (m.to !== 'parent@example.invalid') out.push('a child with no email was not sent to their parent: ' + m.to);
  const html = String(m.htmlBody), text = String(m.body), att = (m.attachments || [])[0], pdf = att ? att.getDataAsString() : '';
  if (/SECRET|B1 /.test(html + text + pdf)) out.push('an answer key, accept or mark words reached the child\'s email or its PDF');
  if (!att || !/^%PDF-1\.4/.test(pdf) || att.type !== 'application/pdf' || att.html.indexOf(html.slice(0, 200)) === -1) out.push('no printable PDF of the emailed sheet is attached');
  if (!/border-top:1px solid currentColor/.test(html) || /class="frac/.test(html) || !/<sup>3<\/sup>/.test(html)) out.push('fractions or powers are not set inline in the email (over their line, raised)');
  const td = /<td (?:style="([^"]*)"|class="([\w ]+)")>x</.exec(html), tdRule = td && (td[1] || td[2].split(' ').map(c => (new RegExp('\\.' + c + '\\{([^}]*)\\}').exec(html) || [])[1] || '').join(';'));
  if (!/border:1px solid/.test(tdRule || '')) out.push('a table is not ruled in the email');
  if (!/<b>1\.<\/b> \(1 mark\)/.test(html) || !/<b>2\.<\/b> \(2 marks\)/.test(html) || !/<b>5\.<\/b>/.test(html)) out.push('the questions are not numbered with their marks');
  if ((html.match(/>Working</g) || []).length !== 5 || (html.match(/Answer \d\) _+/g) || []).length !== 5) out.push('not every question has a working box and an answer line');
  if (!/one per line/.test(text) || !/Questions from Made-up Worksheet/.test(text) || !/\[ES[a-z0-9]+\]/.test(m.subject)) out.push('the email does not say how to reply, credit its source, or carry its tag');
  const teen = call('POWN', { op: 'send', who: 'PTEEN', papers });
  if (!teen.ok || (sent[1] || {}).to !== 'teen@example.invalid') out.push('a student with their own email was not sent to it');

  /* (4) the reply marked */
  $('__mail.messages.push({ id: "M1", data: "' + Buffer.from('Hi sir\n1) 9\n2. 12\n3: because it is\nQ4 a drawing\n5) 5 \n\nOn Mon, 8 Dec 2026, Made wrote:\n1) 12\n> 1) ____').toString('base64url') + '" });');
  const rep = call('POWN', { op: 'replies', id: r.id });
  const subs = JSON.parse($('return JSON.stringify(__subs);') || '[]'), v = n => (subs.find(s => s.key === 'q:Q-' + n) || {}).verdict;
  const want = { 1: 'right', 2: 'wrong', 3: 'sent', 4: 'sent', 5: 'right' };
  if (!rep.ok || subs.length !== 5 || Object.keys(want).some(n => v(n) !== want[n]) || subs.some(s => s.pid !== 'PKID')) out.push('the reply was not marked as the one marker marks it (want ' + JSON.stringify(want) + '): ' + JSON.stringify(subs.map(s => [s.key, s.answer, s.verdict])) + ' ' + JSON.stringify(rep));
  if (!/2 right, 1 wrong, 2 can not be marked yet/.test(rep.said || '')) out.push('the owner is not told what was marked: ' + JSON.stringify(rep));
  call('POWN', { op: 'replies', id: r.id });
  if (JSON.parse($('return JSON.stringify(__subs);') || '[]').length !== 5) out.push('a reply already read was kept again');
  /* the parse alone: an unnumbered reply is one answer per line */
  const un = JSON.parse($('return JSON.stringify(sheetReplyPure_("9\\n12\\n"));') || '{}');
  if (un[1] !== '9' || un[2] !== '12') out.push('an unnumbered reply is not one answer per line: ' + JSON.stringify(un));
  return out;
}
module.exports = {
  run: (read, tracked, plant) => faults(read, plant),
  fail: 'email a sheet broke: an answer key could reach a child, the maths is not set, or a reply is not marked as the one marker marks it',
  pass: 'email a sheet: the owner\'s alone, no key in it, fractions set, the PDF attached, the reply marked and kept',
  breaks: [
    { what: 'the key shown', code: 'SHEET_SHOWS.push("answer", "mark_words");' },
    { what: 'fractions left to a stylesheet', code: 'sheetInline_ = function (h) { return typeset_(String(h)); };' },
    { what: 'the quoted email read as answers', code: 'const __r = sheetReplyPure_; sheetReplyPure_ = function (t) { return __r(String(t).replace(/\\nOn [^\\n]*wrote:/, "")); };' },
    { what: 'every answer marked right', code: 'const __m = sheetMarkPure_; sheetMarkPure_ = function (a, b, c, d) { return __m(a, b, c, d).map(q => Object.assign(q, { verdict: "right" })); };' },
    { what: 'anyone may send', code: 'const __s = sheetAnswer_; sheetAnswer_ = function (b, v) { return __s(b, Object.assign({}, v, { site: true })); };' },
    { what: 'a child\'s own email only', code: 'sheetEmailOf_ = function (r) { return String(r.email || ""); };' }
  ]
};
