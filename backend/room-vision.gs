/* @family. — backend/room-vision.gs THE ROOM ORGANISER BUILT FROM ONE'S OWN PHOTOS (owner, 27 Dec: "I take many pictures of my room; the
   more pictures, the more accurate the model, because it has more data"). One mode of the one action `task` (taskAnswer_, mode `room`): the
   room organiser task's photos (each kept by the file door, post-account.gs postTaskFile_, in the private task-files folder) are each shown
   to a vision service, which answers in fixed JSON the surfaces it sees (shelves, desks, floor) and the objects on them, named from the
   organiser's own kinds (data/room.json, sent by the page), anything else a plain box. The answers are then MERGED (roomMerge_): one surface
   or object seen in several photos counts once, and the more photos agree on it the surer it is; with enough photos a thing only one photo saw
   is let go as a mistake. The provider is settings.json roomVision.provider; each provider is ONE ADAPTER below, so a different one is a new
   adapter and a settings change. Keys live only in Script Properties (ANTHROPIC_KEY); a key missing or still PASTE_HERE answers "Add
   ANTHROPIC_KEY in Script Properties." and nothing is fetched. tools/checks/room-vision.js. because: owner+should.safe */
const RV_ = () => SHARED_SETTINGS.roomVision;
const RV_KINDS_ = ['shelves', 'desk', 'floor'];
/* WHAT ONE PHOTO IS ASKED FOR: its surfaces and the objects on each, sizes in cm. */
const rvSchema_ = kinds => ({ type: 'object', additionalProperties: false, required: ['surfaces', 'objects'], properties: {
  surfaces: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'w', 'd', 'top', 'shelves'], properties: {
    kind: { type: 'string', enum: RV_KINDS_ }, w: { type: 'number' }, d: { type: 'number' }, top: { type: 'number' }, shelves: { type: 'integer' } } } },
  objects: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['kind', 'w', 'd', 'h', 'on'], properties: {
    kind: { type: 'string', enum: kinds.concat('box') }, w: { type: 'number' }, d: { type: 'number' }, h: { type: 'number' }, on: { type: 'integer' } } } } } });
const rvAsk_ = kinds => 'This is one photo of a room. List every storage surface you can see: a set of shelves (kind shelves: its width, depth, ' +
  'total height as top, and how many shelves), a desk or table (kind desk: width, depth, height of its top as top, shelves 0), a patch of floor ' +
  'used for storage (kind floor: width, depth, top 0, shelves 0). Then every object standing on one of them: its kind, one of ' + kinds.join(', ') +
  ', or box for anything else; its width, depth and height; and on, the index in your surfaces list of the surface it is on. All sizes in ' +
  'centimetres, estimated from things of known size. Each object once, even if partly hidden. Nothing you cannot see.';
/* THE ADAPTERS, by provider name. Each: `props` (the Script Properties it needs), `see(photos, kinds, keys)` -> one answer per photo, in order,
   each { surfaces, objects } or null when the service could not read it. */
const ROOM_VISION_ADAPTERS_ = {
  claude: {
    get props() { return RV_().providers.claude.keys; },
    see: (photos, kinds, keys) => {
      const P = RV_().providers.claude;
      const reqs = photos.map(p => ({ url: P.url, method: 'post', muteHttpExceptions: true, contentType: 'application/json',
        headers: { 'x-api-key': keys.ANTHROPIC_KEY, 'anthropic-version': P.version },
        payload: JSON.stringify({ model: P.model, max_tokens: P.maxTokens, output_config: { effort: P.effort, format: { type: 'json_schema', schema: rvSchema_(kinds) } },
          messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: p.mime, data: p.data } }, { type: 'text', text: rvAsk_(kinds) }] }] }) }));
      return urlFetchAll_(reqs).map(r => {
        const j = adaptJson_(r);
        if (!urlFetchOk_(r.getResponseCode()) || j.stop_reason !== 'end_turn') return null; /* a refusal, a cut-off or a schema miss: that photo unseen */
        const t = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
        try { return JSON.parse(t); } catch (e) { return null; }
      });
    }
  }
};
const rvAdapter_ = () => ROOM_VISION_ADAPTERS_[S(RV_().provider)] || null;
function rvKeys_(A) { const k = {}; for (let i = 0; i < A.props.length; i++) { const v = adaptProp_(A.props[i]); if (!adaptSet_(v)) return { off: A.props[i] }; k[A.props[i]] = v; } return { got: k }; }

