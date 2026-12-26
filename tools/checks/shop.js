/* @family. — tools/checks/shop.js THE SHOP (owner, 25-26 Dec; schema.json activities.shop): run, not read. An order is shared with the seller
   only, never everyone (so a stranger never sees it, backend/items.gs taskMaySee_); avatar and ticks rows never come back;
   an empty price says "Price to be set", never £0. because: owner */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const out = [];
  let ln = read('js/learn.js'), shop = JSON.stringify(((JSON.parse(read('data/settings/schema.json')).activities || {}).shop || {}).items || []), sch = read('data/settings/schema.json');
  if (plant === 'public') ln = ln.replace("shared_with: orderWho_(x),", "shared_with: orderWho_(x).concat('$guest'),");
  if (plant === 'avatar') shop = shop.replace('[', '[{"item_id":"AV-hair-curls","title":"Curls"},');
  if (plant === 'zero') ln = ln.replace("p == null ? sayRaw_({ w: 'order-price-unset' }) :", "p == null ? '\\u00a30.00' :");
  const a = ln.indexOf('const SHOP_ORDER = '), b = ln.indexOf('function orderPad_(');
  if (a < 0 || b < 0) return ['js/learn.js has no order code (SHOP_ORDER … orderPad_)'];
  const items = [{ item_id: 'I063', title: 'Boxing gloves', price: 15, seller: 'P001' }, { item_id: 'I001', title: 'Pencil', price: '', seller: 'P001' }];
  const c = vm.createContext({ TASK_KINDS: { kinds: { shop: { sells: true } } }, STORE_: { idBase: 36 }, USER: { personId: 'P9' }, sayRaw_: o => o.w, stuffTasksBuild_: () => items });
  vm.runInContext(ln.slice(a, b) + ';this.o = { orderOf_: shopOrderOf_, orderSay_, orderPounds_ };', c);
  const O = c.o, ord = O.orderOf_(items[0], 'P9');
  if (JSON.stringify([].concat(ord.shared_with)) !== '["P001"]') out.push('an order is not shared with exactly the seller: ' + JSON.stringify(ord.shared_with));
  if (O.orderSay_(O.orderPounds_('')) !== 'order-price-unset') out.push('an empty price is not said as its words (order-price-unset): ' + O.orderSay_(O.orderPounds_('')));
  let rows = []; try { rows = JSON.parse(shop); } catch (e) { out.push('schema.json activities.shop items do not parse'); }
  const bad = rows.filter(r => /^AV-/.test(r.item_id) || r.kind === 'avatar' || r.price_ticks || r.price_coins);
  if (bad.length) out.push('avatar or ticks rows are back in schema.json activities.shop: ' + bad.map(r => r.item_id).join(', '));
  if (rows.some(r => r.price === 0)) out.push('a row stores £0 for a price to be set');
  if (rows.length < 1) out.push('no product in schema.json activities.shop');
  /* A PRODUCT IS ORDERED, NEVER ANSWERED OR TICKED (owner, 26 Dec): js/shell.js cardDoable_ says no for an activity that `sells`, so no "0 of 1" pill */
  let sh = read('js/shell.js'); if (plant === 'mark') sh = sh.replace(' && !(x && x.activity && ((TASK_KINDS.activity || {})[x.activity] || {}).sells)', '');
  { const dd = sh.split('\n').find(l => l.indexOf('const cardDoable_ = ') === 0) || '', DC = { TASK_KINDS: { schema: { can: { signIn: 'account', noMark: 'tool' }, kinds: { task: {} } }, activity: { shop: { does: 'tool', sells: true }, chess: { does: 'tool' } } } };
    try { vm.runInNewContext(dd + '; this.r = [cardDoable_({ kind: "task", activity: "shop" }), cardDoable_({ kind: "task", activity: "chess" })].join();', DC); } catch (e) { DC.r = 'throws ' + e.message; }
    if (DC.r !== 'false,true') out.push('a product can be marked, or a game no longer (js/shell.js cardDoable_): ' + DC.r); }
  /* ORDERED ONLY ONCE SAVED (live walk, 26 Dec): orderTap_ says the pay words in the save's yes, never before; a refused save leaves none */
  let tap = ln.slice(ln.indexOf('function orderTap_('), ln.indexOf('\n}', ln.indexOf('function orderTap_(')) + 2);
  if (plant === 'early') tap = tap.replace("if (SHOP_ORDER.busy[k]) return;", "SHOP_ORDER.said[k] = sayRaw_({ w: 'order-pay' }); if (SHOP_ORDER.busy[k]) return;");
  for (const yes of [false, true]) {
    const T = { TASK_KINDS: { kinds: { shop: { sells: true } } }, STORE_: { idBase: 36 }, USER: { personId: 'P9' }, sayRaw_: o => o.w, stuffTasksBuild_: () => items, pickKey_: r => r.item_id, paint: () => {}, kindAsks_: () => {}, api: () => 0,
      entry_: (send, then) => { send(); if (yes) then({ success: true }); return { then: f => f() }; } };
    try { vm.runInNewContext(ln.slice(a, b) + tap + ';orderTap_({ dataset: { k: "I063" } }); this.s = SHOP_ORDER.said.I063 || "";', T); } catch (e) { T.s = 'throws ' + e.message; }
    if (T.s !== (yes ? 'order-pay' : '')) out.push('an order says ' + JSON.stringify(T.s) + ' when its save ' + (yes ? 'is kept' : 'is refused') + ' (js/learn.js orderTap_: the pay words only after the save says yes)');
  }
  return out;
}
module.exports = {
  fail: 'the shop leaks an order, brings avatars back, says £0 for no price',
  pass: 'orders private to buyer and seller; no avatars; "Price to be set"',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'an order shared with everyone', p: 'public' }, { what: 'an avatar row back', p: 'avatar' }, { what: 'an empty price said as £0', p: 'zero' }, { what: 'a product markable', p: 'mark' }, { what: 'Ordered said before the save answers', p: 'early' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('shop: ' + x)); console.log('shop: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => { if (!faults(R, b.p).length) { console.error('shop: plant not caught: ' + b.what); process.exitCode = 1; } });
  process.exit(f.length ? 1 : process.exitCode || 0); }
