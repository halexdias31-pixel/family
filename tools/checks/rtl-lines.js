/* @family. — tools/checks/rtl-lines.js EACH PARAGRAPH IN ITS OWN SCRIPT'S DIRECTION (Read walk, 30 Dec: the Quran's Arabic sat left to right, each
   verse's number on the wrong side). Read from css/*.css: a words tag's paragraphs take their direction from their own first letter (unicode-bidi:
   plaintext) and start on that side (text-align: start), and no rule sets a fixed direction or side on them after. Planted: the property taken
   out; a later rule setting them to the left. because: word:shows */
'use strict';
function faults(read, plant) {
  let css = ['css/010-tokens.css', 'css/020-base.css', 'css/030-card.css'].map(f => read(f)).join('\n');
  if (plant === 'out') css = css.replace(/(\.words > \*, [^{]*\{[^}]*?)unicode-bidi: plaintext;\s*/, '$1');
  if (plant === 'left') css += '\n.words > p { text-align: left; }';
  const rules = css.replace(require('../lib/gen.js').COMMENT_RE, '').split('}').map(b => b.split('{')).filter(x => x.length === 2).map(([sel, b]) => ({ s: sel.trim(), b })), out = []; /* as tools/checks/tag-tops.js reads them */
  const own = rules.findIndex(r => r.s.split(',').map(x => x.trim()).includes('.words > *') && /unicode-bidi:\s*plaintext/.test(r.b) && /text-align:\s*start/.test(r.b));
  if (own === -1) out.push('a words tag\'s paragraphs do not take their direction from their own first letter (unicode-bidi: plaintext; text-align: start)');
  rules.forEach((r, i) => { if (i > own && /\.words\b/.test(r.s) && /(?:^|;)\s*(?:direction|text-align:\s*(?:left|right)|unicode-bidi:\s*(?!plaintext))/.test(r.b)) out.push('"' + r.s + '" fixes a direction or side on a words tag\'s paragraphs'); });
  return out;
}
module.exports = { fail: 'a right-to-left script is laid out left to right', pass: 'a words tag\'s paragraphs run in their own script\'s direction',
  run: (read, t, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the property taken out', p: 'out' }, { what: 'a later rule setting them to the left', p: 'left' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const o = faults(read); o.forEach(x => console.error('rtl-lines: ' + x)); const miss = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  console.log('rtl-lines: ' + (o.length || miss.length ? 'FAIL' : 'ok') + (miss.length ? ' (not caught: ' + miss.join(', ') + ')' : '')); process.exit(o.length || miss.length ? 1 : 0); }
