/* OLD CLIENT ERRORS INTO THE EVENTS LOG (owner-approved SSOT merge, 7 Dec): what broke on a phone is written to events_log since 6 Dec
   (post-signin.gs postClientError_, kind client_error); the older client_errors rows (in things since things-client_error) are each written
   there too, at their last time, by 'site', with what broke as `what`, where as `item` and the rest as `data`, then cut. Backup first (each
   row whole); a re-run is "nothing to do". Proven on a book() by tools/checks/client-errors.js. because: should.once+should.safe */
function clientErrorEvent_(r) {
  const ms = Number(r.last_at) || Number(r.first_at) || 0;
  return { at: ms ? new Date(ms) : new Date(), who: 'site', kind: 'client_error', what: S(r.message).slice(0, 300), item: S(r.where).slice(0, 200),
    data: JSON.stringify({ error_id: S(r.error_id), first_at: Number(r.first_at) || '', count: Number(r.count) || 1, devices: Number(r.devices) || '', version: S(r.version), screen: S(r.screen) }) };
}
function clientErrorsJob_() {
  return { parts: [
    { tab: TAB.client_errors, from: t => t.rows.filter(r => S(r.error_id)), make: r => { const ev = storeImg_(TAB.events_log, ['client_error']), c = clientErrorEvent_(r);
      if (ev.headers.indexOf('data') < 0) return 'the events log has no data column';
      tabAppend_(ev.sheet, [ev.headers.map(h => (c[h] === undefined ? '' : c[h]))]); clearCache(); return ''; } },
    { tab: TAB.client_errors, from: t => t.rows.filter(r => S(r.error_id)), to: () => null }],
    said: l => (l.length / 2) + ' old client error(s) written to the events log and cut' };
}
function proofClientErrors_() { const n = readKind_('client_error').rows.filter(r => S(r.error_id)).length; return n ? n + ' old client error row(s) left' : ''; }
