/* @family. — js/shared-marking.js MARKING AN ANSWER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once */
/* ---------- from js/find-marking.js ---------- */
/* THE STATUSES ARE THE ONES words.json names (`status-<id>`). because: word:derive (least work: code does it, not a person) */
/* THE MARKER'S OWN MEASURES, ONE TABLE (owner, 14 Dec: a module's numbers named once): `probes` and `algProbes` the points two
   expressions are compared at (odd, unround values no two different forms share), `skew` the step each further variable is moved by
   so no two take the same value, `maxTerms` the most terms an expansion may grow to, `maxDivisorsOf` the largest number whose divisors
   are listed. */
const MARKING_ = { probes: [[1.37, 0.71, 2.3], [2.19, 1.53, 0.41], [0.63, 3.07, 1.9], [3.41, 0.29, 2.77], [1.11, 2.47, 0.83]], algProbes: [1.37, -0.71, 2.3, 0.41, -1.93, 3.07, 0.83, -2.47, 1.61, 2.89, -0.37, 1.13], skew: 0.173, maxTerms: 500, maxDivisorsOf: 1e6, algKids: ['a', 'b', 'e'], parts: ['a', 'b', '(a)', 'i', 'ai', '(i)'] };
const statusIds_ = () => Object.keys(WORDS_FILE).filter(k => /^status-/.test(k)).map(k => k.slice('status-'.length));
/* THE ONE MARK RESULT: marks of outOf, the verdict they make, one line why. A `state` (empty | wait | unmarked) means nothing was marked. */
function markResult_(marks, outOf, why, more) {
  const m = Math.max(0, Number(marks) || 0), of = Math.max(0, Number(outOf) || 0);
  const verdict = more && more.state === 'unmarked' ? 'attempted' : (more && more.state) || !of ? 'untried' : m >= of ? 'right' : m > 0 ? 'part' : 'wrong';
  return Object.assign({ marks: m, outOf: of, verdict, why: String(why || '').split('\n')[0] }, more || {});
}
/* ANY STORED VERDICT (`right`, `wrong`, `rule:n/m`, `sent`, nothing) or a mark result -> its statusIds_ id */
function statusOf_(v) {
  if (v && typeof v === 'object') return statusIds_().includes(v.verdict) ? v.verdict : 'untried';
  const r = verdictOf_(v);
  return r ? r.verdict : 'untried';
}
const statusWord_ = v => text_('status-' + (statusIds_().includes(v) ? v : statusOf_(v)));
/* AND READ BACK: a stored verdict as the one shape. No AI marks anything (owner: all marking is mechanical), so no AI verdict is read. */
function verdictOf_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'wrong') return markResult_(t === 'right' ? 1 : 0, 1, '', { method: 'dogma' });
  if (t === 'sent') return markResult_(0, 0, '', { method: 'unmarked', state: 'unmarked' });
  const m = /^rule:(\d{1,3})\/(\d{1,3})$/.exec(t);
  if (!m) return null;
  return markResult_(+m[1], +m[2], '', { method: 'rules' });
}
/* HOW MUCH IS DONE (owner, 5 Dec: not done, part done, done), the one rule every screen and the backend read: a stored verdict as 0 to 1. A tick,
   a reading or a prayer said (`sent`) and a right answer are 1; marks are scored over available (1 of 2 is 0.5); taken back, forgotten, wrong or
   nothing is 0. The done record holds the verdict; this is what it means, said once. because: should.once+owner */
function doneShare_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'sent') return 1;
  const r = verdictOf_(t);
  return r && r.outOf > 0 ? Math.min(1, r.marks / r.outOf) : 0;
}
/* AN OCCURRENCE'S OUTCOME IS WHAT WAS TYPED IN ITS ONE PILL (owner, 9 Dec): no attendance feature. The whole entry, trimmed, any case, read
   against settings `outcomes` (done, cancelled late, absent: done 1 of 1; cancelled: recorded, not done); anything else is a private note.
   { word, verdict }: word '' for a note; the verdict is what the one attempt row stores. because: should.once+owner */
function outcomeOf_(typed) {
  const O = (SHARED_SETTINGS.outcomes || {}), w = String(typed == null ? '' : typed).trim().replace(/\s+/g, ' ').toLowerCase();
  return Object.prototype.hasOwnProperty.call(O, w) ? { word: w, verdict: O[w] } : { word: '', verdict: 'said' };
}
/* DONE IS A MARK (owner, 9 Dec): every attempt is a score out of a total, the same for everything; a plain task is worth 1 mark and done
   scores 1 of 1, a question its marks of its total. A stored verdict as { got, of } (a tick or a right answer 1 of 1, a wrong one 0 of 1,
   marks as scored); null when nothing stands (sent unmarked on a question is read by its marker; taken back or forgotten). because: should.once+owner */
function doneScore_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'sent') return { got: 1, of: 1 };
  const r = verdictOf_(t);
  return r && r.outOf > 0 ? { got: r.marks, of: r.outOf } : null;
}
/* THE ENTITIES THE SITE'S MARKING DECODES, ONE TABLE AND ONE DECODER (owner, 9 Dec): each entity's character, and the set each reader decodes
   (cell: a scheme cell as markNorm_ reads it, the characters a child types; text: js/mark-levels.js markLines_, words for reading), in one
   pass, so an "&amp;" never makes a second entity. because: should.once */
const MARK_ENTITIES_ = { radic: '√', deg: '°', times: '×', divide: '÷', pi: 'π', pound: '£', euro: '€', minus: '−', lt: '<', gt: '>', amp: '&', nbsp: ' ', frasl: '⁄', plusmn: '±', le: '≤', ge: '≥', frac12: '½', frac14: '¼', frac34: '¾',
  quot: '"', '#39': "'", rsquo: "'", lsquo: "'", ndash: '–', hellip: '…' };
