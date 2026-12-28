/* @family. — tools/lib/insert-cards.js EVERY BOOKLET THE CHAIN LISTS HAS ITS CARD, NONE TYPED BY HAND (27 Dec: twelve AQA 7677 insert booklets
   had no card in data/inserts.json, so the machine door refused them). A paper the chains (data/settings/curriculum/<country>/chain.json) list
   with a `role: insert` entry, whose document row the site holds (data/questions.json, the minted ones included once tools/machine-cards.js has
   run) and that no card of data/inserts.json names in `for_papers`, gets a card derived from its paper: INS-<board>-<paper id>, its text promised
   (lib_has source_text). The hand cards stay as they are; the derived ones are served apart (tools/split-library.js writes them to
   data/q/insert-cards.json, listed by no screen), read by the reader for the id it sends a booklet under (tools/gen/paper-pdfs.js) and by the door (backend/library-machine.gs).
   tools/checks/insert-cards.js holds it. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const list = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);
function derive(hand, entries, docs) {
  const named = new Set(hand.flatMap(c => list(c.for_papers))), out = [], seen = new Set();
  entries.forEach(e => {
    if (!e || e.role !== 'insert' || named.has(e.paper_id) || seen.has(e.paper_id)) return;
    const d = docs.get(e.paper_id); if (!d) return;
    seen.add(e.paper_id);
    const board = String(d.exam_board || d.company || 'X').split(' ')[0].toUpperCase();
    out.push({ insert_id: 'INS-' + board + '-' + e.paper_id, of: 'source', name: (d.name ? d.name + ' — ' : '') + 'insert', summary: '',
      subject: d.subject || '', level: d.level || '', keystage: d.key_stage || '', board: d.exam_board || d.company || '', tier: d.tier || '',
      for_subjects: '', for_levels: '', for_tiers: '', for_papers: e.paper_id, verified: 'False',
      verified_note: 'Derived from the paper\u2019s chain entry (tools/lib/insert-cards.js); its text read from the board\u2019s booklet into the Ledger.',
      official: e.url ? [{ label: 'Insert booklet', url: e.url }] : [], sections: [], table: '', active: 'True', lib_has: 'source_text', lib_pending: 'True' });
  });
  return out;
}
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (err) { return null; } };
/* the hand cards, then the derived ones, as this tree holds them */
function derived(root) {
  root = root || ROOT;
  const hand = readJson(path.join(root, 'data/inserts.json')) || [];
  const dir = path.join(root, 'data/settings/curriculum'), entries = [];
  (fs.existsSync(dir) ? fs.readdirSync(dir) : []).forEach(c => { const ch = readJson(path.join(dir, c, 'chain.json')); if (ch && Array.isArray(ch.papers)) ch.papers.forEach(p => entries.push(p)); });
  /* (and the minted papers' cards as read from the Ledger, data/machine/cards.json: the papers run reads them so, never data/questions.json's
     built rows; run 52236858121, 28 Dec: four 7677 booklets "with no card", their papers minted and in the Ledger) */
  const rows = (readJson(path.join(root, 'data/questions.json')) || []).concat(readJson(path.join(root, 'data/machine/cards.json')) || []);
  const docs = new Map(rows.filter(r => r && r.kind === 'document' && r.paper_id).map(r => [r.paper_id, r]));
  return derive(hand, entries, docs);
}
const all = root => (readJson(path.join(root || ROOT, 'data/inserts.json')) || []).concat(derived(root));
module.exports = { derive, derived, all };
