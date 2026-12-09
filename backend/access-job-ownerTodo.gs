/* A DOCKET CELL'S ITEMS (every list's, in order) and the same as { L, x } pairs (its list beside each, so a job can splice); a cell that is not a
   Docket gives none. The one walk every owner job takes (7 Dec: twenty copies of it). because: should.once */
const cellItems_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : [])));
const cellPairs_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
/* THE OWNER AND HIS DOCKET CELL, parsed (null when none or not JSON): the one read every owner job takes. because: should.once */
function ownerMe_() { return ownerOf_(readKind_('person').rows); }
function ownerCell_() { const me = ownerMe_(); try { return JSON.parse(S(me && me.todo)); } catch (e) { return null; } }
/* EVERY ONE OF `want` ({ title }) IS IN THE CELL, matched on its first line (titleKey_): the proof every "add these" owner job takes. */
const cellHasTitles_ = (got, want) => { const have = cellItems_(got).map(x => titleKey_(x && x.title)); return want.every(t => have.indexOf(titleKey_(t.title)) >= 0); };
/* A migrate_ JOB ON THE OWNER'S TODO CELL: `edit(got)` returns the new cell's object, or null for nothing to do. */
/* THE OWNER'S ROW FOR A JOB (7 Dec: lasts-7dec stopped live with "no owner found" while repeat-one-7dec, the same lookup, had found him a
   deploy before): isOwner_ (config owner_email, else the first proved admin) on rows read fresh; failing that, the one person whose Docket runs
   on the owner's day (todo `cycle` "owner", or its old word); none or two, null. ownerWhy_ says what was seen, with nothing of anyone's in it. */
function ownerOf_(rows) {
  rows = Array.isArray(rows) ? rows : [];
  const me = rows.find(r => isOwner_(r)); if (me) return me;
  clearCache(); const fresh = readKind_('person').rows, again = fresh.find(r => isOwner_(r));
  if (again) return rows.find(r => S(r.person_id) === S(again.person_id)) || again;
  const day = fresh.filter(r => { try { const g = JSON.parse(S(r.todo)); return !!g && (g.cycle === 'owner' || g.cycle === 'keeper'); } catch (e) { return false; } });
  return day.length === 1 ? (rows.find(r => S(r.person_id) === S(day[0].person_id)) || day[0]) : null;
}
const ownerWhy_ = rows => { rows = Array.isArray(rows) ? rows : []; let mail = ''; try { mail = S(config()[OWNER_EMAIL_KEY]); } catch (e) { mail = ''; }
  return 'no owner found (' + rows.length + ' people, ' + rows.filter(r => rankAtLeast_(r, 'admin')).length + ' admins, owner_email ' + (mail.indexOf('@') > 0 ? 'set' : 'not set') + ')'; };
function ownerTodoJob_(edit, tidy) {
  return { tab: TAB.people, from: t => { const me = ownerOf_(t.rows); if (!me) throw new Error(ownerWhy_(t.rows)); return [me]; }, // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
    to: row => { let got = null; try { got = JSON.parse(S(row.todo)); } catch (e) { got = null; }
      const out = got && typeof got === 'object' ? edit(got) : null;
      return out ? { todo: tidy ? taskTidy_(JSON.stringify(out)) : JSON.stringify(out) } : {}; } };
}