const MARK_ENTITY_SETS_ = { cell: 'radic deg times divide pi pound euro minus lt gt amp nbsp frasl plusmn le ge frac12 frac14 frac34 ndash hellip', text: 'nbsp amp quot #39 rsquo lsquo' };
const markEntityRe_ = set => new RegExp('&(' + MARK_ENTITY_SETS_[set].split(' ').join('|') + ');', 'g'); /* made per call: no state kept between requests */
const markEntity_ = (m, k) => MARK_ENTITIES_[k];
/* ---------- MARKING IT § */
function markNorm_(s) {
  return String(s == null ? '' : s)
    /* A FRACTION KEPT AS THE PAPER'S MARKER (⟦f:3␟12⟧, tools/lib/paper-maths.js) IS ITS TOP OVER ITS BOTTOM, 3/12 (maths audit, 1 Jan: 1906-2F-2 scored 3/12 0) */
    .replace(/\u27e6f:([^\u241f\u27e7]*)\u241f([^\u27e7]*)\u27e7/g, '$1/$2')
    /* A KEY'S DECIMALS MAY BE WRITTEN OR NOT, 314(.00) (maths audit, 1 Jan: 2306-3F-7 and 2311-2F-14 gave "0" full marks, the bracket read as an
       answer of its own): it is the number, 314; 314.00 is still that number. tools/checks/mark-equation.js */
    .replace(/(\d)\s*\(\s*\.0+\s*\)/g, '$1')
    /* AND A DECIMAL'S TRAILING ZERO MAY BE WRITTEN OR NOT, 23.6(0) (live, 2 Jan: 2306-3F-7 still gave "0" full marks): 23.6 */
    .replace(/(\d\.\d+)\s*\(\s*0+\s*\)/g, '$1')
    /* A RAISED POWER WRITTEN AS MARKUP IS THE POWER THE KEYPAD TYPES (10<sup>-1</sup> is 10^-1; gen-mark: its value was read as 10, so
       1.3 × 10^0 scored against 1.3 × 10<sup>-1</sup>); a fraction's raised top (<sup>3</sup>&frasl;<sub>4</sub>) stays a fraction */
    .replace(/<sup>\s*([^<]*?)\s*<\/sup>(?!\s*(?:&frasl;|\/|\u2044))/gi, '^$1')
    /* ONLY A REAL TAG IS A TAG. § */
    .replace(/<\/?[a-z][a-z0-9]*(?=[\s\/>])[^>]*>/gi, ' ')
    /* AND THE ENTITIES A CELL IS WRITTEN IN ARE THE CHARACTERS A CHILD TYPES. § */
    .replace(markEntityRe_('cell'), markEntity_)
    /* WHAT A PASTE OR A PHONE'S SMART PUNCTUATION ADDS (508): invisible characters go, curly quotes are straight, full-width digits are digits. */
    .replace(MARK_INVIS, '')
    .replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/[\uff10-\uff19]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xff10 + '0'.charCodeAt(0)))
    .toLowerCase()
    /* A LINE BREAK OR A SEMICOLON BETWEEN VALUES IS THE LIST'S COMMA (R2): 3⏎4 and 3; 4 are "3, 4". */
    .replace(/\s*[\r\n;]+\s*/g, ', ').replace(/^[,\s]+|[,\s]+$/g, '')
    .replace(/[−–—]/g, '-')          /* minus, en dash, em dash */
    /* A DECIMAL WITH NO LEADING 0 IS THE SAME NUMBER: the keypad has a '.' key, so .5 is 0.5 (R2). */
    .replace(/(^|[^\d.)a-z])\.(?=\d)/g, '$10.')
    /* ONE SPELLING PER UNIT (R2): MARK_SYNONYMS below; superscript powers are ^2 ^3, as the keypad writes them. */
    .replace(/(\d)\s*(degrees?|deg|per\s?cent|percent)(?![a-z])/g, (m, d, u) => d + MARK_SYNONYMS[u.replace(/\s/g, '')])
    .replace(/[⁰¹²³⁴-⁹⁻]+/g, m => '^' + [...m].map(c => MARK_SUPS[c]).join(''))
    .replace(/[£$€]/g, '')
    /* A THOUSANDS SEPARATOR IS A COMMA, A SPACE, OR A THIN SPACE, and which one you get depends on who printed the paper. § */
    .replace(/(\d)[,\u2009\u00a0 ](?=\d\d\d\b)/g, '$1')
    /* A FRACTION HAS FOUR SPELLINGS AND A CHILD TYPES ONE OF THEM. § */
    .replace(MARK_FRASL, '/')
    .replace(/[\u00bc\u00bd\u00be\u2150-\u215e]/g, c => ' ' + {
      '\u00bc': '1/4', '\u00bd': '1/2', '\u00be': '3/4', '\u2150': '1/7', '\u2151': '1/9',
      '\u2152': '1/10', '\u2153': '1/3', '\u2154': '2/3', '\u2155': '1/5', '\u2156': '2/5',
      '\u2157': '3/5', '\u2158': '4/5', '\u2159': '1/6', '\u215a': '5/6', '\u215b': '1/8',
      '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8' }[c] + ' ')
    .replace(/\s*\/\s*/g, '/')
    /* ---------- WHAT THE MATHS KEYPAD WRITES, WHICH IS A BRACKET ROUND EVERY SLOT § */
    .replace(/sqrt\s*/g, '√').replace(/(^|[^a-z])root\s*(?=[\d(])/g, '$1√')
    .replace(MARK_PI, '$1π')
    .replace(/(\d)\s+(?=[√π])/g, '$1')
    /* the mixed-number key's whole box: (2) (1)/(3) is 2 1/3 */
    .replace(/(^|[^\w)])\((-?\d+)\)\s+(?=\(?\d+\)?\/)/g, '$1$2 ')
    .replace(/([√^])\((-?[a-z0-9.π]+)\)/g, '$1$2')
    .replace(/\((-?√?[a-z0-9.π]+(?:\^-?[a-z0-9.π]+)?)\)(?=\/)/g, '$1')
    .replace(/([\/^√])\((-?√?[a-z0-9.π]+)\)/g, '$1$2')
    /* AND THE SPACES ROUND A COLON, FOR THE SAME REASON ONE LINE UP. § */
    .replace(/\s*:\s*/g, ':')
    /* ---------- AND ROUND AN OPERATOR, WHICH IS THE COLON RULE FOR A THIRD CLASS OF CHARACTER § */
    .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '!=')
    .replace(/\*/g, '×').replace(/([\d²³¹⁰⁴-⁹])\s*x\s*(?=\d)/g, '$1×')
    .replace(/\s*([-+×÷=<>!])\s*/g, '$1')
    .replace(/\band\b|&/g, ',')
    /* ONE SPACE AFTER A LIST'S COMMA, NONE BEFORE: (3,7) is (3, 7) as the key writes it (gen-mark) */
    .replace(/\s*,\s*/g, ', ')
    .replace(/[.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    /* A TICK IS A TICK HOWEVER IT IS TYPED (owner, 18 Nov: a student's √ in a tick-or-cross table was marked wrong): the
       keypad's √ alone, ✔ or ☑ is ✓; ✘ or × alone is ✗. Only a whole answer or cell, so √9 stays a root. */
    .replace(/^[√✔☑]$/, '✓').replace(/^[✘×]$/, '✗');
}
/* what marking reads in more than one place, said once: invisible characters, a fraction slash, pi spelt out, the plain tags a key is
   written in, the first character of an algebra atom, and the parts of an algebra tree that hold a tree */
const MARK_INVIS = /[\u200b-\u200d\u2060\ufeff\u00ad]/g, MARK_FRASL = /[\u2044\u2215]/g, MARK_PI = /(^|[^a-z])pi(?![a-z])/g, MARK_TAGS = /<\/?(?:i|b|em|strong|p|br)\b[^>]*>/g, MARK_ATOM = /^[\d.a-zπ(√]/, ALG_KIDS = MARKING_.algKids;
/* A RAISED RUN IS A POWER, 10⁻¹⁴ as 10^-14 and 10²³ as 10^23, as the keypad stores it. */
const MARK_SUPS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
/* The words a unit is spelt in, each to the one symbol markNorm_ keeps (the SI Brochure's names and symbols). because: world:standards */
const MARK_SYNONYMS = { degree: '°', degrees: '°', deg: '°', percent: '%' };
/* ---------- A TYPED ANSWER AGAINST ITS KEY AND ACCEPTS (owner, 4 Dec: "6.93 cm (√48)" was marked 0 of 3): each form the scheme gives (the key's
   own parts, its value and the exact form in brackets, and each accept) is looked for in the answer, units aside: a number equal to it, a
   number inside a `rule: … each over A, each under B` range, or an exact form (√48, 4√3) standing on its own anywhere, brackets too. Right or
   wrong only: no method marks. because: owner */
/* A UNIT AFTER A NUMBER OR A MULTIPLE OF π (7π cm², 52 km/h, 9.8 m/s^2, 3 kg/m^3, 0.1 mol/dm^3, 50 kJ): one unit, or one per another (generated keys, gen-mark). */
const MARK_UNIT = /([\dπ])\s*(?:mm|cm|dm|km|m|kg|mg|g|ml|l|cl|s|ms|min|mins|h|hrs?|°c|°|%|p|mph|mol|kj|kpa|hz|kw|kwh)(?:\^[23])?(?:\/(?:mm|cm|dm|m|km|kg|g|l|ml|s|min|h|hr|mol)(?:\^[23])?)?(?![a-z0-9])/g;
const markBare_ = s => markNorm_(s).replace(MARK_UNIT, '$1').replace(/\s+/g, ' ').trim();
/* A UNIT TYPED IS PART OF THE ANSWER (audit, 30 Dec: "5 g" scored for "5 kg"): typing the key's unit or leaving it out scores the same
   (owner, 24 Dec), but another unit is another answer. The units a text writes on its numbers, each by its one spelling (mins is min, hr is h,
   °C is °). tools/checks/wrong-awards.js */
const MARK_UNIT_ONE_ = { mins: 'min', hr: 'h', hrs: 'h', '°c': '°' };
const markUnitsOf_ = s => [...markNorm_(s).matchAll(MARK_UNIT)].map(m => m[0].slice(m[1].length).trim().replace(/^[a-z°%]+/, u => MARK_UNIT_ONE_[u] || u));
const markUnitOther_ = (given, alts) => { const G = markUnitsOf_(given), K = [].concat(...alts.filter(a => !/^\s*rule:/i.test(a)).map(markUnitsOf_)); return G.length > 0 && K.length > 0 && !G.some(u => K.indexOf(u) !== -1); };
/* the plain numbers an answer says, not a part of a root, power, fraction, ratio or list of digits. */
const MARK_NUM_RE_ = /-?\d+(?:\.\d+)?/; /* a number as typed */
const markNums_ = g => { const out = [], re = new RegExp(MARK_NUM_RE_.source, 'g'); let m;
  while ((m = re.exec(g))) { const b = g[m.index - 1] || '', a = g[re.lastIndex] || ''; if (!/[√^\/:\d.a-z]/.test(b) /* m7 is a term, not 7 */ && !/[\/:^√\d.a-z]/.test(a)) out.push(+m[0]); } return out; };
const markHas_ = (g, f) => { let i = g.indexOf(f); while (i !== -1) { const b = g[i - 1] || '', a = g[i + f.length] || '';
    if (!/[\w.√^\/]/.test(b) && !/[\w.^\/]/.test(a)) return true; i = g.indexOf(f, i + 1); } return false; };
/* ---------- AN EXPRESSION THE SCHEME ACCEPTS IN ANY EQUIVALENT FORM (`rule: expr E` or `rule: eqn E`, the scheme's "oe"; owner, 7 Dec: the
   site's own keys must score themselves): the typed expression and E are read as algebra (implicit multiplication, × ÷ / ^ √ π, brackets)
   and compared by value at several points, so 4x - 3, -3 + 4n and 4×n - 3 are all 4n - 3. A key with no left side takes any name written
   before an = (uₙ = 4n - 3, T = 4n - 3); a key's own left side must be the same letter or left off. With one letter on each side the letter is
   free (the scheme's "any letter counts"). `nobracket` (a scheme asking to expand) refuses a bracket. because: owner */
function markExprRead_(s) {
  const src = markNorm_(s).replace(/\s+/g, ' '), T = [], re = /\s*(\d+(?:\.\d+)?|\.\d+|[a-zπ]|[-+×÷/^()√])/gy; let m, at = 0;
  while (at < src.length) { re.lastIndex = at; m = re.exec(src); if (!m) return null; T.push(m[1]); at = re.lastIndex; if (/^\s*$/.test(src.slice(at))) break; }
  let i = 0;
  const peek = () => T[i], atom0 = t => t != null && MARK_ATOM.test(t);
  const expr = () => { let L = term(); if (!L) return null; while (peek() === '+' || peek() === '-') { const o = T[i++], R = term(); if (!R) return null; const A = L; L = o === '+' ? v => A(v) + R(v) : v => A(v) - R(v); } return L; };
  const term = () => { let L = unary(); if (!L) return null;
    while (peek() === '×' || peek() === '÷' || peek() === '/' || atom0(peek())) { const o = atom0(peek()) ? '×' : T[i++], R = unary(); if (!R) return null; const A = L; L = o === '×' ? v => A(v) * R(v) : v => A(v) / R(v); } return L; };
  const unary = () => { if (peek() === '-') { i++; const R = unary(); return R && (v => -R(v)); } if (peek() === '+') { i++; return unary(); } return power(); };
  const power = () => { const B = atom(); if (!B) return null; if (peek() !== '^') return B; i++; const E = unary(); return E && (v => Math.pow(B(v), E(v))); };
  const atom = () => { const t = T[i++];
    if (t == null) return null;
    if (/^[\d.]/.test(t)) { const n = +t; return () => n; }
    if (t === 'π') return () => Math.PI;
    if (/^[a-z]$/.test(t)) return v => v[t];
    if (t === '√') { const R = power(); return R && (v => Math.sqrt(R(v))); }
    if (t === '(') { const E = expr(); if (T[i++] !== ')') return null; return E; }
    return null; };
  const f = expr();
  return f && i === T.length ? { f, vars: [...new Set(T.filter(t => /^[a-z]$/.test(t)))] } : null;
}
function markExprSame_(given, rule) {
  const m = /^\s*rule:\s*(?:expr|eqn)\s+(.*)$/i.exec(rule); if (!m) return false;
  const flags = m[1].split(/\s*,\s*/), body = flags[0] /* the expression, then its words (nobracket, parallel, …): an expression has no comma */, nobr = flags.slice(1).some(f => /nobracket/i.test(f));
  const side = s => { const p = String(s).split('='); return p.length === 2 ? { lhs: markNorm_(p[0]).replace(/[\s_]/g, ''), rhs: p[1] } : p.length === 1 ? { lhs: '', rhs: p[0] } : null; };
  const K = side(body), G = side(String(given).split('\n')[0]); if (!K || !G || !String(G.rhs).trim()) return false;
  if (nobr && /[()]/.test(G.rhs)) return false;
  const k = markExprRead_(K.rhs), g = markExprRead_(G.rhs); if (!k || !g) return false;
  if (K.lhs && G.lhs && G.lhs !== K.lhs) return false;
  if (!K.lhs && G.lhs && g.vars.indexOf(G.lhs) !== -1) return false; /* n = 4n - 3 is the expression spoiled, not written (the scheme's B1) */
  const ren = k.vars.length === 1 && g.vars.length === 1 ? { [g.vars[0]]: k.vars[0] } : {};
  if (!g.vars.every(x => k.vars.indexOf(ren[x] || x) !== -1)) return false;
  const pts = MARKING_.probes;
  return pts.every(P => { const v = {}; k.vars.forEach((x, j) => { v[x] = P[j % 3] + j * MARKING_.skew; });
    const w = {}; g.vars.forEach(x => { w[x] = v[ren[x] || x]; });
    const a = k.f(v), b = g.f(w); return isFinite(a) && isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)); });
}
/* THE KEY'S NUMBER, AND NO OTHER (owner: never a wrong score; 14 Dec: "35 + 1", "2 × 35" and "35 or 36" were each right against 35 m): a typed
   answer is the key's number when every number in it is that number; one that holds it among others is not marked by it (markNumAmong_). */
