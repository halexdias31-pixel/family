/* @family. — backend/write-lock.gs THE ONE WRITE LOCK (unify batch 7): every write that holds the script lock takes it here,
   and the words every refusal and every Drive link share live beside it. tools/one-lock.js fails the build on a copy. */

/* THE HOLD: `fn` runs under the script lock and its answer is returned; a lock not had answers `opts.busy()`
   (default refuse_('err-busy', 'busy')). opts:
     wait        ms to try for the lock (settings.json lockWait: `try`, or `block` for a blocking hold);
     block       waitLock, and a lock not had goes ahead unlocked (the lock lapses on its own; the old behaviour);
     yield       a background write (the library's rows, many chunks back to back): before each hold it waits, at most lockWait.try ms, while a
                 person's write is waiting for the lock, so a person's save never waits behind the whole import (live, 27 Dec: every task add
                 waited the full 30 s while papers were imported, and then went ahead unlocked);
     brief       one write's own hold (core.gs storeLocked_): its holder and length are not noted (three trips, not nine);
     keepPayload true: a write made inside leaves the stored payload standing (POST_WROTE put back after the release, even on a throw);
                 'after': the same, but only once `fn` has returned. */
/* ONE HOLD PER RUN (4 Dec): a lock taken inside a held one runs at once and releases nothing, so the outer hold is never let go early (a
   job's inner write released the outer lock, and a second run wrote over the first's rows). because: should.safe */
let WRITE_LOCK_DEPTH_ = 0, PAYLOAD_DIRTY_ = false, PAYLOAD_KEEP_DEPTH_ = 0; /* the payload counter's marks (core.gs payloadWrote_) */
function withWriteLock_(fn, opts) {
  const o = opts || {};
  if (WRITE_LOCK_DEPTH_ > 0) { WRITE_LOCK_DEPTH_++; if (o.keepPayload === true) PAYLOAD_KEEP_DEPTH_++; try { return fn(); } finally { WRITE_LOCK_DEPTH_--; if (o.keepPayload === true) PAYLOAD_KEEP_DEPTH_--; } }
  const lock = LockService.getScriptLock();
  const W = (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.lockWait) || {};
  const w0 = Date.now(); /* the wait itself, in a debugTiming run's reads (dopost.gs) */
  /* A PERSON GOES FIRST (instant feel, 27 Dec): a write that cannot have the lock at once says so (lockWanted_) while it waits; a background
     write yields to it before taking the lock. Uncontended, nothing more is done. tools/checks/lock-person-first.js. because: should.now */
  if (o.yield) lockYield_(W);
  const had = !o.yield && lock.tryLock(0), mine = had || o.yield ? '' : lockWanted_(true);
  const holder = had || o.yield || typeof READ_LOG_ === 'undefined' || !READ_LOG_ ? '' : lockNowSaid_() + ' ' + lockLongSaid_(); /* asked BEFORE the wait (after it, the holder has gone) */
  let held = had;
  if (had) { /* had at once */ }
  else if (o.block) { try { lock.waitLock(o.wait || W.block); held = true; } catch (e) { /* the lock lapses on its own; going ahead unlocked is the old behaviour */ STORE_UNLOCKED_ = true; /* (core.gs: nothing kept is trusted from this run) */ } }
  else if (!(held = lock.tryLock(o.wait || W.try))) { lockWanted_(false, mine); return o.busy ? o.busy() : refuse_('err-busy', 'busy'); }
  if (mine) lockWanted_(false, mine);
  if (typeof READ_LOG_ !== 'undefined' && READ_LOG_) { READ_LOG_.push(['(lock wait)', Date.now() - w0]); if (Date.now() - w0 > W.try) READ_LOG_.push(['(held by, before the wait) ' + holder + ' (after) ' + lockNowSaid_(), 0]); }
  const wroteBefore = POST_WROTE, h0 = Date.now();
  /* every hold says who holds it (a job killed mid-hold never reaches its finally), so a waiter can name it; a write that went ahead
     WITHOUT the lock says nothing (live, 27 Dec: such writes overwrote, then dropped, the real holder's note) */
  if (held && !o.brief) lockNow_(true, W);
  let out;
  const dirtyBefore = PAYLOAD_DIRTY_;
  WRITE_LOCK_DEPTH_++; if (o.keepPayload === true) PAYLOAD_KEEP_DEPTH_++;
  try {
    out = fn();
  } finally {
    WRITE_LOCK_DEPTH_--; if (o.keepPayload === true) PAYLOAD_KEEP_DEPTH_--;
    if (held && !o.brief) { lockLong_(Date.now() - h0, W); lockNow_(false, W); if (typeof ledgerBySaid_ === 'function') ledgerBySaid_('lock', lockCaller_()); }
    if (typeof STORE_WROTE_ === 'boolean' && STORE_HOLD_WROTE_) { STORE_HOLD_WROTE_ = false; storeHoldDone_(); } /* the store written in this hold: the kept image patched under a new stamp, else a new stamp (store-patch.gs) */
    if (o.block) { try { lock.releaseLock(); } catch (e) { /* the lock lapses on its own; going ahead unlocked is the old behaviour */ } }
    else lock.releaseLock();
    if (o.keepPayload === true && POST_WROTE && !wroteBefore) POST_WROTE = false;
  }
  if (o.keepPayload === 'after' && POST_WROTE && !wroteBefore) POST_WROTE = false;
  if (o.keepPayload === 'after') PAYLOAD_DIRTY_ = dirtyBefore; /* (returned: the writer's word stands; a throw bumps) */
  if (PAYLOAD_DIRTY_ && WRITE_LOCK_DEPTH_ === 0 && typeof clearPayloadCache === 'function') clearPayloadCache(); /* the payload counter, once the write is whole (core.gs payloadWrote_) */
  return typeof jsonNow_ === 'function' ? jsonNow_(out) : out; /* an answer made inside is netted now, outside (core.gs jsonLater_) */
}

