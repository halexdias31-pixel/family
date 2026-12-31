#!/usr/bin/env node
/* @family. — tools/number-units-records.js NUMBER WORDS AND UNIT SIZES FOR THE ONE MARKER, FROM ONE CITED SOURCE (owner, 31 Dec: "twelve"
   scores for 12, "3500 cm" for 35 m; never a hand-typed table). Reads Unicode CLDR (cldr-json): each marked language's spell-out rules
   (RBNF %spellout-cardinal*, %spellout-numbering) and the units supplement (convertUnits, unitPrefixes) with English short unit names, and
   writes data/number-units.json:
   - words: per language, each word a spell-out rule writes as its whole literal for a number (twelve 12, vinte 20, cento 100), `scale` the words
     a rule multiplies ("<< hundred", "<< mil", milhão/milhões), `join` the words a rule puts between parts (e, y, and), `point` and `minus`;
   - units: each unit symbol (CLDR English short: cm, km, kg, min) -> [its base unit, its size in that base];
   - unitNames: each unit's name written out (CLDR English and British long: metres, kilometre) -> its symbol.
   Each source with its address, sha256 and date. Run by hand: node tools/number-units-records.js. Never online in CI.
   Read by tools/cards-gen.js into SHARED_SETTINGS (numberWords, unitSizes); js/mark-levels.js markSaidAs_. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), BASE = 'https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/';
/* the languages the marker reads: English and the site's reading languages (settings.json readingLanguages), by their CLDR code */
const LANGS = () => ['en'].concat(Object.keys(require('./lib/lang-engine.js').langs()).map(c => c.split('-')[0]));
const sources = {};
const get = (key, rel) => { const url = BASE + rel, b = execFileSync('curl', ['-sSfL', url], { maxBuffer: Infinity });
  sources[key] = { url, licence: 'Unicode License v3 (Unicode CLDR)', sha256: crypto.createHash('sha256').update(b).digest('hex'), fetched: new Date().toISOString().slice(0, 10) }; return b.toString('utf8'); };
