/* ONE WAY IN (Mark 2, 14; owner, 4 Dec: the inbox is things): every row still waiting in the old docket_inbox and booking_inbox tabs copied into
   an inbox thing (kind `inbox`, `to` docket or booking, status not yet applied, its columns its fields), read back and proven; from then on the
   runs read the inbox things only (inboxTabsRetired_). The tabs themselves are kept (never deleted: the owner's data). A thing's id is the
   row's cells, so a re-run finds every row already copied and says "nothing to do". because: should.once+site.holds */
const INBOX_TABS_JOB = 'inbox-tabs-5dec';
const INBOX_TABS_ = [{ tab: 'docket_inbox', to: 'docket' }, { tab: 'booking_inbox', to: 'booking' }];
/* whether the old tabs are retired: the job ran (the runs then read the inbox things only). */
function inboxTabsRetired_() { try { return !!PropertiesService.getScriptProperties().getProperty('MIGRATED_' + INBOX_TABS_JOB); } catch (e) { return false; } }
/* a cell as the runs read it: a sheet date as its day (and time), a sheet time as hh:mm. */
function inboxTabsCell_(v) {
  if (!(v instanceof Date)) return S(v).trim();
  const hm = /(\d{1,2}):(\d{2})/.exec(fmtTime(v)), t = hm ? ('0' + hm[1]).slice(-2) + ':' + hm[2] : '';
  return v.getFullYear() < 1900 ? t : lsDay_(v) + (t && t !== '00:00' ? 'T' + t : '');
}
/* a waiting row's fields (empty cells left out), or null for an empty or done row. */
function inboxTabsDetails_(row, H) {
  const d = {};
  let done = false;
  H.forEach(h => { const k = S(h).trim().toLowerCase(), v = inboxTabsCell_(row[h]); if (k === 'result') done = v === INBOX_DONE; else if (k && v) d[k] = v; });
  return Object.keys(d).length && !done ? d : null;
}
const inboxTabsId_ = (to, d) => 'inbox-' + to + '-' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, taskKey_(to, d))).slice(0, 16);
function inboxTabsHeld_() { return new Set(storeImg_(TAB.things, [INBOX_KIND]).rows.filter(r => S(r.kind) === INBOX_KIND).map(r => S(r.id))); }
/* an old tab's rows by its own header (the tabs are not in WHERE: they sit in the Ledger beside people). */
function inboxTabsRead_(tab) {
  const ss = readKind_('person').sheet.getParent(), sh = ss.getSheetByName(tab);
  if (!sh || sh.getLastRow() < 2) return { headers: [], rows: [] };
  const v = sh.getRange(1, 1, sh.getLastRow(), Math.max(sh.getLastColumn(), 1)).getValues(), H = v[0].map(h => S(h).trim());
  return { headers: H, rows: v.slice(1).map((r, i) => { const o = { _row: i + 2 }; H.forEach((h, j) => { if (h) o[h] = r[j]; }); return o; }) };
}
/* the rows of one old tab not yet held as an inbox thing. */
function inboxTabsLeft_(T, t) {
  const held = inboxTabsHeld_();
  return (t.rows || []).filter(r => { const d = inboxTabsDetails_(r, t.headers || []); return d && !held.has(inboxTabsId_(T.to, d)); });
}
function inboxTabsMake_(T, t, r) {
  const d = inboxTabsDetails_(r, t.headers || []);
  if (!d) return '';
  const img = storeImg_(TAB.things, [INBOX_KIND]);
  const cells = taskCells_(storeTaskShape_(INBOX_KIND), Object.assign({}, d, { to: T.to, status: INBOX_WAITING }));
  storeTaskWrite_(img, Object.assign({ id: inboxTabsId_(T.to, d), kind: INBOX_KIND }, cells));
  return '';
}
function proofInboxTabs_() {
  clearCache();
  const left = INBOX_TABS_.map(T => { const n = inboxTabsLeft_(T, inboxTabsRead_(T.tab)).length; return n ? n + ' ' + T.tab + ' row(s) not in things' : ''; }).filter(Boolean);
  return left.join(', ');
}
const inboxTabsJob_ = () => ({ parts: INBOX_TABS_.map(T => ({ tab: T.tab, read: () => inboxTabsRead_(T.tab), from: t => inboxTabsLeft_(T, t), make: r => inboxTabsMake_(T, inboxTabsRead_(T.tab), r) })),
  said: list => list.length + ' waiting inbox row(s) copied into things (the tabs kept)' });
