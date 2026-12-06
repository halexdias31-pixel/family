/* THE OWNER'S TOOL IDEAS AND ONE-OFFS, 6 DEC (owner-tools-6dec): one migrate_ job on his todo cell alone, backup first. Twenty one-off tasks
   (tool, sync and business ideas; car, money and home jobs) added to his Docket, each only if missing: titles matched on their first line,
   trimmed, case and spaces aside, so a re-run is "nothing to do". Proven on a book() by tools/checks/owner-tools.js. because: keeper */
const OWNER_TOOLS_ADD_ = [
  { title: 'Tool: Calendar view of the Docket' },
  { title: 'Tool: Progress tracker (streaks, scores, history)' },
  { title: 'Tool: Calculator' },
  { title: 'Tool: Chess (with Games)' },
  { title: 'Sync: Google Tasks and Google Keep into the Docket / Info dump' },
  { title: 'Sync: Gmail (useful emails onto the Docket and Info dump)' },
  { title: 'Tool: Music / audio adder (read-alouds, recordings, songs on items)' },
  { title: 'Tool: Reels and social media replacement (one feed)' },
  { title: 'Tool: Media player' },
  { title: 'Tool: Messaging / Discord replacement (fits Clubs and teams)' },
  { title: 'Tool: AI assistant in the site' },
  { title: 'Tool: Google Drive replacement (file storage)' },
  { title: 'Business: Lego trade-in service (with the shop)' },
  { title: 'Car: renew vehicle tax (6 months bought 17 Jul, runs out ~end Dec) at gov.uk/vehicle-tax', date: '2026-12-20' },
  { title: 'Car: Zego: add commuting/business use to the policy (currently personal use only)' },
  { title: 'Car: ask garage about timing belt history, and check engine, gearbox and rust' },
  { title: 'Car: at the Halfords/garage visit also fix the rear oxygen sensor (quoted £266)' },
  { title: 'Car: remove the old Suzuki (VK70HLN) from the Halfords account if it isn\'t mine' },
  { title: 'Money: make a Monzo \'Tax\' pot, 25% of every Young Giants / self-employed payment' },
  { title: 'Home: move the door in the hallway' }
];
/* pure: the cell changed, or null when already so. */
function ownerToolsPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const have = {}; all.forEach(a => { have[H(a.x && a.x.title)] = true; });
  const add = OWNER_TOOLS_ADD_.filter(t => !have[H(t.title)]);
  if (!add.length) return null;
  add.forEach(t => all[0].L.items.push(Object.assign({}, t)));
  return got;
}
const ownerToolsDone_ = got => { const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  return OWNER_TOOLS_ADD_.every(t => all.some(a => H(a.x && a.x.title) === H(t.title))); };
function proofOwnerTools_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerToolsDone_(g) ? '' : 'the owner\'s twenty one-offs (6 Dec) are not all on his Docket yet'; }
const ownerToolsJob_ = () => Object.assign(ownerTodoJob_(got => ownerToolsPure_(got)), { said: l => l.length + ' todo cell changed (the 6 Dec one-offs added where missing)' });
