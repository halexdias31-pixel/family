#!/usr/bin/env node
/* @step — a generator's numbers from the real papers (owner, 30 Nov): each quantity slot's range read from the board questions of its topics -> data/settings/qgen-ranges.json, laid over qgen.json */
/* @family. — tools/qgen-ranges.js A GENERATOR'S NUMBERS FROM THE REAL PAPERS (owner, 30 Nov: "generator ranges stay the templates' own picks.
   Derive them"). For each maths template, the topics it teaches (the curriculum tree's `templates`, data/settings/curriculum/<country>/maths.json)
   and the board questions tagged with those topics (data/questions.json `dfe`, words in data-private/questions.json). A slot that is a
   quantity in the template's words — "radius {r} cm", "{a}°" — is read in those questions in the same context (the same word before it
   and the same unit after it; units are the government documents' own, qgen-derived.json); with at least MIN such values, the slot's range is the papers' own: their least to their greatest
   (whole numbers only; a slot whose values are not whole keeps its range). The spec states no ranges for these topics, so the papers are the
   source. Out: data/settings/qgen-ranges.json {template: {var: [lo, hi], from: n}}; tools/lib/qgen.js lays it over the template's own.
   A template whose `where` the new range cannot meet keeps its own range (said in the file). because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data/settings/qgen-ranges.json');
const MIN = 5;
const S = v => (v == null ? '' : String(v));
const plain = h => S(h).replace(new RegExp(require('./lib/patterns.js').SVG_BLOCK.source, 'g'), ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&deg;/g, '°').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ');
const esc = s => s.replace(require('./lib/gen.js').RE_SPECIAL, '\\$&');

function run() {
  const priv = path.join(ROOT, 'data-private/questions.json');
  if (!fs.existsSync(priv)) { console.log('qgen-ranges: no data-private here; data/settings/qgen-ranges.json left as it is'); return null; }
  const words = JSON.parse(fs.readFileSync(priv, 'utf8'));
  const tree = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/curriculum/uk/maths.json'), 'utf8'));
  const T = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/qgen.json'), 'utf8')).templates;
  /* the topics each template teaches */
  const topics = {};
  Object.entries(tree.templates || {}).forEach(([node, ids]) => ids.forEach(id => { (topics[id] = topics[id] || new Set()).add(node); }));
  /* the board questions' words by topic (papers only: a generated question's numbers are what is being derived) */
  const byNode = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => {
    const m = require('./lib/patterns.js').ROW_ID_JSON.exec(l), d = require('./lib/patterns.js').DFE_JSON.exec(l);
    if (!m || !d || /^Q-GEN-/.test(m[1]) || !require('./lib/patterns.js').KIND_QUESTION_JSON.test(l) || !words[m[1]]) return;
    const t = plain(words[m[1]].html);
    d[1].split(/[\s,]+/).filter(Boolean).forEach(n => { (byNode[n] = byNode[n] || []).push(t); });
  });
  const UNITS = new Set(Object.keys((JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/qgen-derived.json'), 'utf8')).units) || {}).concat(['mm', 'cm', 'km', 'g', 'kg', 'ml', 'l', 'p']));
  const out = {}, kept = {};
  T.forEach(t => {
    const nodes = [...(topics[t.id] || [])]; if (!nodes.length || !t.vars) return;
    const texts = [].concat(...nodes.map(n => byNode[n] || [])); if (!texts.length) return;
    const text = S(t.text);
    Object.keys(t.vars).forEach(v => {
      /* THE SLOT'S CONTEXT in the template: the word before "{v}" and the unit or word after it */
      const m = new RegExp('(\\b[A-Za-z]{3,})?\\s*\\{' + esc(v) + '\\}\\s*([A-Za-z°%²³]+)?').exec(text);
      /* A QUANTITY ONLY: the slot followed by a unit the government's documents name (qgen-derived.json `units`) or a degree sign */
      if (!m || !m[2] || !(m[2] === '°' || UNITS.has(m[2]))) return;
      const re = new RegExp((m[1] ? '\\b' + esc(m[1]) + '\\s+' : '') + '(\\d+(?:\\.\\d+)?)' + (m[2] ? '\\s*' + esc(m[2]) + (/^[A-Za-z]/.test(m[2]) ? '\\b' : '') : ''), 'gi');
      const vals = [];
      texts.forEach(s => { for (const x of s.matchAll(re)) vals.push(+x[1]); });
      if (vals.length < MIN || vals.some(x => !Number.isInteger(x))) return;
      /* THE PAPERS' USUAL RANGE: an angle is under 360°, and a value outside the middle of the rest (beyond 1.5 quartile spans) is another
         quantity met in the same words (a polygon's angle sum), not this one's */
      const v2 = vals.filter(x => m[2] !== '°' || x < 360).sort((a, b) => a - b);
      if (v2.length < MIN) return;
      const q = f => v2[Math.floor(f * (v2.length - 1))], q1 = q(0.25), q3 = q(0.75), span = (q3 - q1) * 1.5;
      const kept2 = v2.filter(x => x >= q1 - span && x <= q3 + span);
      const lo = kept2[0], hi = kept2[kept2.length - 1];
      if (lo === hi) return;
      (out[t.id] = out[t.id] || { from: vals.length, nodes })[v] = [lo, hi].concat(t.vars[v].slice(2));
    });
  });
  /* A RANGE THE TEMPLATE'S OWN CONDITIONS CANNOT MEET keeps the template's: checked by drawing from it */
  const Q = require('./lib/qgen.js');
  Object.keys(out).forEach(id => {
    const t = T.find(x => x.id === id), tried = Object.assign({}, t, { vars: Object.assign({}, t.vars, Object.fromEntries(Object.entries(out[id]).filter(([k]) => t.vars[k]))) });
    let ok = true; try { for (let k = 0; k < 10; k++) Q.generate(tried, k); } catch (e) { ok = false; }
    if (!ok) { kept[id] = 'its conditions cannot be met in the papers\' range'; delete out[id]; }
  });
  const file = { about: 'GENERATED by tools/qgen-ranges.js — never edit by hand. Each template slot\'s range read from the board questions of the topics it teaches (the same word before it or unit after it, at least ' + MIN + ' values, whole numbers); laid over data/settings/qgen.json by tools/lib/qgen.js.', ranges: out, kept };
  fs.writeFileSync(OUT, JSON.stringify(file, null, 1) + '\n');
  console.log('qgen-ranges: ' + Object.keys(out).length + ' template(s) take their numbers from the papers' + (Object.keys(kept).length ? ', ' + Object.keys(kept).length + ' keep their own (conditions not met)' : ''));
  Object.entries(out).slice(0, 12).forEach(([id, r]) => console.log('  ' + id + ': ' + Object.entries(r).filter(([k]) => !/^(from|nodes)$/.test(k)).map(([k, v]) => k + ' ' + v[0] + '–' + v[1]).join(', ') + ' (from ' + r.from + ' values)'));
  return file;
}
if (require.main === module) run();
module.exports = { run };
module.exports.io = { reads: ['data/settings/qgen.json', 'data/settings/curriculum/uk/maths.json', 'data/questions.json#papers', 'data-private/questions.json#papers'], writes: ['data/settings/qgen-ranges.json'] };
