/* @family. — backend/photo-drive.gs A PHOTO FOR WHO MAY SEE ITS CARD (owner, 26 Dec: private unless shared; a person's or place's photo
   asked Google to sign in on the phone, Drive's own address needing a Google account that may see the file). The page asks this action for
   the picture instead: it is sent, as a small thumbnail (a data address), only to a signed-in viewer whose own payload already carries that
   photo on a card they may see (the same payload doGet builds for them), never to a guest; the file is never shared, moved or made public.
   A thumbnail once made is kept a while (CacheService) so the next card loads at once. Proven by tools/checks/photo-signed-in.js. */

/* THE FILE ID a photo address names (a Drive file or open link, or its thumbnail), else ''. */
const photoIdOf_ = u => { const m = /^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|thumbnail\?id=)([\w-]+)/.exec(S(u)); return m ? m[1] : ''; };

/* MAY THIS VIEWER SEE IT: some card of their own payload names this file (its photo, by any detail). */
function photoSeen_(body, id) {
  /* OR A PICTURE ON ONE OF THEIR OWN TASKS (owner, 26 Dec: a post; post-account.gs taskPicturePut_): their own cell names its address. */
  const me = S(body.token) && typeof authWhoIs_ === 'function' ? authWhoIs_(body.token) : null;
  if (me && typeof TASK_PIC_URL_ === 'function' && S(me.todo).indexOf(TASK_PIC_URL_(id)) !== -1) return true;
  let pay = '';
  try { pay = String(doGet({ parameter: { person: S(body.token) ? S(body.personId) : '', token: S(body.token) } }).getContent()); } catch (err) { return false; }
  let d = null; try { d = JSON.parse(pay); } catch (err) { return false; }
  if (!d || d.error || (S(body.token) && !S(d.familyFor))) return false; /* a guest's payload is a guest's: only what is public (a post, get-posts.gs) */
  const walk = o => (typeof o === 'string' ? photoIdOf_(o) === id : Array.isArray(o) ? o.some(walk) : !!o && typeof o === 'object' && Object.keys(o).some(k => walk(o[k])));
  return walk(d);
}

/* A GUEST TOO (owner, 26 Dec: posts are public): asked with no token, the guest's own payload decides, and it carries no person's or place's
   photo (get-people.gs), only a public post's picture; the file is still never shared. */
/* THE ACTION `photo:fetch`: `file` (the photo's address or id) → { success, src: data address } for a viewer who may see it; else refused. */
function postPhoto_(body) {
  return jsonTry_(() => {
    const id = photoIdOf_(body.file) || (/^[\w-]{10,}$/.test(S(body.file)) ? S(body.file) : '');
    if (!id || !photoSeen_(body, id)) return { error: 'refused', why: 'not-allowed' };
    const cache = CacheService.getScriptCache(), key = 'photo:' + id, kept = cache.get(key);
    if (kept) return { success: true, src: kept };
    let blob = null; try { blob = DriveApp.getFileById(id).getThumbnail(); } catch (err) { blob = null; }
    if (!blob) return { error: 'refused', why: 'no-picture' };
    const src = 'data:' + (blob.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(blob.getBytes());
    if (src.length < CORE_.cacheChunk /* the most one cache value holds */) try { cache.put(key, src, PAYLOAD_TTL); } catch (err) { /* too big to keep: sent, not kept */ }
    return { success: true, src };
  });
}
