/* @family. — tools/checks/one-home.js ONE HOME PER RULE (owner, 3 Dec): a function whose body is in both js/ and backend/ fails; the rule
   lives once in js/shared*.js, which backend/files.json takes. Build-written SHARED:BEGIN…END copies are not counted. Run in-process by
   tools/check.js, which first plants a copy in each side and fails unless caught. because: should.once (each rule is said in one place) */
'use strict';
/* EACH NAMED FUNCTION'S BODY, comments and spaces gone; short bodies (under 80 characters) are too small to call a rule. */
function bodies(src) {
  src = src.replace(/\/\* SHARED:BEGIN[\s\S]*?SHARED:END \*\//g, '');
  const out = [], re = /function\s+([\w$]+)\s*\([^)]*\)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    let d = 0, i = re.lastIndex - 1;
    for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) break; }
    const body = src.slice(re.lastIndex, i).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/\s+/g, '');
    if (body.length >= 80) out.push({ name: m[1], body });
  }
  return out;
}
const PLANT = 'function planted_(a){ const x = a.map(v => v * 2).filter(Boolean); return x.length ? x.reduce((s, v) => s + v, 0) : null; }';
module.exports = {
  run: (text, tracked, plant) => {
    const js = tracked.filter(f => /^js\/(?!shared)[^/]+\.js$/.test(f)).map(f => ({ file: f, src: text(f) }));
    const gs = tracked.filter(f => /^backend\/[^/]+\.gs$/.test(f)).map(f => ({ file: f, src: text(f) }));
    if (plant) { js.push({ file: 'js/planted.js', src: plant.src }); gs.push({ file: 'backend/planted.gs', src: plant.src }); }
    const seen = new Map(), out = [];
    js.forEach(f => bodies(f.src).forEach(b => seen.set(b.body, f.file + ' ' + b.name)));
    gs.forEach(f => bodies(f.src).forEach(b => { if (seen.has(b.body)) out.push(f.file + ' ' + b.name + ' = ' + seen.get(b.body)); }));
    return out;
  },
  breaks: [{ what: 'a function copied into js/ and backend/', src: PLANT }],
  fail: 'a rule in both js/ and backend/ (move it to js/shared*.js)',
  pass: 'no rule in both js/ and backend/'
};
