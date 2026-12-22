/* @family. — tools/checks/built-words.js NO HOLE IN WHAT THE BUILD WROTE (owner, 22 Dec: correctness before scope; found by the whole-site sweep,
   tools/sweep.js: a Science info card said "Reacting masses is undefined times : its definition", a practical said "Measure the undefined.", a
   Maths drawing drew a line to y2="NaN"). Every card the build makes (data/q/**, data/gen/*.json) is read as text, so a blank filled with
   undefined, a NaN or Infinity in a drawing's numbers, an [object Object] or a ⟦…⟧ marker is found at the build, on every record, before a
   browser ever shows it. A fault the area that owns it has not fixed yet is written down in tools/sweep-known.json (class built-words) with
   that area; any other fails. Planted: a card with "the undefined." and one with y2="NaN". because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
/* each hole, said as the JSON text holds it (quotes escaped) */
const HOLES = [
  ['a blank filled with undefined', /(?:\bis|\bthe|\bof|\ba|\bof the|:) undefined\b(?! and\b)|\bundefined (?:times|divided|per|in|g\b|cm|m\b|kg|s\b)/],
  ['NaN, undefined or Infinity in a drawing', /\b(?:x|y|x1|y1|x2|y2|cx|cy|r|width|height|d|points|transform|viewBox)=\\"[^"\\]*(?:NaN|undefined|Infinity)/],
  ['[object Object]', /\[object Object\]/],
  ['a ⟦…⟧ marker', /⟦[^⟧"]{0,40}⟧/]];
const files = dir => { const out = []; const go = d => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
  es.forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) go(f); else if (e.name.endsWith('.json')) out.push(f); }); }; go(dir); return out; };
function run(read, tracked, plant) {
  let known = []; try { known = JSON.parse(read('tools/sweep-known.json')).known.filter(k => k.cls === 'built-words').map(k => new RegExp(k.match)); } catch (e) { known = []; }
  const texts = plant ? plant.files : files(path.join(ROOT, 'data/q')).concat(files(path.join(ROOT, 'data/gen'))).map(f => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]);
  const out = [];
  texts.forEach(([f, t]) => HOLES.forEach(([what, re]) => { const g = new RegExp(re.source, 'g'); let m;
    while ((m = g.exec(t))) { const at = t.slice(Math.max(0, m.index - 120), m.index + 60).replace(/\s+/g, ' ');
      const id = (/.*"(?:row_id|book_id|id)"\s*:\s*"([^"]+)"/.exec(t.slice(Math.max(0, m.index - 4000), m.index)) || /.*"((?:Q|P|WEB)-[^"]+)"\s*:/.exec(t.slice(Math.max(0, m.index - 20000), m.index)) || [])[1] || '?';
      const said = f + ' ' + id + ': ' + what + ': ' + JSON.stringify(at.slice(-140));
      if (!known.some(k => k.test(said))) out.push(said);
      if (out.length > 40) return; } }));
  return out;
}
module.exports = { run, fail: 'a card the build wrote has a hole in it (undefined, NaN, [object Object] or a marker): fix it where it is made, or write it down in tools/sweep-known.json with the area that owns it',
  pass: 'no card the build wrote has undefined, NaN, [object Object] or a marker in it',
  breaks: [{ what: 'a blank filled with undefined', files: [['data/q/x.json', '[{"book_id":"B-1","html":"<li>Measure the undefined.</li>"}]']] },
    { what: 'a NaN in a drawing', files: [['data/gen/x.json', '{"Q-1":{"html":"<svg><line x1=\\"1\\" y2=\\"NaN\\"></line></svg>"}}']] }] };