/* ---------- THE MERGE (pure) ---------- */
const rvNum_ = v => (Number(v) > 0 ? Number(v) : 0);
const rvMid_ = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const rvNear_ = (a, b, f) => Math.abs(a - b) <= f * Math.max(a, b, 1);
/* Two sightings the same surface: the same kind and every size near. */
const rvSameSurface_ = (c, s, f) => c.kind === s.kind && rvNear_(rvMid_(c.w), s.w, f) && rvNear_(rvMid_(c.d), s.d, f) && rvNear_(rvMid_(c.top), s.top, f);
/* MANY PHOTOS' ANSWERS AS ONE ROOM. Each surface: the cluster of its sightings across photos (never two of one photo in one cluster: two
   shelves side by side in one photo are two), its sizes their median, `seen` the photos that saw it, `sure` seen / photos. Each object: by its
   kind and the surface it is on, as many as the most any one photo saw there (the same laptop in five photos is one laptop; two laptops in one
   photo are two). From `keepFrom` photos up, a surface only one photo saw is let go, and the objects on it. */
function roomMerge_(answers, opts) {
  const f = (opts && opts.same) || RV_().same, keepFrom = (opts && opts.keepFrom) || RV_().keepFrom;
  const seen = answers.filter(a => a && Array.isArray(a.surfaces)), n = seen.length, C = [];
  seen.forEach((a, pi) => {
    const map = [];
    a.surfaces.forEach((s0, si) => {
      const s = { kind: RV_KINDS_.indexOf(s0.kind) >= 0 ? s0.kind : 'floor', w: rvNum_(s0.w), d: rvNum_(s0.d), top: s0.kind === 'floor' ? 0 : rvNum_(s0.top), shelves: Math.max(s0.kind === 'shelves' ? 1 : 0, Math.round(rvNum_(s0.shelves))) };
      if (!s.w || !s.d) { map[si] = -1; return; }
      let ci = C.findIndex(c => c.photos.indexOf(pi) < 0 && rvSameSurface_(c, s, f));
      if (ci < 0) { C.push({ kind: s.kind, w: [], d: [], top: [], shelves: [], photos: [], objs: {} }); ci = C.length - 1; }
      const c = C[ci]; c.w.push(s.w); c.d.push(s.d); c.top.push(s.top); c.shelves.push(s.shelves); c.photos.push(pi); map[si] = ci;
    });
    const here = {};
    (a.objects || []).forEach(o => {
      const ci = map[Math.round(Number(o.on))]; if (ci == null || ci < 0 || !rvNum_(o.w) || !rvNum_(o.h)) return;
      const k = S(o.kind) || 'box', key = ci + '|' + k; (here[key] = here[key] || []).push({ w: rvNum_(o.w), d: rvNum_(o.d) || rvNum_(o.w), h: rvNum_(o.h) });
    });
    Object.keys(here).forEach(key => { const [ci, k] = key.split('|'), O = C[+ci].objs[k] = C[+ci].objs[k] || { most: 0, w: [], d: [], h: [], photos: 0 };
      O.most = Math.max(O.most, here[key].length); O.photos += 1; here[key].forEach(x => { O.w.push(x.w); O.d.push(x.d); O.h.push(x.h); }); });
  });
  const keep = C.filter(c => n < keepFrom || c.photos.length > 1);
  const r1 = v => Math.max(1, Math.round(v));
  const surfaces = keep.map(c => ({ kind: c.kind, w: r1(rvMid_(c.w)), d: r1(rvMid_(c.d)), top: Math.round(rvMid_(c.top)), shelves: Math.round(rvMid_(c.shelves)), seen: c.photos.length, sure: n ? c.photos.length / n : 0 }));
  const objects = [];
  keep.forEach((c, si) => Object.keys(c.objs).forEach(k => { const O = c.objs[k];
    objects.push({ kind: k, on: si, n: O.most, w: r1(rvMid_(O.w)), d: r1(rvMid_(O.d)), h: r1(rvMid_(O.h)), seen: O.photos, sure: n ? O.photos / n : 0 }); }));
  return { photos: n, surfaces, objects };
}

