/* @family. — backend/adapters.gs THE SERVICE ADAPTERS, BUILT AND SWITCHED OFF UNTIL THE OWNER ADDS HIS ACCOUNTS (owner, 26 Dec: yes to adapters
   that wait for the account details). Each is one mode of the one action `task` (items.gs taskAnswer_), reached from the existing task, Send and
   shop-order paths; none makes a button of its own. Every key is read from Script Properties alone; a key that is missing, or still the
   placeholder PASTE_HERE (access-job-adapterKeys26Dec.gs makes them), answers "Add X in Script Properties" and nothing is fetched.
     pay       Stripe: a Checkout link for a priced lesson or order task (its `price`, pounds) for anyone who may see the task. STRIPE_KEY.
     text      Twilio: a lesson task's details texted to a person the task names, by sms.gs smsSend_. The owner's alone. TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM.
     print3d   Craft Cloud: the price of 3D printing a Drive model file, posted. A quote only, never an order. The owner's alone. CRAFTCLOUD_KEY.
     supplier  A kit supplier (none chosen): the price of a shop order's lines. A quote only, never an order. The owner's alone. SUPPLIER_API, SUPPLIER_KEY.
   tools/checks/adapters.js. because: owner+should.safe */
const ADAPT_ = { placeholder: 'PASTE_HERE', saidMax: 300,
  stripe: 'https://api.stripe.com/v1/checkout/sessions', craftcloud: 'https://api.craftcloud3d.com/v5', country: 'GB', stripeLine: 'line_items[0]',
  keys: { pay: ['STRIPE_KEY'], text: ['TWILIO_SID', 'TWILIO_TOKEN', 'TWILIO_FROM'], print3d: ['CRAFTCLOUD_KEY'], supplier: ['SUPPLIER_API', 'SUPPLIER_KEY'] } };
const adaptProp_ = k => { try { return S(PropertiesService.getScriptProperties().getProperty(k)); } catch (e) { return ''; } };
const adaptSet_ = v => !!S(v) && S(v) !== ADAPT_.placeholder;
/* THE KEYS A MODE NEEDS, or the plain answer naming the first one not set. */
function adaptKeys_(mode) {
  const names = ADAPT_.keys[mode], got = {};
  for (let i = 0; i < names.length; i++) { const v = adaptProp_(names[i]); if (!adaptSet_(v)) return { off: { error: 'Add ' + names[i] + ' in Script Properties.', why: 'off', off: true } }; got[names[i]] = v; }
  return { got };
}
const adaptOwner_ = v => (!v || !v.row ? errOf_('err-sign-in-first', 'signed-out') : !v.site ? { error: text_('err-not-authorised'), why: 'owner' } : null);
/* THE TASK ASKED FOR, if the viewer may see it. */
function adaptTask_(body, v) {
  const id = S(body.id), K = taskKind_('task');
  const it = id ? taskRows_('task').find(x => x.id === id && !S(x.data[DELETED_F])) : null;
  return it && taskMaySee_(K, it.data, v) ? it : null;
}
/* Words from a service, never a secret in them. */
const adaptSaid_ = (t, secrets) => secrets.filter(Boolean).reduce((s, k) => s.split(k).join('…'), S(t).slice(0, ADAPT_.saidMax));
const adaptJson_ = r => { try { return JSON.parse(r.getContentText()) || {}; } catch (e) { return {}; } };
/* A task said in a line or two: what, when, where. */
function adaptLines_(d) {
  const w = whenRead_(d), at = w.start || w.dates[0] || w.day;
  return [S(d.title), at ? 'When: ' + S(at).replace('T', ' ') : '', S(d.place) ? 'Where: ' + personNameOf_(S(d.place)) : ''].filter(Boolean).join('\n');
}

/* ---------- STRIPE: A PAY LINK ---------- */
function payAnswer_(body, v) {
  if (!v || !v.row) return errOf_('err-sign-in-first', 'signed-out');
  const k = adaptKeys_('pay'); if (k.off) return k.off;
  const it = adaptTask_(body, v); if (!it) return { error: text_('err-not-found'), why: 'id' };
  const pence = Math.round(N(it.data.price) * 100);
  if (!(pence > 0)) return errOf_('err-not-found', 'price');
  if (TRUE_(it.data.paid)) return errOf_('err-not-found', 'paid');
  const key = k.got.STRIPE_KEY, back = S(body.back); /* the page that asked (location.href): Stripe sends the payer back there */
  if (!/^https:\/\/[\w.-]+(\/|$)/.test(back)) return errOf_('err-not-found', 'back');
  let res;
  try {
    res = urlFetch_(ADAPT_.stripe, { method: 'post', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
      payload: { mode: 'payment', success_url: back, cancel_url: back, client_reference_id: it.id, 'metadata[task_id]': it.id,
        [ADAPT_.stripeLine + '[quantity]']: '1', [ADAPT_.stripeLine + '[price_data][currency]']: SHARED_SETTINGS.currency.toLowerCase(),
        [ADAPT_.stripeLine + '[price_data][unit_amount]']: String(pence), [ADAPT_.stripeLine + '[price_data][product_data][name]']: S(it.data.title).slice(0, 200) || BRAND_NAME } });
  } catch (e) { return errOf_('err-not-found', 'fetch'); }
  const j = adaptJson_(res);
  if (urlFetchOk_(res.getResponseCode()) && j.url) return { ok: true, url: S(j.url), test: /^sk_test_/.test(key) };
  return { error: adaptSaid_((j.error && j.error.message) || 'Stripe said ' + res.getResponseCode(), [key]), why: 'stripe' };
}

