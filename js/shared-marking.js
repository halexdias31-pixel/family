/* @family. — js/shared-marking.js MARKING AN ANSWER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should.once */
/* ---------- from js/find-marking.js ---------- */
/* THE STATUSES ARE THE ONES words.json names (`status-<id>`). because: word:derive (least work: code does it, not a person) */
const statusIds_ = () => Object.keys(WORDS_FILE).filter(k => /^status-/.test(k)).map(k => k.slice('status-'.length));
/* THE ONE MARK RESULT: marks of outOf, the verdict they make, one line why. A `state` (empty | wait | unmarked) means nothing was marked. */
function markResult_(marks, outOf, why, more) {
  const m = Math.max(0, Number(marks) || 0), of = Math.max(0, Number(outOf) || 0);
  const verdict = more && more.state === 'unmarked' ? 'attempted' : (more && more.state) || !of ? 'untried' : m >= of ? 'right' : m > 0 ? 'part' : 'wrong';
  return Object.assign({ marks: m, outOf: of, verdict, why: String(why || '').split('\n')[0] }, more || {});
}
/* ANY STORED VERDICT (`right`, `wrong`, `rule:n/m`, an old `ai:n/m`, `sent`, nothing) or a mark result -> its statusIds_ id */
function statusOf_(v) {
  if (v && typeof v === 'object') return statusIds_().includes(v.verdict) ? v.verdict : 'untried';
  const r = verdictOf_(v);
  return r ? r.verdict : 'untried';
}
const statusWord_ = v => text_('status-' + (statusIds_().includes(v) ? v : statusOf_(v)));
/* AND READ BACK: a stored verdict as the one shape; `ai:` is an old AI mark, read only, never made again */
function verdictOf_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'wrong') return markResult_(t === 'right' ? 1 : 0, 1, '', { method: 'dogma' });
  if (t === 'sent') return markResult_(0, 0, '', { method: 'unmarked', state: 'unmarked' });
  const m = /^(ai|rule):(\d{1,3})\/(\d{1,3})$/.exec(t);
  if (!m) return null;
  return markResult_(+m[2], +m[3], '', { method: m[1] === 'ai' ? 'ai' : 'rules' });
}
/* HOW MUCH IS DONE (owner, 5 Dec: not done, part done, done), the one rule every screen and the backend read: a stored verdict as 0 to 1. A tick,
   a reading or a prayer said (`sent`) and a right answer are 1; marks are scored over available (1 of 2 is 0.5); taken back, forgotten, wrong or
   nothing is 0. The done record holds the verdict; this is what it means, said once. because: should.once+keeper */