/* ---------- THE MODE ---------- */
/* A PHOTO THE PAGE NAMES, only from the private task-files folder (never any other Drive file), as base64. */
function rvPhoto_(id, folderId) {
  let f; try { f = DriveApp.getFileById(S(id)); } catch (e) { return null; }
  const ps = f.getParents(); let ok = false; while (ps.hasNext()) if (ps.next().getId() === folderId) ok = true;
  if (!ok) return null;
  const b = f.getBlob(), mime = S(b.getContentType());
  if (!/^image\/(jpeg|png|gif|webp)$/.test(mime)) return null;
  const data = Utilities.base64Encode(b.getBytes());
  return data.length > RV_().providers.claude.imageMaxB64 ? null : { id: S(id), mime, data };
}
function roomAnswer_(body, v) {
  if (!v || !v.row) return errOf_('err-sign-in-first', 'signed-out');
  const A = rvAdapter_(); if (!A) return { error: 'Add a room vision provider in settings.', why: 'provider', off: true };
  const k = rvKeys_(A); if (k.off) return { error: 'Add ' + k.off + ' in Script Properties.', why: 'off', off: true };
  const ids = [].concat(body.files || []).map(S).filter(x => /^[\w-]{10,}$/.test(x)).slice(0, RV_().maxPhotos);
  if (!ids.length) return errOf_('err-not-found', 'photos');
  const kinds = [].concat(body.kinds || []).map(x => S(x).toLowerCase().slice(0, 40)).filter(Boolean).slice(0, 60);
  /* each photo's answer kept a while by its file and model, so adding photos asks only about the new ones */
  const P = RV_().providers[S(RV_().provider)] || {}, cache = (() => { try { return CacheService.getScriptCache(); } catch (e) { return null; } })();
  const ck = id => 'roomv:' + S(P.model) + ':' + id, answers = ids.map(id => { try { const c = cache && cache.get(ck(id)); return c ? JSON.parse(c) : undefined; } catch (e) { return undefined; } });
  const folder = propFolder_('TASK_FILES_FOLDER', FOLDERS_.taskFiles).getId();
  const todo = ids.map((id, i) => (answers[i] === undefined ? i : -1)).filter(i => i >= 0), photos = todo.map(i => rvPhoto_(ids[i], folder));
  const ask = photos.map((p, j) => (p ? j : -1)).filter(j => j >= 0);
  let got = [];
  if (ask.length) { try { got = A.see(ask.map(j => photos[j]), kinds, k.got); } catch (e) { return { error: adaptSaid_(e.message, [k.got.ANTHROPIC_KEY]), why: 'fetch' }; } }
  ask.forEach((j, x) => { const i = todo[j]; answers[i] = got[x] || null; if (got[x] && cache) try { cache.put(ck(ids[i]), JSON.stringify(got[x]), RV_().cacheSeconds); } catch (e) {} });
  const room = roomMerge_(answers.map(a => a || null));
  if (!room.photos) return errOf_('err-not-found', 'unseen');
  return { success: true, room, asked: ids.length };
}
