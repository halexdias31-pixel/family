/* ONE PRICE FORMULA (owner, 5 Dec): the config rows the old formula used, said once here; the job (backend/access-jobs.gs price-formula-5dec)
   removes them through migrate_ (backup first). because: should.once */
const PRICE_OLD_KEYS_ = ['formula_per_hour', 'formula_tutor', 'formula_profit', 'w', 'B', 'c', 'b', 'a'];
/* ITS PROOF: the five old letters gone, and each formula_* row holds the wording CONFIG_DEFAULTS seeds (seeded on purpose). because: should.once */
const PRICE_GONE_KEYS_ = ['w', 'B', 'c', 'b', 'a'];
function proofPriceFormula_() {
  const rows = read(TAB.config).rows, key = r => S(r.key).trim();
  const left = rows.filter(r => PRICE_GONE_KEYS_.indexOf(key(r)) !== -1).map(key);
  const off = CONFIG_DEFAULTS.filter(d => /^formula_/.test(d[0])).filter(d => !rows.some(r => key(r) === d[0] && S(r.what_it_does) === S(d[2]))).map(d => d[0] + ' wording');
  return left.concat(off).join(', ');
}
/* THE JOB (fixed 7 Dec: live it ran "nothing to do" but was never proven, "formula_total wording": the seed adds a missing row only, so a
   formula_* row already there kept its old words for ever). It removes the old rows and writes each formula_* row's words as the seed has
   them; those rows only explain the price (config() skips formula_*), so no price moves. Backup first; proven on a book() by
   tools/checks/price-formula.js. because: should.once */
function priceFormulaSeed_(k) { return CONFIG_DEFAULTS.find(d => /^formula_/.test(d[0]) && d[0] === k); }
const priceFormulaJob_ = () => ({ parts: [
  { tab: TAB.config, from: t => t.rows.filter(r => PRICE_OLD_KEYS_.indexOf(S(r.key).trim()) !== -1), to: () => null },
  { tab: TAB.config, from: t => t.rows.filter(r => { const d = priceFormulaSeed_(S(r.key).trim()); return d && S(r.what_it_does) !== S(d[2]); }), to: r => ({ what_it_does: S(priceFormulaSeed_(S(r.key).trim())[2]) }) }],
  said: l => l.length + ' change(s): the old formula rows removed, the formula rows\' words as seeded' });
function priceFormulaOld_() { return read(TAB.config).rows.map(r => S(r.key).trim()).filter(k => PRICE_OLD_KEYS_.indexOf(k) !== -1); }
/* THE OWNER'S FACTS FOR P003 (5 Dec): rate 15, one seat only, no discount; with them Lucca's 2-hour lesson is family £30, tutor £30,
   business £0, so the one stored agreement's amounts are set to that (the stored tutorPayPence 1400 was wrong). No amount is worked out
   when read and no invoice item is made. because: owner */
const PRICE_TUTOR_ID_ = 'P003', PRICE_TUTOR_SET_ = { rate_per_hour: 15, min_students: 1, max_students: 1 }, PRICE_AGREEMENT_ID_ = 'A-L-mx7v7sof08b5d';
const PRICE_AGREEMENT_SET_ = { totalPence: 3000, perLessonPence: 3000, tutorPayPence: 3000 };
const priceTutorRow_ = t => t.rows.filter(r => S(r.person_id) === PRICE_TUTOR_ID_);
function priceAgreementWrong_(row) {
  const a = row || lessonRowsOf_(lessonImg_(), 'agreement').find(r => S(r.id) === PRICE_AGREEMENT_ID_); if (!a) return 'no agreement ' + PRICE_AGREEMENT_ID_;
  const f = jsonOr_(a.fields, {});
  return Object.keys(PRICE_AGREEMENT_SET_).filter(k => N(f[k]) !== PRICE_AGREEMENT_SET_[k]).map(k => k + ' ' + JSON.stringify(f[k])).join(', ');
}
function proofPriceTutor_() { const r = priceTutorRow_(read(TAB.people))[0];
  return !r ? 'no ' + PRICE_TUTOR_ID_ : Object.keys(PRICE_TUTOR_SET_).filter(k => S(r[k]) !== S(PRICE_TUTOR_SET_[k])).map(k => PRICE_TUTOR_ID_ + ' ' + k).join(', '); }
