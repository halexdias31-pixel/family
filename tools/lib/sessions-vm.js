/* @family. — tools/lib/sessions-vm.js the session checks' stand-ins for the script cache and the one-shot trigger, and the source of
   backend/sessions-cache.gs, so each check runs the backend's own session code (sessions-kept, sessions-walk, sessions-cache). */
'use strict';
const fs = require('fs'), path = require('path');
function cacheFake() {
  const store = {}, ttl = {}, booked = [];
  const c = { get: k => (k in store ? store[k] : null), put: (k, v, s) => { store[k] = v; ttl[k] = s; }, remove: k => { delete store[k]; },
    getAll: ks => { const o = {}; ks.forEach(k => { if (k in store) o[k] = store[k]; }); return o; },
    putAll: (o, s) => Object.keys(o).forEach(k => { store[k] = o[k]; ttl[k] = s; }), removeAll: ks => ks.forEach(k => { delete store[k]; }) };
  return { store, ttl, booked, CacheService: { getScriptCache: () => c },
    ScriptApp: { newTrigger: fn => ({ timeBased: () => ({ after: ms => ({ create: () => { booked.push([fn, ms]); } }) }) }), getProjectTriggers: () => [], deleteTrigger: () => {} },
    lapse: () => Object.keys(store).forEach(k => { delete store[k]; }) };
}
/* (with the one-shot delay it borrows, read from core.gs where it is said) */
const src = () => ((/^const EDIT_WARM_DELAY_MS = [^\n]*/m.exec(fs.readFileSync(path.join(__dirname, '../../backend/core.gs'), 'utf8')) || [''])[0]) + '\n' + fs.readFileSync(path.join(__dirname, '../../backend/sessions-cache.gs'), 'utf8');
/* the settings the session code reads, from data/settings/settings.json itself */
const shared = () => { const J = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/settings/settings.json'), 'utf8')); return { safety: J.safety.value || J.safety }; };
/* the backend's session functions each check runs (booking.gs) */
const NAMES = ['authSessionKey_', 'authWalkRow_', 'authWalkKey_', 'authWalkCache_', 'authNewSession_', 'authWhoForget_', 'authWhoIs_'];
module.exports = { cacheFake, src, shared, NAMES };
