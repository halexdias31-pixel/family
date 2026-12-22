/* @family. — tools/checks/films-inactive.js FILMS NO TOPIC USES MADE INACTIVE (owner, 22 Dec; backend/access-job-filmsInactive22Dec.gs,
   backend/videos-drive.gs videosInactive_): run as Apps Script runs it (tools/lib/backend-vm.js, made-up files only). The job lists every video
   no topic uses, gives each a row in videos_inactive (the file untouched), and its proof then reads nothing left; videosFor_ sends no inactive
   video; a film a topic uses is never listed; deleting a tab row brings that film back; a second run has nothing to do.
   Planted: inactive films still sent, a used film made inactive, a row written twice. because: should.once+should.safe */
'use strict';
const VIDS = [{ id: 'video-F1', file: 'F1', title: 'A Film', see: 'owner' }, { id: 'video-F2', file: 'F2', title: 'A Reel', see: 'signedIn' }, { id: 'video-F3', file: 'F3', title: 'A Used Film', see: 'signedIn' }];
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 22, 10, 0) }), out = [];
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  B.$(`(() => {
    globalThis.__tab = null; const sheet = () => ({ getLastRow: () => __tab.length, getName: () => 'videos_inactive',
      getRange: (r, c, n, w) => ({ getValues: () => __tab.slice(r - 1, r - 1 + n).map(x => x.slice(c - 1, c - 1 + w)), setNumberFormat() { return this; },
        setValues: v => { v.forEach((x, i) => { __tab[r - 1 + i] = x; }); } }) });
    tabSheet_ = (name, head) => { if (name !== VIDEOS_INACTIVE_TAB_) return null; if (!__tab && head) __tab = [head]; return __tab ? sheet() : null; };
    videosAll_ = () => ${JSON.stringify(VIDS)}; withWriteLock_ = f => { f(); return null; }; clearCache = () => {};
    FILM_TOPIC_USES_.length = 0; FILM_TOPIC_USES_.push('F3'); videosOwner_ = () => 'P001';
  })()`);
  if (plant === 'sent') re('videosFor_', '.filter(r => !off.has(S(r.file)))', '');
  if (plant === 'used') re('filmsInactiveLeft_', 'FILM_TOPIC_USES_', '[]');
  if (plant === 'twice') re('filmsInactiveMake_', 'if (!videosInactive_().has(S(r.file))) ', '');
  const seen = () => JSON.parse(B.$("JSON.stringify(videosFor_({ person_id: 'P001', owner: true }, " + JSON.stringify(VIDS) + ").map(r => r.file))"));
  if (seen().join() !== 'F1,F2,F3') out.push('before the job the owner did not see every video: ' + seen());
  const job = B.$('filmsInactiveJob_()'), t = job.parts[0].read(), list = job.parts[0].from(t);
  if (list.map(r => r.file).join() !== 'F1,F2') out.push('the job did not list exactly the videos no topic uses: ' + list.map(r => r.file));
  list.forEach(r => { const why = job.parts[0].make(r); if (why) out.push('make: ' + why); });
  if (plant === 'twice') job.parts[0].make(list[0]); /* a re-run of one make */
  if (B.$('proofFilmsInactive_()')) out.push('the proof still found an active unused video: ' + B.$('proofFilmsInactive_()'));
  const tab = JSON.parse(B.$('JSON.stringify(__tab)'));
  if (tab.length !== 3 || tab[0].join() !== 'file_id,title,made_inactive' || tab[1][0] !== 'F1' || tab[2][1] !== 'A Reel') out.push('videos_inactive did not hold one row a video: ' + JSON.stringify(tab));
  if (seen().join() !== 'F3') out.push('an inactive video was still sent, or the used one was not: ' + seen());
  if (B.$('filmsInactiveJob_()').parts[0].read().rows.length) out.push('a second run had something to do');
  B.$('__tab.splice(1, 1)');
  if (seen().join() !== 'F1,F3') out.push('deleting a tab row did not bring that film back: ' + seen());
  return out;
}
module.exports = {
  fail: 'films no topic uses are not made inactive, kept and recoverable', pass: 'every video no topic uses gets a videos_inactive row and is not sent; a used film stays; deleting the row brings it back',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'inactive films still sent', p: 'sent' }, { what: 'a used film made inactive', p: 'used' }, { what: 'a row written twice', p: 'twice' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('films-inactive: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('films-inactive: planted break not caught: ' + b.what));
  console.log('films-inactive: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
