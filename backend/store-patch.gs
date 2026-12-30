/* @family. — backend/store-patch.gs THE KEPT STORE IMAGE PATCHED BY THE WRITE ITSELF (30 Dec: live, any store write dropped the kept image,
   so the next sign-in read the whole store again, 1.0-2.1 s): each write to the store tab says what it did (core.gs tabPut_, tabAppend_,
   tabCut_: rows written, rows added, rows cut). When the hold that wrote is let go (write-lock.gs), still under the lock, the kept image is
   patched: rows cut are taken out and the rows below renumbered, and every row written or added is read back from the sheet, so the image is
   the sheet as it now is. It is kept under a new stamp, then that stamp is put, so a reader between the two sees a mismatch and reads the
   sheet. Anything unsure (no kept image, its stamp not the stamp, the headers or the row count not as the patch gives, a write that went
   ahead unlocked) keeps nothing and puts a new stamp, as before. tools/checks/store-patch.js because: should.now */
const storeIs_ = sh => { try { return S(sh.getName()) === TAB.tasks; } catch (err) { return false; } };
function storeOp_(sh, op) { if (storeIs_(sh)) STORE_OPS_.push(op); }
/* THE HOLD'S END: the image patched and kept, else a new stamp */
function storeHoldDone_() { const ops = STORE_OPS_; STORE_OPS_ = []; let ok = false;
  try { ok = storeImgPatch_(ops); } catch (err) { ok = false; }
  if (READ_LOG_) READ_LOG_.push(['(img ' + (ok ? 'patched' : 'dropped') + ')', 0]);
  if (!ok) storeStampNew_(); }
function storeImgPatch_(ops) {
  if (!ops.length || STORE_UNLOCKED_) return false;
  const c = payloadCache_(); if (!c) return false;
  const also = {}; also[STORE_STAMP_] = null;
  const body = cacheGet_(STORE_IMG_KEY_(), also), now = also[STORE_STAMP_];
  if (!body || !now) return false;
  const k = JSON.parse(body); if (!k || k.s !== now || !Array.isArray(k.v)) return false;
  const kinds = unrle_(k.k), keys = unrle_(k.y); let rows = {}, dirty = {};
  k.v.forEach(v => { rows[v[0]] = v; });
  const shift = (o, r) => { const n = {}; Object.keys(o).forEach(x => { x = Number(x); if (x < r) n[x] = o[x]; else if (x > r) { if (Array.isArray(o[x])) o[x][0] = x - 1; n[x - 1] = o[x]; } }); return n; };
  ops.forEach(o => {
    if (o.cut) o.cut.forEach(r => { kinds.splice(r - 2, 1); keys.splice(r - 2, 1); rows = shift(rows, r); dirty = shift(dirty, r); }); /* (bottom first, as tabCut_ cuts) */
    else for (let r = o.at; r < o.at + o.n; r++) { dirty[r] = 1; while (kinds.length < r - 1) { kinds.push(''); keys.push(''); } }
  });
  const sh = findSheet_(sheetFor_(TAB.tasks)); if (!sh) return false;
  const H = tabHead_(sh);
  if (JSON.stringify(H) !== JSON.stringify(k.h) || sh.getLastRow() - 1 !== kinds.length) return false;
  const kc = H.indexOf('kind'), ic = H.indexOf('id'), parts = storeParts_(), asked = {}; (k.a || []).forEach(x => { asked[x] = 1; });
  const need = Object.keys(dirty).map(Number).sort((a, b) => a - b);
  for (let a = 0; a < need.length;) { let b = a; while (b + 1 < need.length && need[b + 1] - need[b] <= STORE_GAP_) b++;
    tabRows_(sh, need[a], need[b] - need[a] + 1, H.length).forEach((v, j) => { const r = need[a] + j; if (!dirty[r]) return;
      const kind = kindNow_(S(v[kc])), key = Object.keys(parts).length ? storeKeyPure_(parts, kind, S(v[ic])) : kind;
      kinds[r - 2] = kind; keys[r - 2] = key;
      if (asked[key]) rows[r] = [r].concat(H.map((h, i) => (h ? (v[i] instanceof Date ? { d: v[i].getTime() } : v[i]) : ''))); else delete rows[r]; });
    a = b + 1; }
  const s = Utilities.getUuid();
  const v = Object.keys(rows).map(Number).sort((a, b) => a - b).map(r => rows[r]);
  if (cachePut_(STORE_IMG_KEY_(), JSON.stringify({ s, h: k.h, k: rle_(kinds), y: rle_(keys), a: k.a, v }), CORE_.cacheS)) return false;
  try { c.put(STORE_STAMP_, s, CORE_.cacheS); } catch (err) { return false; }
  return true;
}
