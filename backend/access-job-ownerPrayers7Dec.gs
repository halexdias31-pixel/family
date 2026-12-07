/* THE OWNER'S OPENING PRAYERS, 7 DEC (owner-prayers-7dec): the Opening Trisagion is now four texts of the work Prayers (data/texts/prayers):
   the Opening Trisagion itself (its opening part only, read from the work as before), The Trisagion Hymn, Prayer to the All-Holy Trinity and
   The Lord's Prayer. The three new ones are added to his Docket straight after the Opening Trisagion (else at the end of the first list),
   each every 8 hours (1 part), 5 min, at home, as his other prayers, only if missing (matched on the first line, case and spaces aside); his
   Creed, St Basil, St Antiochus, Intercession, Guardian Angel and Theotokos tasks are untouched. Each is stored pointing at its chapter
   (store-docket.gs, text_id). One migrate_ job on his todo cell alone, backup first; a re-run is "nothing to do". Proven on a book() by
   tools/checks/owner-prayers.js. because: owner+should.once */
const OWNER_PRAYERS_ = { after: 'prayers/opening-trisagion', add: ['prayers/trisagion-hymn', 'prayers/all-holy-trinity', 'prayers/lords-prayer'], with: { every: 1, minutes: 5, place: 'home' } };
const ownerPrayersHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim().replace(/\s+/g, ' ').toLowerCase();
const ownerPrayersAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
/* the prayer's item as the Docket holds it: its name, then the work's text (stored as the name and the chapter's id). */
const ownerPrayersItem_ = id => { const T = docketTexts_()[id]; if (!T) throw new Error('the work Prayers has no ' + id + ' - nothing changed'); return Object.assign({ title: T.say + '\n' + T.text }, OWNER_PRAYERS_.with); };
const ownerPrayersHas_ = (all, id) => all.some(a => a.x && ownerPrayersHead_(a.x.title) === ownerPrayersHead_(docketTexts_()[id].say));
/* pure: the cell changed, or null when every one is there. */
function ownerPrayersPure_(got) {
  const all = ownerPrayersAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const add = OWNER_PRAYERS_.add.map(ownerPrayersItem_).filter((x, i) => !ownerPrayersHas_(all, OWNER_PRAYERS_.add[i]));
  if (!add.length) return null;
  const head = ownerPrayersHead_(docketTexts_()[OWNER_PRAYERS_.after].say), at = all.find(a => a.x && ownerPrayersHead_(a.x.title) === head);
  if (at) at.L.items.splice(at.L.items.indexOf(at.x) + 1, 0, ...add); else all[0].L.items.push(...add);
  return got;
}
const ownerPrayersCell_ = () => { const me = read(TAB.people).rows.find(r => isOwner_(r)); try { return JSON.parse(S(me && me.todo)); } catch (e) { return null; } };
function proofOwnerPrayers_() { const all = ownerPrayersAll_(ownerPrayersCell_()), left = OWNER_PRAYERS_.add.filter(id => !ownerPrayersHas_(all, id));
  return left.length ? 'the owner\'s Docket lacks ' + left.join(', ') : ''; }
const ownerPrayersJob_ = () => Object.assign(ownerTodoJob_(got => ownerPrayersPure_(got)), { said: l => l.length + ' todo cell changed (The Trisagion Hymn, Prayer to the All-Holy Trinity and The Lord\'s Prayer added after the Opening Trisagion, every 8 hours, 5 min, home)' });
