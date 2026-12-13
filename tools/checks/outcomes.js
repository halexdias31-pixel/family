/* @family. — tools/checks/outcomes.js AN OCCURRENCE'S OUTCOME IS WHAT WAS TYPED IN ITS ONE PILL (owner, 9 Dec; owner.json): no attendance
   feature. Run in the backend vm (the code both sides share): "done", "cancelled late" and "absent" are done, 1 of 1; "cancelled" and any
   other words (a private note) are kept, not done; the backend takes the note verdict (`said`). A lesson's old cancelledBy, credit and came become its
   tutor's entries on their own occurrences (outcomeEntriesPure_), the outcome written last so it stands. Each entry is its typer's alone
   (backend/doget.gs submissionsBuild_: another person is never sent it). No code outside the one store keeps an outcome (a lesson's
   cancelledBy, came, credit, an attendance field, an outcome word typed in code). because: should.once+should.private */
'use strict';
const V = () => require('../lib/backend-vm.js'), vm = require('vm');
const nc = s => s.replace(require('../lib/gen.js').COMMENT_RE, '');
const OUTSIDE_RE = /\b(?:cancelledBy|attended|attendance)\b|\.(?:came|credit|outcome)\s*=[^=]|['"](?:cancelled late|absent)['"]/i;
function outside(read, tracked, plant) {
  const out = [], top = (f, d, e) => f.indexOf(d + '/') === 0 && f.split('/').length === 2 && f.slice(-e.length) === e && f.indexOf('-gen') < 0;
  /* the settings' generated modules (js/settings.js, backend/00-gen-settings.gs) are untracked, so never read here. */
  tracked.filter(f => f !== 'js/core.js' && f !== 'backend/constants.gs' && (top(f, 'js', '.js') || (top(f, 'backend', '.gs') && f.indexOf('backend/access-job') !== 0))).forEach(f => {
    let s = read(f);
    if (plant === 'outside' && f === 'backend/booking.gs') s += '\nfunction lessonCancel_(ls, at) { ls.cancelledBy = Object.assign({}, ls.cancelledBy, { [at]: "cancelled late" }); }\n';
    const m = OUTSIDE_RE.exec(nc(s)); if (m) out.push(f + ' keeps an outcome outside the one store (' + m[0].trim() + ')'); });
  return out;
}
function pure(plant) {
  const out = [], B = V().load({ at: Date.UTC(2026, 11, 9, 20, 0) }), $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const score = w => $('const s = doneScore_(outcomeOf_(' + JSON.stringify(w) + ').verdict); return s ? s.got + "/" + s.of : "none";');
  ['done', 'Cancelled late', 'absent', ' DONE '].forEach(w => { const s = score(w); if (s !== '1/1') out.push('"' + w + '" is not counted as done, 1 of 1 (' + s + ')'); });
  ['cancelled', 'did some English', 'cancelled late, ill'].forEach(w => { const s = score(w); if (s !== 'none') out.push('"' + w + '" is counted as done (' + s + ')'); });
  if ($('return String(SUBMISSION_VERDICT.test(outcomeOf_("cancelled").verdict) && SUBMISSION_VERDICT.test(outcomeOf_("a note").verdict));') !== 'true') out.push('the backend refuses the verdict of a cancel or a note (SUBMISSION_VERDICT)');
  const ents = JSON.parse($('return JSON.stringify(outcomeEntriesPure_({ id: "L1", kind: "lesson", tutorId: "PT", when: { start: "2026-11-23T17:00" }, rrule: "FREQ=WEEKLY", minutes: 60,'
    + ' cancelledBy: { "2026-11-30T17:00": "tutor" }, credit: [{ minutes: 160, why: "a reason", on: "2026-11-30" }], came: { "2026-11-23T17:00": ["P1"] } }));') || '[]');
  const at = k => ents.filter(e => e.key === k).map(e => e.typed);
  const c = at('habit:lesson:L1@2026-11-30T17:00');
  if (c.length !== 2 || c[c.length - 1] !== 'cancelled' || !/^credit 160 min/.test(c[0])) out.push('a lesson\'s cancelledBy and credit are not its entries on the 30 Nov occurrence, the outcome last: ' + JSON.stringify(ents));
  if (!/^came: P1$/.test(at('habit:lesson:L1@2026-11-23T17:00')[0] || '')) out.push('a lesson\'s came is not a note on its own occurrence: ' + JSON.stringify(ents));
  return out;
}
/* ITS TYPER'S ALONE: the tutor's entry on a lesson the learner shares is never sent to the learner. */
function own(read, plant) {
  const out = []; let dg = read('backend/doget.gs');
  if (plant === 'shown') dg = dg.replace("    if (!who || !k || key(who) !== key(pid)) return;\n", "    if (!who || !k || (key(who) !== key(pid) && k.indexOf('habit:lesson:') !== 0)) return;\n");
  const m = require('./answers-own.js').BUILD_RE.exec(dg);
  const help = require('./answers-own.js').helpOf(dg);
  if (!m) return ['backend/doget.gs has no submissionsBuild_(pid)'];
  const S = v => (v == null ? '' : String(v).trim());
  const c = vm.createContext({ S, key: v => S(v).toLowerCase(), qAliasMine_: x => x, QALIAS: {}, submissionKey_: k => k,
    attemptsAll_: () => [{ who: 'PT', key: 'habit:lesson:L1@2026-12-09T13:15', typed: 'cancelled late', got: 'right', when: 1, id: 'x1' },
      { who: 'PT', key: 'habit:lesson:L2@2026-12-07T18:30', typed: 'a note', got: 'said', when: 2, id: 'x2' }] });
  try { vm.runInContext(help + m[0] + 'this.b = submissionsBuild_;', c);
    if (/habit:lesson/.test(JSON.stringify(c.b('PL')))) out.push('an entry is visible to another person (the learner is sent the tutor\'s outcome or note)');
    if (!/L1@/.test(JSON.stringify(c.b('PT'))) || !/L2@/.test(JSON.stringify(c.b('PT')))) out.push('the tutor is not sent their own entries');
  } catch (e) { out.push('submissionsBuild_ does not run: ' + e.message); }
  return out;
}
module.exports = {
  fail: 'an occurrence\'s outcome is not what its one pill holds: a done outcome not counted, a cancel or a note counted, an entry seen by another person, or an outcome kept outside the one store',
  pass: 'done, cancelled late and absent are done; cancelled and notes are kept, not done; each entry its typer\'s alone, in the one store; the old lesson fields become entries',
  run: (read, tracked, b) => outside(read, tracked, b && b.p).concat(pure(b), own(read, b && b.p)),
  breaks: [{ what: 'an entry visible to another person', p: 'shown' },
    { what: '"cancelled late" not counted as done', code: 'SHARED_SETTINGS.outcomes["cancelled late"] = "note"; return "";' },
    { what: '"cancelled" counted as done', code: 'SHARED_SETTINGS.outcomes.cancelled = "right"; return "";' },
    { what: 'an outcome word stored outside the one store', p: 'outside' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = module.exports.run(R, tr, null); f.forEach(x => console.error('outcomes: ' + x)); console.log('outcomes: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