const markOneNum_ = g => { const n = markNums_(g); return n.length === 1 && (g.match(/-/g) || []).length === (n[0] < 0 ? 1 : 0) /* each sign is the number's own (-(3) is −3, -(−5) is 5) */ && g.split(/[^\d.]+/).filter(t => /\d/.test(t)).length === 1 ? n[0] : null; }; /* one number: 35 − 35 holds only 35s, and is 0 */
const markNumOnly_ = (g, p) => { const n = markOneNum_(g); return n !== null && Math.abs(n - p) < 1e-9; };
const markNumAmong_ = (given, key, accept, or) => { const g = markBare_(given); if (!g) return false;
  return [key].concat(String(accept == null ? '' : accept).split(or || '|')).map(a => markBare_(String(a == null ? '' : a))).some(w => w && w.split(/[()]|\bor\b/).map(p => p.trim())
    .some(p => /^-?\d+(?:\.\d+)?$/.test(p) && markNums_(g).some(n => Math.abs(n - +p) < 1e-9) && !markNumOnly_(g, +p))); };
/* ONE EQUATION, WRITTEN ANOTHER WAY (GCSE maths audit, 1 Jan: 1MA1-2211-2H-24 scored 0 for 12x+16y=70, 8y+6x=35 and y=-0.75x+4.375 against
   6x+8y=35): a typed equation is the key's when, each side taken from the other, the two are one multiple of the other (not zero) at every
   probe, over the same two or more letters (a solved x = -7 is its own form); 6x+8y=36 or 3x+4y=35 is another line, and 0=0 holds nothing. tools/checks/mark-equation.js */
function markEqnSame_(given, a, q) {
  const two = s => { const p = String(s).split('='); if (p.length !== 2) return null; const L = markExprRead_(p[0]), R = markExprRead_(p[1]);
    return L && R ? { f: v => L.f(v) - R.f(v), vars: [...new Set(L.vars.concat(R.vars))].sort() } : null; };
  const K = two(markKeyHead_(a)), G = two(String(given).split('\n')[0]); if (!K || !G || K.vars.length < 2 || K.vars.join() !== G.vars.join()) return false; /* a line or curve: x = -7 is solved, and 3x + 6 = 2x - 1 only its working */
  if (MARK_EXACT_.test(markPlain_(q || '')) && markPlain_(given).replace(/\s/g, '') !== markPlain_(markKeyHead_(a)).replace(/\s/g, '')) return false;
  const pts = MARKING_.probes.map((P, i) => { const v = {}; K.vars.forEach((x, j) => { v[x] = P[(j + i) % 3] + j * MARKING_.skew; }); return v; });
  const ks = pts.map(K.f), gs = pts.map(G.f); if (!ks.concat(gs).every(isFinite)) return false;
  const at = ks.findIndex(k => Math.abs(k) > 1e-9); if (at === -1) return false; const c = gs[at] / ks[at]; if (!c) return false;
  return ks.every((k, i) => Math.abs(gs[i] - c * k) <= 1e-9 * Math.max(1, Math.abs(gs[i]))); }
/* A VALUE NOT YET ROUNDED (GCSE maths audit, 1 Jan: 2211-2H-18 "21.26" scored 0 for 21.3): a typed number more exact than the key that rounds
   to it, to the accuracy the question asks ("to 3 significant figures", "to 1 decimal place", "1 d.p.") or else the key's own decimals, scores;
   one less exact than that accuracy (21 for 21.3), or rounding elsewhere (21.2, 21.35), does not. A whole-number key the question asks no
   rounding of (a count) takes no unrounded value. tools/checks/mark-equation.js */
const MARK_EXACT_ = /all the figures|simplif|simplest form|estimate/i; /* the question's own form: its display written whole, or simplified: then the key's form is the answer */
const MARK_ROUND_ = /(\d+)\s*(?:(decimal places?|d\.?\s?p\.?)|(significant figures?|s\.?\s?f\.?))/i;
const markDecimals_ = s => { const m = /\.(\d+)/.exec(s); return m ? m[1].length : 0; };
function markRounds_(given, a, q) {
  const w = markBare_(markKeyHead_(a)), g = markBare_(given), K = markOneNum_(w), G = markOneNum_(g); if (K === null || G === null || K === G || MARK_EXACT_.test(markPlain_(q || ''))) return false;
  const num = s => String(markNums_(s).length ? s.match(MARK_NUM_RE_)[0] : ''), ks = num(w), gs = num(g), r = MARK_ROUND_.exec(markPlain_(q || ''));
  const asked = r ? (r[2] ? { dp: +r[1] } : { sf: +r[1] }) : null; if (!asked && !/\./.test(ks)) return false;
  const dp = asked ? (asked.dp != null ? asked.dp : asked.sf - 1 - Math.floor(Math.log10(Math.abs(K) || 1))) : markDecimals_(ks);
  if (dp < 0 || markDecimals_(gs) <= Math.max(dp, markDecimals_(ks))) return false; /* as exact as asked, or less: it is the rounded answer itself, and not the key */
  const h = 0.5 * Math.pow(10, -dp); return Math.abs(G - K) < h - 1e-12; }
/* A KEY WRITTEN AS A RANGE, A SET OR A DISPLAY CUT SHORT (maths audit, 1 Jan, AQA 8300: "[576, 587] or 590" gave 583 0; "[14.7, 14.71] : 1"
   gave 14.7 0; "-1 and 5" gave "5, -1" 0; "74.0656… or 74.1 or 74.07" gave 74.0656 0): each of the key's parts (split at "or" and lines) is
   one of: a range [a, b], the typed number inside it (its ": 1" typed or not, the form n : 1 being the n); a display cut short (74.0656…), its
   figures as shown; numbers joined by "and", the same numbers typed in any order, each once, none more. A number outside,
   one more or one fewer, never. tools/checks/mark-equation.js */
function markPartsOf_(given, a) {
  const g = markBare_(given).replace(/\b[a-z]\s*=\s*/g, ''), one = markOneNum_(g), gr = /^(-?\d+(?:\.\d+)?)\s*:\s*1$/.exec(g), gn = one !== null ? one : gr ? +gr[1] : null;
  const num = s => (s.match(MARK_NUM_RE_) || [''])[0], list = /^-?\d+(?:\.\d+)?(?:\s*(?:,|and|or|;|&)\s*-?\d+(?:\.\d+)?)+$/;
  return markNorm_(markKeyHead_(a)).split(/\bor\b|\n/).map(p => p.replace(/\s+/g, ' ').trim().replace(/^,\s*|,\s*$/g, '')).filter(Boolean).some(p => {
    const r = /^\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\](\s*:\s*1)?$/.exec(p);
    if (r) return gn !== null && (one !== null || !!r[3]) && gn >= Math.min(+r[1], +r[2]) - 1e-9 && gn <= Math.max(+r[1], +r[2]) + 1e-9;
    const c = /^(-?\d+\.\d+)\s*(?:…|\.\.\.)$/.exec(p); if (c) return one !== null && num(g) === c[1]; /* its figures as shown: a figure beyond them may be anything */
    if (/\band\b/i.test(markKeyHead_(a).replace(/<[^>]*>/g, ' ')) && list.test(p)) { const ks = markNums_(p).sort((x, y) => x - y); if (!list.test(g)) return false;
      const gs = markNums_(g).sort((x, y) => x - y); return gs.length === ks.length && gs.every((v, i) => Math.abs(v - ks[i]) < 1e-9); }
    return false; }); }
