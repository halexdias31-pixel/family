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
function urlFetch_(url, opts) { quotaUse_('fetches', 1); const go = () => (opts === undefined ? UrlFetchApp.fetch(url) : UrlFetchApp.fetch(url, opts)); return typeof timed_ === 'function' ? timed_('fetch ' + S(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0].slice(0, 60), go) : go(); }
function urlFetchAll_(reqs) { quotaUse_('fetches', (reqs || []).length); return UrlFetchApp.fetchAll(reqs); }
