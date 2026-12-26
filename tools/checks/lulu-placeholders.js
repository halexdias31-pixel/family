/* @family. — tools/checks/lulu-placeholders.js WHERE THE LULU KEY GOES (owner, 26 Dec). backend/access-job-luluPlaceholders26Dec.gs is run as
   the backend runs it, Lulu stubbed (nothing leaves this process): missing LULU_CLIENT_KEY, LULU_CLIENT_SECRET get PASTE_HERE and LULU_API its
   base; a property with a value is never overwritten; and print-post.gs counts PASTE_HERE as not set, so printPdfQuote_ says what to fill in and
   asks Lulu nothing. Planted: the job overwrites an existing value; a placeholder counted as a key. because: owner+should.safe */
'use strict';
function faults(read, plant) {
  const out = [], calls = [];
  const props = { LULU_API: 'https://lulu.sandbox.kept.invalid' };
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
    Utilities: { base64Encode: s => Buffer.from(String(s)).toString('base64') },
    UrlFetchApp: { fetch: url => { calls.push(url); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ access_token: 'T' }) }; } } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $(`quotaUse_ = () => {}; readKind_ = () => ({ rows: [{ person_id: 'POWN', first_name: 'Made', last_name: 'Owner', address: '9 Madeup Lane, Nowhereville', postcode: 'ZZ9 9ZZ' }] }); holdsSite_ = () => true;`);
  if (plant && plant.code) $(plant.code);
  const r = $('return lpMake_();');
  if (r !== '') out.push('the job did not finish: ' + r);
  if (props.LULU_API !== 'https://lulu.sandbox.kept.invalid') out.push('the job overwrote LULU_API, which had a value');
  if (props.LULU_CLIENT_KEY !== 'PASTE_HERE' || props.LULU_CLIENT_SECRET !== 'PASTE_HERE') out.push('the missing key or secret was not made PASTE_HERE');
  if ($('return proofLuluPlaceholders_();') !== '') out.push('the proof still finds a property missing');
  props.LULU_CLIENT_KEY = 'REALk3y';
  $('lpMake_();');
  if (props.LULU_CLIENT_KEY !== 'REALk3y') out.push('the job overwrote a filled-in key');
  props.LULU_CLIENT_KEY = 'PASTE_HERE'; calls.length = 0;
  let q = {}; try { q = JSON.parse($('return JSON.stringify(printPdfQuote_([8], null));')); } catch (e) { q = {}; }
  if (q.why !== 'fill in LULU_CLIENT_KEY and LULU_CLIENT_SECRET in Script Properties') out.push('a placeholder counted as a key: ' + JSON.stringify(q));
  if (calls.length) out.push('Lulu was asked with a placeholder key');
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'the Lulu placeholders job overwrites a value, or a placeholder counts as a key', pass: 'the Lulu placeholders are made only where missing and never count as a key',
  breaks: [{ what: 'the job overwrites an existing value', code: "lpMake_ = function () { const P = PropertiesService.getScriptProperties(); Object.keys(LP_.fill).forEach(k => P.setProperty(k, LP_.fill[k])); return ''; };" },
    { what: 'a placeholder counted as a key', code: 'printKeySet_ = function (v) { return !!v; };' }] };