/* ---------- TWILIO: A LESSON'S DETAILS TO A LINKED PERSON'S PHONE ---------- */
/* A UK number as E.164 (07… → +447…); anything else as typed. */
const adaptPhone_ = p => { const s = S(p).replace(/[\s()-]/g, ''); return /^0\d{9,10}$/.test(s) ? '+44' + s.slice(1) : /^00\d+$/.test(s) ? '+' + s.slice(2) : s; };
function textAnswer_(body, v) {
  const no = adaptOwner_(v); if (no) return no;
  const k = adaptKeys_('text'); if (k.off) return k.off;
  const it = adaptTask_(body, v); if (!it) return { error: text_('err-not-found'), why: 'id' };
  const who = findPerson(S(body.who), S(body.who)), pid = who ? pidOf_(who) : '';
  const linked = listOf_(it.data.people).concat(pidsOf_(it.data), listOf_(it.data.shared_with)).map(S);
  if (!pid || linked.indexOf(S(pid)) === -1) return errOf_('err-no-that-person', 'who');
  const to = adaptPhone_(who.phone);
  if (!to) return errOf_('err-not-found', 'phone');
  const r = smsSend_(to, adaptLines_(it.data));
  return r.ok ? { ok: true, to: '…' + to.slice(-2) } : { error: r.error ? S(r.error) : text_('err-not-found'), why: 'twilio' };
}

/* ---------- CRAFT CLOUD: A 3D PRINT'S PRICE, POSTED (A QUOTE ONLY) ---------- */
function print3dAnswer_(body, v) {
  const no = adaptOwner_(v); if (no) return no;
  const k = adaptKeys_('print3d'); if (k.off) return k.off;
  const fid = S(body.file); if (!/^[\w-]{20,}$/.test(fid)) return { error: text_('err-not-found'), why: 'file' };
  const key = k.got.CRAFTCLOUD_KEY, H = { 'X-API-Key': key };
  try {
    const up = urlFetch_(ADAPT_.craftcloud + '/model', { method: 'post', muteHttpExceptions: true, headers: H, payload: { file: DriveApp.getFileById(fid).getBlob() } });
    const model = adaptJson_(up), mid = S((model[0] || model).modelId);
    if (!mid) return { error: adaptSaid_('Craft Cloud took no model (' + up.getResponseCode() + ')', [key]), why: 'craftcloud' };
    const pr = urlFetch_(ADAPT_.craftcloud + '/price', { method: 'post', muteHttpExceptions: true, headers: H, contentType: 'application/json',
      payload: JSON.stringify({ currency: SHARED_SETTINGS.currency, countryCode: S(body.country) || ADAPT_.country, models: [{ modelId: mid, quantity: Math.max(1, Math.floor(N(body.quantity)) || 1), scale: 1 }] }) });
    const p = adaptJson_(pr);
    return urlFetchOk_(pr.getResponseCode()) ? { ok: true, quote: true, priceId: S(p.priceId), quotes: (p.quotes || []).slice(0, 10), shipping: (p.shippings || []).slice(0, 5) }
      : { error: adaptSaid_('Craft Cloud said ' + pr.getResponseCode(), [key]), why: 'craftcloud' };
  } catch (e) { return { error: adaptSaid_('Craft Cloud could not be asked: ' + e.message, [key]), why: 'fetch' }; }
}

/* ---------- A KIT SUPPLIER (NONE CHOSEN): A SHOP ORDER'S PRICE (A QUOTE ONLY) ---------- */
function supplierAnswer_(body, v) {
  const no = adaptOwner_(v); if (no) return no;
  const k = adaptKeys_('supplier'); if (k.off) return k.off;
  const lines = [].concat(body.lines || []).map(l => ({ sku: S(l && l.sku), quantity: Math.max(1, Math.floor(N(l && l.quantity)) || 1) })).filter(l => l.sku);
  if (!lines.length) return errOf_('err-not-found', 'lines');
  const key = k.got.SUPPLIER_KEY;
  try {
    const r = urlFetch_(k.got.SUPPLIER_API.replace(/\/+$/, '') + '/quote', { method: 'post', muteHttpExceptions: true, contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + key }, payload: JSON.stringify({ lines, currency: SHARED_SETTINGS.currency, country: ADAPT_.country }) });
    const j = adaptJson_(r);
    return urlFetchOk_(r.getResponseCode()) ? { ok: true, quote: true, total: j.total, currency: S(j.currency || SHARED_SETTINGS.currency), lines: [].concat(j.lines || []).slice(0, 100) }
      : { error: adaptSaid_('The supplier said ' + r.getResponseCode(), [key]), why: 'supplier' };
  } catch (e) { return { error: adaptSaid_('The supplier could not be asked: ' + e.message, [key]), why: 'fetch' }; }
}
