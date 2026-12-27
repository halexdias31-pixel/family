/* @family. — access-job-luluPlaceholders26Dec.gs WHERE THE LULU KEY GOES (owner, 26 Dec: he could not find where to put it). Creates each
   missing Script Property among LULU_CLIENT_KEY, LULU_CLIENT_SECRET (the placeholder PASTE_HERE, which print-post.gs counts as not set) and
   LULU_API (Lulu's base), so he only fills them in (Apps Script › Project Settings › Script Properties). It never overwrites a property that
   has a value and never writes a real secret. Then the kept price (access-job-luluQuote26Dec.gs) is asked again if it had no price, so
   `?lulu=quote` says what to fill in. because: owner+should.safe */
const LP_ = { fill: { LULU_CLIENT_KEY: 'PASTE_HERE', LULU_CLIENT_SECRET: 'PASTE_HERE', LULU_API: 'https://api.lulu.com' } };
function lpMissing_() { const P = PropertiesService.getScriptProperties(); return Object.keys(LP_.fill).filter(k => !S(P.getProperty(k))); }
function lpMake_() {
  const P = PropertiesService.getScriptProperties();
  lpMissing_().forEach(k => { if (!S(P.getProperty(k))) P.setProperty(k, LP_.fill[k]); });
  let kept = {}; try { kept = JSON.parse(lqSaid_()); } catch (e) { kept = {}; }
  if (kept.accepted !== true) lqMake_();
  return '';
}
function luluPlaceholdersJob_() {
  return { parts: [{ tab: 'lulu-placeholders', read: () => ({ headers: ['id'], rows: lpMissing_().length ? [{ id: 'lulu-placeholders-26dec', _row: 1 }] : [] }),
    from: t => t.rows, make: () => lpMake_() }],
    said: () => 'the missing Lulu Script Properties created with placeholders to fill in (none overwritten)' };
}
function proofLuluPlaceholders_() { const m = lpMissing_(); return m.length ? 'still missing: ' + m.join(', ') : ''; }
