/* @family. — next/site.js THE WHOLE FRONT END FROM ONE DOCUMENT (owner, 4 Dec): next/site-spec.json says every kind, facet, field,
   word and look; this file only reads it. One way in, intake(raw, kind); one way out, render(spec, things, path). because: should.once+site.form */
'use strict';
const SPEC_URL = 'site-spec.json';
const S = { spec: null, api: '', payload: {}, files: {}, things: [], path: [], open: null, items: [], tried: {}, held: {}, user: null, said: '', busy: 0 };
const text = v => (v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v)).trim();
const esc = s => text(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const first = (raw, fields) => { for (const f of fields || []) { const v = text(raw[f]); if (v && v !== 'undefined') return v; } return ''; };
const at = (o, k) => (o && k ? o[k] : undefined);

/* ONE WAY IN: any record -> { id, kind, name, facets, lines }, the data as it is: every short plain field a facet, every other field a line. */
function intake(raw, kind) {
  const K = S.spec.kinds.find(k => k.id === kind), V = S.spec.values, facets = {}, nameField = K.name.find(f => text(raw[f]));
  const human = (f, v) => !new RegExp(V.hide).test(f) && !new RegExp(V.not).test(v) && v.length <= S.spec.screen.short;
  Object.keys(raw).forEach(f => { const v = raw[f];
    if (f === nameField || v == null || typeof v === 'object' || typeof v === 'boolean') return;
    let t = text(v); if (!t || !human(f, t)) return;
    if (V.month.includes(f) && +t) t = new Date(2000, +t - 1, 1).toLocaleString(V.locale, { month: 'long' });
    if (!Object.values(facets).some(x => x[0] === t)) facets[f] = [t]; });
  const lines = V.lines.filter(f => facets[f]).map(f => (V.say[f] || '{}').replace('{}', facets[f][0]));
  return { id: kind + ':' + first(raw, K.key), kind, name: text(raw[nameField]) || first(raw, K.key), facets, lines, raw };
}

/* EVERY SHELF'S THINGS: the files the spec names and the live payload's kinds; each record taken in once, here. */
const getJson = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
const file = u => (S.files[u] = S.files[u] || getJson(u));
async function sourceRows(K, read) {
  const src = K.source, from = src.payload ? S.payload : await read(src.url);
  let rows = [].concat(at(from, src.at) || []).map(r => Object.assign({}, r, src.set || {}));
  if (src.distinct) { const seen = new Set(); rows = rows.filter(r => { const k = first(r, src.distinct); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }
  return rows.map(r => intake(r, K.id));
}
async function gather() {
  const all = [];
  for (const K of S.spec.kinds) all.push(...await sourceRows(K, file));
  S.things = all;
}
/* WHAT IS IN VIEW on a path: the chosen shelf, every pick ("Does not matter" picks nothing). */
const kindOf = id => S.spec.kinds.find(k => k.id === id);
function inView(things, path) {
  if (!path.length) return [];
  return things.filter(t => t.kind === path[0].v && path.slice(1).every(p => p.v == null || (t.facets[p.f] || []).includes(p.v)));
}
/* THE ONE ROW: the field with the fewest distinct values, two or more, among the things in view, not chosen yet; at home, the kinds present. */
function nextRow(spec, things, path) {
  if (!path.length) return { f: '', values: spec.kinds.map(k => k.id).filter(k => things.some(t => t.kind === k)) };
  const done = new Set(path.map(p => p.f)), vals = {};
  things.forEach(t => Object.keys(t.facets).forEach(f => { if (!done.has(f)) t.facets[f].forEach(v => (vals[f] = vals[f] || new Set()).add(v)); }));
  const rank = k => { const i = spec.values.order.indexOf(k); return i < 0 ? spec.values.order.length : i; };
  const f = Object.keys(vals).filter(k => vals[k].size >= spec.screen.least && vals[k].size < things.length).sort((a, b) => rank(a) - rank(b) || vals[a].size - vals[b].size || a.localeCompare(b))[0];
  return f ? { f, values: [...vals[f]].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) } : null;
}

/* ONE WAY OUT: the whole screen as one string, drawn once. Path, then one row, then things, each one pill. */
function render(spec, things, path) {
  const W = spec.words, pill = (a, body, on) => '<button class="pill' + (on ? ' on' : '') + '" ' + a + '>' + body + '</button>';
  const shelf = id => (kindOf(id) || {}).shelf;
  const head = [pill('data-go="0"', esc(W.home), !path.length)].concat(path.map((p, i) => pill('data-go="' + (i + 1) + '"', esc(i ? (p.v == null ? W.any : p.v) : shelf(p.v)), true)));
  if (S.open) head.push(pill('data-go="' + (path.length + 1) + '"', esc(S.open.name), true));
  if (S.busy) head.push('<span class="pill">' + esc(W.wait) + '</span>');
  const view = inView(things, path), row = S.open ? null : nextRow(spec, path.length ? view : things, path);
  const rowHtml = row ? (row.f ? [pill('data-pick=""', esc(W.any))] : []).concat(row.values.map(v => pill('data-pick="' + esc(v) + '"', esc(row.f ? v : shelf(v))))) : [];
  const card = (t, inner) => '<div class="pill thing"' + (t.open ? '' : ' data-open="' + esc(t.id) + '"') + '><b>' + esc(t.name) + '</b>' + t.lines.map(l => '<div>' + esc(l) + '</div>').join('') + (inner || '') + '</div>';
  let body;
  if (!path.length) body = [S.user ? pill('data-out', esc(W.signOut + ' ' + S.user[spec.backend.signed.handle])) : '<form class="pill thing" data-sign><input name="who" placeholder="' + esc(W.handle) + '" autocomplete="username"><input name="pin" type="password" inputmode="numeric" placeholder="' + esc(W.pin) + '" autocomplete="current-password">' + pill('type="submit"', esc(W.signIn)) + (S.said ? '<div>' + esc(S.said) + '</div>' : '') + '</form>'];
  else if (S.open) body = S.items.map(t => card(t, answerHtml(t)));
  else body = view.slice(0, spec.screen.most).map(t => card(t, docketHtml(t)));
  return '<nav class="row">' + head.join('') + '</nav>' + (rowHtml.length ? '<nav class="row">' + rowHtml.join('') + '</nav>' : '') + '<main>' + body.join('') + '</main>';
}
const docketKey = t => t.raw.kind + ':' + text(first(t.raw, S.spec.backend.docket.key));
function docketHtml(t) {
  if (!S.user || t.kind === S.spec.kinds.find(k => k.source.at === S.spec.backend.docket.held).id) return '';
  const k = docketKey(t), on = k in S.held ? S.held[k] : [].concat(S.payload[S.spec.backend.docket.held] || []).some(x => text(x[S.spec.backend.docket.by]) === k);
  return '<button class="pill' + (on ? ' on' : '') + '" data-docket="' + esc(t.id) + '">' + esc(S.spec.words.docket) + '</button>';
}
function answerHtml(t) {
  const W = S.spec.words, tr = S.tried[t.id];
  return (t.words ? '<div class="words">' + t.words + '</div>' : '') + (t.answer == null ? '' : '<form data-answer="' + esc(t.id) + '"><input name="a" placeholder="' + esc(W.answer) + '" value="' + esc(tr ? tr.typed : '') + '"><button class="pill" type="submit">' + esc(W.mark) + '</button>' + (tr ? '<div>' + tr.got + ' ' + esc(W.of) + ' ' + tr.of + '</div>' : '') + '</form>');
}

/* A HTML OF THE SITE'S OWN, without what could run. because: should.safe */
const safe = h => text(h).replace(/<(script|iframe|object|style)[\s\S]*?<\/\1>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|\S+)/gi, '').replace(/javascript:/gi, '');

/* A PAPER OPENED: its questions from its slice, their words from its generated file or the backend's item door. */
async function openPaper(t) {
  const O = kindOf(t.kind).open; if (!O) return;
  S.open = t; S.items = []; S.busy++; paint();
  const ix = await file(kindOf(t.kind).source.url), r = t.raw;
  const sl = [].concat(ix[O.index] || []).filter(s => Object.keys(O.match).every(f => first(r, O.match[f]) === '' || text(s[f]) === '' || O.match[f].some(g => text(r[g]) === text(s[f]))));
  const rows = [];
  for (const s of sl) { const d = await file('../' + s[O.file]); [].concat(at(d, O.rows) || []).forEach(q => { if (text(q[O.by]) === text(r[O.by])) rows.push(q); }); }
  const gen = at(ix[O.gen], r[O.by]), wire = q => O.wire + q[O.id];
  let words = {};
  if (gen) { const g = (await file('../' + gen)) || {}; rows.forEach(q => { words[wire(q)] = g[q[O.id]]; }); }
  else if (rows.length) { const d = await api(Object.assign({}, O.ask, { ids: rows.map(wire) })); words = (d && d[O.items]) || {}; }
  if (S.open !== t) return;
  S.items = rows.map(q => { const w = words[wire(q)] || {}, A = O.answer;
    return { id: wire(q), name: O.name.say.replace('{}', O.name.from.map(f => text(q[f])).join('')), lines: [], open: true, raw: q,
      words: O.words.map(f => safe(w[f])).join(''), answer: w[A.key] == null ? null : w, marks: +q[A.marks] || 1 }; });
  S.busy--; paint();
}
/* MARKED BY CODE ONLY (keeper: no AI marking): the stored key and accepts, else the scheme's points (js/mark-levels.js). */
const plain = s => text(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase().replace(/[\s.]+/g, ' ').trim();
function mark(t, typed) {
  const A = kindOf(S.path[0].v).open.answer, w = t.answer, keys = [w[A.key]].concat(text(w[A.accept]).split(A.or)).map(plain).filter(Boolean);
  if (keys.includes(plain(typed))) return { got: t.marks, of: t.marks };
  const sch = typeof markScheme_ === 'function' && markScheme_(w[A.key], t.marks);
  if (sch) { const m = markByScheme_(sch, typed, ''); return { got: m.marks, of: m.of }; }
  return { got: 0, of: t.marks };
}

/* THE BACKEND, as the old site asks it. */
const api = b => { S.busy++; return fetch(S.api, { method: 'POST', body: JSON.stringify(Object.assign({}, b, S.user && S.user[S.spec.backend.signed.token] ? { token: S.user[S.spec.backend.signed.token] } : {})) })
  .then(r => (r.ok ? r.json() : null)).catch(() => null).finally(() => { S.busy--; }); };
async function loadPayload() {
  const G = S.spec.backend.signed, Q = S.spec.backend.query, q = S.user ? '?' + Q.who + '=' + encodeURIComponent(S.user[G.who] || '') + '&' + Q.token + '=' + encodeURIComponent(S.user[G.token] || '') + '&' : '?';
  S.payload = (await getJson(S.api + q + '_=' + Date.now())) || {};
  await gather(); paint();
}

function paint() { if (typeof document === 'object') document.getElementById('site').innerHTML = render(S.spec, S.things, S.path); }

const DO = {
  go: el => { const n = +el.dataset.go; if (n <= S.path.length) { S.path = S.path.slice(0, n); S.open = null; } paint(); },
  pick: el => { const v = el.dataset.pick, row = nextRow(S.spec, S.path.length ? inView(S.things, S.path) : S.things, S.path);
    S.path.push(row.f ? { f: row.f, v: v === '' ? null : v } : { f: '', v }); paint(); },
  open: el => { const t = S.things.find(x => x.id === el.dataset.open); if (t) openPaper(t); },
  out: () => { S.user = null; try { localStorage.removeItem(S.spec.backend.user); } catch (e) { /* none */ } loadPayload(); },
  docket: el => { const t = S.things.find(x => x.id === el.dataset.docket), D = S.spec.backend.docket, k = docketKey(t);
    S.held[k] = !(docketHtml(t).includes(' on"')); paint();
    api({ action: D.action, mode: D.mode, [D.item]: k, [D.words]: t.name }).then(paint); }
};
const SUBMIT = {
  sign: async f => { const B = S.spec.backend.signIn, who = f.who.value.trim(), b = { action: B.action, [B.pin]: f.pin.value };
    B.who.forEach(k => { b[k] = who; }); S.said = ''; paint();
    const d = await api(b);
    if (!d || !d[B.ok]) { S.said = (d && d[B.error]) || S.spec.words.notMatched; paint(); return; }
    S.user = d; try { localStorage.setItem(S.spec.backend.user, JSON.stringify(d)); } catch (e) { /* this visit only */ }
    loadPayload(); },
  answer: f => { const t = S.items.find(x => x.id === f.dataset.answer), typed = f.a.value, m = mark(t, typed), K = S.spec.backend.keep;
    S.tried[t.id] = Object.assign({ typed }, m); paint();
    if (S.user) api({ action: K.action, [K.personId]: S.user[S.spec.backend.signed.who], sent: Date.now(), items: [{ id: 's' + Date.now(), key: t.id, answer: typed, verdict: m.got >= m.of ? 'right' : 'wrong', at: Date.now(), label: S.open.name + ' ' + t.name }] }); }
};

async function start() {
  S.spec = await getJson(SPEC_URL);
  const src = await fetch(S.spec.backend.from).then(r => r.text()).catch(() => '');
  S.api = (new RegExp(S.spec.backend.find).exec(src) || [''])[0];
  try { S.user = JSON.parse(localStorage.getItem(S.spec.backend.user) || 'null'); } catch (e) { S.user = null; }
  const L = S.spec.look, st = document.documentElement.style;
  Object.keys(L).forEach(k => st.setProperty('--' + k, L[k]));
  document.addEventListener('click', e => { const el = e.target.closest('[data-go],[data-pick],[data-docket],[data-out],[data-open]');
    if (!el) return;
    const k = Object.keys(DO).find(n => el.dataset[n] !== undefined); if (k) DO[k](el); });
  document.addEventListener('submit', e => { e.preventDefault(); const k = Object.keys(SUBMIT).find(n => e.target.dataset[n] !== undefined); if (k) SUBMIT[k](e.target); });
  paint(); await gather(); paint(); loadPayload();
}
if (typeof module === 'object') module.exports = { intake, render, nextRow, inView, sourceRows, S };
else start();
