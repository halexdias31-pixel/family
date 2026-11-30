/* @family. — tools/lib/css-src.js THE STYLESHEET IS SEVERAL FILES (owner, 30 Nov: no hotspot files): css/NNN-<area>.css, found by the glob, joined
   in their numbers' order (the cascade's order; steps of 10, so a new area slots between without renaming). style.css is built from them
   (tools/bundle.js, git-ignored) for ?dev and <noscript>; every tool reads the text here, never style.css by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
/* cssFiles(): each piece, found by the glob; none found is a throw. */
function cssFiles(root) {
  const dir = path.join(root || ROOT, 'css');
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.css')).sort() : [];
  if (!names.length) throw new Error('tools/lib/css-src.js: no css/*.css');
  return names.map(f => 'css/' + f);
}
/* cssSrc(): the one stylesheet's text. Joined with nothing between: each piece ends in a newline, so the text is the old file's. */
function cssSrc(root) { return cssFiles(root).map(f => fs.readFileSync(path.join(root || ROOT, f), 'utf8')).join(''); }
module.exports = { cssFiles, cssSrc };
