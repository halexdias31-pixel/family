/* @family. — tools/checks/living-people.js NO LANGUAGE QUESTION CARRIES A CLAIM ABOUT A LIVING PERSON (owner, 25 Dec: "Trump is a
   presbyterian." was a capital-letter question; "Lazarus chakwera is the current president." another). Over every generated question's words
   (tools/lib/qgen.js emit): none quotes a sentence of a stored Wikipedia text Wikidata says is about a human, and none holds, in any case, a
   name Wikidata gives a living human (data/living-people.json, made by tools/living-people.js; names kept only as their sha256). Planted: the
   sentence about a president put back into a capital question. because: owner (lawful; no claim about a living person) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
/* WHAT EVERY RUN SHARES, READ ONCE (CI, 28 Dec: the run and each break read every text, generated every question and hashed every word run
   again, 124 s in all): the person texts' sentences, the texts with no verdict, the questions and each one's own verdict. A plant changes only
   its own part (one question's words, or one verdict), which is asked again. */
let BASE_ = null;
function base() {
  if (BASE_) return BASE_;
  const LP = require('../living-people.js'), L = LP.load(); if (!L) return (BASE_ = { missing: true });
  /* the person texts' sentences, lower-cased, as a question would quote them */
  const said = new Set();
  ['data/pdtexts-wiki-en', 'data/pdtexts-wiki-pt'].forEach(d => { const dir = path.join(ROOT, d); if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).filter(f => L.person.has(f.replace(/\.json$/, ''))).forEach(f => { const T = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      [].concat(...(T.cards || []).map(c => [].concat(c))).filter(z => typeof z === 'string' && z.split(' ').length >= 3).forEach(z => said.add(z.toLowerCase())); }); });
  const dirs = ['data/pdtexts-wiki-en', 'data/pdtexts-wiki-pt'].map(d => { const dir = path.join(ROOT, d); return [d, fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')) : null]; });
  const E = require('../lib/qgen.js').emit();
  const qs = E.rows.filter(r => r.kind === 'question').map(r => ({ id: r.row_id, t: String((E.words[r.row_id] || {}).html || '').replace(/<[^>]+>/g, ' ') }));
  const verdict = q => {
    const quoted = [...q.t.matchAll(/“([^”]*)”/g)].map(m => m[1].trim().toLowerCase());
    if (quoted.some(z => said.has(z))) return q.id + ': quotes a sentence about a person — "' + q.t.trim().slice(0, 140) + '"';
    const ws = q.t.replace(/[^\p{L}' -]+/gu, ' ').split(/\s+/).filter(Boolean);
    for (let i = 0; i < ws.length; i++) for (let k = 2; k <= 4 && i + k <= ws.length; k++) if (L.living.has(LP.sha(ws.slice(i, i + k).join(' ')))) return q.id + ': names a living person — "' + q.t.trim().slice(0, 140) + '"';
    return null; };
  return (BASE_ = { L, dirs, qs, verdict, said: qs.map(verdict) });
}
function faults(plant) {
  const B = base(); if (B.missing) return ['data/living-people.json is missing: run node tools/living-people.js'];
  const { L, dirs, qs, verdict } = B, out = [];
  /* EVERY STORED TEXT HAS ITS VERDICT (owner: no manual steps; .github/workflows/subjects.yml reads them again when the texts change) */
  dirs.forEach(([d, ids]) => { if (!ids) return;
    const miss = ids.filter(id => !L.checked.has(id) || plant === 'unread' && id === [...L.checked][0]);
    if (miss.length) out.push(d + ': ' + miss.length + ' text(s) with no living-people verdict (e.g. ' + miss[0] + '): .github/workflows/subjects.yml reads them'); });
  const said = B.said.slice();
  if (plant === 'president') { const i = qs.findIndex(x => /-capital-/.test(x.id)), q = Object.assign({}, qs[i]); q.t = q.t.replace(/“[^”]*”/, '“Lazarus chakwera is the current president.”'); said[i] = verdict(q); }
  said.forEach(v => { if (v) out.push(v); });
  return out;
}
module.exports = { fail: 'a generated question carries a sentence about a living person', pass: 'no generated question quotes a person source or names a living person',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'a sentence naming a living president in a capital question', p: 'president' }, { what: 'a stored text with no verdict', p: 'unread' }] };
if (require.main === module) { const f = faults(process.argv[2] || null); f.slice(0, 30).forEach(x => console.log('  ' + x)); console.log(f.length ? f.length + ' fault(s)' : 'living-people: ok'); process.exit(f.length ? 1 : 0); }
