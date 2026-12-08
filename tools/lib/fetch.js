/* @family. — tools/lib/fetch.js THE ONE POLITE FETCHER (owner, 8 Dec: one importer): every source's pages and files are asked for here --
   a board's index and listings (tools/gen/regulator-chain.js), a publisher's index (tools/worksheets.js), a paper's PDF (tools/gen/paper-pdfs.js).
   One request at a time, `delay` seconds apart (per fetcher); http asked as https (a host that still links http serves https); redirects
   followed (at most 5); a page kept in `cache` (sha256 of its address) is the same bytes on a re-run, unless `fresh`. `where(url)` is a
   short link's Location, asked with HEAD. A check stands a made-up web in front of it with `stub` (url → text, or null for "not found"),
   so a new source is proved without the network. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const AGENT = 'family-papers/1';
let STUB = null;
const stub = f => { STUB = f; };
const keyOf = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 24);
const wait = ms => { if (ms > 0) execFileSync('sleep', [(ms / 1000).toFixed(2)]); };
function curl(args) { return execFileSync('curl', ['-sSfL', '--max-redirs', '5', '-A', AGENT].concat(args), { encoding: 'utf8', maxBuffer: 1 << 27 }); }
function fetcher(o) {
  o = o || {}; let last = 0;
  const polite = () => { if (STUB) return; wait(last + (o.delay == null ? 1 : o.delay) * 1000 - Date.now()); last = Date.now(); };
  const https = u => String(u).replace(/^http:/, 'https:');
  const kept = k => !STUB && o.cache && path.join(o.cache, keyOf(k)); /* (a made-up web is never kept) */
  /* A PAGE's text */
  function text(url) {
    url = https(url); const f = kept(url);
    if (f && !o.fresh && fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
    let s;
    if (STUB) { s = STUB(url); if (s == null) throw new Error('404 ' + url); }
    else { polite(); try { s = curl((o.accept ? ['-H', 'Accept: ' + o.accept] : []).concat([url])); } catch (e) { throw new Error('fetch failed ' + url); } finally { last = Date.now(); } }
    if (f) { fs.mkdirSync(o.cache, { recursive: true }); fs.writeFileSync(f, s); }
    return s;
  }
  /* A FILE, written whole to `file` (or not at all) */
  function to(url, file) {
    url = https(url); fs.mkdirSync(path.dirname(file), { recursive: true });
    if (STUB) { const s = STUB(url); if (s == null) throw new Error('404 ' + url); fs.writeFileSync(file, s); return file; }
    polite();
    try { curl(['-o', file + '.part', url]); fs.renameSync(file + '.part', file); } catch (e) { fs.rmSync(file + '.part', { force: true }); throw new Error('fetch failed ' + url); } finally { last = Date.now(); }
    return file;
  }
  /* WHERE A SHORT LINK POINTS (its Location, not its page), kept like any answer */
  function where(url) {
    const f = kept('where ' + url);
    if (f && !o.fresh && fs.existsSync(f)) return fs.readFileSync(f, 'utf8') || null;
    let w;
    if (STUB) w = STUB('where ' + url) || '';
    else { polite(); try { w = execFileSync('curl', ['-sS', '-I', '-o', '/dev/null', '-A', AGENT, '-w', '%{redirect_url}', url], { encoding: 'utf8' }).trim(); } finally { last = Date.now(); } }
    if (f) { fs.mkdirSync(o.cache, { recursive: true }); fs.writeFileSync(f, w); }
    return w || null;
  }
  return { text, to, where };
}
module.exports = { fetcher, stub, keyOf };
