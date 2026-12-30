/* @family. — tools/checks/store-image-kept.js THE STORE'S IMAGE KEPT ONLY WHILE ITS STAMP STANDS (instant feel, 29 Dec; core.gs storeImgFromKept_ /
   storeImgKeep_, write-lock.gs): on a book() with a script cache, a request that read the whole tasks tab and wrote none of it keeps the image;
   the next reads it with no sheet call and the same rows; a store write (under its hold) puts a new stamp, so the next request reads the sheet and
   sees the write; a request that wrote the store keeps nothing; an image read before another request's write, kept after it, is never used; a
   run that went ahead unlocked keeps nothing. A request that builds no payload reads the kept image as well. Only the kinds the request asked are kept; another kind is read from the sheet by its rows, and the image kept again with it. Planted: no stamp on a hold's release; the image read only by a payload build; the tag taken at keep time; a writer keeping; every kind kept. because: should.safe */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), m = new Map(), out = [];
  const cache = { get: k => (m.has(k) ? m.get(k) : null), getAll: ks => Object.fromEntries(ks.filter(k => m.has(k)).map(k => [k, m.get(k)])), put: (k, v) => { m.set(k, v); },
    putAll: o => Object.entries(o).forEach(([k, v]) => m.set(k, v)), remove: k => m.delete(k), removeAll: ks => ks.forEach(k => m.delete(k)) };
  const lock = { tryLock: () => true, waitLock: () => {}, releaseLock: () => {}, hasLock: () => true };
  let u = 0;
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss }, CacheService: { getScriptCache: () => cache, getUserCache: () => cache },
    LockService: { getScriptLock: () => lock }, Utilities: { getUuid: () => 'u' + (++u) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, setProperties() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  const tasks = $('return TAB.tasks;'); let gets = 0;
  const EX = V.HEAD.tasks.indexOf('extras') + 1, row = (id, ex) => V.HEAD.tasks.map(h => (h === 'id' ? id : h === 'kind' ? 'note' : h === 'extras' ? ex : ''));
  const s = bk.sheet(tasks, [V.HEAD.tasks, row('a', '{"v":"1"}'), row('b', '{"v":"2"}')]); s.getName = () => tasks; bk.tabs[tasks] = s;
  const gr = s.getRange.bind(s); s.getRange = (...a) => { const g = gr(...a), gv = g.getValues; g.getValues = () => { gets++; return gv(); }; return g; };
  bk.ss.getSheets = () => Object.values(bk.tabs);
  if (plant && plant.code) $(plant.code);
  /* one request: fresh, the whole store read, `body` run, then its end (the keep) */
  const req = body => { gets = 0; return $('requestFresh_(); STORE_WHOLE_ = true; let r; try { r = (() => { ' + body + ' })(); } finally { storeImgKeep_(); } return r;'); };
  const rows = 'return storeImg_(TAB.tasks, ["note"]).rows.map(r => r.id + r.extras).join(" ");';
  const first = req(rows);
  if (!first.includes('a{"v":"1"}')) return ['the store did not read: ' + first];
  const second = req(rows);
  if (gets) out.push('with the image kept, the next request still read the sheet (' + gets + ' calls)');
  if (second !== first) out.push('the kept image answered other rows: ' + second + ' (sheet: ' + first + ')');
  req('withWriteLock_(() => tabPut_(SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks), 2, ' + EX + ', [[\'{"v":"9"}\']]), { block: true }); return "";');
  const after = req(rows);
  if (!after.includes('a{"v":"9"}')) out.push('after a store write the next request was answered from the old image: ' + after);
  req(rows); req(rows); if (gets) out.push('the image was not kept again after the write (' + gets + ' sheet calls)');
  /* a read before another request's write, kept after it */
  gets = 0; $('requestFresh_(); STORE_WHOLE_ = true; storeImg_(TAB.tasks, ["note"]);');
  B.$('(() => { const keep = { img: _cache["~img:" + TAB.tasks], seen: STORE_IMG_SEEN_, asked: STORE_IMG_ASKED_ }; globalThis.__Y = keep; })()');
  $('requestFresh_(); withWriteLock_(() => tabPut_(SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks), 3, ' + EX + ', [[\'{"v":"7"}\']]), { block: true });');
  $('const y = globalThis.__Y; requestFresh_(); STORE_WHOLE_ = true; _cache["~img:" + TAB.tasks] = y.img; STORE_IMG_SEEN_ = y.seen; STORE_IMG_ASKED_ = y.asked; storeImgKeep_();');
  const late = req(rows);
  if (!late.includes('b{"v":"7"}')) out.push('an image read before another request\'s write and kept after it was used: ' + late);
  /* only the kinds asked are kept; another kind, asked after a kept hit, is read from the sheet, its own rows */
  m.clear(); s.appendRow(row('c', '{"v":"3"}').map((x, i) => (V.HEAD.tasks[i] === 'kind' ? 'other' : x)));
  req(rows); const kept = [...m.entries()].filter(([k]) => /^pay:img\|/.test(k)).map(([, v]) => v).join('');
  if (kept.includes('{\\"v\\":\\"3\\"}') || kept.includes('"v\\":\\"3')) out.push('a kind no one asked for was kept in the image');
  const other = req('storeImg_(TAB.tasks, ["note"]); return storeImg_(TAB.tasks, ["other"]).rows.filter(r => r.kind === "other").map(r => r.id + r.extras).join(" ");');
  if (other !== 'c{"v":"3"}') out.push('a kind not in the kept image, asked after a hit, answered ' + JSON.stringify(other) + ' (its row from the sheet)');
  if (!gets) out.push('a kind not in the kept image was not read from the sheet');
  /* a kept image that had to read another kind is kept again with it: the next request asking both reads no sheet */
  req(rows); req('storeImg_(TAB.tasks, ["note"]); return storeImg_(TAB.tasks, ["other"]).rows.length;'); req('storeImg_(TAB.tasks, ["note"]); storeImg_(TAB.tasks, ["other"]); return "";');
  if (gets) out.push('a kept image that read another kind was not kept again with it (' + gets + ' sheet calls on the next request)');
  /* after a write, a request asking fewer kinds keeps the old copy's kinds too: the next request asking both reads no sheet */
  req('withWriteLock_(() => tabPut_(SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks), 3, ' + EX + ', [[\'{"v":"6"}\']]), { block: true }); storeStampNew_(); return "";'); /* (the stamp moved past the patch, as by an edit by hand) */
  req(rows); req('storeImg_(TAB.tasks, ["note"]); storeImg_(TAB.tasks, ["other"]); return "";');
  if (gets) out.push("after a write, an image kept by a request asking fewer kinds lost the old copy's kinds (" + gets + ' sheet calls on the next request)');
  /* an image larger than the parts asked with the head (live: ~1.9 MB) is still kept, and used */
  const big = '{"v":"' + 'z'.repeat($('return CORE_.cacheChunk * (CORE_.cacheFirstParts + 1);')) + '"}';
  req('withWriteLock_(() => tabPut_(SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks), 2, ' + EX + ', [[' + JSON.stringify(big) + ']]), { block: true }); return "";');
  req(rows); const bigHit = req(rows);
  if (gets) out.push('an image of more parts than are read with the head was not kept (' + gets + ' sheet calls on the next request)');
  if (!bigHit.includes(big)) out.push('an image of many parts came back without its long row');
  /* a request that builds no payload (a POST, a returning open's sign-in check before its build) reads the kept image too (30 Dec, live: 1.2-2.1 s of people rows from the sheet) */
  req(rows); gets = 0; $('requestFresh_(); STORE_WHOLE_ = false; return storeImg_(TAB.tasks, ["note"]).rows.length;');
  if (gets) out.push('a request that builds no payload read the sheet with the image kept (' + gets + ' sheet calls)');
  /* a writing request keeps nothing; an unlocked run keeps nothing */
  m.clear(); req('storeImg_(TAB.tasks, ["note"]); withWriteLock_(() => tabPut_(SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks), 2, ' + EX + ', [[\'{"v":"8"}\']]), { block: true }); return "";');
  if ([...m.keys()].some(k => /^pay:img\|/.test(k))) out.push('a request that wrote the store kept its image');
  m.clear(); req('storeImg_(TAB.tasks, ["note"]); STORE_UNLOCKED_ = true; return "";');
  if ([...m.keys()].some(k => /^pay:img\|/.test(k))) out.push('a run that went ahead unlocked kept its image');
  return out;
}
module.exports = { fail: 'the store\'s kept image can answer what the sheet no longer holds', pass: 'the store\'s image is kept and used only while its stamp stands; writers and unlocked runs keep nothing',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no stamp on a hold\'s release', code: 'storeStampNew_ = () => null;' },
    { what: 'the tag taken at keep time', code: 'const k0 = storeImgKeep_; storeImgKeep_ = () => { const c = payloadCache_(); STORE_IMG_SEEN_ = c.get(STORE_STAMP_) || STORE_IMG_SEEN_; return k0(); };' },
    { what: 'a writer keeping', code: 'const k1 = storeImgKeep_; storeImgKeep_ = () => { STORE_WROTE_ = false; return k1(); };' },
    { what: 'a grown image not kept again', code: 'const k3 = storeImgKeep_; storeImgKeep_ = () => { const i = _cache["~img:" + TAB.tasks]; if (i) i.grew = false; return k3(); };' },
    { what: "the old copy's kinds not carried", code: 'const kf0 = storeImgFromKept_; storeImgFromKept_ = () => { const was = STORE_IMG_ASKED_; STORE_IMG_ASKED_ = {}; const r = kf0(); if (!r) STORE_IMG_ASKED_ = was; else Object.assign(STORE_IMG_ASKED_, was); return r; };' },
    { what: 'the kept image read only by a payload build', code: 'const kf9 = storeImgFromKept_; storeImgFromKept_ = () => (STORE_WHOLE_ ? kf9() : null);' },
    { what: 'every kind kept', code: 'const k2 = storeImgKeep_; storeImgKeep_ = () => { STORE_IMG_ASKED_ = new Proxy({}, { get: () => true }); return k2(); };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('store-image-kept: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('store-image-kept: a planted break was not caught: ' + b.what));
  console.log('store-image-kept: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