function markAccepts_(given, key, accept, or, q) {
  const g = markBare_(given); if (!g) return false;
  if (String(accept == null ? '' : accept).split(or || '|').some(a => /^\s*rule:\s*(?:expr|eqn)\s/i.test(a) && markExprSame_(given, a))) return true;
  const alts = [key].concat(String(accept == null ? '' : accept).split(or || '|')).map(a => String(a == null ? '' : a)).filter(a => a.trim());
  if (markUnitOther_(given, alts)) return false; /* 5 g is not 5 kg */
  if (alts.some(a => !/^\s*rule:/i.test(a) && (markEqnSame_(given, a, q) || markRounds_(given, a, q) || markPartsOf_(given, a)))) return true;
  return alts.some(a => { const r = /^\s*rule:/i.test(a) ? a.toLowerCase() : '';
    if (r) { const lo = /each over\s*(-?[\d.]+)/.exec(r), hi = /each under\s*(-?[\d.]+)/.exec(r); if (!lo && !hi) return false;
      const n = markOneNum_(g); return n !== null && (!lo || n >= +lo[1]) && (!hi || n <= +hi[1]); } /* one number, in the range: 61 or 75 is not */
    /* A LETTER WRITTEN ON A NUMBER (7m, 2p) IS ALGEBRA WHERE THE QUESTION WRITES THAT LETTER ON ITS OWN (Write 7 × m), or no question is
       given: then it must be typed (7 is not 7m; never a wrong score). Where the question writes it only on numbers (50p, 20p), it is a unit. */
    const L = /\d([a-z])(?![a-z0-9])/.exec(markNorm_(a)); { if (L && !/[a-z]/.test(markNorm_(given)) && (q == null || new RegExp('(^|[^a-z0-9])' + L[1] + '(?![a-z])').test(markNorm_(q)))) return false; }
    /* A LETTER THE QUESTION USES AS A VARIABLE IS NO UNIT (owner, 21 Dec: "m8m" and "8mm" scored for 8m): where the question writes the
       key's letter apart from any number (8 × m), the answer is that term exactly as written, spaces aside, never stripped to its number. */
    { const tight = t => markNorm_(t).replace(/[\s×*]+/g, '');
      if (L && q != null && new RegExp('(^|[^a-z0-9])' + L[1] + '(?![a-z])').test(markNorm_(q)) && !new RegExp('\\d\\s*' + L[1] + '(?![a-z])').test(markNorm_(q))) return tight(given) === tight(a); }
    const w = markBare_(a); if (w === g) return true;
    /* A UNIT WRITTEN ON ITS NUMBER IS THE SAME ANSWER (51V is 51 V, 2.78mol/dm³ is 2.78 mol/dm³; gen-mark) */
    const glue = t => markNorm_(t).replace(/(\d)\s+(?=[a-zμω°%])/g, '$1'); if (glue(a) === glue(given)) return true;
    /* the key's parts: "6.93 cm (√48)" is 6.93 and √48, each a right answer. */
    return w.split(/[()]|\bor\b/).map(p => p.trim()).filter(Boolean).some(p => /^-?\d+(?:\.\d+)?$/.test(p) ? markNumOnly_(g, +p)
      : /^[-\d.√π^a-z\/]+$/.test(p) && /[√π^\/]/.test(p) ? markHas_(g, p) && !/[\d+×÷*\/^√π()=-]/.test(g.split(p).join(' ')) : false); }); /* the form alone (its unit beside it): √48 + 1 holds √48 but is not it */
}
/* A TYPED ANSWER, RIGHT OR WRONG, the one way (owner, 8 Dec: an emailed sheet's entry is marked as an answer in the site is; js/learn.js
   learnCheck_ and backend/email-sheet.gs both ask this): the key or an accept as plain words, else the scheme's forms (markAccepts_). */
const LETTER_ = /[\p{L}\p{N}]/u; /* a letter or figure, of any script (backend/people.gs, js/shared-mark-one.js) */
const markPlain_ = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase().replace(/[\s.]+/g, ' ').trim();
/* A KEY'S OWN ANSWER (owner: never a wrong score): the key, its words before its explanation (`<b>coordinator</b> &mdash; the brain…`), and
   an AQA scheme cell's one-mark answer (`<p>kingdom   1   AO1</p><p>4.6.4</p>…`, the answer before its mark and AO, its spec reference
   after). A key is FIRM where a typed answer unlike it is surely wrong: its own answer is short plain words in one block, not a scheme cell
   or a worked paragraph; or a plain accept (or expression) names the forms. Unlike a key that is not firm, an answer can not be marked yet. because: owner */
const markKeyHead_ = k => String(k == null ? '' : k).split(/&mdash;|—/)[0];
const MARK_CELL_ = /^\s*<p>\s*([^<]*?\S)\s{3,}(?:[^<]*?\S\s{3,})?1\s+AO\d\s*<\/p>\s*<p>\s*\d+(?:\.\d+)+\s*<\/p>/i;
const markKeyForms_ = k => { const c = MARK_CELL_.exec(String(k == null ? '' : k)); return [k, markKeyHead_(k)].concat(c ? [c[1]] : []); };
const markKeyFirm_ = (key, accept, or) => { const h = markKeyHead_(key), t = markPlain_(h);
  if (t && t.length <= 60 && (h.match(/<(?:p|li|br|tr|td|div)\b/gi) || []).length <= 1 && !/\S\s{3,}\S/.test(h.replace(/<[^>]*>/g, ''))) return true;
  return String(accept == null ? '' : accept).split(or || '|').some(a => a.trim() && !/^\s*rule:\s*(?!expr\s|eqn\s)/i.test(a)); };
function markTyped_(given, key, accept, or, q) {
  const forms = markKeyForms_(key).concat(String(accept == null ? '' : accept).split(or || '|')), keys = forms.map(markPlain_).filter(Boolean);
  /* A KEY THAT IS ONLY PUNCTUATION ("." for a full stop, "?"): plain words drop it, so it is matched as typed (owner: never a wrong score) */
  const bare = v => String(v == null ? '' : v).replace(/<[^>]*>/g, '').trim();
  if (bare(given) && !markPlain_(given) && forms.some(f => bare(f) && bare(f) === bare(given))) return true;
  if (keys.indexOf(markPlain_(given)) !== -1) return true;
  /* THE KEY'S OWN ANSWER IN ITS PRINTED MARKUP (audit, 30 Dec: 1CM "5/9" scored wrong against <sup>5</sup>&frasl;<sub>9</sub>): its head as
     the keypad would type it, spaces aside (a comma's and a unit's own spacing are markNorm_'s and markAccepts_'); nothing stripped (7 is not 7m). tools/checks/key-self.js */
  const tight = t => markNorm_(t).replace(/\s+/g, ' ').trim().replace(/(?<![,\d]) (?!,)|(?<=\d) (?![,a-zμω°%])/g, ''), gt = tight(given); if (gt && markKeyForms_(key).slice(1).some(f => tight(f) === gt)) return true;
  return markAccepts_(given, key, accept, or, q);
}
/* A LEAD-IN IS NOT A QUESTION (owner: "Can not be marked yet" only for a question that is asked): a row with no key, no accept, no options,
   no cells and no drawn key whose id is a lead-in by its own name (a 5-a-day's `-pre`, a `-stem`), or whose question number has parts held
   beside it (Q-…-3 with Q-…-3a, Q-…-7-0 with Q-…-7a, Q-…-2a with Q-…-2ai): its words introduce the parts, which are the questions. `has(id)`
   says whether a row is held. because: owner */
/* A PART'S OWN LABEL (a, bii): follow-through's earlier parts (js/learn.js learnEarlier_, backend/post-marks.gs marksEarlierOf_) */
const MARK_PART_LABEL_ = /^[a-h](?:i{1,3}|iv|vi{0,3})?$/;
const MARK_PART_ = /^(?:\(?[a-z]\)?(?:\(?(?:i{1,3}|iv|v|vi{0,3}|ix|x)\)?)?|\(?(?:i{1,3}|iv|v|vi{0,3}|ix|x)\)?)$/;
function markLeadIn_(id, x, has) {
  id = String(id || ''); const held = String(x && x.lib_has || '').split(/\s+/); /* a row whose words are not in yet: the details it has */
  if (!x || TASK_KINDS.answers.some(f => (x[f] != null && x[f] !== '') || held.indexOf(f) !== -1)) return false;
  if (/-(?:pre\d*|stem)$/.test(id)) return true;
  const base = id.replace(/-0$/, ''); if (!/\d[a-z]?$/.test(base) || typeof has !== 'function') return false;
  return MARKING_.parts.some(p => MARK_PART_.test(p) && has(base + p) && base + p !== id);
}
/* ---------- ALGEBRA, EXACTLY (owner, 8 Dec; data/settings/owner.json "No AI in marking"): two expressions are the same when their exact
   normal forms are (each read to a ratio of polynomials with whole-number fractions as coefficients: implicit multiplication, powers, brackets,
   fractions, − × ÷ and raised powers as typed), and the value at several points agrees too. Both must say the same: where they differ, or
   either can not be worked out (a root, π, a power that is not a whole number, a number too big to hold exactly, a / before a run of
   letters such as 1/2x), the answer can not be marked, never a wrong score. `rule: equiv E` takes any equal form; `rule: simplest <simplify|
   expand|factorise> E` also wants the form the question asks for, decided by its shape alone: plainly not in it is 0, plainly in it is full,
   anything between can not be marked. because: owner */
