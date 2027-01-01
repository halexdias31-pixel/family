/* @family. — fetch-site.gs THE SITE'S COPY FIRST, THEN RAW GITHUB: one fetch loop for a repository file (unify batch 7). */

/* FETCH A REPOSITORY FILE: the site's copy (the one the phones read) first, then raw.githubusercontent.com. `take(text, url)`
   returns the value, or null/undefined to try the next url (a throw does the same). Returns { got, url, said }: `got` is null
   when neither answered; `said` has one line per url that failed. */
/* THE REPOSITORY'S RAW FILES (main), the fallback when the site's copy does not answer. */
const RAW = 'https://raw.githubusercontent.com/halexdias31-pixel/family/main/';
function fetchSiteThenRaw_(path, take, site) {
  const urls = [S(site || SITE_URL).replace(/\/*$/, '/') + path];
  urls.push(RAW + path);
  const said = [];
  for (let i = 0; i < urls.length; i++) {
    try {
      const res = urlFetch_(urls[i] + '?v=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
      const code = res.getResponseCode();
      if (code !== 200) { said.push(urls[i] + ' answered ' + code); continue; }
      const got = take(String(res.getContentText('UTF-8')), urls[i]);
      if (got !== null && got !== undefined) return { got: got, url: urls[i], said: said };
      said.push(urls[i] + ' answered 200 with something that is not ' + path);
    } catch (err) {
      said.push(urls[i] + ' could not be reached (' + S(err && err.message || err).slice(0, LINE_MAX) + ')');
    }
  }
  /* (and said to a timed request, debugTiming: 1 Jan, every read timed out at ~9.5 s with nothing saying why) */
  if (typeof READ_LOG_ !== 'undefined' && READ_LOG_) said.forEach(x => READ_LOG_.push(['(said) ' + x, 0]));
  return { got: null, url: '', said: said };
}

/* THE ONE WAY OUT TO THE NETWORK (stability refactor: one fetch path): every outside call the backend makes goes through these two, so a
   count, a log or a stand-in is put in one place (tools/checks/one-urlfetch.js). because: should.once */
/* AN ANSWER THAT SUCCEEDED: any 2xx (RFC 9110 s.15.3), said once for every outside call. */
function urlFetchOk_(code) { return Math.floor(code / 100) === 2; }
/* EVERY CALL COUNTED HERE (25 Dec: the daily UrlFetch quota ran out while `?quota=1` said 0.4%, counting only a few callers by hand):
   nightly.gs quotaUse_ 'fetches', one per request, so the quota report is the true use. tools/checks/fetch-counted.js */
/* THE DAY'S FETCHES SPENT, SAID ONCE (live, 1 Jan: "Service invoked too many times for one day: urlfetch" took ~9.5 s to come back, every
   time, so each read of the site cost 9.5 s twice over and every guest's answer waited 40 s unmarked): once Google says so, every later
   fetch of the script fails at once for the cache's time, never waiting again. And each call counted by its host too (QUOTA_USE
   'fetch <host>'), so the report names what spent the day. tools/checks/fetch-spent.js */
/* (kept as spent for half an hour at a time, not the cache's six hours, 1 Jan: live, Google's day turned at 08:00 UTC while every fetch was
   still refused here on the old word until ~11:00; one fetch each half hour asks again) */
const FETCH_SPENT_ = { key: 'fetch:spent', said: /too many times.*urlfetch/i, keepS: CORE_.ownS * 3 };
function fetchSpentGate_(hosts) { if (typeof payloadCache_ !== 'function') return; const c = payloadCache_(); let spent = null; try { spent = c && c.get(FETCH_SPENT_.key); } catch (e) { spent = null; }
  if (typeof spent === 'string' && spent) throw new Error('the day\'s fetches are spent: ' + spent);
}
/* ONLY THE FETCHES GOOGLE MADE COUNTED (1 Jan: `?quota=1` read 125% of the day, counting the calls the gate or Google refused): one that
   came back, or failed any other way than the day's refusal, is counted, with its host. tools/checks/fetch-made.js */
/* WHO ASKED, COUNTED (1 Jan: 15,006 Drive fetches and nothing named the caller): each made fetch counted under its request's action, door and
   kind of asker (deploy, bot, person, guest; a time trigger 'trigger'), as QUOTA_USE 'by <caller>'; a deploy's or a driven browser's
   pictures read through DriveApp (library-figs.gs figsById_). tools/checks/fetch-caller.js */
let FETCH_BY_ = 'trigger';
function fetchCaller_(body) { const b = body || {}, who = S(b.device) === 'deploy' ? 'deploy' : b.bot ? 'bot' : b.token ? 'person' : 'guest';
  FETCH_BY_ = [S(b.action) || '-', S(b.door) || '-', who].join(':'); if (who === 'deploy' || who === 'bot') FIGS_BY_DRIVE_ = true; }
function fetchCount_(hosts, err) { const m = String(err && (err.message || err) || ''); if (err && (/fetches are spent/.test(m) || (typeof FETCH_SPENT_ === 'object' && FETCH_SPENT_.said.test(m)))) return; quotaUse_('fetches', hosts.length); hosts.forEach(h => quotaUse_('fetch ' + h, 1)); quotaUse_('by ' + (typeof FETCH_BY_ === 'string' ? FETCH_BY_ : 'trigger'), hosts.length); }
function fetchSpentSaid_(err) { if (FETCH_SPENT_.said.test(S(err && err.message || err))) { try { payloadCache_().put(FETCH_SPENT_.key, S(err.message || err), FETCH_SPENT_.keepS); } catch (e) { /* said next time */ }
    /* (said to the owner once, not left to be found: pushes, texts, payments, postcodes, prints and the site's reads all fail until it resets) */
    try { if (typeof alarm_ === 'function') alarm_('the day\'s UrlFetch quota is spent (' + S(err.message || err) + '): pushes, texts, payments, postcode look-ups, prints and reads of the site fail until Google resets it; QUOTA_USE "fetch <host>" names the spender'); } catch (e) { /* the cache still says it */ } } throw err; }
const fetchHost_ = u => String(u || '').split('/')[2] || '';   /* (scheme://host/...) */
function urlFetch_(url, opts) { const hs = [fetchHost_(url)]; if (typeof fetchSpentGate_ === 'function') fetchSpentGate_(hs); const go = () => { try { const r = opts === undefined ? UrlFetchApp.fetch(url) : UrlFetchApp.fetch(url, opts); fetchCount_(hs); return r; } catch (err) { fetchCount_(hs, err); if (typeof fetchSpentSaid_ === 'function') fetchSpentSaid_(err); throw err; } }; return typeof timed_ === 'function' ? timed_('fetch ' + S(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0].slice(0, 60), go) : go(); }
function urlFetchAll_(reqs) { const hs = (reqs || []).map(r => fetchHost_(r && r.url || r)); if (typeof fetchSpentGate_ === 'function') fetchSpentGate_(hs); try { const rs = UrlFetchApp.fetchAll(reqs); fetchCount_(hs); return rs; } catch (err) { fetchCount_(hs, err); if (typeof fetchSpentSaid_ === 'function') fetchSpentSaid_(err); throw err; } }
