/* @family. — tools/checks/lego-inventories.js EVERY SET HAS ITS CHECKLIST (owner, 21 Dec: the LEGO verifier checks a set's parts against its
   inventory): each set in data/lego-sets.json has data/lego/<set>.json (made by tools/lego-inventories.js from Rebrickable's public downloads),
   its parts each with a part, a name, a colour and a whole count, adding up to within a tenth of the set's own `pieces`. A rule of tools/ci.js.
   Planted: a set with no parts list; a list far short of its pieces. because: word:derive */
'use strict';
function run(text, tracked, plant) {
  const files = plant ? plant.files : {}, read = f => (f in files ? files[f] : text(f)), bad = [];
  let sets = []; try { sets = JSON.parse(read('data/lego-sets.json')); } catch (e) { return ['data/lego-sets.json does not parse']; }
  sets.forEach(s => { const n = String(s.set_number || '').trim(); if (!n) return; let I = null;
    try { I = JSON.parse(read('data/lego/' + n + '.json')); } catch (e) { bad.push('set ' + n + ' has no parts list (data/lego/' + n + '.json): run node tools/lego-inventories.js'); return; }
    const ps = Array.isArray(I && I.parts) ? I.parts : [];
    if (!ps.length || ps.some(p => !p.part || !p.name || !p.colour || !(Number.isInteger(p.qty) && p.qty > 0))) { bad.push('data/lego/' + n + '.json: a part without its part, name, colour or count'); return; }
    const t = ps.reduce((a, p) => a + p.qty, 0), want = Number(s.pieces) || 0;
    if (want && Math.abs(t - want) > want / 10) bad.push('data/lego/' + n + '.json holds ' + t + ' pieces, the set ' + want); });
  return bad;
}
module.exports = { run,
  breaks: [{ what: 'a set with no parts list', files: { 'data/lego-sets.json': '[{"set_number": "1"}]', 'data/lego/1.json': 'missing' } },
    { what: 'a list far short of its pieces', files: { 'data/lego-sets.json': '[{"set_number": "2", "pieces": 100}]', 'data/lego/2.json': '{"parts": [{"part": "3001", "name": "Brick 2 x 4", "colour": "Red", "qty": 4}]}' } }],
  fail: 'a LEGO set has no complete checklist', pass: 'every LEGO set has its parts list, adding up to its pieces' };
