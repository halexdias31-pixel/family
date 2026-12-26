/* @family. — tools/checks/video-call.js VIDEO LESSONS INSIDE THE LESSON TASK, ONE SWAPPABLE PROVIDER (owner, 26 Dec: JaaS, "make it in such a
   way that if I decide to change it, I can"; placeholders). Three rules:
   - NO KEY IN THE REPOSITORY: no tracked file holds a private key block or a JaaS app id / key id (vpaas-magic-cookie-…); keys live in
     Script Properties only (backend/access-job-videoKeys26Dec.gs makes their places as PASTE_HERE).
   - THE PROVIDER ONLY IN ITS ADAPTER: no js/*.js or backend/*.gs names a provider (jaas, 8x8, jitsi) outside its adapter (backend/video.gs,
     and js/learn.js between `const CALL_ADAPTERS_ = {` and its close); settings.json video.provider has an adapter on both sides.
   - NO CALL TAG: no schema.json card action is a call; a video lesson's picture is its call (js/shell.js card_ draws callPic_).
   - ONLY THE LESSON'S PEOPLE GET A PASS: backend/video.gs callAnswer_ run in the VM on a made-up lesson: a member gets a signed pass for
     the room derived from the task's id; a non-member, a guest and anyone while a key is PASTE_HERE get none. because: owner+should.private */
