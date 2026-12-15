/* @family. — js/shared-text.js ANSWER CELLS, CHARACTER REFERENCES AND RULES: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once */
/* Numbers this module reads: a hex entity's base, and a new id's base and the digits of its random tail. § */
const TEXT_ = { hex: 16, idBase: 36, idTail: 4 };
/* ---------- from js/find-cells.js ---------- */
/* ---------- A GRID OR TABLE WITH BLANKS IS ANSWERED IN THE ONE BOX, ITS PARTS IN ORDER (359; owner, 22 Nov) */
/* `cells` READ: one entry a blank, in reading order -- `{ label, ways }`, and `ways` empty for a blank not asked. */
/* THE NAMED CHARACTER REFERENCES THE SITE'S TEXT USES (WHATWG HTML), one table for cards, attributes and cells. because: world:standards */
/* AN ENTITY REFERENCE (&rsquo; &#8217; &#x2019;); no g, each use derives its own. */
const HTML_ENTITY_REF_RE = /&(#x[0-9a-f]+|#\d+|[a-z]+);/i;
const HTML_ENT = { frasl: '\u2044', times: '\u00d7', pi: '\u03c0', minus: '\u2212', ne: '\u2260', nbsp: '\u00a0', plusmn: '\u00b1', radic: '\u221a',
  rho: '\u03c1', theta: '\u03b8', lambda: '\u03bb', infin: '\u221e', lt: '<', gt: '>', amp: '&', hellip: '\u2026', rarr: '\u2192', prime: '\u2032',
  int: '\u222b', asymp: '\u2248', cup: '\u222a', cap: '\u2229', mu: '\u03bc', sigma: '\u03c3', epsilon: '\u03b5', alpha: '\u03b1', phi: '\u03c6',
  omega: '\u03c9', tau: '\u03c4', Delta: '\u0394', Phi: '\u03a6', rsquo: '\u2019', lsquo: '\u2018', delta: '\u03b4', Omega: '\u03a9', Sigma: '\u03a3', eta: '\u03b7', gamma: '\u03b3', beta: '\u03b2', nu: '\u03bd', psi: '\u03c8', ndash: '\u2013', le: '\u2264', ge: '\u2265', deg: '\u00b0', frac12: '\u00bd', divide: '\u00f7', quot: '"', apos: "'",
  rdquo: '\u201d', ldquo: '\u201c', mdash: '\u2014', pound: '\u00a3', micro: '\u00b5' };
function cellsOf_(x) {
  /* an HTML entity (`&rsquo;`) is its character first, so its `;` never splits a blank; a label is up to 60 characters (17 Nov) */
  const raw = String((x && x.cells) || '').replace(new RegExp(HTML_ENTITY_REF_RE.source, 'gi'), (m, e) => e[0] === '#'
    ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? TEXT_.hex : 10))
    : (HTML_ENT[e] || HTML_ENT[e.toLowerCase()] || m)).replace(/\u00a0/g, ' ').trim();
  if (!raw) return [];
  return raw.split(';').map((c, i) => {
    const m = /^\s*([^=|]{1,60}?)\s*=\s*(.*)$/.exec(c);
    const ways = (m ? m[2] : c).trim();
    return { label: m ? m[1].trim() : String(i + 1), ways: ways === '-' ? '' : ways };
  });
}
/* ---------- from js/rules.js ---------- */
/* ONE SHAPE, whatever arrived: `{ set: {id: 'universal'}, hist: [{id, was, to, at}] }`, known unlocked ids only. the backend runs this file; core.gs `rulesClean_` wraps it. */
function rulesSane_(v) {
  let o = v;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { return null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const set = {}, s = o.set && typeof o.set === 'object' ? o.set : {};
  Object.keys(s).forEach(k => { const r = RULE_OF_(k); if (r && !r.lock && s[k] === 'universal') set[k] = 'universal'; });
  const ok = x => x === 'exception' || x === 'universal';
  const hist = (Array.isArray(o.hist) ? o.hist : []).filter(h => h && RULE_OF_(h.id) && !RULE_OF_(h.id).lock && ok(h.was) && ok(h.to))
    .slice(-SHARED_SETTINGS.limits.rulesHistMax).map(h => ({ id: String(h.id), was: h.was, to: h.to, at: String(h.at || '').slice(0, new Date(0).toISOString().length) })); // because: world:standards (an ISO 8601 instant)
  return { set: set, hist: hist };
}

/* ONE ID FORMAT (owner, 3 Dec): every new record's id comes from here, on both sides: its prefix, the time, a count within this run and a
   random tail, so two made in one millisecond are never the same id. Ids already stored keep their old forms and are read as they are;
   no stored id is renamed, and no id is shown. tools/one-id.js keeps every other id maker out. because: should.once */
let NEW_ID_N_ = 0;
function newId_(prefix) { return (prefix || '') + Date.now().toString(TEXT_.idBase) + (NEW_ID_N_++).toString(TEXT_.idBase) + Math.floor(Math.random() * Math.pow(TEXT_.idBase, TEXT_.idTail)).toString(TEXT_.idBase); }
