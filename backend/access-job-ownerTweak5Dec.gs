/* THE OWNER'S DOCKET TWEAK (owner, 5 Dec): the one-off whose first line starts "Tell T." (the tyres message) deleted, it is done; the item
   whose first line is "Shopping" titled just "Shopping", every line after the first dropped (no subline left). Every other item, and every
   field of the Shopping item but its title, stays exactly as it was. Matched on the FIRST LINE, trimmed: exactly one of each, else the job
   stops and nothing changes. A migrate_ job on his todo cell alone (ownerTodoJob_: the one todo write, setCell), backup first; a re-run with
   both in place is "nothing to do". Proven on a book() by tools/checks/owner-tweak.js. because: keeper */
const OWNER_TWEAK_TELL_ = 'Tell T.';
const OWNER_TWEAK_SHOP_ = 'Shopping';
const ownerTweakHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim();
const ownerTweakAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
const ownerTweakTell_ = got => ownerTweakAll_(got).filter(a => a.x && ownerTweakHead_(a.x.title).indexOf(OWNER_TWEAK_TELL_) === 0);
const ownerTweakShop_ = got => ownerTweakAll_(got).filter(a => a.x && ownerTweakHead_(a.x.title) === OWNER_TWEAK_SHOP_);
const ownerTweakDone_ = got => { const s = ownerTweakShop_(got); return !!got && !ownerTweakTell_(got).length && s.length === 1 && s[0].x.title === OWNER_TWEAK_SHOP_; };
/* pure: the cell's object tweaked, or null when already so; throws (nothing changed) unless exactly one of each is found. */
function ownerTweakPure_(got) {
  if (ownerTweakDone_(got)) return null;
  const t = ownerTweakTell_(got), s = ownerTweakShop_(got);
  if (t.length !== 1) throw new Error(t.length + ' "' + OWNER_TWEAK_TELL_ + '" task(s) in the owner\'s todo, not 1 - nothing changed');
  if (s.length !== 1) throw new Error(s.length + ' "' + OWNER_TWEAK_SHOP_ + '" task(s) in the owner\'s todo, not 1 - nothing changed');
  t[0].L.items.splice(t[0].L.items.indexOf(t[0].x), 1);
  s[0].x.title = OWNER_TWEAK_SHOP_;
  return got;
}
function proofOwnerTweak_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerTweakDone_(g) ? '' : 'the tyres message is not yet deleted, or Shopping not yet titled just "Shopping"'; }
const ownerTweakJob_ = () => Object.assign(ownerTodoJob_(got => ownerTweakPure_(got)), { said: l => l.length + ' todo cell: the tyres message deleted, Shopping titled "Shopping"' });
