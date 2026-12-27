/* @family. — backend/video.gs VIDEO LESSONS INSIDE THE LESSON TASK (owner, 26 Dec: "use JaaS ... make it in such a way that if I decide to
   change it, I can"). One mode of the one action `task` (taskAnswer_, mode `call`): the lesson task's Call tag (js/learn.js callPad_)
   asks here for its room; only the people on the lesson (booking-store bookingWho_: its maker, person, people and shared_with) are answered, each
   with their own signed pass. The provider is settings.json `video.provider`; each provider is ONE ADAPTER below (start room, join, record), so a
   different one is a new adapter and a settings change. Keys live only in Script Properties, never here (tools/checks/video-call.js);
   a key still `PASTE_HERE` (access-job-videoKeys26Dec.gs) is not set. Recording to Drive and a live class screen are follow-ups: an adapter's
   `record` is where they go. because: owner+should.private */
const VIDEO_ = () => SHARED_SETTINGS.video;
const videoProp_ = k => { const v = S(PropertiesService.getScriptProperties().getProperty(k)).trim(); return v && v !== ADAPT_.placeholder ? v : ''; };
const vidB64_ = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, '');
/* THE ADAPTERS, by provider name. Each: `props` (the Script Properties it needs), `room(taskId, keys)` (the room's name, from the lesson
   task's id), `join(room, who, keys, now)` (what the page needs to open the room for one person: its own adapter on the page reads it),
   `record` (null until built). */
const VIDEO_ADAPTERS_ = {
  jaas: {
    get props() { return VIDEO_().providers.jaas.keys; }, /* settings.json video.providers.jaas.keys */
    room: (taskId, keys) => VIDEO_().roomPrefix + S(taskId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
    /* JaaS's own JWT (RS256, signed with the app's private key; aud jitsi, iss chat, sub the app id, the one room): a pass for one person,
       moderator if they teach. */
    join: (room, who, keys, now) => {
      const P = VIDEO_().providers.jaas, t = Math.floor(now / 1000);
      const head = { alg: 'RS256', typ: 'JWT', kid: keys.JAAS_KID };
      const body = { aud: 'jitsi', iss: 'chat', sub: keys.JAAS_APP_ID, room: room, nbf: t - 10, exp: t + 60 * Number(VIDEO_().tokenMinutes),
        context: { user: { id: who.id, name: who.name, moderator: who.moderator ? 'true' : 'false' }, features: { recording: 'false', livestreaming: 'false', transcription: 'false', 'outbound-call': 'false' } } };
      const input = vidB64_(JSON.stringify(head)) + '.' + vidB64_(JSON.stringify(body));
      const pem = keys.JAAS_PRIVATE_KEY.replace(/\\n/g, '\n');
      const sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(input, pem)).replace(/=+$/, '');
      return { provider: 'jaas', domain: P.domain, script: P.script, room: keys.JAAS_APP_ID + '/' + room, jwt: input + '.' + sig };
    },
    record: null
  }
};
const videoAdapter_ = () => VIDEO_ADAPTERS_[S(VIDEO_().provider)] || null;
/* THE KEYS THE ADAPTER NEEDS, or null while any is unset (missing, empty or PASTE_HERE). */
function videoKeys_(A) { const k = {}; A.props.forEach(p => { k[p] = videoProp_(p); }); return A.props.every(p => k[p]) ? k : null; }
/* THE LESSON A CALL IS FOR: a booking task by its id (as stored, or as shared: `<maker>:<id>`), and its people. */
function videoLesson_(id) {
  const want = S(id), bare = want.split(':').pop();
  return bookingRows_().find(r => [S(r.id), jobIdOf_(r)].some(x => x && (x === want || x === bare))) || null;
}
/* ONE PERSON'S WAY INTO THE LESSON'S ROOM: refused unless signed in and on the lesson. */
function callAnswer_(body, v) {
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  const A = videoAdapter_();
  if (!A) return errOf_('call-keys', 'provider', { provider: S(VIDEO_().provider) });
  const j = videoLesson_(body.id);
  if (!j) return errOf_('err-not-authorised', 'lesson');
  if (bookingWho_(j).indexOf(S(v.id)) === -1) return errOf_('err-not-authorised', 'member');
  const keys = videoKeys_(A);
  if (!keys) return errOf_('call-keys', 'keys', { provider: VIDEO_().providers[S(VIDEO_().provider)].say });
  const me = findPerson(S(v.id)) || v.row, room = A.room(S(j.id) || jobIdOf_(j), keys);
  return Object.assign({ success: true }, A.join(room, { id: S(v.id), name: fmtName_(me), moderator: !!teaches_(me) }, keys, Date.now()));
}
