/* @family. — tools/checks/auth-tidy.js SIGN-IN'S SCRIPT PROPERTIES TIDIED, PROVEN ON A FAKE PropertiesService (owner, 8 Dec):
   backend/access-job-authTidy8Dec.gs and booking.gs authNewSession_. The tidy deletes unreadable sessions (none ends by time: owner, 9 Dec), keeps each account's
   newest AUTH.SESSIONS_KEPT, deletes every leftover PIN reset and nothing else, says counts only, and a re-run is "nothing to do"; a new session
   leaves its account at most AUTH.SESSIONS_KEPT; AUTH_SECRET is rotated once (PIN_PEPPER and AUTH_PEPPER untouched, the value never said);
   LULU_API is set when unset and kept when set. Planted: the per-account cap dropped; the rotation skipped. because: should.once+should.safe */
'use strict';
const LULU_ = 'https://api.lulu.com'; /* an owner's own LULU_API, kept */
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], props = {};
  let uuid = 0;
  const P = { getProperty: k => (Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null), getProperties: () => Object.assign({}, props), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } };
  const crypto = require('crypto');
  const B = V().load({ at: true, google: { PropertiesService: { getScriptProperties: () => P },
    Utilities: { getUuid: () => 'u' + (++uuid) + '-0000', base64Encode: b => Buffer.from(b).toString('base64'), computeDigest: (a, s) => [...crypto.createHash('sha256').update(String(s)).digest()],
      DigestAlgorithm: { SHA_256: 'sha' }, Charset: { UTF_8: 'utf8' } } } });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const now = Number($('return Date.now();')), day = 864e5, keep = Number($('return AUTH.SESSIONS_KEPT;'));
  if (keep !== 3) out.push('AUTH.SESSIONS_KEPT is ' + keep + ', not 3');
  const S = (id, until) => JSON.stringify({ id, until });
  for (let i = 0; i < 12; i++) props['AUTH_S_t' + i] = S('TEST', now + (i + 1) * day);
  props.AUTH_S_old = S('TEST', now - day); props.AUTH_S_bad = '{nope'; props.AUTH_S_a1 = S('A', now + day); props.AUTH_S_b1 = S('B', now - 1);
  props.AUTH_RESET_A = JSON.stringify({ until: now - day }); props.AUTH_RESET_B = JSON.stringify({ until: now + day });
  props.AUTH_SECRET = 'old-secret'; props.PIN_PEPPER = 'pep'; props.AUTH_PEPPER = 'pep2'; props.AUTH_TRIES_A = '3'; props.MIGRATED_x = '1';
  const said = $('return authTidyRun_();');
  if (/threw/.test(said)) return out.concat('the tidy: ' + said);
  const want = ['AUTH_S_t11', 'AUTH_S_t10', 'AUTH_S_t9', 'AUTH_S_a1', 'AUTH_S_b1'] /* no session ends by time (owner, 9 Dec): b1, past its old end date, stays */.sort().join();
  const got = Object.keys(props).filter(k => k.indexOf('AUTH_S_') === 0).sort().join();
  if (got !== want) out.push('sessions left ' + got + ', want ' + want);
  if (props.AUTH_RESET_A || props.AUTH_RESET_B) out.push('a reset left by the retired forgotten-PIN feature was not deleted');
  if (!props.AUTH_TRIES_A || !props.MIGRATED_x || props.PIN_PEPPER !== 'pep') out.push('a property it does not own was touched');
  if (!/sessions 16 -> 5, resets 2 -> 0/.test(said)) out.push('it said ' + said);
  if (/old-secret|pep/.test(said)) out.push('it said a value');
  if ($('return authTidyRun_();') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofAuthTidy_();') !== '') out.push('the tidy proof does not hold');
  /* A NEW SESSION: its account holds at most SESSIONS_KEPT, the newest kept. */
  for (let i = 0; i < 4; i++) $('return authNewSession_(null, { person_id: "TEST" });');
  const test = Object.keys(props).filter(k => k.indexOf('AUTH_S_') === 0 && JSON.parse(props[k]).id === 'TEST').length;
  if (test > keep) out.push('after four sign-ins the account holds ' + test + ' sessions');
  if (!props.AUTH_S_a1) out.push("a sign-in deleted another account's live session");
  /* THE SECRET ROTATED ONCE. */
  if (!/rotated/.test($('return authSecretRun_();'))) out.push('the secret job did not rotate');
  if (props.AUTH_SECRET === 'old-secret' || !props.AUTH_SECRET) out.push('AUTH_SECRET is not a fresh value');
  if (JSON.stringify(props).indexOf('old-secret') !== -1) out.push('the old secret is still stored somewhere');
  if (props.PIN_PEPPER !== 'pep' || props.AUTH_PEPPER !== 'pep2') out.push('a pepper was touched');
  const once = props.AUTH_SECRET;
  if ($('return authSecretRun_();') !== 'nothing to do' || props.AUTH_SECRET !== once) out.push('a re-run rotated again');
  if ($('return proofAuthSecret_();') !== '') out.push('the secret proof does not hold');
  /* LULU_API. */
  $('return luluApiRun_();');
  if (props.LULU_API !== 'https://api.sandbox.lulu.com') out.push('LULU_API not set to the sandbox');
  if (props.LULU_CLIENT_KEY || props.LULU_CLIENT_SECRET) out.push('a Lulu key was set');
  props.LULU_API = LULU_;
  if ($('return luluApiRun_();') !== 'nothing to do' || props.LULU_API !== LULU_) out.push("an owner's LULU_API was overwritten");
  return out;
}
module.exports = { fail: "sign-in's script properties are not tidied as the owner asked", pass: 'unreadable and excess sessions and leftover resets deleted (no session ends by time) (each account its newest 3, a new sign-in too), AUTH_SECRET rotated once, LULU_API set when unset',
  run: (t, tr, p) => faults(p), breaks: [
    { what: 'the per-account cap dropped', code: 'authSessionsDoomed_ = (o => (a, n, k, r) => o(a, n, 1e9, r))(authSessionsDoomed_);' },
    { what: 'the rotation skipped', code: 'authSecretRun_ = function () { authProps_().setProperty("AUTH_SECRET_ROTATED", "x"); return "AUTH_SECRET rotated"; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('auth-tidy: ' + x)); console.log('auth-tidy: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
