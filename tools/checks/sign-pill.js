/* @family. — tools/checks/sign-pill.js THE ONE PILL ON THE SIGN-IN CARD (owner, 10 Dec: its "handle PIN" box and Submit were thin small ovals):
   a card's answer box and its action buttons take the one pill rule (css/020-base.css), never a size, padding or font of their own. Planted:
   the old small rule put back. because: site.form */
'use strict';
const OLD = '.card .ans-box, .card [data-toggles] > button { min-height: 0; padding: 0 var(--space); font-size: var(--fs-small); }\n';
function faults(read, plant) {
  const css = ['css/020-base.css', 'css/030-card.css'].map(f => read(f)).join('\n') + (plant ? OLD : '');
  const out = [];
  css.replace(require('../lib/gen.js').COMMENT_RE, '').replace(/([^{}]+)\{([^}]*)\}/g, (m, sel, body) => {
    if (/\.ans-box|\[data-toggles\]\s*>\s*button|data-sign/.test(sel) && /(^|;)\s*(min-height|padding|font-size|line-height|border(-width)?)\s*:/.test(body)) out.push('the sign-in card\'s controls are styled apart from the one pill: ' + sel.trim());
    return m; });
  if (!/pill_\('box'/.test(read('js/sign.js')) || !/pill_\('choice', \{ do: 'card-tool'/.test(read('js/sign.js'))) out.push('js/sign.js draws its box or Submit without the one pill_');
  return out;
}
module.exports = { fail: 'the sign-in card has pills of its own', pass: 'the sign-in card\'s box and Submit are the one pill',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'the small card rule put back', p: 1 }] };