const ALG_NO = () => { throw new Error('alg'); };
const algGcd_ = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
const algQ_ = (n, d) => { d = d === undefined ? 1 : d; if (!d || !Number.isSafeInteger(n) || !Number.isSafeInteger(d)) ALG_NO(); if (d < 0) { n = -n; d = -d; } const g = algGcd_(n, d) || 1; return [n / g, d / g]; };
const algQadd_ = (a, b) => algQ_(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), algQmul_ = (a, b) => algQ_(a[0] * b[0], a[1] * b[1]);
/* a polynomial: Map of monomial key ('x2.y1') -> { m: {x: 2, y: 1}, c: [num, den] } */
const algKey_ = m => Object.keys(m).filter(v => m[v]).sort().map(v => v + m[v]).join('.');
const algPut_ = (P, m, c) => { const k = algKey_(m), o = P.get(k), s = o ? algQadd_(o.c, c) : c; if (s[0]) P.set(k, { m: o ? o.m : m, c: s }); else P.delete(k); return P; };
const algPc_ = q => algPut_(new Map(), {}, q), algPv_ = v => algPut_(new Map(), { [v]: 1 }, [1, 1]);
const algPadd_ = (A, B, s) => { const P = new Map(A); B.forEach(t => algPut_(P, t.m, s < 0 ? [-t.c[0], t.c[1]] : t.c)); return P; };
const algPmul_ = (A, B) => { const P = new Map(); A.forEach(a => B.forEach(b => { const m = Object.assign({}, a.m); Object.keys(b.m).forEach(v => { m[v] = (m[v] || 0) + b.m[v]; }); algPut_(P, m, algQmul_(a.c, b.c)); }));
  if (P.size > MARKING_.maxTerms) ALG_NO(); return P; };
const algPk_ = P => P.size === 0 ? [0, 1] : P.size === 1 && P.has('') ? P.get('').c : null; /* its value when it is a number, else null */
/* THE READING: markNorm_'s tokens to a tree that keeps the shape as written (for the form) and gives the value (exact, and at a point). */
/* the characters as typed, and no more: markNorm_'s keypad tidying drops brackets round a fraction's top, which algebra needs */
const algNorm_ = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&minus;/g, '-').replace(/&times;/g, '×').replace(/&divide;/g, '÷')
  .replace(/&sup2;/g, '²').replace(/&sup3;/g, '³').replace(/&frasl;/g, '/').replace(MARK_INVIS, '').toLowerCase().replace(/[−–—]/g, '-').replace(/\*/g, '×').replace(MARK_FRASL, '/')
  .replace(/[⁰¹²³⁴-⁹⁻]+/g, m => '^' + [...m].map(c => MARK_SUPS[c]).join('')).replace(/sqrt\s*/g, '√').replace(MARK_PI, '$1π');
/* AN EXPRESSION AS A PAGE DRAWS IT, as typed: a fraction's bar (sup/frasl/sub, or the frac spans) as ((a)/(b)), a raised power as ^(n); null where markup or a sign is left that is no algebra */
const MARK_SLASH = /&frasl;|\u2044/g; /* a fraction's slash as a page writes it */
function markAlgText_(html) {
  let h = String(html || '').replace(/<span class="frac">\s*<span class="frac-n">/g, ' ((').replace(/<\/span>\s*<span class="frac-d">/g, ')/(').replace(/<\/span>\s*<\/span>/g, ')) ')
    .replace(MARK_TAGS, ' ').replace(/&sup2;/g, '<sup>2</sup>').replace(/&sup3;/g, '<sup>3</sup>');
  if (/[a-z0-9)]\s*<sup>[^<]*<\/sup>\s*(?:&frasl;|\u2044)/i.test(h)) return null; /* r<sup>4</sup>&frasl;<sub>…: a power, or a fraction's top? not sure, so not read */
  for (let k = 0; k < 6; k++) h = h.replace(/<sup>\s*([^<]*?)\s*<\/sup>\s*(?:&frasl;|\/|\u2044)\s*<sub>\s*([^<]*?)\s*<\/sub>/g, ' (($1)/($2)) ').replace(/<sup>\s*([^<]*?)\s*<\/sup>(?!\s*(?:&frasl;|\u2044))/g, '^($1)');
  h = h.replace(/(?:&frasl;|\u2044)\s*<sub>\s*([^<]*?)\s*<\/sub>/g, '/($1)').replace(MARK_SLASH, '/').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&minus;|\u2212|\u2013/g, '-').replace(/&nbsp;/g, ' ');
  return /[<>&√∛π=:,;?]/.test(h) ? null : h.replace(/\s+/g, ' ').trim();
}
/* `whole` (a question's own words): a ÷ takes the run of letters after it, 12x⁷y³ ÷ 6x³y; a typed answer's 1/2x is not read either way */
function algParse_(s, whole) {
  const src = algNorm_(/[<&]/.test(String(s)) ? markAlgText_(String(s).split('\n')[0]) || '\u0000' : String(s == null ? '' : s).split('\n')[0]).replace(/^\s*=/, '').replace(/\s+/g, ' ').trim(), T = [], re = /\s*(\d+(?:\.\d+)?|[a-zπ]|[-+×÷/^()√])/gy; let at = 0;
  if (!src) return null;
  while (at < src.length) { re.lastIndex = at; const m = re.exec(src); if (!m) return null; T.push(m[1]); at = re.lastIndex; if (/^\s*$/.test(src.slice(at))) break; }
  let i = 0; const peek = () => T[i], atom0 = t => t != null && MARK_ATOM.test(t);
  const expr = () => { const a = []; let s = 1; for (;;) { const t = term(); if (!t) return null; a.push([s, t]); if (peek() !== '+' && peek() !== '-') break; s = T[i++] === '+' ? 1 : -1; } return a.length === 1 && a[0][0] === 1 ? a[0][1] : { t: 'add', a }; };
  const term = () => { let L = unary(); if (!L) return null;
    while (peek() === '×' || peek() === '÷' || peek() === '/' || atom0(peek())) { const imp = atom0(peek()), o = imp ? '×' : T[i++], R = unary(); if (!R) return null;
      if (o !== '×' && atom0(peek())) { if (!(whole && o === '÷')) return null; /* 1/2x: a half of x, or one over 2x? not sure, so not read */
        let Rr = R; while (atom0(peek())) { const R2 = power(); if (!R2) return null; Rr = { t: 'mul', a: [Rr, R2], imp: true }; } L = { t: 'div', a: L, b: Rr }; continue; }
      L = o === '×' ? { t: 'mul', a: [L, R], imp } : { t: 'div', a: L, b: R }; } return L; };
  const unary = () => { if (peek() === '-') { i++; const R = unary(); return R && { t: 'neg', a: R }; } if (peek() === '+') { i++; return unary(); } return power(); };
  const power = () => { const B = atom(); if (!B) return null; if (peek() !== '^') return B; i++; const E = unary(); return E && { t: 'pow', a: B, e: E }; };
  const atom = () => { const t = T[i++]; if (t == null) return null;
    if (/^\d/.test(t)) { const p = t.split('.'), d = p[1] ? Math.pow(10, p[1].length) : 1; return p[1] && p[1].length > 12 ? null : { t: 'n', v: [+(p[0] + (p[1] || '')), d], dec: !!p[1] }; }
    if (t === 'π') return { t: 'pi' };
    if (/^[a-z]$/.test(t)) return { t: 'v', n: t };
    if (t === '√') { const R = power(); return R && { t: 'root', a: R }; }
    if (t === '(') { const E = expr(); if (T[i++] !== ')') return null; /* a bracket round one number or letter is no shape: (3)/(a^2), x^(5) */
      return E && (E.t === 'n' || E.t === 'v' || E.t === 'pow' || E.t === 'br' || (E.t === 'neg' && E.a.t === 'n') ? E : { t: 'br', a: E }); }
    return null; };
  const e = expr(); return e && i === T.length ? e : null;
}
const algVars_ = (e, s) => { s = s || new Set(); if (e.t === 'v') s.add(e.n); ALG_KIDS.forEach(k => { if (e[k] && e[k].t) algVars_(e[k], s); }); if (e.t === 'add') e.a.forEach(p => algVars_(p[1], s)); if (e.t === 'mul') e.a.forEach(x => algVars_(x, s)); return s; };
/* exact: { N, D } polynomials, or a throw */
function algExact_(e) {
  const R = (N, D) => { const k = algPk_(D); if (!k || !k[0]) { if (k && !k[0]) ALG_NO(); return { N, D }; } return { N: algPmul_(N, algPc_([k[1], k[0]])), D: algPc_([1, 1]) }; };
  const mul = (a, b) => R(algPmul_(a.N, b.N), algPmul_(a.D, b.D)), one = algPc_([1, 1]);
  switch (e.t) {
    case 'n': return { N: algPc_(algQ_(e.v[0], e.v[1])), D: one };
    case 'v': return { N: algPv_(e.n), D: one };
    case 'br': return algExact_(e.a);
    case 'neg': { const a = algExact_(e.a); return { N: algPadd_(new Map(), a.N, -1), D: a.D }; }
    case 'add': return e.a.reduce((s, p) => { const a = algExact_(p[1]); return s ? R(algPadd_(algPmul_(s.N, a.D), algPmul_(a.N, s.D), p[0]), algPmul_(s.D, a.D)) : p[0] < 0 ? { N: algPadd_(new Map(), a.N, -1), D: a.D } : a; }, null);
    case 'mul': return mul(algExact_(e.a[0]), algExact_(e.a[1]));
    case 'div': { const a = algExact_(e.a), b = algExact_(e.b); if (!b.N.size) ALG_NO(); return mul(a, { N: b.D, D: b.N }); }
    case 'pow': { const b = algExact_(e.a), x = algExact_(e.e), k = algPk_(x.N), kd = algPk_(x.D); if (!k || !kd || kd[0] !== 1 || kd[1] !== 1 || k[1] !== 1 || Math.abs(k[0]) > 24) ALG_NO();
      let r = { N: one, D: one }; for (let j = 0; j < Math.abs(k[0]); j++) r = mul(r, b); if (k[0] < 0) { if (!r.N.size) ALG_NO(); r = R(r.D, r.N); } return r; }
    default: return ALG_NO(); /* a root or π: no exact form here */
  }
}
const algFloat_ = (e, v) => { switch (e.t) {
  case 'n': return e.v[0] / e.v[1]; case 'v': return v[e.n]; case 'pi': return Math.PI; case 'br': return algFloat_(e.a, v); case 'neg': return -algFloat_(e.a, v);
  case 'root': return Math.sqrt(algFloat_(e.a, v)); case 'add': return e.a.reduce((s, p) => s + p[0] * algFloat_(p[1], v), 0);
  case 'mul': return algFloat_(e.a[0], v) * algFloat_(e.a[1], v); case 'div': return algFloat_(e.a, v) / algFloat_(e.b, v); case 'pow': return Math.pow(algFloat_(e.a, v), algFloat_(e.e, v)); } return NaN; };
