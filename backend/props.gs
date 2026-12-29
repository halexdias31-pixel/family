/* @family. — backend/props.gs ONLY REAL KEYS ON THE SETTINGS PAGE (owner, 28 Dec: Script Properties past 50 made Project Settings read-only;
   after the sessions moved, 708 were left, nearly all the backend's own bookkeeping: MIGRATED_, PROVEN_, VERIFIED_, SEEN_, FAILED_, TRIED_,
   SUBS_AT, GEN_KEYS_H_ ...). Every read and write of a property goes through scriptProps_(): a key named like a key the owner pastes or a
   book's id (PROPS_REAL_RE: ..._KEY, _SECRET, _TOKEN, _SID, _FROM, _API, _EMAIL, _PEPPER, _KID, _ID) stays in Script Properties; every other
   lives in the deploying account's User Properties (as the sessions do, booking.gs authSessions_), never shown on that page.
   THE ONE-TIME MOVE runs inside the first scriptProps_() of a run that finds no PROPS_MOVED_ mark: under the write lock, each bookkeeping key
   copied whole, read back, then Script Properties written once with the real keys alone; so no read ever misses a finished job's mark
   (nothing re-runs). A write that User Properties refuses (its quota) falls back to Script Properties, never lost.
   tools/checks/props-real.js. because: owner+should.once */
const PROPS_REAL_RE = /^(?:[A-Z0-9]+_)*(?:KEY|SECRET|TOKEN|SID|FROM|API|EMAIL|PEPPER|KID|ID)$/, PROPS_MOVED_ = 'PROPS_MOVED_28DEC', PROPS_SESSION_ = 'AUTH_S_';
/* THE MEMO DROPPED (the write lock taken: every read under it is the store's own). */
function propsFresh_() { if (PROPS_FACADE_ && typeof PROPS_FACADE_.fresh === 'function') PROPS_FACADE_.fresh(); }
function propsReal_(k) { return PROPS_REAL_RE.test(String(k)); }
let PROPS_FACADE_ = null;
function scriptProps_() {
  if (PROPS_FACADE_) return PROPS_FACADE_;
  const S0 = PropertiesService.getScriptProperties(); let U0 = null;
  try { U0 = typeof PropertiesService.getUserProperties === 'function' ? PropertiesService.getUserProperties() : null; } catch (e) { U0 = null; }
  if (!U0 || U0 === S0 || typeof S0.setProperties !== 'function' || typeof U0.getProperty !== 'function') return S0; /* (a test's made-up store with one side only, or one store for both) */
  let moved = false;
  try { moved = propsMove_(S0, U0); } catch (e) { propsSaid_('threw: ' + String((e && e.message) || e)); }
  if (!moved) return (PROPS_FACADE_ = S0); /* not moved yet (lock busy): this run reads and writes where everything still is */
  const at = k => (propsReal_(k) ? S0 : U0);
  /* (read once a request and kept until a write: 28 Dec, live, User Properties hold every session too, so each whole read was ~2,000 more) */
  let memo = null;
  const merged = () => { if (memo) return Object.assign({}, memo); const a = S0.getProperties(), b = U0.getProperties(), out = {};
    Object.keys(a).forEach(k => { out[k] = a[k]; }); Object.keys(b).forEach(k => { if (k.indexOf(PROPS_SESSION_) !== 0 && k !== PROPS_MOVED_) out[k] = b[k]; }); memo = out; return Object.assign({}, out); };
  return (PROPS_FACADE_ = {
    /* (a bookkeeping key not in User Properties is looked for in Script Properties too: a run of the old version, in flight while the
       move ran, may have written one there after it; so no finished job's mark is ever missed) */
    /* ONCE THE WHOLE IS READ THIS REQUEST, A KEY IS ANSWERED FROM IT (instant feel, 29 Dec: a bookkeeping key read where it is not yet took two
       trips, User then Script Properties, and a sign-in read four such twice): the memo is kept true by this request's own writes, and dropped
       when the write lock is taken (propsFresh_), so a check made under the lock reads the store itself. `fresh` asks the store (a queue read
       then rewritten outside the lock). Sessions are never in the memo. tools/checks/props-memo.js */
    getProperty: (k, fresh) => { if (memo && !fresh && k.indexOf(PROPS_SESSION_) !== 0 && k !== PROPS_MOVED_) return k in memo ? memo[k] : null;
      const v = at(k).getProperty(k); return v == null && !propsReal_(k) ? S0.getProperty(k) : v; },
    setProperty: (k, v) => { if (memo) memo[k] = String(v); if (propsReal_(k)) return S0.setProperty(k, v); try { U0.setProperty(k, v); } catch (e) { S0.setProperty(k, v); } return PROPS_FACADE_; },
    deleteProperty: k => { if (memo) delete memo[k]; at(k).deleteProperty(k); if (!propsReal_(k)) { try { S0.deleteProperty(k); } catch (e) { /* only ever a fallback copy */ } } return PROPS_FACADE_; },
    getProperties: merged,
    getKeys: () => Object.keys(merged()),
    setProperties: (o, only) => { if (memo && !only) Object.keys(o || {}).forEach(k => { memo[k] = String(o[k]); }); else memo = null; const r = {}, u = {}; Object.keys(o || {}).forEach(k => { (propsReal_(k) ? r : u)[k] = o[k]; });
      if (only) { S0.setProperties(r, true); Object.keys(U0.getProperties()).forEach(k => { if (k.indexOf(PROPS_SESSION_) !== 0 && k !== PROPS_MOVED_ && !(k in u)) U0.deleteProperty(k); }); }
      else if (Object.keys(r).length) S0.setProperties(r);
      if (Object.keys(u).length) { try { U0.setProperties(u); } catch (e) { S0.setProperties(u); } } return PROPS_FACADE_; },
    deleteAllProperties: () => { throw new Error('deleteAllProperties is never used'); },
    fresh: () => { memo = null; }
  });
}
/* PURE: Script Properties split into the real keys kept and the bookkeeping moved. */
function propsSplit_(all) { const keep = {}, move = {}; Object.keys(all || {}).forEach(k => { (propsReal_(k) ? keep : move)[k] = all[k]; }); return { keep, move }; }
/* THE MOVE, once: copy, read back, then Script Properties written once with the real keys and anything not read back whole. */
function propsMove_(S0, U0) {
  if (U0.getProperty(PROPS_MOVED_)) return true;
  /* through the one write lock; its own notes use the script cache, never a property */
  return !!withWriteLock_(() => {
    if (U0.getProperty(PROPS_MOVED_)) return true;
    const all = S0.getProperties(), sp = propsSplit_(all);
    if (Object.keys(sp.move).length) U0.setProperties(sp.move);
    const back = U0.getProperties(), keep = Object.assign({}, sp.keep);
    Object.keys(sp.move).forEach(k => { if (back[k] !== sp.move[k]) keep[k] = sp.move[k]; });
    S0.setProperties(keep, true);
    U0.setProperty(PROPS_MOVED_, new Date().toISOString());
    return true;
  }, { wait: SHARED_SETTINGS.lockWait.block, busy: () => { propsSaid_('the write lock was busy'); return false; }, keepPayload: true });
}
/* WHY THE MOVE HAS NOT HAPPENED, for `?props=count` (words of the code only, never a key's value), in the script cache. */
function propsSaid_(why) { try { CacheService.getScriptCache().put('props:why', String(why).replace(/\d+/g, 'n').slice(0, NOTE_MAX), FIGS_.cacheS); } catch (e) { /* no cache: nothing said */ } }
function propsState_() { let why = ''; try { why = CacheService.getScriptCache().get('props:why') || ''; } catch (e) { why = ''; }
  let moved = false; try { moved = !!PropertiesService.getUserProperties().getProperty(PROPS_MOVED_); } catch (e) { moved = false; } return { moved, why }; }
