/* DRAWINGS OUT OF THE QUESTIONS BOOK, 26 DEC (svg-out-26dec; 26 Dec: the Questions book reached 70 MB, 307 million characters, two thirds of them
   <svg> drawings written inside the words, and every papers pack was refused as over storeLimits.bookBytes): each lib_questions row whose words
   hold a drawing has it kept once as a Drive file by its hash (backend/library-figs.gs) and a reference in its place, a batch a run until none is
   left. As figs-out-22dec: a row is written only when its new words serve back byte for byte the words it held, and read back after. The proof:
   no row's words still hold a drawing long enough to move. because: owner+should.safe */
/* A ROW THAT CANNOT MOVE NEVER BLOCKS THE REST (26 Dec: one row that would not serve back stopped every batch at its head): its id kept in
   SVG_OUT_SKIPPED, the row left exactly as it was, the next run takes the rows after it; the proof still counts it */
/* EVERY SKIPPED ROW KEPT, WITH WHY (27 Dec: live, the list was cut to its last 300, so past 300 the oldest were tried again and skipped again,
   batch after batch, and left never reached 0; and no run said why a row was skipped): ids in as many SVG_OUT_SKIP properties as they need
   (SVG_OUT_SKIPPED0, SVG_OUT_SKIPPED1, ... each under a property's size), each reason counted once in SVG_OUT_WHY with up to 3 ids, said by every
   batch. tools/checks/svgout-skip-kept.js. */
/* (27 Dec, second: the 300 ids the old list held were kept with no reason; read under a new name, so each is tried once more and, if it
   fails again, kept with why. SVG_OUT_SKIP, the old list, is read by nothing now.) */
const SVG_OUT_PER_ = 300, SVG_OUT_KEY_ = 'SVG_OUT_SKIPS4_'; /* (28 Dec, fourth: renamed once a trashed figure file no longer hid a good one, library-figs.gs figsFileIn_, so the 14 rows are tried again; the older lists are deleted, svgOutOldGone_) */ /* (third rename: rows holding already-moved pictures now compare served with served, library-figs.gs figsMovePrep_) */ /* (and again, with where each serve-back first parts kept beside its reason) */ /* (27 Dec, third: renamed again once a picture inside a drawing served back, library-figs.gs figsIn_, so the 67 rows skipped for it are tried again) */
function svgOutSkip_() { const p = PropertiesService.getScriptProperties(); let out = [];
  for (let i = 0; ; i++) { let v = null; try { v = JSON.parse(p.getProperty(SVG_OUT_KEY_ + i) || 'null'); } catch (err) { v = null; } if (!v || !v.length) return out; out = out.concat(v); } }
function svgOutWhy_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(SVG_OUT_KEY_ + 'WHY') || '{}'); } catch (err) { return {}; } }
function svgOutSkipAdd_(id, why) { const p = PropertiesService.getScriptProperties(), skip = svgOutSkip_(); if (skip.indexOf(id) !== -1) return;
  skip.push(id); const i = Math.floor((skip.length - 1) / SVG_OUT_PER_); p.setProperty(SVG_OUT_KEY_ + i, JSON.stringify(skip.slice(i * SVG_OUT_PER_)));
  const at = String(why).split(' @@')[1] || ''; why = String(why).split(' @@')[0];
  const kind = String(why).split(id).join('#').replace(/row \d+/g, 'row #').slice(0, 120), w = svgOutWhy_(), e = w[kind] || (w[kind] = { n: 0, ids: [] });
  e.n++; if (e.ids.length < 3) { e.ids.push(id); if (at) (e.at = e.at || []).push(at.slice(0, SVG_OUT_PER_)); } try { p.setProperty(SVG_OUT_KEY_ + 'WHY', JSON.stringify(w)); } catch (err) { /* reasons too many to keep: the ids are kept */ } }
/* THE OLDER SKIP LISTS GONE (28 Dec: Script Properties past 50 made the settings page read-only): read by nothing. */
function svgOutOldGone_() { try { const p = PropertiesService.getScriptProperties();
  p.getKeys().filter(k => k.indexOf('SVG_OUT_SKIP') === 0 && k.indexOf(SVG_OUT_KEY_) !== 0).forEach(k => p.deleteProperty(k)); } catch (err) { /* best-effort: the next run tries again */ } }
function svgOutRead_(n) { svgOutOldGone_(); return { headers: ['id', 'row'], rows: figsFirst_(n || FIGS_JOB_BATCH, FIGS_FIND_SVG_, svgOutSkip_()).map(r => ({ _row: r.row, id: r.id, row: String(r.row) })) }; }
function svgOutWrite_(r, set, t, prep) { const why = figsMoveCommit_(r._row, prep || figsMovePrep_(r._row)); if (!why || why.indexOf(FIGS_CHANGED_) !== -1) return ''; /* a row changed meanwhile is not skipped: the next run takes it */
  svgOutSkipAdd_(r.id, why); return ''; }
/* THE DOOR'S ONE BATCH (`?ledger=svgout`, .github/workflows/ledger-move.yml): one run now, then what is left; the workflow asks again when it answers */
function svgOutBatch_(n) { const m = MIGRATIONS.find(x => x.id === 'svg-out-26dec'); let said = '', error = '';
  const k = Math.max(1, Math.min(FIGS_JOB_BATCH, Number(n) || FIGS_JOB_BATCH));
  try { said = migrate_(Object.assign({ id: m.id, backup: m.backups[0] }, svgOutJob_(k))); } catch (err) { error = String((err && err.message) || err); }
  /* left: 0 when no row not skipped still holds a drawing, else 1 (more to do); counted whole only by the proof */
  return { said: said, error: error, left: figsFirst_(1, FIGS_FIND_SVG_, svgOutSkip_()).length, skipped: svgOutSkip_().length, why: svgOutWhy_(), bytes: bookBytes_(libBookId_()) }; }
function svgOutJob_(n) {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: () => svgOutRead_(n), from: t => t.rows, to: r => ({ row: r.row + ' moved' }), prepare: r => figsMovePrep_(r._row), write: (r, set, t, prep) => svgOutWrite_(r, set, t, prep), lockEach: true /* each row re-read and written in its own hold (figsMoveRow_), a person first between rows */ }],
    said: l => { libGenBump_(); return l.length + ' library row(s) had their drawings kept once as Drive files, a reference in their place (each served back exactly as it was)'; } };
}
function proofSvgOut_() { const n = figsLeft_(null, FIGS_FIND_SVG_).length; return n ? n + ' library row(s) still hold drawings in their words' : ''; }