function words(lang) {
  const T = get('rbnf-' + lang, 'cldr-rbnf/rbnf/' + lang + '-SpelloutRules.txt'), out = { n: {}, scale: {}, join: [], point: '', minus: '' };
  let on = false;
  /* A JOINING RULESET (English %%and: "' and =%spellout-cardinal-verbose="): its words between parts are joins, never numbers (British "one hundred and five") */
  let joinSet = false;
  T.split('\n').forEach(l => { const h = /^(%+)([\w-]+):\s*$/.exec(l.trim()); if (h) { joinSet = h[1] === '%%' && !/ordinal|year|-o$/.test(h[2]) && !/^spellout/.test(h[2]); on = /^spellout-(cardinal|numbering)(-[a-z]+)*$/.test(h[2]) && !/year|ordinal/.test(h[2]) || /^spellout-cardinal-.*-with-e$/.test(h[2]); return; }
    if (joinSet) { const j = /^\s*\d+:\s*'?\s*(\p{L}+)\s*=%/u.exec(l); if (j && !out.join.includes(j[1])) out.join.push(j[1]); return; }
    if (!on) return; const m = /^\s*(-x|x\.x|\d+):\s*(.*);\s*$/.exec(l.replace(/\u00ad/g, '')); if (!m) return; const r = m[2].replace(/^<%[\w-]+</, '<<');
    if (m[1] === '-x') { const w = /^([^\s<>=\[]+)/.exec(r); if (w && !out.minus) out.minus = w[1]; return; }
    if (m[1] === 'x.x') { const w = /<<\s+([^\s<>=\[]+)\s+>>/.exec(r); if (w && !out.point) out.point = w[1]; return; }
    const v = +m[1], radix = Math.pow(10, Math.floor(Math.log10(v || 1))); if (/^=/.test(r)) return;   /* (<< is the number over the rule's power of ten) */
    /* a word the rule multiplies: "<< hundred", "<< $(cardinal,one{milhão}other{milhões})$" */
    const sc = /^<<\s*(.*?)(?:\[|$)/.exec(r); if (sc) { const s = sc[1].trim(), P = /\$\(cardinal,([^)]*)\)\$/.exec(s);
      (P ? [...P[1].matchAll(/\{([^}]*)\}/g)].map(x => x[1]) : [s]).filter(w => /^\p{L}+$/u.test(w)).forEach(w => { out.scale[w] = radix; }); }
    else { const w = /^([\p{L}]+)(?:\s+(\p{L}+))?/u.exec(r);   /* "un millón": one, then the word it multiplies */
      if (w && w[2] && out.n[w[1]] === 1 && v === radix) out.scale[w[2]] = v; else if (w && !(w[1] in out.n)) out.n[w[1]] = v; }
    /* the words between parts: "[ e >>]", "[->>]", "cento e >>" */
    [...r.matchAll(/\s(\p{L}+)\s+>/gu)].forEach(j => { if (!out.join.includes(j[1])) out.join.push(j[1]); }); });
  Object.keys(out.scale).forEach(w => { if (w in out.n && out.n[w] === out.scale[w]) delete out.n[w]; });
  out.join.sort(); return out;
}
function units() {
  const U = JSON.parse(get('units', 'cldr-core/supplemental/units.json')).supplemental, E = JSON.parse(get('units-en', 'cldr-units-full/main/en/units.json')).main.en.units, EN = [E.short, E.narrow];   /* English short names (cm, kg, min), then narrow ones where short says none (s, h) */
  const P = {}; Object.entries(U.unitPrefixes).forEach(([p, x]) => { if (x._power10 != null) P[p] = Math.pow(10, +x._power10); });
  /* a factor as CLDR writes it: products and quotients of numbers and its named constants (ft_to_m) */
  const K = U.unitConstants || {}, val = t => (t in K ? num(K[t]._value || K[t]) : +t);
  const num = f => String(f).replace(/\s+/g, '').split('*').reduce((a, t) => { const d = t.split('/'); return a * d.slice(1).reduce((x, y) => x / val(y), val(d[0])); }, 1);
  const one = id => { if (U.convertUnits[id]) return [U.convertUnits[id]._baseUnit, num(U.convertUnits[id]._factor || 1)];
    const p = Object.keys(P).sort((a, b) => b.length - a.length).find(x => id.startsWith(x) && U.convertUnits[id.slice(x.length)]);
    return p ? [U.convertUnits[id.slice(p.length)]._baseUnit, P[p] * num(U.convertUnits[id.slice(p.length)]._factor || 1)] : null; };
  /* a compound (kilowatt-hour, mile-per-hour): its parts' sizes multiplied, or divided after -per- */
  const prod = id => { const t = id.split('-'); let at = 0; const r = ['', 1];
    while (at < t.length) { let j = t.length; for (; j > at; j--) { const s = one(t.slice(at, j).join('-')); if (s) { r[0] += (r[0] ? '-' : '') + s[0]; r[1] *= s[1]; break; } } if (j === at) return null; at = j; } return r; };
  const size = id => { const [a, b] = id.split('-per-'), A = prod(a), B = b ? prod(b) : ['', 1]; return A && B ? [A[0] + (b ? '-per-' + B[0] : ''), A[1] / B[1]] : null; };
  /* the kinds of amount a school answer writes (a temperature's scales do not share a zero, so it is never converted) */
  const KINDS = ['length', 'mass', 'volume', 'duration', 'energy', 'power', 'pressure', 'frequency', 'speed', 'area'], out = {}, cs = {};
  EN.forEach((E, pass) => { const taken = new Set(Object.values(out).map(String)); Object.keys(E).filter(k => KINDS.includes(k.split('-')[0]) && E[k]['unitPattern-count-other']).forEach(k => { const id = k.split('-').slice(1).join('-'), s = size(id);
    const raw = String(E[k]['unitPattern-count-other']).replace('{0}', '').trim(), sym = raw.toLowerCase();
    /* typed in any case: where two symbols differ only by case (mL, ML), the lower-case prefix's (SI: m is milli, M mega) */
    if (!s || !isFinite(s[1]) || !/^[a-z]+(?:\/[a-z]+)?$/.test(sym) || (sym in out && !(/^[A-Z]/.test(cs[sym]) && /^[a-z]/.test(raw)))) return; out[sym] = [s[0], s[1]]; cs[sym] = raw; cs[sym + '\u0001'] = k; }); });
  /* each unit's names in full (English and British: metre, metres, meter) -> its symbol, for a unit written out */
  const GB = JSON.parse(get('units-en-GB', 'cldr-units-full/main/en-GB/units.json')).main['en-GB'].units, names = {};
  [E.long, GB.long].forEach(L => Object.keys(L).forEach(k => { const sym = Object.keys(out).find(x => cs[x + '\u0001'] === k); if (!sym) return;
    ['unitPattern-count-one', 'unitPattern-count-other'].forEach(c => { const n = String(L[k][c] || '').replace('{0}', '').trim().toLowerCase(); if (/^\p{L}+$/u.test(n) && !(n in out) && !(n in names)) names[n] = sym; }); }));
  return { sizes: Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]])), names: Object.fromEntries(Object.keys(names).sort().map(k => [k, names[k]])) };
}
if (require.main === module) {
  const W = {}; LANGS().forEach(l => { W[l] = words(l); });
  const out = { about: 'NUMBER WORDS AND UNIT SIZES FOR THE ONE MARKER (tools/number-units-records.js), read from Unicode CLDR, never typed.', words: W, ...(u => ({ units: u.sizes, unitNames: u.names }))(units()), sources };
  fs.writeFileSync(path.join(ROOT, 'data/number-units.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('number-units-records: ' + Object.keys(W).map(l => l + ' ' + Object.keys(W[l].n).length + ' words').join(', ') + '; ' + Object.keys(out.units).length + ' units');
}
module.exports = { words, units };
