/* @family. — access-job-luluQuote26Dec.gs ONE PRICE FROM LULU, NOTHING ORDERED (owner, 26 Dec: twenty 1st Class Maths worksheets as twenty
   stapled (saddle-stitch) A4 black and white booklets, one order, posted to him; this step is the price only). With the key and secret in the
   Script Properties LULU_CLIENT_KEY / LULU_CLIENT_SECRET a token is asked of Lulu's live base; whether it was accepted is kept (never the key,
   the secret or the token). If it was, Lulu's cost calculation alone is asked (no print job is ever made here: tools/checks/lulu-quote.js) for
   twenty line items, each its page count, the saddle-stitch product, quantity 1, shipped MAIL to the owner's own address from the people data
   (print-post.gs printShipTo_; never written here), and Lulu's cover size for the product is read. The answer, numbers only, is kept in the
   Script Property LQ_.prop and said by `?lulu=quote` (doget.gs). print.live and LULU_API are not touched. because: owner+should.safe */
const LQ_ = { prop: 'LULU_QUOTE_26DEC', base: 'https://api.lulu.com', pod: '0827X1169BWSTDSS060UW444MXX', pods: ['0827X1169BWSTDSS060UW444MXX', '0827X1169BWSTDSS060UW444GXX', '0827X1169BWSTDSS080CW444MXX'], ship: 'MAIL', saidMax: 300,
  /* each booklet's pages (the site's 540x780 pages centred on A4 at 100%, padded with blank pages to a multiple of four), in topic order */
  pages: [8, 12, 12, 16, 16, 12, 12, 16, 12, 8, 12, 16, 12, 16, 16, 8, 8, 12, 12, 8],
  /* THE ONLY PATHS THIS JOB MAY ASK: a token, a price, a cover size. Never a print job. */
  paths: ['/auth/realms/glasstree/protocol/openid-connect/token', '/print-job-cost-calculations/', '/cover-dimensions/'] };
function lqFetch_(path, opts) {
  if (LQ_.paths.indexOf(path) === -1) throw new Error('lulu-quote: ' + path + ' is not a path this job may ask');
  return urlFetch_(LQ_.base + path, Object.assign({ muteHttpExceptions: true }, opts));
}
function lqJson_(res) { try { return JSON.parse(res.getContentText()); } catch (e) { return {}; } }
const lqNum_ = v => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
function lqMake_() {
  const P = PropertiesService.getScriptProperties(), id = S(P.getProperty('LULU_CLIENT_KEY')), secret = S(P.getProperty('LULU_CLIENT_SECRET'));
  const keep = o => { P.setProperty(LQ_.prop, JSON.stringify(Object.assign({ at: new Date().toISOString() }, o))); return ''; };
  if (!id || !secret) return keep({ accepted: false, why: 'LULU_CLIENT_KEY or LULU_CLIENT_SECRET is not set' });
  const tr = lqFetch_(LQ_.paths[0], { method: 'post', contentType: 'application/x-www-form-urlencoded',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(id + ':' + secret) }, payload: 'grant_type=client_credentials' });
  const token = lqJson_(tr).access_token;
  if (!token) return keep({ accepted: false, code: tr.getResponseCode() });
  const call = (path, body) => { const r = lqFetch_(path, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + token, 'Cache-Control': 'no-cache' } }); return { code: r.getResponseCode(), j: lqJson_(r), text: S(r.getContentText()) }; };
  const owner = siteHolderRow_(), ship = owner && printShipTo_(owner);
  if (!ship) return keep({ accepted: true, why: 'the owner has no address on the people data' });
  /* Lulu's words said back with nothing of the address in them */
  const bare = t => [ship.street1, ship.street2, ship.city, ship.postcode, ship.phone_number, ship.email, ship.name].filter(x => S(x).length > 2)
    .reduce((s, x) => s.split(S(x)).join('…'), S(t)).slice(0, LQ_.saidMax);
  const addr = { street1: ship.street1, city: ship.city, postcode: ship.postcode, country_code: ship.country_code };
  if (ship.street2) addr.street2 = ship.street2;
  if (ship.phone_number) addr.phone_number = ship.phone_number;
  /* the first product id Lulu accepts (A4 B/W standard saddle-stitch, matte then gloss, then 80# coated); each refusal kept */
  let cost; const tried = [];
  for (const pod of LQ_.pods) { LQ_.pod = pod;
    cost = call(LQ_.paths[1], { line_items: LQ_.pages.map(n => ({ page_count: n, pod_package_id: pod, quantity: 1 })), shipping_address: addr, shipping_option: LQ_.ship });
    tried.push({ pod, code: cost.code, said: urlFetchOk_(cost.code) ? '' : bare(cost.text) }); if (urlFetchOk_(cost.code)) break; }
  const covers = [8, 12, 16].map(n => { const c = call(LQ_.paths[2], { pod_package_id: LQ_.pod, interior_page_count: n, unit: 'pt' });
    return { pages: n, code: c.code, width: lqNum_(c.j.width), height: lqNum_(c.j.height), unit: S(c.j.unit) }; });
  const j = cost.j || {}, sc = j.shipping_cost || {};
  return keep({ accepted: true, code: cost.code, ok: urlFetchOk_(cost.code), pod: LQ_.pod, pages: LQ_.pages, currency: S(j.currency),
    total_incl_tax: lqNum_(j.total_cost_incl_tax), total_excl_tax: lqNum_(j.total_cost_excl_tax), total_tax: lqNum_(j.total_tax),
    shipping_incl_tax: lqNum_(sc.total_cost_incl_tax), shipping_excl_tax: lqNum_(sc.total_cost_excl_tax), shipping_tax: lqNum_(sc.total_tax),
    fulfillment_incl_tax: lqNum_((j.fulfillment_cost || {}).total_cost_incl_tax),
    items: (j.line_item_costs || []).map(x => lqNum_(x.total_cost_incl_tax)), covers, tried });
}
/* the quote kept, as `?lulu=quote` says it (numbers and Lulu's words only) */
const lqSaid_ = () => S(PropertiesService.getScriptProperties().getProperty(LQ_.prop)) || '{}';
function luluQuoteJob_() {
  return { parts: [{ tab: 'lulu-quote', read: () => ({ headers: ['id'], rows: PropertiesService.getScriptProperties().getProperty(LQ_.prop) ? [] : [{ id: 'lulu-quote-26dec', _row: 1 }] }),
    from: t => t.rows, make: () => lqMake_() }],
    said: () => 'Lulu asked for the price of twenty stapled A4 booklets (nothing ordered); the answer kept for ?lulu=quote' };
}
function proofLuluQuote_() { return PropertiesService.getScriptProperties().getProperty(LQ_.prop) ? '' : 'no Lulu quote kept yet'; }
