/* @family. — tools/checks/door-cards.js A CARD THE READER SENDS AGAIN IS ONE THE DOOR TAKES (29 Dec: every papers run, the pack holding
   P-1MA1-1906-1F, P-1MA1-2211-3H and P-AQA-7408-2011-3BD was refused whole, because a marks fix or a retirement sent a held card again
   whose paper was a hand-made one, RS…, and backend/library-machine.gs libMachineRowOk_ takes a card only on a P-/W- paper). The reader's
   doorCard is the door's own paper rule, and both places that send a held card again ask it first; planted. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const PLANTS = ['fix', 'gone', 'rule', 'all'];
function faults(plant) {
  const out = []; let src = R('tools/gen/paper-pdfs.js');
  const door = R('backend/library-machine.gs');
  if (plant === 'fix') src = src.replace('if (fixed.has(id) && c && doorCard(c)) r.card =', 'if (fixed.has(id) && c) r.card =');
  if (plant === 'gone') src = src.replace('retire.filter(id => machineCard.get(id) && doorCard(machineCard.get(id)))', 'retire.filter(id => machineCard.get(id))');
  if (plant === 'all') src = src.replace('if (c && c.kind !== \'document\' && c.paper_id != null && !doorCard(c)) { off.push(w.id); made_rows.splice(i, 1); }', '');
  if (plant === 'rule') src = src.replace("const doorCard = c => /^[PW]-/.test(String(c.paper_id || ''));", "const doorCard = c => !!c.paper_id;");
  const m = /const doorCard = (c => [^;]+);/.exec(src);
  if (!m) return ['the reader has no doorCard: a held card is sent again whatever its paper'];
  const doorCard = eval(m[1]);
  /* (the door's paper rule, as it stands) */
  if (!/!\/\^\[PW\]-\/\.test\(String\(c\[colName_\('paperId'\)\]\)\)/.test(door)) out.push('the door\'s paper rule moved: doorCard must be checked against it again');
  [['P-1MA1-1906-1F', true], ['W-ABC-1', true], ['RS1786302107764-457', false], ['', false]].forEach(([p, ok]) => {
    if (doorCard({ paper_id: p }) !== ok) out.push('doorCard ' + (ok ? 'refuses' : 'takes') + ' a card on paper "' + p + '"'); });
  if (!/if \(fixed\.has\(id\) && c && doorCard\(c\)\) r\.card =/.test(src)) out.push('a marks fix sends a held card again without asking doorCard');
  if (!/retire\.filter\(id => machineCard\.get\(id\) && doorCard\(machineCard\.get\(id\)\)\)/.test(src)) out.push('a retirement sends a held card again without asking doorCard');
  if (!/if \(c && c\.kind !== 'document' && c\.paper_id != null && !doorCard\(c\)\) \{ off\.push\(w\.id\); made_rows\.splice\(i, 1\); \}/.test(src)) out.push('a card made anywhere else (a whole question retired) is sent on a paper the door refuses');
  return out;
}
module.exports = { fail: 'the reader sends again a held card the door refuses, and its whole pack with it', pass: 'every held card sent again is on a paper the door takes',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: p + ' taken out', p })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('door-cards: ' + x)); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  console.log('door-cards: ' + (f.length ? 'FAIL ' + f.join('; ') : module.exports.pass)); process.exit(f.length ? 1 : 0); }
