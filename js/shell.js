/* @family. — js/shell.js THE SHELL (owner, 1 Dec: chop the trunk): every kind's records from the payload (its own name or its sheet's tab,
   kinds.json), as `sees_` allows (access.js); the next question by `nextFacet` and each card's fields by `fieldPart_` (view.js). Nothing else. because: small */
const STUFF = { filters: [] };
let AT = 'stuff';
const KINDS_ = () => ITEM_KINDS.kinds || {};
const kindMap_ = () => ({});
const kindOf_ = x => (KINDS_()[x && x.kind] || {}).find || {};
/* EVERY RECORD THE VIEWER MAY SEE: a kind's rows are DATA[<kind>s] or DATA[<its sheet tab>]. */
function stuffItemsBuild_() {
  const out = [];
  Object.keys(KINDS_()).forEach(k => {
    const K = KINDS_()[k], rows = DATA[k + 's'] || DATA[(K.sheet || {}).tab];
    if (Array.isArray(rows)) rows.forEach(r => { const x = Object.assign({}, seenRow_(r, k), { kind: k }); if (sees_(x)) out.push(x); });
  });
  return out;
}
/* THE QUESTIONS Find may ask, in kinds.json's facet order (because: derived); a record answers by its field (the kind's own label for `kindLabel`). */
const facetOrder_ = () => (ITEM_KINDS.facets || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
const facetOwn_ = (f, x) => { const v = f.field === 'kindLabel' ? kindOf_(x).label : x[f.field];
  return (Array.isArray(v) ? v : [v]).filter(s => s != null && s !== '' && typeof s !== 'object').map(String); };
const facetValues = (items, f) => [...new Set([].concat(...items.map(x => facetOwn_(f, x))))];
const facetWhy_ = () => '';
const writingWeights_ = items => items.map(() => 1);
const kept_ = items => items.filter(x => STUFF.filters.every(f => facetOwn_({ field: f.field }, x).indexOf(f.value) !== -1));
/* A CARD: its name, then every other field as `fieldPart_` draws it. */
const card_ = x => '<article class="card"><h3>' + esc(x.name || x.full_name || x.id || x.kind) + '</h3>'
  + Object.keys(x).map(p => fieldPart_(p)(x, null, x.kind)).filter(Boolean).map(b => '<p>' + esc(b.text) + '</p>').join('') + '</article>';
function paint() {
  const s = document.getElementById('s-stuff');
  if (!s) return;
  const asking = !USER && SIGN.step !== 'guest';
  const items = asking ? [] : kept_(stuffItemsBuild_()), f = items.length > 1 ? nextFacet(items) : null;
  s.innerHTML = signRow_()
    + (STUFF.filters.length ? '<p class="chips">' + STUFF.filters.map((x, i) => '<button type="button" data-do="unfilter" data-i="' + i + '">' + esc(x.value) + ' ×</button>').join(' ') + '</p>' : '')
    + (f ? '<p class="chips"><b>' + esc(f.label || f.field) + '</b> ' + facetValues(items, f).map(v => '<button type="button" data-do="filter" data-f="' + esc(f.field) + '" data-v="' + esc(v) + '">' + esc(v) + '</button>').join(' ') + '</p>' : '')
    /* the first screenful only, so a phone draws at once. because: small */
    + items.slice(0, 50).map(card_).join('');
}
const go = () => paint();
const DO_ = {
  'sign-guest': () => { SIGN.step = 'guest'; paint(); },
  'sign-restart': () => { SIGN.step = ''; SIGN.pin = []; paint(); },
  'sign-digit': el => signDigit_(el.dataset.d),
  signout: () => signOut_(),
  filter: el => { STUFF.filters.push({ field: el.dataset.f, value: el.dataset.v }); paint(); },
  unfilter: el => { STUFF.filters.splice(Number(el.dataset.i), 1); paint(); },
};
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-do]'); if (el && DO_[el.dataset.do]) DO_[el.dataset.do](el); });
document.addEventListener('DOMContentLoaded', () => { paint(); load(); });
