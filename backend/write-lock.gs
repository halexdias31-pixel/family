/* @family. — backend/write-lock.gs THE ONE WRITE LOCK (unify batch 7): every write that holds the script lock takes it here,
   and the words every refusal and every Drive link share live beside it. tools/one-lock.js fails the build on a copy. */

/* THE HOLD: `fn` runs under the script lock and its answer is returned; a lock not had answers `opts.busy()`
   (default refuse_('err-busy', 'busy')). opts:
     wait        ms to try for the lock (settings.json lockWait: `try`, or `block` for a blocking hold);
     block       waitLock, and a lock not had goes ahead unlocked (the lock lapses on its own; the old behaviour);
     keepPayload true: a write made inside leaves the stored payload standing (POST_WROTE put back after the release, even on a throw);
                 'after': the same, but only once `fn` has returned. */
/* ONE HOLD PER RUN (4 Dec): a lock taken inside a held one runs at once and releases nothing, so the outer hold is never let go early (a
   job's inner write released the outer lock, and a second run wrote over the first's rows). because: should.safe */
let WRITE_LOCK_DEPTH_ = 0;
function withWriteLock_(fn, opts) {
  const o = opts || {};
  if (WRITE_LOCK_DEPTH_ > 0) { WRITE_LOCK_DEPTH_++; try { return fn(); } finally { WRITE_LOCK_DEPTH_--; } }
  const lock = LockService.getScriptLock();
  const W = (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.lockWait) || {};
  const w0 = Date.now(); /* the wait itself, in a debugTiming run's reads (dopost.gs) */
  if (o.block) { try { lock.waitLock(o.wait || W.block); } catch (e) { /* the lock lapses on its own; going ahead unlocked is the old behaviour */ } }
  else if (!lock.tryLock(o.wait || W.try)) return o.busy ? o.busy() : refuse_('err-busy', 'busy');
  if (typeof READ_LOG_ !== 'undefined' && READ_LOG_) READ_LOG_.push(['(lock wait)', Date.now() - w0]);
  const wroteBefore = POST_WROTE;
  let out;
  WRITE_LOCK_DEPTH_++;
  try {
    out = fn();
  } finally {
    WRITE_LOCK_DEPTH_--;
    if (o.block) { try { lock.releaseLock(); } catch (e) { /* the lock lapses on its own; going ahead unlocked is the old behaviour */ } }
    else lock.releaseLock();
    if (o.keepPayload === true && POST_WROTE && !wroteBefore) POST_WROTE = false;
  }
  if (o.keepPayload === 'after' && POST_WROTE && !wroteBefore) POST_WROTE = false;
  return out;
}

/* A REFUSAL THAT WROTE NOTHING SAYS SO, in these words. */
function nothingSaved_(msg) {
  return msg + ' Nothing was saved.';
}

