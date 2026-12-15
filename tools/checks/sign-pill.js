/* @family. — tools/checks/sign-pill.js THE ONE PILL ON THE SIGN-IN CARD (owner, 10 Dec: its "handle PIN" box and Submit were thin small ovals):
   a card's answer box and its action buttons take the one pill rule (css/020-base.css), never a size, padding or font of their own. Planted:
   the old small rule put back. because: site.form */
'use strict';
const OLD = '.card .ans-box, .card [data-toggles] > button { min-height: 0; padding: 0 var(--space); font-size: var(--fs-small); }\n';
/* THE BOX IS THE ONE PILL, RUN (15 Dec): on the guest's page, the sign-in card's box (signCard_, [data-sign]) is drawn as pill_('box') draws
   one: the same element and classes. Planted: a box of its own. */
const PAGE_PLANTS = ['', 'own'];
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const js = plant === 'own' ? (t => t.replace("pill_('answer', { html: pill_('line', { html: pill_('box', {", "pill_('answer', { html: pill_('line', { html: '<input class=\"sign-box\" data-sign=\"1\">' + ({")) : undefined;
  const pg = await SB.open({ as: 'none', at: '#', js, now: SB.NOW, ready: () => typeof signCard_ === 'function' && typeof pill_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { try { const el = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
      const look = e => (e ? e.tagName + '.' + [...e.classList].sort().join('.') : null), c = signCard_({});
      return { sign: look(el(typeof c === 'string' ? c : [].concat(c.html || []).join('')).querySelector('[data-sign]')), pill: look(el(pill_('box', { data: { k: 'x' } })).firstElementChild) };
    } catch (e) { return { error: e.message }; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(q => ({ plant: q })))[Math.max(0, PAGE_PLANTS.indexOf(plant || ''))];
function faults(read, plant) {
  const css = ['css/020-base.css', 'css/030-card.css'].map(f => read(f)).join('\n') + (plant === 1 ? OLD : '');
  const out = [];
  css.replace(require('../lib/gen.js').COMMENT_RE, '').replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => {
    if (/\.ans-box|\[data-toggles\]\s*>\s*button|data-sign/.test(sel) && /(^|;)\s*(min-height|padding|font-size|line-height|border(-width)?)\s*:/.test(body)) out.push('the sign-in card\'s controls are styled apart from the one pill: ' + sel.trim());
    return m; });
  { const g = got(plant === 'own' ? 'own' : ''); if (!g || g.error) out.push('the page did not open or signCard_ threw: ' + ((g && g.error) || ''));
    else if (!g.sign || g.sign !== g.pill) out.push('js/sign.js draws its box without the one pill_ (its box ' + g.sign + ', the pill ' + g.pill + ')'); }
  return out;
}
module.exports = { fail: 'the sign-in card has pills of its own', pass: 'the sign-in card\'s box is the one pill (Enter sends it)',
  run: (read, tr, p) => faults(read, p && p.p), breaks: [{ what: 'the small card rule put back', p: 1 }, { what: 'a sign-in box of its own', p: 'own' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
