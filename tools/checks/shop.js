/* @family. — tools/checks/shop.js THE SHOP (owner, 25-26 Dec; schema.json activities.shop): run, not read. An order is shared with the seller
   only, never everyone (so a stranger never sees it, backend/items.gs taskMaySee_); avatar and ticks rows never come back;
   an empty price says "Price to be set", never £0. because: owner */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const out = [];
  let ln = read('js/learn.js'), shop = JSON.stringify(((JSON.parse(read('data/settings/schema.json')).activities || {}).shop || {}).items || []), sch = read('data/settings/schema.json');
  if (plant === 'public') ln = ln.replace("shared_with: [...new Set([].concat(...goods.map(orderWho_)))]", "shared_with: [...new Set([].concat(...goods.map(orderWho_)))].concat('$guest')");
  if (plant === 'noid') ln = ln.replace("return Object.assign({ id, shared_with:", "return Object.assign({ shared_with:");
  if (plant === 'noprice') ln = ln.replace("sum > 0 ? { price: sum.toFixed(SHOP_.places) } : {}", "{}");
  if (plant === 'nonotes') ln = ln.replace("orderWho_)))], notes }", "orderWho_)))] }");
  if (plant === 'avatar') shop = shop.replace('[', '[{"item_id":"AV-hair-curls","title":"Curls"},');
  if (plant === 'zero') ln = ln.replace("p == null ? sayRaw_({ w: 'order-price-unset' }) :", "p == null ? '\\u00a30.00' :");
  if (plant === 'tag') sch = sch.replace('{"word": "share", "tap": "share"}', '{"word": "order", "tap": "order", "when": "orderable_", "draw": "orderPad_"}, {"word": "share", "tap": "share"}');
  const a = ln.indexOf('const SHOP_ = '), b = ln.indexOf('\n}', ln.indexOf('function orderGoodsOf_(')) + 2;
  if (a < 0 || b < 2) return ['js/learn.js has no order code (SHOP_ … orderGoodsOf_)'];
  /* THE PRODUCT ORDER PATH (owner, 26 Dec): Order it on one's order task writes that task (its id), shared with the sellers alone, its price the products' sum, its notes the picks */
  const items = [{ item_id: 'I063', title: 'Boxing gloves', price: 15, seller: 'P001' }, { item_id: 'I001', title: 'Pencil', price: '0.3', seller: 'P001' }, { item_id: 'I002', title: 'Pen', price: '', seller: 'P001' }];
  const c = vm.createContext({ TASK_KINDS: { kinds: { shop: { sells: true } } }, USER: { personId: 'P9' }, sayRaw_: o => o.w });
  vm.runInContext(ln.slice(a, b) + ';this.o = { orderGoodsOf_, orderSay_, orderPounds_ };', c);
  const O = c.o, ord = O.orderGoodsOf_('T-ORDER', items, 'Boxing gloves [x:I063]');
  if (ord.id !== 'T-ORDER') out.push('a product order is not written onto its order task (id ' + JSON.stringify(ord.id) + ')');
  if (JSON.stringify([].concat(ord.shared_with || [])) !== '["P001"]') out.push('an order is not shared with exactly the seller: ' + JSON.stringify(ord.shared_with));
  if (ord.price !== '15.30') out.push('an order\'s price is not its products\' sum (15.30): ' + JSON.stringify(ord.price));
  if (ord.notes !== 'Boxing gloves [x:I063]') out.push('an order does not keep its picks in its notes: ' + JSON.stringify(ord.notes));
  if (O.orderSay_(O.orderPounds_('')) !== 'order-price-unset') out.push('an empty price is not said as its words (order-price-unset): ' + O.orderSay_(O.orderPounds_('')));
  /* NO CARD CARRIES AN ORDERING TAG (owner, 26 Dec: a product is put into the order task as a paper is) */
  { let acts = []; try { acts = JSON.parse(sch).actions.value; } catch (e) { out.push('schema.json actions do not parse'); }
    const tag = acts.filter(t => /^(order|print|buy)$/.test(t.word) || /^order/.test(t.draw || '') || t.when === 'orderable_');
    if (tag.length) out.push('a card carries an ordering tag (schema.json actions): ' + tag.map(t => t.word).join(', ')); }
  if (/function orderPad_\(|'task-order'/.test(ln + read('js/shell.js'))) out.push('the Order tag\'s code is back (orderPad_ or task-order)');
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
  return out;
}
module.exports = {
  fail: 'the shop leaks an order, brings avatars back, says £0 for no price',
  pass: 'orders private to buyer and seller; no avatars; "Price to be set"',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'an order shared with everyone', p: 'public' }, { what: 'an avatar row back', p: 'avatar' }, { what: 'an empty price said as £0', p: 'zero' }, { what: 'a product markable', p: 'mark' }, { what: 'an order not on its task', p: 'noid' }, { what: 'an order without its price', p: 'noprice' }, { what: 'an order without its picks', p: 'nonotes' }, { what: 'an Order tag on a card', p: 'tag' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('shop: ' + x)); console.log('shop: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => { if (!faults(R, b.p).length) { console.error('shop: plant not caught: ' + b.what); process.exitCode = 1; } });
  process.exit(f.length ? 1 : process.exitCode || 0); }
