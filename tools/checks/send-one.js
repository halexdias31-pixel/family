/* @family. — tools/checks/send-one.js ONE SEND TAG ON EVERY CARD (owner, 26 Dec, data/settings/owner.json decisions: Share, Print and the e-ink
   become one Send; no tag opens more tags). (1) schema.json actions hold exactly one send action, `send`, last, opening nothing (no `draw`,
   no `when`): tapped, js/view.js cardTool_ calls js/learn.js sendTap_ at once. (2) sendTap_ hands the phone's share sheet (navigator.share)
   the card's picture (imageOf_, its prices taken out first: children never see prices) and the link: run, on a made-up card. (3) No other way
   out of a card: no `task-image`, `task-link` or `task-eink` sync on any card, no E-ink tag on others' cards (its setup is the owner's own
   card's, `self`), no action named for printing at home, emailing, sharing as an image or showing on e-ink. Each break is planted and
   must be caught. because: owner+should.once */
'use strict';
const vm = require('vm');
const SENDISH = /^(send|share-image|share-link|eink|eink-show|print|print-own|airprint|email|mail)$/; /* a Print tag too (owner, 26 Dec: a bundle is a shop order task) */;
function faults(read, plant) {
  const out = [];
  let K = require('../lib/kinds-text.js').text(read), L = read('js/learn.js'), V = read('js/view.js'), H = read('js/shell.js');
  if (plant === 'second') K = K.replace('{"word": "send", "tap": "send"}', '{"word": "share-image", "tap": "image"}, {"word": "send", "tap": "send"}');
  if (plant === 'opens') K = K.replace('{"word": "send", "tap": "send"}', '{"word": "send", "tap": "send", "draw": "taskPills_"}');
  if (plant === 'eink') K = K.replace('{"word": "eink", "tap": "eink", "self": true,', '{"word": "eink", "tap": "eink",');
  if (plant === 'notnow') V = V.replace("if (t === 'send') { sendTap_(el); return; }", '');
  if (plant === 'price') L = L.replace(', [data-f*="price" i], [data-f*="pence" i]', ', [data-f*="pence" i]');
  if (plant === 'nosheet') L = L.replace('return n.share({ files: [f], title: name, url })', 'return null');
  if (plant === 'handler') H = H.replace("'task-eink': el => einkTap_(el),", "'task-eink': el => einkTap_(el), 'task-image': el => sendTap_(el),");
  let A; try { A = (JSON.parse(K).actions || {}).value || []; } catch (e) { return ['schema.json does not parse']; }
  const sends = A.filter(a => !a.self /* one's own card's setup, not a way out of a card */ && (SENDISH.test(String(a.word || '')) || SENDISH.test(String(a.tap || ''))));
  if (sends.length !== 1 || sends[0].tap !== 'send') out.push('not exactly one Send action (schema.json actions): ' + JSON.stringify(sends.map(a => a.word)));
  const last = A[A.length - 1] || {};
  if (last.tap !== 'send') out.push('Send is not the last tag');
  if (last.draw || last.when) out.push('Send opens something or is offered only somewhere (`draw`/`when`): it hands the phone\'s share sheet the card at once, on every card');
  const ek = A.find(a => a.tap === 'eink');
  if (ek && !ek.self) out.push('an E-ink tag on cards other than the owner\'s own: a card reaches the screen by Send > "Send to e-ink"');
  /* RUN: js/view.js cardTool_ tapped on Send calls sendTap_ at once and opens no part (CARD_TOOL_ untouched) */
  { const i = V.indexOf('const cardTool_ = el => {'); let j = V.indexOf('{', i), d = 0; for (; j < V.length; j++) { if (V[j] === '{') d++; else if (V[j] === '}' && !--d) break; }
    const C = { CARD_TOOL_: {}, sent: 0, sendTap_: () => { C.sent++; }, paint: () => {}, window: {} };
    try { vm.runInNewContext(V.slice(i, j + 1) + ';cardTool_({ dataset: { k: "T1", t: "send" }, closest: () => null });', C); } catch (e) { /* a branch past Send reached: counted below */ }
    if (i < 0 || C.sent !== 1 || C.CARD_TOOL_.T1) out.push('js/view.js cardTool_ does not send at once on the Send tag (or opens a part for it)'); }
  if (/'task-(image|link)'\s*:/.test(H) || /do: 'task-(image|link)'/.test(L)) out.push('a second way out of a card (task-image or task-link) is back');
  if (/op: 'sync', k:/.test(L)) out.push('"Show on e-ink" (a text sync from a card) is back; the e-ink gets the card by Send');
  /* (2) RUN: the made-up card, its price taken out, shared with its picture and link */
  const a = L.indexOf('const imageAttr_ = '), b = L.indexOf('\n}\n', L.indexOf('function sendTap_(')) + 3;
  if (a < 0 || b < 3) return out.concat('js/learn.js has no imageOf_ … sendTap_');
  const { JSDOM } = require('jsdom'), W = new JSDOM('<article class="card"><p>Mend the gate</p><span data-f="price">£9</span><button data-do="card-tool">Send</button></article>').window;
  const card = W.document.querySelector('article'), el = W.document.querySelector('button'), shared = []; let svg = '';
  const base = { LEARN_: { shotW: 300, shotH: 200 }, XMLSerializer: W.XMLSerializer, encodeURIComponent, location: { origin: 'https://atfamily.co.uk', pathname: '/' }, pathAddr_: () => '#type=Task',
    document: { styleSheets: [], body: W.document.body, createElement: n => W.document.createElement(n) }, getComputedStyle: () => ({ backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)', fontFamily: 'serif' }),
    Image: function () { Object.defineProperty(this, 'src', { set: v => { svg = decodeURIComponent(v.replace(/^data:image\/svg\+xml;charset=utf-8,/, '')); } }); } };
  const src = L.slice(a, b);
  try { vm.runInNewContext(src + ';imageOf_(card);', Object.assign({}, base, { card })); } catch (e) { return out.concat('imageOf_ throws: ' + e.message); }
  if (!svg || /£9|data-f="price"/.test(svg)) out.push('the card\'s picture keeps its price (children never see prices), or no picture was made');
  /* the tap, its picture stood in for (a thenable that answers at once, so the check stays synchronous) */
  try { vm.runInNewContext(src.replace('const imageOf_ = ', 'let imageOf_ = ') + ';imageOf_ = () => ({ then: ok => ok({ png: 1 }) });sendTap_(el);', Object.assign({}, base, { el, STORE: {}, paint: () => {}, URL: { createObjectURL: () => '' },
    File: function (parts, name, o) { this.name = name; this.type = o.type; },
    navigator: { canShare: () => true, share: o => { shared.push(o); return { catch: () => {} }; } } })); } catch (e) { return out.concat('sendTap_ throws: ' + e.message); }
  if (shared.length !== 1 || !(shared[0].files || []).length || shared[0].files[0].type !== 'image/png' || shared[0].url !== 'https://atfamily.co.uk/#type=Task') out.push('Send does not hand the phone\'s share sheet the card\'s picture and its link: ' + JSON.stringify(shared));
  return out;
}
module.exports = {
  fail: 'a card has more than one way to send, or Send does not hand the phone\'s share sheet the card',
  pass: 'one Send tag, last on every card: the phone\'s share sheet is handed the card\'s picture (no price) and link; the e-ink setup the owner\'s own card\'s',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a second send tag back (Share as image)', p: 'second' }, { what: 'Send opening more tags', p: 'opens' }, { what: 'an E-ink tag on every card', p: 'eink' },
    { what: 'Send not acting at once', p: 'notnow' }, { what: 'the price left in the picture', p: 'price' }, { what: 'the share sheet never handed the card', p: 'nosheet' }, { what: 'a task-image handler back', p: 'handler' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => require('../lib/words-file.js').reader(g => fs.readFileSync(path.join(__dirname, '..', '..', g), 'utf8'))(f);
  const f = faults(R); f.forEach(x => console.error('send-one: ' + x));
  for (const b of module.exports.breaks) if (!faults(R, b.p).length) { console.error('send-one: plant not caught: ' + b.what); process.exitCode = 1; }
  console.log('send-one: ' + (f.length ? 'FAIL' : module.exports.pass)); if (f.length) process.exitCode = 1; }