'use strict';
const V = () => require('../lib/backend-vm.js');
const PROVIDERS = /\b(jaas|8x8|jitsi\w*)\b/i;
const KEYS = [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /vpaas-magic-cookie-[0-9a-f]{16,}/i];
const ADAPTER_JS = 'js/learn.js', ADAPTER_GS = 'backend/video.gs';
/* js/learn.js's adapters block, taken out before the provider rule reads it */
const outsideAdapters = s => { const i = s.indexOf('const CALL_ADAPTERS_ = {'); if (i < 0) return s; const j = s.indexOf('\n};', i); return s.slice(0, i) + (j < 0 ? '' : s.slice(j)); };
function textFaults(read, tracked, plant) {
  const out = [], get = f => { let s = read(f); if (plant && plant.file === f) s += plant.add; return s; };
  tracked.filter(f => /\.(js|gs|json|html|md)$/.test(f) && !/^tools\/checks\/video-call\.js$/.test(f)).forEach(f => {
    let s; try { s = get(f); } catch (e) { return; }
    if (KEYS.some(r => r.test(s))) out.push(f + ' holds a video key; keys live in Script Properties only');
  });
  tracked.filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f) && f !== ADAPTER_GS).forEach(f => {
    const s = f === ADAPTER_JS ? outsideAdapters(get(f)) : get(f), m = PROVIDERS.exec(s);
    if (m) out.push(f + ' names the video provider (' + m[0] + ') outside its adapter (backend/video.gs VIDEO_ADAPTERS_, js/learn.js CALL_ADAPTERS_)');
  });
  /* NO CALL TAG (owner, 26 Dec): no card action opens the call; the picture does (js/learn.js callPic_, drawn in the picture place) */
  const acts = JSON.parse(read('data/settings/schema.json')).actions.value.concat(plant && plant.action ? [plant.action] : []);
  acts.filter(a => /call|video/i.test(a.word + ' ' + a.tap + ' ' + (a.draw || ''))).forEach(a => out.push('a Call tag is drawn on cards (schema.json actions ' + a.tap + '); the lesson\'s picture is its call'));
  if (!/photo: typeof callable_ === 'function' && callable_\(x\) \? callPic_\(x\)/.test(get('js/shell.js'))) out.push('js/shell.js card_ does not draw a video lesson\'s picture as its call (callPic_)');
  const S = JSON.parse(read('data/settings/settings.json')).video, p = S && S.value && S.value.provider;
  if (!p) out.push('settings.json has no video.provider');
  else {
    if (get(ADAPTER_JS).indexOf('CALL_ADAPTERS_ = {\n  ' + p + ':') < 0) out.push('js/learn.js CALL_ADAPTERS_ has no adapter for ' + p);
    if (get(ADAPTER_GS).indexOf('VIDEO_ADAPTERS_ = {\n  ' + p + ':') < 0) out.push('backend/video.gs VIDEO_ADAPTERS_ has no adapter for ' + p);
  }
  return out;
}
function vmFaults(read, plant) {
  const out = [], props = { JAAS_APP_ID: 'app-test', JAAS_KID: 'app-test/k1', JAAS_PRIVATE_KEY: 'pem-test' };
  const src = plant && plant.gs ? { 'video.gs': plant.gs(read(ADAPTER_GS)) } : undefined;
  const B = V().load({ at: true, src, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), getProperties: () => Object.assign({}, props), setProperty(k, v) { props[k] = v; } }) },
    Utilities: { base64EncodeWebSafe: x => Buffer.from(typeof x === 'string' ? x : Buffer.from(x)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      computeRsaSha256Signature: (input, pem) => [1, 2, 3] } } });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const set = $(`const lesson = { id: 'T1x', activity: 'booking', made_by: 'P1', people: 'P2' };
    readKind_ = k => ({ rows: k === 'task' ? [lesson] : [] });
    findPerson = id => ({ person_id: id, first_name: 'Learner' });
    holdsSite_ = () => false;
    return 'ok';`);
  if (set !== 'ok') return ['the made-up lesson could not be set: ' + set];
  const ask = (who, id) => { const r = $('return JSON.stringify(callAnswer_({ id: ' + JSON.stringify(id || 'T1x') + ' }, ' + (who ? '{ row: { person_id: "' + who + '" }, id: "' + who + '" }' : '{ row: null, id: "" }') + '));');
    try { return JSON.parse(r); } catch (e) { return { threw: r }; } };
  const m = ask('P2');
  if (!m || !m.jwt) out.push('a person on the lesson got no pass: ' + JSON.stringify(m).slice(0, 200));
  else {
    let body = {}; try { body = JSON.parse(Buffer.from(m.jwt.split('.')[1], 'base64').toString()); } catch (e) { out.push('the pass is not a JWT'); }
    if (body.room !== 'lesson-t1x' || m.room !== 'app-test/lesson-t1x') out.push('the room is not derived from the lesson task id: ' + body.room + ' / ' + m.room);
    if (!body.context || body.context.user.id !== 'P2') out.push('the pass is not for the person who asked');
  }
  if (!ask('P2', 'P1:T1x').jwt) out.push('a member asking by the shared id (<maker>:<id>) got no pass');
  const n = ask('P3');
  if (n && (n.jwt || n.why !== 'member')) out.push('someone not on the lesson got a pass: ' + JSON.stringify(n).slice(0, 200));
  const g = ask('');
  if (g && g.jwt) out.push('a guest got a pass');
  props.JAAS_PRIVATE_KEY = JSON.parse(read('data/settings/settings.json')).video.value.unset; /* the placeholder, as settings.json says it */
  const u = ask('P2');
  if (u && (u.jwt || u.why !== 'keys')) out.push('a key still PASTE_HERE was used as set: ' + JSON.stringify(u).slice(0, 200));
  return out;
}
module.exports = {
  fail: 'a video key is in the repository, the provider is named outside its adapter, or someone not on a lesson gets a pass to its call',
  pass: 'video keys only in Script Properties; the provider only in its adapter; only the lesson\'s people get a pass to its room',
  run: (read, tracked, plant) => (plant && plant.gs ? [] : textFaults(read, tracked, plant)).concat(plant && (plant.file || plant.action) ? [] : vmFaults(read, plant)),
  breaks: [
    { what: 'a JaaS key typed into the code', file: 'backend/video.gs', add: "\nconst JAAS_KEY_ = 'vpaas-magic-cookie-0123456789abcdef0123456789abcdef/abc123';\n" },
    { what: 'the provider hard-coded outside its adapter', file: 'js/view.js', add: "\nconst callDomain_ = () => '8x8.vc';\n" },
    { what: 'a Call tag rendered', action: { word: 'call', tap: 'call', when: 'callable_', draw: 'callPad_' } },
    { what: 'a non-member gets a token', gs: s => s.replace("if (bookingWho_(j).indexOf(S(v.id)) === -1) return errOf_('err-not-authorised', 'member');", '') }]
};
