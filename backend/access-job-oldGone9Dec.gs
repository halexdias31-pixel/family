/* OLD RECORDS OF REMOVED FEATURES ARCHIVED (owner, 9 Dec): rows no live code reads are copied whole to backup_old_gone_9dec, read back, then
   cut: every receipt, post and product row (the shop and its avatar items, AV-*, included) and their `~moved` marker rows; the config rows of
   the old AI settings (no AI in marking; the assistant was removed); and on each person the fields of removed features: xp, credits, every
   high_score_*, avatar and avatar_owned (each old value kept in the backup first). family_link, application and report rows, and the other
   `~moved` markers, are left: live code still reads them. A re-run is "nothing to do". Proven on a book() by tools/checks/old-gone.js.
   because: should.once+should.safe */
const OLD_GONE_KINDS_ = ['receipt', 'post', 'product'];
const OLD_GONE_CONFIG_ = ['gemini_model', 'gemini_model_fallback', 'ai_marks_per_day', 'ai_thinking', 'ai_thinking_essay', 'assistant_questions_per_day', 'rewrite_coach_per_day'];
function oldGoneField_(k) { return ['xp', 'credits', 'avatar', 'avatar_owned'].indexOf(k) >= 0 || /^high_score_/.test(k); }
const oldGoneRows_ = t => (t.rows || []).filter(r => OLD_GONE_KINDS_.indexOf(S(r.kind)) >= 0);
const oldGoneConfig_ = t => (t.rows || []).filter(r => OLD_GONE_CONFIG_.indexOf(S(r.key)) >= 0);
const oldGonePerson_ = r => Object.keys(r).filter(k => oldGoneField_(k) && S(r[k]) !== '');
function oldGoneJob_() {
  const parts = [{ tab: TAB.things, kinds: OLD_GONE_KINDS_, from: oldGoneRows_, to: () => null }];
  if (tabSheet_(TAB.items)) parts.push({ tab: TAB.items, kinds: OLD_GONE_KINDS_, from: oldGoneRows_, to: () => null });
  parts.push({ tab: TAB.config, from: oldGoneConfig_, to: () => null });
  parts.push({ tab: TAB.people, from: t => t.rows.filter(r => oldGonePerson_(r).length),
    to: r => Object.fromEntries(oldGonePerson_(r).map(k => [k, undefined])) });
  return { parts, said: l => l.length + ' old record(s) archived: ' + OLD_GONE_KINDS_.concat(['config', 'person']).map(k => k + ' ' + l.filter(x => (x.p.kinds ? S(x.row.kind) : x.p.tab === TAB.config ? 'config' : 'person') === k).length).join(', ') + ' (each kept whole in the backup first)' };
}
function proofOldGone_() {
  clearCache();
  const rows = [TAB.things, TAB.items].filter(t => tabSheet_(t)).map(t => oldGoneRows_(storeImg_(t, OLD_GONE_KINDS_)).length).reduce((a, b) => a + b, 0);
  const cfg = oldGoneConfig_(read(TAB.config)).length, ppl = read(TAB.people).rows.filter(r => oldGonePerson_(r).length).length;
  return rows + cfg + ppl ? rows + ' old row(s), ' + cfg + ' old setting(s), ' + ppl + ' person(s) with old fields left' : '';
}
