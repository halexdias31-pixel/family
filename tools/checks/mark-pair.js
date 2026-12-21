/* @family. — tools/checks/mark-pair.js A MARK AND ITS "OF N" NEVER APART (owner, 21 Dec: on 1(ai) "0" beside the words box, "of 1" on the
   next row): every card's mark tags (shell.js doneTags_, the one place a card draws them) sit in one pair (view.js pill `pair`), and the pair
   never wraps inside (css .pair: inline-flex, nowrap, flex none), so the two always share a row and a place. Run: doneTags_ on a sample of
   scores keeps both tags inside one pair.
   Planted: the tags drawn loose; the pair allowed to wrap. because: site.form */
'use strict';
function run(read, tracked, b) { const plant = b && b.p;
  const out = []; let sh = read('js/shell.js'), css = ['css/020-base.css'].map(read).join('\n');
  if (plant === 'loose') sh = sh.replace("return c.of ? pill_('pair', { join: '', html:", "return c.of ? pill_('body', { join: '', html:");
  if (plant === 'wrap') css = css.replace('.pair { display: inline-flex; flex-wrap: nowrap;', '.pair { display: inline-flex; flex-wrap: wrap;');
  const rule = (/\.pair\s*\{([^}]*)\}/.exec(css) || [])[1] || '';
  if (!/inline-flex/.test(rule) || !/flex-wrap:\s*nowrap/.test(rule) || !/flex:\s*none/.test(rule)) out.push('css .pair may wrap or shrink (needs inline-flex, flex-wrap: nowrap, flex: none)');
  const fn = (/^const doneTags_ = .*$/m.exec(sh) || [''])[0]; if (!fn) return out.concat(['doneTags_ not found']);
  const pill_ = (k, o) => k === 'pair' ? '<span class="pair">' + [].concat(o.html).join('') + '</span>' : k === 'said' ? '<span class="pill">' + o.text + '</span>' : '<div>' + [].concat(o.html || o.text).join('') + '</div>';
  [{ got: '0', of: 'of 1' }, { got: '', of: 'of 4', none: true }, { got: '3', of: 'of 3' }].forEach(c => {
    const h = new Function('pill_', 'cardScore_', fn + '\nreturn doneTags_;')(pill_, () => c)({});
    if (!/^<span class="pair">(<span class="pill">[^<]*<\/span>){2}<\/span>$/.test(h)) out.push('the mark "' + (c.got || '0') + '" and "' + c.of + '" are not one pair: ' + h); });
  return out;
}
module.exports = { run, fail: 'a mark and its "of N" can land apart', pass: 'every mark and its "of N" are one pair that never wraps', breaks: [{ what: 'the mark tags drawn loose', p: 'loose' }, { what: 'the pair allowed to wrap', p: 'wrap' }] };
