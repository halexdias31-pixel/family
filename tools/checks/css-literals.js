/* @family. — tools/checks/css-literals.js RAW VALUES ONLY ON :root (owner, 9 Dec: tokens on :root the one source; buttons and tags look and work
   the same everywhere): counts the raw numbers a rule of css/*.css writes outside :root — a weight, a line height, a scale, a size in any
   unit, a percentage — where var(), calc() of tokens, env(), 0 and 100% are not counted, nor a `content` string, a font list, a stacking
   order (z-index), a flex shorthand or an aspect ratio. (tools/checks/derived.js already forbids a literal length or colour; this counts the
   rest.) A ratchet: the count may not rise above tools/css-literals.json `max`; lower it when it falls. because: owner */
'use strict';
const ROOT_RE = /:root\s*\{[^}]*\}/g; /* the :root block, where raw values belong */
const SKIP = /^(content|font-family|z-index|flex|aspect-ratio|grid-area|grid-template-columns)$/;
function literals(src) {
  const t = src.replace(require('../lib/gen.js').COMMENT_RE, m => m.replace(/[^\n]/g, ' ')).replace(ROOT_RE, m => m.replace(/[^\n]/g, ' '));
  const out = [];
  t.split('\n').forEach((l, i) => l.replace(/^[^{]*\{/, '').split(';').forEach(d => {
    const m = /^\s*([\w-]+)\s*:\s*(.+)$/.exec(d); if (!m || /^--/.test(m[1]) || SKIP.test(m[1])) return;
    const v = m[2].replace(/\}\s*$/, '').replace(/(?:var|env)\([^)]*\)/g, '').replace(/calc\((?:[^()]|\([^()]*\))*\)/g, '');
    (v.match(/(?<![\w#.-])-?\d*\.?\d+(?:%|[a-z]+)?/g) || []).filter(x => !/^-?0(?:%|[a-z]+)?$/.test(x) && x !== '100%')
      .forEach(x => out.push({ line: i + 1, prop: m[1], value: x }));
  }));
  return out;
}
function count(read, files) { return files.filter(f => /^css\/[^/]+\.css$/.test(f)).reduce((n, f) => { let s = ''; try { s = read(f); } catch (e) { return n; } return n + literals(s).length; }, 0); }
module.exports = { ROOT_RE, literals, fail: 'a raw value written in a css rule: make it a token on :root (css/010-tokens.css) and use var()',
  pass: 'no more raw css values outside :root than the ratchet',
  run: (read, tracked, plant) => { const files = (tracked || []).concat(plant ? Object.keys(plant.files) : []), r = plant ? f => (plant.files[f] != null ? plant.files[f] : read(f)) : read;
    const n = count(r, [...new Set(files)]), max = JSON.parse(read('tools/css-literals.json')).max;
    return n > max ? ['css: ' + n + ' raw values outside :root, more than the ratchet ' + max + ' (node tools/checks/css-literals.js)'] : []; },
  breaks: [{ what: 'a raw weight in a rule', files: { 'css/zz-plant.css': '.x { font-weight: 700; }' } }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
  let n = 0; fs.readdirSync(path.join(R, 'css')).filter(f => /\.css$/.test(f)).forEach(f => literals(fs.readFileSync(path.join(R, 'css', f), 'utf8')).forEach(x => { n++; console.log('css/' + f + ':' + x.line + ' ' + x.prop + ' ' + x.value); }));
  console.log('css-literals: ' + n); }
