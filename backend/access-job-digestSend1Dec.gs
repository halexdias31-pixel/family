/* THE SUNDAY PARENT EMAIL SENT (owner, 30 Nov: his go-ahead): `weekly_digest` send, at the hour on the config tab (weekly_digest_hour, the
   owner's 18:00, London: his time zone, DIGEST_TZ), booked by installWeeklyDigest_. Each child's lesson comments go beside their practice. */
const DIGEST_SEND_1DEC = { mode: 'send', hour: '18' };
function digestSendWrong_() {
  clearCache();
  const cfg = config(), bad = [];
  if (digestMode_(cfg) !== DIGEST_SEND_1DEC.mode) bad.push('weekly_digest is ' + digestMode_(cfg));
  if (digestHour_(cfg) !== +DIGEST_SEND_1DEC.hour) bad.push('weekly_digest_hour is ' + digestHour_(cfg));
  if (!digestScheduled_(DIGEST_RUN)) bad.push('no Sunday run booked');
  else if (digestBookedHour_(cfg) !== +DIGEST_SEND_1DEC.hour) bad.push('booked at ' + digestBookedHour_(cfg));
  return bad.join('; ');
}
function digestSend1DecRun_() {
  if (!digestSendWrong_()) return 'nothing to do';
  withWriteLock_(() => {
    clearCache();
    const t = read(TAB.config);
    if (!t.sheet) throw new Error('no config tab');
    [['weekly_digest', DIGEST_SEND_1DEC.mode], ['weekly_digest_hour', DIGEST_SEND_1DEC.hour]].forEach(([k, v]) => {
      const row = t.rows.find(x => norm(x.key) === k);
      if (row) setCell(t, row, 'value', v); else addRow(t, { key: k, value: v, what_it_does: '' }); });
  }, { block: true, wait: 30000 });
  clearCache();
  installWeeklyDigest_();
  return 'the Sunday parent email set to send at ' + DIGEST_SEND_1DEC.hour + ':00 London';
}
