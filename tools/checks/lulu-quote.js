/* @family. — tools/checks/lulu-quote.js THE LULU PRICE JOB ORDERS NOTHING (owner, 26 Dec: the price only). backend/access-job-luluQuote26Dec.gs
   is run as the backend runs it with Lulu stubbed (nothing leaves this process): it asks only a token, the cost calculation and the cover size,
   never the print-jobs endpoint; the key, the secret and the token are in nothing it keeps; the kept answer holds no part of the address. Its
   text never names the print-jobs path. Planted: a print job asked; the path written in. because: owner+should.safe */
'use strict';
const FILE = 'backend/access-job-luluQuote26Dec.gs', FILE2 = 'backend/print-post.gs';
function faults(read, plant) {
  const out = [], props = { LULU_API: 'https://lulu.sandbox.quote.invalid', LULU_CLIENT_KEY: 'KEYk3y', LULU_CLIENT_SECRET: 'SECRETs3c' }, calls = [];
  const text = read(FILE) + read(FILE2).split('OUTSIDE PDFS: A PRICE')[1].split('THE PDF: THE SITE')[0] + (plant && plant.text ? plant.text : '');
  if (/print-jobs/.test(text)) out.push('the Lulu price job names the print-jobs endpoint');
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
    Utilities: { base64Encode: s => Buffer.from(String(s)).toString('base64') },
    UrlFetchApp: { fetch: (url, o) => { calls.push(url); const path = url.replace(/^https:\/\/[^/]+/, '');
      const j = /token$/.test(path) ? { access_token: 'TOKt0k', expires_in: 3600 } : path === '/print-job-cost-calculations/' ? { total_cost_incl_tax: '50.00', currency: 'GBP', shipping_cost: { total_cost_incl_tax: '5.00' } }
        : path === '/cover-dimensions/' ? { width: '1209', height: '860', unit: 'pt' } : { id: 1 };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify(j) }; } } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $(`quotaUse_ = () => {}; readKind_ = () => ({ rows: [{ person_id: 'POWN', first_name: 'Made', last_name: 'Owner', address: '9 Madeup Lane, Nowhereville', postcode: 'ZZ9 9ZZ' }] }); holdsSite_ = () => true;`);
  if (plant && plant.code) $(plant.code);
  const r = $('return lqMake_();');
  if (r !== '') out.push('the job did not finish: ' + r);
  if (calls.some(u => /print-jobs/.test(u))) out.push('the Lulu price job asked the print-jobs endpoint');
  const kept = String(props.LULU_QUOTE_26DEC || '');
  if (!/"total_incl_tax":50/.test(kept)) out.push('the price was not kept: ' + kept.slice(0, 120));
  if (/KEYk3y|SECRETs3c|TOKt0k|Madeup|ZZ9/.test(kept)) out.push('the kept answer holds the key, the secret, the token or the address');
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'the Lulu price job could order something or keeps a secret', pass: 'the Lulu price job asks only a price and keeps no secret',
  breaks: [{ what: 'a print job asked', code: "const __m = lqMake_; lqMake_ = function () { UrlFetchApp.fetch(LQ_.base + '/print-' + 'jobs/', {}); return __m(); };" },
    { what: 'the path written in', text: "\n// '/print-jobs/'" }] };
