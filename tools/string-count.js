#!/usr/bin/env node
/* @step fast — words typed into the front end (owner, 2 Dec: everything is made from the facts): counts the English strings left in js/{store,sign,shell,access,view,core,core-price}.js and index.html; a ratchet, so the count can only fall */
/* @family. — tools/string-count.js THE WORDS NOT YET MADE FROM THE FACTS. A string is a quoted literal (or a template's text, or index.html's
   text between tags) holding a word of two or more letters next to another word, or one capitalised word: a sentence someone typed rather
   than a name taken from its source (the facts' own words, data names, proper names). Comments are skipped. MAX is the count on main; the
   build fails above it, and a PR that lowers the count lowers MAX in the same change. because: should.auto */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = ['store', 'sign', 'shell', 'access', 'view', 'core', 'core-price'].map(f => 'js/' + f + '.js').concat('index.html');
const MAX = 1;
const TEXT = s => s.replace(/<[^<>]*>/g, ' ').replace(/^[^<>]*>/, ' ').replace(/<[^<>]*$/, ' ').replace(/\s+/g, ' ').trim();
const CODE = t => /^https?:|^\.?[\w.-]*\.(css|js|json)$|[=\[\]#{}]|^[A-Z]{2,}([-:][A-Z]{2,})*$|^[a-z]{2}-[A-Z]{2}$|^[\w-]+\/[\w./-]*$|^[\w.-]+,[\w.=,-]+$|^[a-z-]+(, [a-z-]+)+$|^[\w-]+=[\w.-]+(,[\w-]+=[\w.-]+)*$/.test(t);
const WORDY = s => { const t = TEXT(s), tagged = t !== s.trim(); return !!t && !CODE(t) && /[A-Za-z]{2,}/.test(t)
  && (tagged || /[A-Za-z]{2,}[ ,.!?:;'’—–]+[A-Za-z]/.test(t) || /^[A-Z][a-z]+[.!?…]*$/.test(t)); };
const generated = src => src.replace(/\.key === '\w+'/g, '').replace(/\/\* SHARED:BEGIN[\s\S]*?SHARED:END \*\//g, '').replace(/^const [A-Z_]+ = [\[{].{2000,}$/gm, '');
function jsStrings(src) {
  const out = []; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) { if (src[j] === '\\') { if (src[j + 1] === 'u') { s += ' '; j += 6; continue; } s += src[j + 1]; j += 2; continue; }
        if (c === '`' && src[j] === '$' && src[j + 1] === '{') { out.push(s); s = ''; let depth = 1; j += 2; while (j < n && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; } continue; }
        if (c !== '`' && src[j] === '\n') break; s += src[j++]; }
      out.push(s); i = j + 1; continue;
    }
    i++;
  }
  return out;
}
const htmlStrings = src => (src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '').match(/>[^<]+</g) || []).map(t => t.slice(1, -1).trim())
  .concat((src.match(/\b(?:title|aria-label|placeholder|alt|content)="[^"]*"/g) || []).map(a => a.replace(/^[^"]*"|"$/g, '')))
  .concat(...(src.match(/<script>[\s\S]*?<\/script>/g) || []).map(t => jsStrings(t.slice(8, -9))));
function count() {
  const by = {};
  FILES.forEach(f => { const p = path.join(ROOT, f); if (!fs.existsSync(p)) return; const src = generated(fs.readFileSync(p, 'utf8'));
    by[f] = (f.endsWith('.html') ? htmlStrings(src) : jsStrings(src)).map(s => s.trim()).filter(WORDY).map(TEXT); });
  return by;
}
module.exports = { count, MAX, run: async () => main() };
module.exports.io = { reads: FILES, writes: [] };
function main() {
  const by = count(), total = Object.values(by).reduce((a, l) => a + l.length, 0);
  console.log('string-count: ' + total + ' (max ' + MAX + ') ' + Object.keys(by).map(f => path.basename(f) + ' ' + by[f].length).join(', '));
  if (process.argv.includes('--list')) Object.keys(by).forEach(f => by[f].forEach(s => console.log(f + ': ' + s.slice(0, 100))));
  if (total > MAX) throw new Error('string-count: ' + total + ' English strings, more than ' + MAX + ': make them from their source (tools/string-count.js --list)');
}
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exit(1); } }
