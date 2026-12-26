/* @family. — access-job-luluQuote26Dec.gs THE FIRST PRICE FOR OUTSIDE PDFS (owner, 26 Dec: twenty 1st Class Maths worksheet booklets, each its own
   A4 black and white book, posted to him; this step is the price only, nothing ordered). Asks print-post.gs printPdfQuote_ with the twenty page
   counts and the owner's own address from the people data (printShipTo_; never written here); the answer, numbers only, is kept in the Script
   Property LQ_.prop and said by `?lulu=quote` (doget.gs). because: owner+should.safe */
const LQ_ = { prop: 'LULU_QUOTE_26DEC', pages: [8, 12, 12, 16, 16, 12, 12, 16, 12, 8, 12, 16, 12, 16, 16, 8, 8, 12, 12, 8] };
function lqMake_() {
  const owner = siteHolderRow_(), q = printPdfQuote_(LQ_.pages, owner && printShipTo_(owner));
  PropertiesService.getScriptProperties().setProperty(LQ_.prop, JSON.stringify(Object.assign({ at: new Date().toISOString() }, q)));
  return '';
}
const lqSaid_ = () => S(PropertiesService.getScriptProperties().getProperty(LQ_.prop)) || '{}';
function luluQuoteJob_() {
  return { parts: [{ tab: 'lulu-quote', read: () => ({ headers: ['id'], rows: PropertiesService.getScriptProperties().getProperty(LQ_.prop) ? [] : [{ id: 'lulu-quote-26dec', _row: 1 }] }),
    from: t => t.rows, make: () => lqMake_() }],
    said: () => 'Lulu asked for the price of twenty stapled A4 booklets (nothing ordered); the answer kept for ?lulu=quote' };
}
function proofLuluQuote_() { return PropertiesService.getScriptProperties().getProperty(LQ_.prop) ? '' : 'no Lulu quote kept yet'; }
