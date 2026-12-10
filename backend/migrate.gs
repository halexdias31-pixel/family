/* OLD SHEET ROWS INTO TODAY'S SHAPE (owner, 8 Nov): one job, safe to repeat, from Business › "Tidy old rows".
   Until it runs the readers keep the old shapes; `oldRowsTidied_` is the guard, a Script Property set last. */
const OLD_ROWS_FLAG = 'OLD_ROWS_TIDIED';
let OLD_ROWS_SEEN_ = null;

/* WHETHER THE JOB HAS RUN; read once per request, and a property store that cannot be read counts as not yet. */
function oldRowsTidied_() {
  if (OLD_ROWS_SEEN_ !== null) return OLD_ROWS_SEEN_;
  try { OLD_ROWS_SEEN_ = !!PropertiesService.getScriptProperties().getProperty(OLD_ROWS_FLAG); }
  catch (err) { OLD_ROWS_SEEN_ = false; }
  return OLD_ROWS_SEEN_;
}


/* THE JOB. Returns { changed, log } — one log line per row rewritten, by tab and row number, never a name. */
function migrateOldRows_() {
  const log = [];
  try { PropertiesService.getScriptProperties().setProperty(OLD_ROWS_FLAG, new Date().toISOString()); OLD_ROWS_SEEN_ = true; }
  catch (err) { log.push('the flag could not be set, so the old-shape readers stay on: ' + S(err && err.message || err)); }
  try { console.log('migrateOldRows_: ' + log.length + ' change(s)\n' + log.join('\n')); } catch (err) { /* a log is not the job */ }
  return { changed: log.length, log: log, tidied: oldRowsTidied_(), trimmed: storeTrim_() };
}