/* A PERSON'S WRITE WAITING FOR THE LOCK, in the script cache (one key, the latest waiter's stamp, lapsing on its own): `on` says it and answers
   the stamp; off drops it only if it is still this waiter's own. Never fails a write. */
const LOCK_WANT_KEY_ = 'lock:want';
function lockWanted_(on, mine) {
  try { const c = CacheService.getScriptCache(), W = (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.lockWait) || {};
    if (on) { const v = Utilities.getUuid(); c.put(LOCK_WANT_KEY_, v, Math.ceil(W.block / 1000)); return v; /* said as long as a blocking wait lasts */ }
    if (mine && c.get(LOCK_WANT_KEY_) === mine) c.remove(LOCK_WANT_KEY_);
  } catch (e) { /* no cache: no priority, as before */ }
  return '';
}
/* WHO HELD THE LOCK LONG (instant feel, 27 Dec: task adds waited the full 30 s and nothing said who held it): a hold longer than lockWait.try
   is noted in the script cache, the caller and how long, the last few; a debugTiming run that waited long says them. Nothing is noted for a
   short hold. tools/checks/lock-person-first.js. because: should.now */
const LOCK_LONG_KEY_ = 'lock:long';
function lockLong_(ms, W) {
  if (!(ms > W.try)) return;
  try { const c = CacheService.getScriptCache(), was = JSON.parse(c.get(LOCK_LONG_KEY_) || '[]'), by = lockCaller_();
    c.put(LOCK_LONG_KEY_, JSON.stringify([[by, ms, new Date(Date.now()).toISOString()]].concat(was).slice(0, 10)), Math.ceil(W.block / 1000) * 10); } catch (e) { /* a note only */ }
}
const LOCK_NOW_KEY_ = 'lock:now';
function lockNow_(on, W) {
  try { const c = CacheService.getScriptCache();
    if (on) c.put(LOCK_NOW_KEY_, JSON.stringify([lockCaller_(), new Date(Date.now()).toISOString()]), Math.ceil(W.block / 1000) * 10); else c.remove(LOCK_NOW_KEY_); } catch (e) { /* a note only */ }
}
function lockNowSaid_() { try { return S(CacheService.getScriptCache().get(LOCK_NOW_KEY_)); } catch (e) { return ''; } }
function lockCaller_() { return S((new Error().stack || '').split('\n').slice(3, 7).map(l => l.trim().replace(/^at /, '').split(' ')[0]).join('<')); }
function lockLongSaid_() { try { return S(CacheService.getScriptCache().get(LOCK_LONG_KEY_)); } catch (e) { return ''; } }
/* A BACKGROUND WRITE WAITS while a person's is waiting, at most lockWait.try ms (what an ordinary write would wait), in tenths of it. */
function lockYield_(W) {
  try { const c = CacheService.getScriptCache(); /* ten naps of a tenth, counted (never the clock: a held clock never ends it) */
    for (let i = 0; i < 10 && c.get(LOCK_WANT_KEY_); i++) Utilities.sleep(W.try / 10);
  } catch (e) { /* no cache: no priority, as before */ }
}

/* A REFUSAL THAT WROTE NOTHING SAYS SO, in these words. */
function nothingSaved_(msg) {
  return msg + ' Nothing was saved.';
}

