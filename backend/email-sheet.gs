/* @family. — backend/email-sheet.gs EMAIL A SHEET TO A STUDENT (owner, 8 Dec, queue 3: docs/owner-queue.md). One mode of the one action
   `item` (tasks.gs taskAnswer_, mode `sheet`), the owner's alone:
     send     a Finder selection's papers (js/shared-print.js printPapersOf_, held by printPapersIn_) to one person: ONE email (backend/email.gs
              emailOf_) whose cards are the sheet (js/shared-print.js sheetEmailPure_: numbered questions with marks, fractions and powers set,
              tables, a working box and an answer line each; never what marks it), asking for the answers one per line, crediting the source,
              with the printable PDF (backend/print-post.gs, never the mark scheme). To the person's own email, else a parent's.
     entries  the entries to a send, read from the owner's Gmail (backend/inbox.gs, read only), each answer marked by the one marker
              (js/shared-print.js sheetMarkPure_ → js/mark-levels.js markAnswer_, the site's one marker) and kept on the student's done record as an answer in
              the site is (dopost.gs entrysAppend_); one the code cannot mark is kept unmarked ("Can not be marked yet").
   A send is a Script Property SHEET:<id> (no new tab): who, where, the papers, the entries already read. No price anywhere. because: should.once+owner */
/* An emailed sheet's id length, and how many answers one look at the inbox reads. § */
const SHEET_MAIL_ = { idLen: 20, inboxMax: 20 };

const SHEET_PROP_ = 'SHEET:';
const sheetProps_ = () => scriptProps_();
function sheetSendOf_(id) { try { return JSON.parse(sheetProps_().getProperty(SHEET_PROP_ + id) || 'null'); } catch (e) { return null; } }
function sheetKeep_(o) { sheetProps_().setProperty(SHEET_PROP_ + o.id, JSON.stringify(o)); return o; }
/* WHERE IT GOES: the person's own email, else the first of those their profile is shared with who has one. */
function sheetEmailOf_(row) {
  if (S(row && row.email)) return S(row.email);
  const p = profileSharers_(row).find(r => S(r.email));
  return p ? S(p.email) : '';
}
const sheetWho_ = row => S(row && row.handle) || firstNameOf_(row) || S(row && row.title);
/* THE EMAIL ITSELF (pure but for the words): subject with its tag, the sheet's cards, how to entry, the source. */
function sheetMailPure_(id, papers, content, words) {
  const what = S(words).slice(0, LINE_MAX) || papers.map(p => p.name).join(', '), sheet = sheetEmailPure_(papers, content, text_, SITE_URL);
  return emailOf_({ subject: what + ' ' + sheetTag_(id), heading: what, cards: sheet.cards,
    lines: [text_('sheet-reply-how'), text_('sheet-credit', { what: papers.map(p => p.name).join(', ') })], footer: BRAND_NAME });
}

function sheetSendOp_(body) {
  const papers = printPapersIn_(body), row = findPerson('', S(body.who));
  if (!papers.length) return { error: text_('print-nothing'), why: 'papers' };
  if (!row) return { error: text_('err-not-found'), why: 'who' };
  const to = sheetEmailOf_(row);
  if (!to) return { error: text_('sheet-no-email', { who: sheetWho_(row) }), why: 'email' };
  const id = newId_('').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, SHEET_MAIL_.idLen), content = libContent_([].concat(...papers.map(p => p.rows.map(r => 'q:' + r.id)))).tasks;
  const mail = sheetMailPure_(id, papers, content, body.words);
  mailSend_({ to, subject: mail.subject, body: mail.body, htmlBody: mail.htmlBody, name: BRAND_NAME, attachments: [printPdf_(mail.htmlBody, 'sheet-' + id).blob] /* the email's own sheet as its PDF: one look */ }, false, taskViewer_(row));
  sheetKeep_({ id, who: pidOf_(row), papers: papers.map(p => ({ paper: p.paper, name: p.name, rows: p.rows })), at: new Date().toISOString(), read: [] });
  return { ok: true, id, said: text_('sheet-sent', { who: sheetWho_(row) }) };
}