function doneShare_(v) {
  const t = String(v == null ? '' : v);
  if (t === 'right' || t === 'sent') return 1;
  const r = verdictOf_(t);
  return r && r.outOf > 0 ? Math.min(1, r.marks / r.outOf) : 0;
}
/* AND HOW IT IS SHOWN: full, half (ARIA's mixed) or empty. */
const donePressed_ = share => (share >= 1 ? true : share > 0 ? 'mixed' : false);
/* ---------- MARKING IT § */
function markNorm_(s) {
  return String(s == null ? '' : s)
    /* ONLY A REAL TAG IS A TAG. § */
    .replace(/<\/?[a-z][a-z0-9]*(?=[\s\/>])[^>]*>/gi, ' ')
    /* AND THE ENTITIES A CELL IS WRITTEN IN ARE THE CHARACTERS A CHILD TYPES. § */
    .replace(/&radic;/g, '√').replace(/&deg;/g, '°').replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&pi;/g, 'π')
    .replace(/&pound;/g, '£').replace(/&euro;/g, '€').replace(/&minus;/g, '−')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    /* WHAT A PASTE OR A PHONE'S SMART PUNCTUATION ADDS (508): invisible characters go, curly quotes are straight, full-width digits are digits. */
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '')
    .replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/[\uff10-\uff19]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xff10 + 48))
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
    .replace(/[\u2044\u2215]/g, '/')
    .replace(/[\u00bc\u00bd\u00be\u2150-\u215e]/g, c => ' ' + {
      '\u00bc': '1/4', '\u00bd': '1/2', '\u00be': '3/4', '\u2150': '1/7', '\u2151': '1/9',
      '\u2152': '1/10', '\u2153': '1/3', '\u2154': '2/3', '\u2155': '1/5', '\u2156': '2/5',
      '\u2157': '3/5', '\u2158': '4/5', '\u2159': '1/6', '\u215a': '5/6', '\u215b': '1/8',
      '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8' }[c] + ' ')
    .replace(/\s*\/\s*/g, '/')
    /* ---------- WHAT THE MATHS KEYPAD WRITES, WHICH IS A BRACKET ROUND EVERY SLOT § */
    .replace(/sqrt\s*/g, '√').replace(/(^|[^a-z])root\s*(?=[\d(])/g, '$1√')
    .replace(/(^|[^a-z])pi(?![a-z])/g, '$1π')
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
    .replace(/[.\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    /* A TICK IS A TICK HOWEVER IT IS TYPED (owner, 18 Nov: a student's √ in a tick-or-cross table was marked wrong): the
       keypad's √ alone, ✔ or ☑ is ✓; ✘ or × alone is ✗. Only a whole answer or cell, so √9 stays a root. */
    .replace(/^[√✔☑]$/, '✓').replace(/^[✘×]$/, '✗');
}
/* A RAISED RUN IS A POWER, 10⁻¹⁴ as 10^-14 and 10²³ as 10^23, as the keypad stores it. */
const MARK_SUPS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
/* The words a unit is spelt in, each to the one symbol markNorm_ keeps (the SI Brochure's names and symbols). because: world:standards */
const MARK_SYNONYMS = { degree: '°', degrees: '°', deg: '°', percent: '%' };
/* ---------- OPTIONS ARE READ, AND THE ANSWER IS TYPED (owner, 9 Nov): one typed box for every part; the options are listed A, B, C to type. */
const CHOICE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/* WHAT WAS TYPED, AS OPTION NUMBERS (1-based): a letter, a number or an option's own words; null for nothing, [] for something that is no option. */
function choicePicks_(x, typed) {
  const opts = ((x && x.choices) || []).map(c => markNorm_(String(c).replace(/<[^>]*>/g, ' ')));
  const t = String(typed == null ? '' : typed).trim();
  if (!t) return null;
  const one = p => {
    const w = markNorm_(p);
    /* AN OPTION THAT IS ITSELF A LETTER (J, K, L, M) is read as itself first, before the A, B, C labels (owner, 18 Nov). */
    if (opts.indexOf(w) >= 0) return opts.indexOf(w) + 1;
    if (/^[a-z]$/.test(w) && w.charCodeAt(0) - 96 <= opts.length) return w.charCodeAt(0) - 96;
    if (/^\d+$/.test(w) && +w >= 1 && +w <= opts.length) return +w;
    const at = opts.indexOf(w);
    return at >= 0 ? at + 1 : 0;
  };
  const whole = one(t);
  if (whole) return [whole];
  let parts = t.split(/\s*(?:[,;>\n]|\bthen\b|\band\b)\s*/i).filter(Boolean);
  if (parts.length === 1) parts = t.split(/\s+/);
  const out = parts.map(one);
  return out.some(n => !n) ? [] : out;
}
/* ---------- A TYPED ANSWER AGAINST ITS KEY AND ACCEPTS (owner, 4 Dec: "6.93 cm (√48)" was marked 0 of 3): each form the scheme gives (the key's
   own parts, its value and the exact form in brackets, and each accept) is looked for in the answer, units aside: a number equal to it, a
   number inside a `rule: … each over A, each under B` range, or an exact form (√48, 4√3) standing on its own anywhere, brackets too. Right or
   wrong only: no method marks. because: keeper */
const MARK_UNIT = /(\d)\s*(?:mm|cm|km|m|kg|mg|g|ml|l|cl|s|ms|min|mins|h|hrs?|°c|°|%|p)(?:\^[23])?(?![a-z0-9])/g;
const markBare_ = s => markNorm_(s).replace(MARK_UNIT, '$1').replace(/\s+/g, ' ').trim();
/* the plain numbers an answer says, not a part of a root, power, fraction, ratio or list of digits. */
const markNums_ = g => { const out = [], re = /-?\d+(?:\.\d+)?/g; let m;
  while ((m = re.exec(g))) { const b = g[m.index - 1] || '', a = g[re.lastIndex] || ''; if (!/[√^\/:\d.]/.test(b) && !/[\/:^√\d.a-z]/.test(a)) out.push(+m[0]); } return out; };
const markHas_ = (g, f) => { let i = g.indexOf(f); while (i !== -1) { const b = g[i - 1] || '', a = g[i + f.length] || '';
    if (!/[\w.√^\/]/.test(b) && !/[\w.^\/]/.test(a)) return true; i = g.indexOf(f, i + 1); } return false; };
function markAccepts_(given, key, accept, or) {
  const g = markBare_(given); if (!g) return false;
  const alts = [key].concat(String(accept == null ? '' : accept).split(or || '|')).map(a => String(a == null ? '' : a)).filter(a => a.trim());
  return alts.some(a => { const r = /^\s*rule:/i.test(a) ? a.toLowerCase() : '';
    if (r) { const lo = /each over\s*(-?[\d.]+)/.exec(r), hi = /each under\s*(-?[\d.]+)/.exec(r); if (!lo && !hi) return false;
      return markNums_(g).some(n => (!lo || n >= +lo[1]) && (!hi || n <= +hi[1])); }
    const w = markBare_(a); if (w === g) return true;
    /* the key's parts: "6.93 cm (√48)" is 6.93 and √48, each a right answer. */
    return w.split(/[()]|\bor\b/).map(p => p.trim()).filter(Boolean).some(p => /^-?\d+(?:\.\d+)?$/.test(p) ? markNums_(g).some(n => Math.abs(n - +p) < 1e-9)
      : /^[-\d.√π^a-z\/]+$/.test(p) && /[√π^\/]/.test(p) ? markHas_(g, p) : false); });
}
if (typeof module !== 'undefined') module.exports = Object.assign(module.exports || {}, { markNorm_, markAccepts_ });
