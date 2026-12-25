/* @family. — backend/games-drive.gs THE OWNER'S OWN GAME FILES (owner, 25 Dec): the console card (js/games.js) lists, for the site's owner
   alone, the game files kept in the owner's own Drive, found by their endings (settings.json games.systems), never by an id typed anywhere;
   one is fetched with a tap, its bytes sent to the owner's session only, into memory. Every other account and a guest is refused here
   (ownerOnly_), whatever the page shows. Nothing is cached, copied, shared or published; it never moves, renames or deletes a file.
   Proven by tools/checks/game-tasks.js. */

/* ONE FILE MAY BE SENT: the owner's own, not trashed, of a console's ending, not over storeLimits.taskFileMaxB64 once sent as base64. */
function gameOwnOk_(f) {
  const me = S(Session.getEffectiveUser().getEmail()).toLowerCase();
  let owner = ''; try { owner = S(f.getOwner() && f.getOwner().getEmail()).toLowerCase(); } catch (err) { owner = ''; }
  return !!me && owner === me && !f.isTrashed() && !!gameSys_(f.getName()) && Math.ceil(f.getSize() / 3) * 4 <= Number(SHARED_SETTINGS.storeLimits.taskFileMaxB64 || 0);
}
const gameSys_ = name => (SHARED_SETTINGS.games.systems || {})[S(name).toLowerCase().replace(/^.*\./, '')] || '';

/* THE LIST: every such file the owner owns, by name (its name is all the card says). */
function gameOwnList_() {
  const exts = Object.keys(SHARED_SETTINGS.games.systems || {}), out = [], seen = {};
  const it = DriveApp.searchFiles('trashed = false and \'me\' in owners and (' + exts.map(e => 'title contains \'.' + e + '\'').join(' or ') + ')');
  while (it.hasNext()) { const f = it.next(); if (seen[f.getId()] || !gameOwnOk_(f)) continue; seen[f.getId()] = 1; out.push({ id: f.getId(), name: f.getName() }); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/* THE ACTION `game:fetch`: no `file`, the list; a `file`, that file's bytes (base64), only if it is one the list would hold. */
function postGames_(body) {
  { const no = ownerOnly_(body); if (no) return no; }
  return jsonTry_(() => {
    const id = S(body.file);
    if (!id) return { success: true, games: gameOwnList_() };
    let f = null; try { f = DriveApp.getFileById(id); } catch (err) { f = null; }
    if (!f || !gameOwnOk_(f)) return { error: 'refused', why: 'not-allowed' };
    return { success: true, name: f.getName(), bytes: Utilities.base64Encode(f.getBlob().getBytes()) };
  });
}
