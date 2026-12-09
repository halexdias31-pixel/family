/* ONE-LETTER SETTINGS NAMED (refactor 4, 7 Dec): the config rows M, s, h and P renamed for what they do, each value kept exactly. M is the
   tutor's pounds an hour when no tutor is named (the open rate; js/core-price.js, backend get-start.gs baseRate); s the share of the base rate
   each extra subject adds; h the hours a session runs when a job sets none (get-shop.gs, the waitlist price); P the business share of each
   extra seat (the tutor keeps the rest; js/core-price.js businessShare_). The code reads the old name while it is there, else the new, so a new-name row
   seeded at a default before this job runs never changes a price. A row with the old key is renamed; a new-key row already seeded beside it goes, so the owner's value is the one kept. Backup
   first; a re-run is "nothing to do". Proven on a book() by tools/checks/config-names.js. because: should.once+word:name */
const CONFIG_NAMES_ = { M: 'open_rate_per_hour', s: 'extra_subject_share', h: 'hours_per_session', P: 'business_seat_share' };
const configOld_ = r => Object.prototype.hasOwnProperty.call(CONFIG_NAMES_, S(r.key).trim()) ? S(r.key).trim() : '';
function configNamesJob_() {
  const isNew = r => Object.keys(CONFIG_NAMES_).find(o => CONFIG_NAMES_[o] === S(r.key).trim());
  return { parts: [
    /* a new-key row seeded beside its old one goes: the old row, renamed, keeps the owner's value. */
    { tab: TAB.config, from: t => t.rows.filter(r => { const o = isNew(r); return o && t.rows.some(x => S(x.key).trim() === o); }), to: () => null },
    { tab: TAB.config, from: t => t.rows.filter(r => configOld_(r)), to: r => ({ key: CONFIG_NAMES_[configOld_(r)] }) }],
    said: l => l.length + ' config row(s): M, s, h and P named for what they do, values kept' };
}
function proofConfigNames_() { return readKind_('setting').rows.filter(r => configOld_(r)).map(r => S(r.key)).join(', '); }
