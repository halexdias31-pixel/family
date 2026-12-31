/* @family. — tools/lib/paper-names.js NOT A PAPER OF ITS OWN (coordinator, 31 Dec: 66 papers listed with no mark scheme, some of them no paper):
   a crawled file named by a known id where its cover prints another (printed_id) whose paper already holds that same file is that paper
   again (OCR H433 "2401" = its June 2024 papers, the scheme under 2406); a formulae sheet is no paper (OCR J560 "2606-04"); sample material
   named by a real series is no sitting (OCR H409 "1606-02"; a paper whose id names its samples, SAM or SPn, stays). misnamed(papers) gives
   their ids; tools/gen/board-sitemaps.js writes none of them and tools/gen/paper-pdfs.js chainOf reads none. tools/checks/paper-names.js */
'use strict';
const FORMULAE = /formulae?[-_ ]sheet/i, SAMPLE = /sample[-_ ]assess?ment|specimen/i, SAMPLE_ID = /^(?:SAM|SP\d*)$/;
/* the entries that are no file of their paper's own, then every entry of a paper left with no question paper: kept(papers) */
function kept(papers) {
  const L = papers || [], urls = new Map(); L.forEach(x => { const k = x.paper_id + '|' + x.role; (urls.get(k) || urls.set(k, new Set()).get(k)).add(x.url); });
  const own = x => !(x.printed_id && x.printed_id !== x.paper_id && (urls.get(x.printed_id + '|' + x.role) || new Set()).has(x.url))
    && !(x.role === 'qp' && FORMULAE.test(x.url)) && !(x.role === 'qp' && SAMPLE.test(x.url) && !String(x.paper_id).split('-').some(t => SAMPLE_ID.test(t)));
  const K = L.filter(own), hadQp = new Set(L.filter(x => x.role === 'qp').map(x => x.paper_id)), hasQp = new Set(K.filter(x => x.role === 'qp').map(x => x.paper_id));
  return K.filter(x => !hadQp.has(x.paper_id) || hasQp.has(x.paper_id));
}
const misnamed = papers => { const k = new Set(kept(papers).map(x => x.paper_id)); return new Set((papers || []).map(x => x.paper_id).filter(id => !k.has(id))); };
module.exports = { kept, misnamed };