const ALG_PTS = MARKING_.algProbes;
/* AN EXPRESSION'S EXACT VALUE AT WHOLE NUMBERS (owner, 22 Dec: a letter in the power, 3 × 2^(n − 1), is marked, not left): every letter a
   whole number, every power then whole, the value a fraction worked exactly; throws where it is not one (a root, π, a power not whole) */
const algAt_ = (e, v) => { switch (e.t) {
  case 'n': return algQ_(e.v[0], e.v[1]); case 'v': return algQ_(v[e.n], 1); case 'br': return algAt_(e.a, v); case 'neg': { const q = algAt_(e.a, v); return [-q[0], q[1]]; }
  case 'add': return e.a.reduce((s, p) => { if (!Number.isInteger(p[0])) ALG_NO(); return algQadd_(s, algQmul_(algQ_(p[0], 1), algAt_(p[1], v))); }, [0, 1]);
  case 'mul': return algQmul_(algAt_(e.a[0], v), algAt_(e.a[1], v)); case 'div': { const d = algAt_(e.b, v); if (!d[0]) ALG_NO(); return algQmul_(algAt_(e.a, v), [d[1], d[0]]); }
  case 'pow': { const b = algAt_(e.a, v), k = algAt_(e.e, v); if (k[1] !== 1 || Math.abs(k[0]) > Math.log2(Number.MAX_SAFE_INTEGER + 1)) ALG_NO(); /* beyond it no whole base above 1 stays exact */ let r = [1, 1]; for (let i = 0; i < Math.abs(k[0]); i++) r = algQmul_(r, b); if (k[0] < 0) { if (!r[0]) ALG_NO(); r = [r[1], r[0]]; } return algQ_(r[0], r[1]); } }
  ALG_NO(); };
/* TWO EXPRESSIONS THE SAME: true, false, or null (can not be decided: the exact form and the values disagree, or either is not to be had) */
function algSame_(a, b) {
  const A = typeof a === 'string' ? algParse_(a) : a, B = typeof b === 'string' ? algParse_(b) : b; if (!A || !B) return null;
  let exact = null; try { const x = algExact_(A), y = algExact_(B); exact = algPadd_(algPmul_(x.N, y.D), algPmul_(y.N, x.D), -1).size === 0; } catch (e) { exact = null; }
  const vs = [...new Set([...algVars_(A), ...algVars_(B)])].sort(); let n = 0, near = true;
  for (let p = 0; p < 8; p++) { const v = {}; vs.forEach((x, j) => { v[x] = ALG_PTS[(p + 5 * j) % ALG_PTS.length] + MARKING_.skew * j; });
    const u = algFloat_(A, v), w = algFloat_(B, v); if (!isFinite(u) || !isFinite(w)) continue; n++;
    if (Math.abs(u - w) > 1e-9 * Math.max(1, Math.abs(u), Math.abs(w))) near = false; }
  const value = n >= 5 ? near : null;
  /* no exact form (a letter in a power): the exact values at whole numbers decide, each letter 1 to 10, with the values agreeing too */
  if (exact === null && vs.length) { let k = 0, all = true; for (let t = 1; t <= 10; t++) { const w = {}; vs.forEach((x, j) => { w[x] = t + j; });
    try { const p = algAt_(A, w), q = algAt_(B, w); k++; if (p[0] !== q[0] || p[1] !== q[1]) all = false; } catch (e) { /* not at this point */ } }
    if (k >= 8) exact = all; }
  return exact === null || value === null || exact !== value ? null : exact;
}
/* THE SHAPE AS WRITTEN: the top terms, each a monomial (numbers, letters and whole powers multiplied, over at most numbers) or not */
const algTerms_ = e => e.t === 'add' ? e.a : e.t === 'neg' ? algTerms_(e.a).map(p => [-p[0], p[1]]) : [[1, e]];
function algMono_(e) {
  const o = { c: [1, 1], nums: 0, divs: 0, rep: false, odd: false, m: {} };
  const walk = (x, up) => { if (x.t === 'mul') return walk(x.a[0], up) && walk(x.a[1], up);
    if (x.t === 'neg') { o.c = [-o.c[0], o.c[1]]; return walk(x.a, up); }
    if (x.t === 'div') { if (!up || x.b.t !== 'n') return false; o.divs++; if (x.b.dec) o.odd = true; o.c = algQmul_(o.c, algQ_(x.b.v[1], x.b.v[0])); return walk(x.a, up); }
    if (x.t === 'n') { if (!up) return false; o.nums++; if (x.dec) o.odd = true; if (x.v[0] === x.v[1]) o.one = true; o.c = algQmul_(o.c, algQ_(x.v[0], x.v[1])); return true; }
    const v = x.t === 'v' ? x : x.t === 'pow' && x.a.t === 'v' && x.e.t === 'n' && x.e.v[1] === 1 && !x.e.dec ? x.a : x.t === 'pow' && x.a.t === 'v' && x.e.t === 'neg' && x.e.a.t === 'n' && x.e.a.v[1] === 1 ? x.a : null;
    if (!v) return false; const k = x.t === 'v' ? 1 : x.e.t === 'n' ? x.e.v[0] : -x.e.a.v[0]; if (x.t === 'pow' && (k === 1 || k === 0 || k < 0)) o.odd = true;
    if (o.m[v.n]) o.rep = true; o.m[v.n] = (o.m[v.n] || 0) + k; return true; };
  try { if (!walk(e, true)) return null; if (o.one && Object.keys(o.m).length) o.odd = true; return o; } catch (err) { return null; }
}
/* a flat sum of monomials: 'yes' collected, 'no' plainly not (a letter twice in a term, two numbers multiplied, a number fraction not in its
   lowest terms, like terms or two numbers left apart), 'unsure' (a 1x, an x^1, a decimal), or null where it is not a flat sum */
function algCollected_(e) {
  const M = algTerms_(e).map(p => { const m = algMono_(p[1]); return m && Object.assign(m, { c: [p[0] * m.c[0], m.c[1]] }); }); if (M.some(m => !m)) return null;
  let no = false, odd = false; const keys = new Set();
  M.forEach(m => { if (m.rep || m.nums > 1 || m.divs > 1) no = true; const k = algKey_(m.m); if (keys.has(k)) no = true; keys.add(k);
    if (m.odd || !m.c[0]) odd = true; });
  /* 42xyz/56: written over a number not in its lowest terms */
  algTerms_(e).forEach(p => { const x = p[1]; const nd = []; const g = y => { if (y.t === 'mul') { g(y.a[0]); g(y.a[1]); } else if (y.t === 'div') { g(y.a); nd.push(['d', y.b]); } else if (y.t === 'n') nd.push(['n', y]); else if (y.t === 'neg') g(y.a); };
    g(x); const n = nd.filter(z => z[0] === 'n'), d = nd.filter(z => z[0] === 'd'); if (n.length === 1 && d.length === 1 && !n[0][1].dec && !d[0][1].dec && algGcd_(n[0][1].v[0], d[0][1].v[0]) > 1) no = true;
    if (d.length === 1 && !n.length && d[0][1].v[0] === 1) no = true; });
  return no ? 'no' : odd ? 'unsure' : 'yes';
}
const algHasBracketSum_ = e => !!e && (e.t === 'br' && (e.a.t === 'add' || algHasBracketSum_(e.a)) && algVars_(e.a).size > 0 || ALG_KIDS.some(k => e[k] && e[k].t && algHasBracketSum_(e[k])) || (e.t === 'add' && e.a.some(p => algHasBracketSum_(p[1]))) || (e.t === 'mul' && e.a.some(algHasBracketSum_)));
/* whole-number coefficients of a polynomial (null where one is a fraction), their highest common factor, and the letters every term shares */
const algInts_ = P => { const c = [...P.values()].map(t => t.c); return c.every(q => q[1] === 1) ? c.map(q => q[0]) : null; };
const algCommonMono_ = P => { const t = [...P.values()]; if (!t.length) return {}; const m = {}; Object.keys(t[0].m).forEach(v => { const k = Math.min(...t.map(x => x.m[v] || 0)); if (k > 0) m[v] = k; }); return m; };
/* one letter's coefficients, lowest power first (null where more letters or a negative power) */
const algUni_ = (P, v) => { const a = []; for (const t of P.values()) { const ks = Object.keys(t.m).filter(x => t.m[x]); if (ks.some(x => x !== v)) return null; const k = t.m[v] || 0; if (k < 0) return null; a[k] = t.c; }
  for (let j = 0; j < a.length; j++) a[j] = a[j] || [0, 1]; return a; };
