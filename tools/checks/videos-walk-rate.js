/* @family. — tools/checks/videos-walk-rate.js DRIVE IS WALKED FOR VIDEOS ONCE PER keepMinutes, NEVER ON A SIGN-IN (25 Dec: Apps Script's daily
   UrlFetch quota ran out; keepWarm walked the whole video tree every 5 minutes, one fetch a folder, and a sign-in walked it when the copy had
   lapsed): run as Apps Script runs it (tools/lib/backend-vm.js), a fake Drive counting fetches. Twelve keep-awake ticks inside keepMinutes walk
   Drive once; the sign-in's asks (VIDEOS_LAST_OK_) with nothing kept walk it never. Planted: keepWarm walking every tick; the sign-in walking.
   because: should.safe */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 25, 10, 0) }), out = [];
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  B.$(`(() => {
    globalThis.__n = 0; globalThis.__kept = {};
    urlFetch_ = () => { __n++; return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: [{ id: 'V1', name: 'A.mp4', mimeType: 'video/mp4', permissions: [] }] }) }; };
    config = () => ({ [VIDEOS_FOLDER_KEY]: 'ROOTFOLDER1' }); cacheGet_ = k => __kept[k] || ''; cachePut_ = (k, b) => { __kept[k] = b; };
    keepWarm_ = () => 'pinged'; libWarm_ = () => ''; quotaToday_ = () => ''; alarmMail_ = () => null; warmPayload = () => ''; quotaUse_ = () => {}; setupWork_ = () => ''; pushStep_ = () => ''; deletedPurge_ = () => ''; requestFresh_ = () => {};
  })()`);
  if (plant === 'tick') re('setupRun', '!videosKept_()', 'true');
  if (plant === 'signin') re('videosAll_', 'if (!fresh && VIDEOS_LAST_OK_) { VIDEOS_COLD_ = true; return []; }', '');
  B.$('VIDEOS_LAST_OK_ = true; videosAll_(); VIDEOS_LAST_OK_ = false;');
  const signin = B.$('__n');
  if (signin) out.push('a sign-in with no videos kept walked Drive (' + signin + ' fetches)');
  B.$('nightlyDue_ = () => []; libImportOnEvent_ = () => null; /* (the day\'s jobs counted by no-clock-jobs.js) */ __n = 0; for (let i = 0; i < 12; i++) setupRun(); /* (the setup run, booked by writes, does the videos now: keepWarm only pings) */');
  const ticks = B.$('__n');
  if (ticks !== 1) out.push('twelve setup runs inside keepMinutes made ' + ticks + ' Drive fetches, not one walk');
  return out;
}
module.exports = {
  fail: 'Drive is walked for videos more than once per keepMinutes, or on a sign-in', pass: 'keepWarm walks Drive for videos once per keepMinutes; a sign-in never walks it',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'keepWarm walking every tick', p: 'tick' }, { what: 'a sign-in walking Drive', p: 'signin' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('videos-walk-rate: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('videos-walk-rate: planted break not caught: ' + b.what));
  console.log('videos-walk-rate: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