/* A GMAIL MESSAGE'S PLAIN TEXT (format=full): its first text/plain part, base64url (RFC 4648 s.5). because: world:standards */
function sheetPlainOf_(part) {
  if (!part) return '';
  if (/^text\/plain/i.test(S(part.mimeType)) && part.body && part.body.data) return Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString('UTF-8');
  for (const p of part.parts || []) { const t = sheetPlainOf_(p); if (t) return t; }
  return '';
}
function sheetEntriesOp_(body) {
  const id = S(body.id).replace(/[^a-z0-9]/gi, ''), sends = id ? [sheetSendOf_(id)].filter(Boolean) : sheetSends_();
  if (id && !sends.length) return { error: text_('err-not-found'), why: 'send' };
  const tasks = [];
  sends.forEach(o => sheetReadOne_(o).forEach(q => tasks.push(q)));
  if (!tasks.length) return { ok: true, said: text_('sheet-none') };
  const n = k => tasks.filter(q => q.verdict === k).length;
  return { ok: true, said: text_('sheet-marked', { n: tasks.length, right: n('right'), wrong: n('wrong'), later: n('sent') }) };
}
const sheetSends_ = () => { const all = sheetProps_().getProperties() || {}; return Object.keys(all).filter(k => k.indexOf(SHEET_PROP_) === 0).map(k => { try { return JSON.parse(all[k]); } catch (e) { return null; } }).filter(Boolean); };
/* THE MARKER'S DATA, as the site loads it (backend/cards-gen.gs MARK_DATA, built from markRows and word-freq.json): levels and PEEL rules read */
/* (made once an execution from the constant MARK_DATA, never from a request: 1 Jan, the mark door made the 20,000-word map for every
   fifty answers, a minute of gen-all's run; tools/checks/memo-same.js) */
let SHEET_MARK_DATA_ = null;
const sheetMarkData_ = () => SHEET_MARK_DATA_ || (SHEET_MARK_DATA_ = { rows: MARK_DATA.rows, freq: new Map(MARK_DATA.words.map((w, i) => [w, i])) });
/* ONE SEND'S NEW ENTRIES, marked and kept on the student's record; the answers kept. */
function sheetReadOne_(o) {
  const list = inboxGet_('messages?q=' + encodeURIComponent('subject:"' + sheetTag_(o.id) + '" -from:me') + '&maxResults=' + SHEET_MAIL_.inboxMax).messages || [];
  const fresh = list.filter(m => o.read.indexOf(S(m.id)) === -1);
  if (!fresh.length) return [];
  const content = libContent_([].concat(...o.papers.map(p => p.rows.map(r => 'q:' + r.id)))).tasks, tasks = [], D = sheetMarkData_();
  fresh.forEach(m => { const msg = inboxGet_('messages/' + encodeURIComponent(S(m.id)) + '?format=full'), at = Number(msg.internalDate) || Date.now();
    sheetMarkPure_(o.papers, content, sheetEntryPure_(sheetPlainOf_(msg.payload)), null, D).forEach(q => tasks.push({ id: newId_('s'), key: q.key, answer: q.given, verdict: q.verdict, at, label: q.label })); });
  let out = {};
  const busy = withWriteLock_(() => { clearCache(); out = tasks.length ? entrysAppend_(o.who, tasks) : {}; }, { keepPayload: 'after', busy: () => ({ busy: true }) });
  if ((busy && busy.busy) || out.error) throw new Error(out.error || text_('err-busy-resend'));
  if (out.wrote) entrysTouched_(o.who);
  fresh.forEach(m => o.read.push(S(m.id)));
  sheetKeep_(o);
  return tasks;
}

/* THE MODE (tasks.gs taskAnswer_): the owner's alone. */
function sheetAnswer_(body, v) {
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  if (!v.site) return { error: text_('err-not-authorised'), why: 'owner' };
  try {
    const op = S(body.op);
    if (op === 'send') return sheetSendOp_(body);
    if (op === 'replies') return sheetEntriesOp_(body);
    return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
  } catch (e) { return { error: S(e && e.message || e).slice(0, LINE_MAX), why: 'sheet' }; }
}