const algEvalQ_ = (a, q) => a.reduceRight((s, c) => algQadd_(algQmul_(s, q), c), [0, 1]);
const algDivisors_ = n => { n = Math.abs(n); if (!n || n > MARKING_.maxDivisorsOf) return null; const d = []; for (let j = 1; j <= n; j++) if (n % j === 0) d.push(j); return d; };
/* a rational root of a whole-number polynomial (lowest power first), or null where none; undefined where it can not be looked for */
function algRoot_(a) {
  const ints = a.every(q => q[1] === 1); if (!ints || a.length < 2) return undefined; if (!a[0][0]) return [0, 1];
  const P = algDivisors_(a[0][0]), Q = algDivisors_(a[a.length - 1][0]); if (!P || !Q) return undefined;
  for (const p of P) for (const q of Q) for (const s of [1, -1]) { const r = algQ_(s * p, q); if (!algEvalQ_(a, r)[0]) return r; } return null;
}
/* CAN IT BE FACTORISED NO FURTHER over the whole numbers: true, false, or null (not decided). Content and common letters are the caller's. */
function algIrred_(P) {
  const t = [...P.values()]; if (t.length < 2) return null;
  const deg = Math.max(...t.map(x => Object.values(x.m).reduce((s, k) => s + k, 0))); if (deg === 1) return true;
  const vs = [...new Set([].concat(...t.map(x => Object.keys(x.m).filter(v => x.m[v]))))];
  let a = vs.length === 1 ? algUni_(P, vs[0]) : null;
  /* two letters, every term of degree 2: a quadratic in their ratio */
  if (vs.length === 2 && deg === 2 && t.every(x => Object.values(x.m).reduce((s, k) => s + k, 0) === 2)) { a = [0, 1, 2].map(k => { const f = t.find(x => (x.m[vs[0]] || 0) === k); return f ? f.c : [0, 1]; }); }
  if (!a) return null; const d = a.length - 1;
  if (d === 2 && a[0][0]) { const D = algQadd_(algQmul_(a[1], a[1]), algQmul_([-4, 1], algQmul_(a[0], a[2]))); if (D[0] < 0) return true;
    const r = Math.round(Math.sqrt(D[0])), s = Math.round(Math.sqrt(D[1])); return !(r * r === D[0] && s * s === D[1]); }
  const r = algRoot_(a); if (r === undefined) return null; if (r) return false; return d <= 3 ? true : null;
}
/* A PRODUCT'S FACTORS as written: [{ e, k }] (a bracket, letter or number, to a whole power), or null where it is no product */
const algFactors_ = e => { if (e.t === 'neg') return algFactors_(e.a); if (e.t === 'mul') { const a = algFactors_(e.a[0]), b = algFactors_(e.a[1]); return a && b && a.concat(b); }
  if (e.t === 'pow' && e.e.t === 'n' && e.e.v[1] === 1 && !e.e.dec && e.e.v[0] > 1) { const f = algFactors_(e.a); return f && f.length === 1 ? [{ e: f[0].e, k: e.e.v[0] }] : null; }
  return e.t === 'br' || e.t === 'v' || e.t === 'n' ? [{ e, k: 1 }] : null; };
/* fully factorised: 'yes', 'no' (a factor left with a common number or letter, or one that splits further, or not a product at all when it
   could be), 'unsure' */
function algFactorised_(e) {
  const flat = algCollected_(e);
  if (flat) { let P; try { P = algExact_(e).N; } catch (err) { return 'unsure'; } if (P.size < 2) return flat;
    const ints = algInts_(P); if (ints && ints.reduce(algGcd_, 0) > 1) return 'no'; if (Object.keys(algCommonMono_(P)).length) return 'no';
    const ir = algIrred_(P); return ir === false ? 'no' : ir === true && ints ? flat : 'unsure'; }
  const F = algFactors_(e); if (!F || F.length < 2) return 'unsure'; let no = false, unsure = false;
  if (F.filter(f => f.e.t === 'n').length > 1) no = true;
  F.filter(f => f.e.t === 'n').forEach(f => { if (f.e.dec || f.e.v[1] !== 1) unsure = true; });
  F.filter(f => f.e.t === 'br').forEach(f => { const c = algCollected_(f.e.a); if (c === 'no') no = true; else if (c !== 'yes') { unsure = true; return; }
    let P; try { P = algExact_(f.e.a).N; } catch (err) { unsure = true; return; } if (P.size < 2) { unsure = true; return; }
    const ints = algInts_(P); if (!ints) { unsure = true; return; } if (ints.reduce(algGcd_, 0) > 1 || Object.keys(algCommonMono_(P)).length) { no = true; return; }
    const ir = algIrred_(P); if (ir === false) no = true; else if (ir !== true) unsure = true; });
  return no ? 'no' : unsure ? 'unsure' : 'yes';
}
/* simplified: a collected sum, a fully factorised product, or a fraction over letters whose top and bottom share no factor */
function algSimplified_(e) {
  const flat = algCollected_(e); if (flat) return flat;
  const top = e.t === 'neg' ? e.a : e; if (top.t === 'div') {
    const part = x => { const y = x.t === 'br' ? x.a : x; const c = algCollected_(y); return c === 'yes' ? 'yes' : algFactors_(y) ? algFactorised_(y) : c || 'unsure'; };
    const pn = part(top.a), pd = part(top.b); if (pn !== 'yes' || pd !== 'yes') return 'unsure';
    let N, D; try { N = algExact_(top.a).N; D = algExact_(top.b).N; if (algExact_(top.a).D.size !== 1 || algExact_(top.b).D.size !== 1) return 'unsure'; } catch (err) { return 'unsure'; }
    const iN = algInts_(N), iD = algInts_(D); if (!iN || !iD) return 'unsure'; if (algGcd_(iN.reduce(algGcd_, 0), iD.reduce(algGcd_, 0)) > 1) return 'no';
    const cN = algCommonMono_(N), cD = algCommonMono_(D); if (Object.keys(cN).some(v => cD[v])) return 'no';
    if (N.size === 1 || D.size === 1) return 'yes';
    const vs = [...new Set([...algVars_(top.a), ...algVars_(top.b)])]; if (vs.length !== 1) return 'unsure';
    const g = algUniGcd_(algUni_(N, vs[0]), algUni_(D, vs[0])); return g == null ? 'unsure' : g.length > 1 ? 'no' : 'yes'; }
  if (algFactors_(top)) { const f = algFactorised_(top); return f === 'yes' ? 'yes' : 'unsure'; }
  return 'unsure';
}
/* one-letter polynomials (lowest power first): the highest common factor (Euclid over the fractions, made monic), and exact division; null where not to be had */
const algTrim_ = p => { p = p.slice(); while (p.length && !p[p.length - 1][0]) p.pop(); return p; };
function algUniDivmod_(a, b) { let r = algTrim_(a); const q = []; b = algTrim_(b); if (!b.length) ALG_NO();
  while (r.length >= b.length && r.length) { const f = algQmul_(r[r.length - 1], algQ_(b[b.length - 1][1], b[b.length - 1][0])), s = r.length - b.length; q[s] = f;
    b.forEach((c, j) => { r[j + s] = algQadd_(r[j + s], algQmul_([-f[0], f[1]], c)); }); r = algTrim_(r); }
  for (let j = 0; j < q.length; j++) q[j] = q[j] || [0, 1]; return { q, r }; }
function algUniGcd_(a, b) {
  if (!a || !b) return null;
  try { a = algTrim_(a); b = algTrim_(b); while (b.length) { const r = algUniDivmod_(a, b).r; a = b; b = r; }
    const l = a[a.length - 1]; return a.map(c => algQmul_(c, algQ_(l[1], l[0]))); } catch (e) { return null; }
}
const algUniPoly_ = (a, v) => a.reduce((P, c, k) => algPut_(P, k ? { [v]: k } : {}, c), new Map());
/* tidy: a key's own expression in any simplified form is full; equal but not plainly simplified can not be marked (a scheme's oe may or may not take it) */
/* TIDY (owner, 22 Dec: an equal answer never gets no mark when it is written simply): simplified, or fully factorised, or a whole power of a
   tidy part ((n + 2)^2, 3(x + 1)^2): each is a simplest writing of one value */
const algTidy_ = e => { while (e.t === 'br') e = e.a; if (e.t === 'n' || e.t === 'v') return 'yes'; if (algSimplified_(e) === 'yes' || algFactorised_(e) === 'yes') return 'yes';
  if (e.t === 'pow' && e.e && e.e.t === 'n' && !e.e.dec && e.e.v[1] === 1 && e.e.v[0] > 1) return algTidy_(e.a);
  if (e.t === 'pow' && e.e && e.e.t !== 'n') return algTidy_(e.a) === 'yes' && algTidy_(e.e) === 'yes' ? 'yes' : 'unsure'; /* a power to a letter: its base and its power each tidy (6^(n − 1)) */
  if (e.t === 'mul') return e.a.filter(f => f.t === 'n').length <= 1 && e.a.every(f => f.t === 'n' || algTidy_(f) === 'yes') ? 'yes' : 'unsure';
  return 'unsure'; };
const ALG_FORM = { tidy: algTidy_, simplify: algSimplified_, expand: e => algHasBracketSum_(e) ? 'no' : algCollected_(e) || 'unsure', factorise: algFactorised_ };
/* `rule: equiv E` / `rule: simplest <form> E` against a typed answer: { marks, of, met, missed }, or null where it can not be marked */
function markAlgebra_(type, body, given, of) {
  const m = type === 'simplest' ? /^\s*(simplify|expand|factori[sz]e|tidy)\s+(.+)$/i.exec(body) : [null, '', body]; if (!m || !String(given || '').trim()) return null;
  const form = m[1] && m[1].toLowerCase().replace('factorize', 'factorise'), G = algParse_(given); if (!G) return null;
  /* A NUMBER AFTER A LETTER IS NOT ITS COEFFICIENT (owner, 31 Dec: "x2+2" for 2x + 2 is wrong, never read as 2x): written so where the key writes none, 0 */
  const NA = t => /[a-zπ]\s*\d/.test(algNorm_(/[<&]/.test(String(t)) ? markAlgText_(String(t)) || '' : t)); if (NA(given) && !NA(m[2])) return { marks: 0, of, met: [], missed: ['equal to ' + m[2].trim()] };
  const same = algSame_(G, String(m[2]).trim()); if (same === null) return null;
  if (!same) return { marks: 0, of, met: [], missed: ['equal to ' + m[2].trim()] };
  if (!form) return { marks: of, of, met: ['equal to ' + m[2].trim()], missed: [] };
  let T = G; while (T.t === 'br') T = T.a; const f = ALG_FORM[form](T); if (f === 'unsure') return null;
  return f === 'yes' ? { marks: of, of, met: ['equal to ' + m[2].trim(), form], missed: [] } : { marks: 0, of, met: ['equal to ' + m[2].trim()], missed: [form] };
}
/* THE FORM ASKED, PRINTED: a polynomial collected, highest power first; a ratio's top and bottom in brackets */
function algPrint_(P) {
  const t = [...P.values()].sort((x, y) => { const dx = Object.values(x.m).reduce((s, k) => s + k, 0), dy = Object.values(y.m).reduce((s, k) => s + k, 0); return dy - dx || (algKey_(x.m) < algKey_(y.m) ? -1 : 1); });
  if (!t.length) return '0';
  return t.map((x, j) => { const v = Object.keys(x.m).filter(k => x.m[k]).sort().map(k => k + (x.m[k] === 1 ? '' : '^' + x.m[k])).join(''), n = Math.abs(x.c[0]);
    const body = (n === 1 && v ? '' : n) + v + (x.c[1] === 1 ? '' : '/' + x.c[1]); return (x.c[0] < 0 ? (j ? ' - ' : '-') : j ? ' + ' : '') + body; }).join('');
}
/* whole-number form: the polynomial times the number that clears its fractions and common factor, leading term positive */
const algWhole_ = P => { const t = [...P.values()]; let L = 1; t.forEach(x => { L = L / algGcd_(L, x.c[1]) * x.c[1]; }); const ints = t.map(x => x.c[0] * (L / x.c[1])), g = ints.reduce(algGcd_, 0) || 1;
  const lead = [...P.values()].sort((x, y) => Object.values(y.m).reduce((s, k) => s + k, 0) - Object.values(x.m).reduce((s, k) => s + k, 0))[0], s = lead && lead.c[0] < 0 ? -1 : 1;
  return { P: algPmul_(P, algPc_(algQ_(s * L, g))), k: algQ_(s * g, L) }; }; /* P = k × whole */