/* THE STRAYS (28 Dec: live, GEN_KEYS_H_* and QUOTA_USE written to Script Properties by runs in flight during the move): each bookkeeping
   key still in Script Properties goes to User Properties (unless a newer copy is already there), then leaves. Job props-strays-28dec. */
function propsStrays_() {
  const S0 = PropertiesService.getScriptProperties(), U0 = PropertiesService.getUserProperties();
  return withWriteLock_(() => {
    const all = S0.getProperties(), sp = propsSplit_(all), have = U0.getProperties(), put = {};
    Object.keys(sp.move).forEach(k => { if (have[k] == null) put[k] = sp.move[k]; });
    if (Object.keys(put).length) U0.setProperties(put);
    const back = U0.getProperties(), keep = Object.assign({}, sp.keep);
    Object.keys(sp.move).forEach(k => { if (back[k] == null) keep[k] = sp.move[k]; });
    S0.setProperties(keep, true); PROPS_FACADE_ = null;
    return Object.keys(sp.move).length + ' stray(s) moved; script properties ' + Object.keys(keep).length;
  }, { block: true });
}
function proofPropsStrays_() { const n = Object.keys(propsSplit_(PropertiesService.getScriptProperties().getProperties()).move).length; return n ? n + ' bookkeeping key(s) still in Script Properties' : ''; }