/* factorised fully: content, common letters, then rational roots of one letter (or of a two-letter quadratic in their ratio); null where not reached */
function algFactorPrint_(P) {
  if (P.size < 2) return null; const W = algWhole_(P), cm = algCommonMono_(W.P), F = [];
  const mono = algPut_(new Map(), Object.keys(cm).reduce((o, v) => (o[v] = -cm[v], o), {}), [1, 1]); let Q = algPmul_(W.P, mono);
  const vs = [...new Set([].concat(...[...Q.values()].map(x => Object.keys(x.m).filter(v => x.m[v]))))];
  const deg = Math.max(...[...Q.values()].map(x => Object.values(x.m).reduce((s, k) => s + k, 0)));
  const homog = vs.length === 2 && [...Q.values()].every(x => Object.values(x.m).reduce((s, k) => s + k, 0) === deg);
  if (Q.size >= 2 && deg > 1) { if (vs.length !== 1 && !homog) return null;
    const v = vs[0], w = homog ? vs[1] : null; let a = homog ? Array.from({ length: deg + 1 }, (_, k) => { const f = [...Q.values()].find(x => (x.m[v] || 0) === k); return f ? f.c : [0, 1]; }) : algUni_(Q, v);
    while (a.length > 2) { const r = algRoot_(a); if (r === undefined) return null; if (!r) break;
      F.push([r[1], -r[0]]); /* (q v - p w) */ const b = []; let c = [0, 1]; for (let j = a.length - 1; j > 0; j--) { c = algQadd_(a[j], algQmul_(c, r)); b[j - 1] = c; } a = b; }
    const d = a.length - 1; if (d > 3) return null; /* no rational root left: of degree 2 or 3, it splits no further */
    const lin = f => homog ? f[0] + v + (f[1] < 0 ? ' - ' : ' + ') + Math.abs(f[1]) + w : f[0] + v + (f[1] < 0 ? ' - ' : ' + ') + Math.abs(f[1]);
    const rest = a.reduce((P2, c, k) => algPut_(P2, homog ? { [v]: k, [w]: d - k } : { [v]: k }, c), new Map());
    const RW = algWhole_(rest), parts = F.map(f => lin(f).replace(/^1(?=[a-z])/, '').replace(/ \+ 1([a-z])$/, ' + $1').replace(/ - 1([a-z])$/, ' - $1'));
    let k = algQmul_(algQmul_(W.k, RW.k), algQ_(1, F.reduce((q, f) => q * f[0], 1))); /* (qv - p) is q(v - p/q): the q's come back out of the content */
    const restS = RW.P.size > 1 ? algPrint_(RW.P) : null; if (RW.P.size === 1 && algPk_(RW.P)) k = algQmul_(k, algPk_(RW.P));
    const groups = {}; parts.concat(restS ? [restS] : []).forEach(p => { groups[p] = (groups[p] || 0) + 1; });
    const fs = Object.keys(groups).map(p => '(' + p + ')' + (groups[p] > 1 ? '^' + groups[p] : ''));
    return algJoin_(k, cm, fs, P); }
  if (!Q.size) return null; const only = Q.size === 1 ? null : algPrint_(Q), kk = algQmul_(W.k, Q.size === 1 ? [...Q.values()][0].c : [1, 1]);
  const cm2 = Object.assign({}, cm); if (Q.size === 1) Object.keys([...Q.values()][0].m).forEach(v => { cm2[v] = (cm2[v] || 0) + [...Q.values()][0].m[v]; });
  return algJoin_(kk, cm2, only ? ['(' + only + ')'] : [], P);
}
function algJoin_(k, cm, fs, P) {
  if (k[1] !== 1) return null; const lv = Object.keys(cm).filter(v => cm[v]).sort().map(v => v + (cm[v] === 1 ? '' : '^' + cm[v])).join('');
  const lead = (k[0] === -1 ? '-' : k[0] === 1 ? '' : String(k[0])) + lv, s = lead + fs.join('');
  if (fs.reduce((n, f) => n + (/\^(\d+)$/.test(f) ? +/\^(\d+)$/.exec(f)[1] : 1), 0) + (lv ? 1 : 0) + (Math.abs(k[0]) !== 1 ? 1 : 0) < 2) return null; /* nothing taken out: it does not factorise */
  try { const e = algParse_(s); if (!e || algExact_(e).N.size === 0) return null; const x = algExact_(e); if (x.D.size !== 1 || algPadd_(x.N, P, -1).size) return null; } catch (err) { return null; }
  return s;
}
/* THE KEY A QUESTION'S OWN EXPRESSION GIVES for simplify, expand or factorise: the expression in the form asked, or null */
function algKeyOf_(form, text) {
  const e = algParse_(text, true); if (!e || !algVars_(e).size) return null; let x; try { x = algExact_(e); } catch (err) { return null; }
  let s = null;
  if (form === 'expand') s = x.D.size === 1 && algPk_(x.D) ? algPrint_(x.N) : null;
  else if (form === 'factorise') s = x.D.size === 1 && algPk_(x.D) ? algFactorPrint_(x.N) : null;
  else if (form === 'simplify') { if (algPk_(x.D)) s = algPrint_(x.N);
    else { const W = algWhole_(x.N), V = algWhole_(x.D), k = algQmul_(W.k, algQ_(V.k[1], V.k[0])); const vs = [...algVars_(e)];
      let N = W.P, D = V.P; if (vs.length === 1) { const a = algUni_(N, vs[0]), b = algUni_(D, vs[0]); const g = algUniGcd_(a, b); if (g == null) return null; if (g.length > 1) { try { N = algUniPoly_(algUniDivmod_(a, g).q, vs[0]); D = algUniPoly_(algUniDivmod_(b, g).q, vs[0]); } catch (err) { return null; } } }
      else if (N.size !== 1 && D.size !== 1) return null;
      const cN = algCommonMono_(N), cD = algCommonMono_(D), c = {}; Object.keys(cN).forEach(v => { if (cD[v]) c[v] = -Math.min(cN[v], cD[v]); });
      const cut = algPut_(new Map(), c, [1, 1]); N = algPmul_(algPmul_(N, cut), algPc_([k[0], 1])); D = algPmul_(algPmul_(D, cut), algPc_([k[1], 1]));
      const g2 = algGcd_((algInts_(N) || [1]).reduce(algGcd_, 0), (algInts_(D) || [1]).reduce(algGcd_, 0)) || 1; N = algPmul_(N, algPc_([1, g2])); D = algPmul_(D, algPc_([1, g2]));
      if (algPk_(D)) s = algPrint_(algPmul_(N, algPc_(algQ_(1, algPk_(D)[0])))); else s = (N.size > 1 ? '(' + algPrint_(N) + ')' : algPrint_(N)) + '/' + (D.size > 1 ? '(' + algPrint_(D) + ')' : '(' + algPrint_(D) + ')'); } }
  if (!s) return null; const K = algParse_(s); if (!K || algSame_(K, e) !== true || markAlgebra_('simplest', form + ' ' + s, s, 1) === null || markAlgebra_('simplest', form + ' ' + s, s, 1).marks !== 1) return null; return s;
}
/* THE DRAWINGS IN AN ANSWER (owner, 26 Dec, owner.json "Drawing answers": a card whose figure is the drawing space keeps the figure AND the
   Draw tool's pad, a copy of it; a drawing on either is marked, right on either is right): what was given is what was typed, then one line of
   strokes per surface drawn on. The last line is strokes when it starts as a point does (`strict`: only when it is surely two points or more);
   a line before it only when it is surely strokes, so a typed 60,000 stays words. { typed, inks }. */
function givenInks_(given, strict) {
  const L = String(given == null ? '' : given).split('\n'), sure = l => /^\d+,\d+[ ;]\d/.test(l), inks = [];
  if (L.length > 0 && (strict ? sure(L[L.length - 1]) : /^\d+,\d+/.test(L[L.length - 1]))) inks.unshift(L.pop());
  while (inks.length && L.length && sure(L[L.length - 1])) inks.unshift(L.pop());
  return { typed: L.join('\n'), inks };
}
if (typeof module !== 'undefined') module.exports = Object.assign(module.exports || {}, { givenInks_, markLeadIn_, markNorm_, markAccepts_, markExprSame_, markPlain_, markTyped_, markKeyFirm_, markKeyForms_, markAlgebra_, algSame_, algKeyOf_ });
