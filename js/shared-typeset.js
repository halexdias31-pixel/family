/* @family. — js/shared-typeset.js TYPESETTING: FRACTIONS, POWERS, VECTORS AND MARKUP, for the site and the email (backend/files.json takes js/shared*.js). because: should.once (the glob finds each piece, not a person) */
/* How far ahead a typeset rule looks for its closing mark. § */
const TYPESET_ = { look: 40 };
/* A COLUMN VECTOR (importer, 6 Dec: a paper's vector read as ⟮top, bottom⟯): its entries, split at a comma, semicolon or gap, one above the
   other inside one group, drawn by the one block path as a fraction is (cardBlock_ group looks `vec`, `vec-e`). Unclosed, left as it is.
   tools/checks/typeset-vec.js. because: should.once */
const vecHtml_ = s => String(s).replace(/\u27ee([^\u27ee\u27ef]*)\u27ef/g, (m, in_) => { const es = in_.split(/\s*[,;]\s*|\s+/).map(t => t.trim()).filter(Boolean);
  return es.length ? cardBlock_({ type: 'group', tag: 'span', look: 'vec', blocks: es.map(e => ({ type: 'group', tag: 'span', look: 'vec-e', inner: e })) }) : m; });
/* A FRACTION SLASH, as entity or character (no g: each use that walks makes its own). */
const TYPESET_SLASH_RE = /&frasl;|\u2044|&#8260;/;
/* `typeset_` — A FRACTION IS DRAWN OVER ITS LINE, AND A POWER IS RAISED. § */
function typeset_(html) {
  let s = String(html == null ? '' : html);
  if (s.indexOf('\u27ee') !== -1) s = vecHtml_(s);
  /* NOTHING TO DO IS THE COMMON CASE -- most of the library is prose -- so it is the first task
     asked, before a regex is built or a tag is read. */
  if (s.indexOf('^') === -1 && !TYPESET_SLASH_RE.test(s)) return s;
  const k = { s: s };
  typesetKit_(k);
  typesetTerms_(k);
  typesetPowers_(k);
  typesetFracs_(k);
  return k.s;
}

/* THE TOOLS typeset_ READS WITH: what a term is made of, and where a tag or bracket opens and shuts. They read k.s live. */
function typesetKit_(k) {
  /* AN ELEMENT A TERM MAY BE MADE OF. `<p>` and `<li>` are not -- they are where a term ends. */
  const INLINE = /^(i|b|em|strong|sup|sub|span|u|var|small)$/;
  /* ENTITIES THAT ARE OPERATORS OR SPACES, so a term stops at them. Everything else written as an
     entity -- &radic;, &pi;, &deg;, &theta; -- is part of the number it touches. */
  const OP = /^(minus|times|divide|plusmn|middot|cdot|sdot|nbsp|ensp|emsp|thinsp|mdash|ndash|frasl|lt|gt|le|ge|ne|asymp|equiv|approx|rarr|larr|harr|rArr|hellip|amp|quot|lsquo|rsquo|ldquo|rdquo|there4|#8260|#8722|#160)$/;
  /* A CHARACTER A TERM MAY BE MADE OF: § */
  const ATOM = /[0-9A-Za-z\u00b0\u00b2\u00b3\u00b9\u00bc-\u00be\u0307\u0370-\u03ff\u2070-\u209f\u2032\u2033\u2150-\u215e\u221a\u221e]/;
  const PAIR = { '(': ')', '[': ']', '{': '}' }, BACK = { ')': '(', ']': '[', '}': '{' };
  const FN = /^(sin|cos|tan|log|ln|lg|exp)$/;

  /* WHERE A POSITION SITS: inside a tag, inside an <svg>, and how many <sup>/<sub> deep. Read from
     the start each time, because the string changes under it as fractions are drawn. */
  const where = p => {
    const re = /<(\/?)([a-zA-Z][\w-]*)[^>]*>/g;
    let m, deep = 0, raw = 0;
    while ((m = re.exec(k.s)) && m.index < p) {
      if (p < m.index + m[0].length) return { tag: true, deep: deep, raw: raw > 0 };
      const n = m[2].toLowerCase(), by = m[1] ? -1 : (/\/>$/.test(m[0]) ? 0 : 1);
      if (n === 'sup' || n === 'sub') deep += by;
      if (n === 'svg' || n === 'math' || n === 'script' || n === 'style') raw += by;
    }
    return { tag: false, deep: deep, raw: raw > 0 };
  };
  /* THE ELEMENT CLOSING AT `end` (just past `</name>`): where its own opening tag starts. Counted,
     not matched, because a numerator holds superscripts of its own -- d<sup>2</sup>y. */
  const openOf = (end, name) => {
    const re = new RegExp('<(/?)' + name + '\\b[^>]*>', 'gi'), all = [];
    let m;
    while ((m = re.exec(k.s)) && m.index < end) all.push(m);
    for (let k = all.length - 1, d = 0; k >= 0; k--) {
      d += all[k][1] ? 1 : -1;
      if (d === 0) return all[k].index;
    }
    return -1;
  };
  /* AND THE OTHER WAY: the element opening at `at`, and just past its closing tag. */
  const shutOf = (at, name) => {
    const re = new RegExp('<(/?)' + name + '\\b[^>]*>', 'gi');
    re.lastIndex = at;
    for (let m, d = 0; (m = re.exec(k.s));) {
      d += m[1] ? -1 : 1;
      if (d === 0) return m.index + m[0].length;
    }
    return -1;
  };
  /* BRACKETS, counted in the text and stepping over tags, on any string -- `bare` asks it of an
     operand rather than of the whole. */
  const brFwd = (t, at) => {
    const o = t[at], c = PAIR[o];
    for (let i = at, d = 0; i < t.length; i++) {
      if (t[i] === '<') { const g = t.indexOf('>', i); if (g < 0) return -1; i = g; continue; }
      if (t[i] === o) d++;
      else if (t[i] === c && --d === 0) return i;
    }
    return -1;
  };
  const brBack = at => {
    const c = k.s[at], o = BACK[c];
    for (let i = at, d = 0; i >= 0; i--) {
      if (k.s[i] === '>') { const l = k.s.lastIndexOf('<', i); if (l < 0) return -1; i = l; continue; }
      if (k.s[i] === c) d++;
      else if (k.s[i] === o && --d === 0) return i;
    }
    return -1;
  };
  Object.assign(k, { INLINE, OP, ATOM, PAIR, BACK, FN, where, openOf, shutOf, brFwd, brBack });
}

/* A TERM EITHER SIDE OF A SLASH, the gaps around it, and the stacked fraction drawn from two. */
function typesetTerms_(k) {
  const { INLINE, OP, ATOM, PAIR, BACK, openOf, shutOf, brFwd, brBack } = k;
  /* THE TERM ENDING AT `end`, read leftwards: elements, bracket groups, entities that are not
     operators, and the characters above, until a space or an operator. Returns where it starts. */
  const termBack = end => {
    let i = end;
    while (i > 0) {
      const c = k.s[i - 1];
      if (c === '>') {
        const l = k.s.lastIndexOf('<', i - 1), t = /^<\/([a-zA-Z]\w*)>$/.exec(k.s.slice(l, i));
        if (!t || !INLINE.test(t[1].toLowerCase())) break;
        const o = openOf(i, t[1].toLowerCase());
        if (o < 0) break;
        i = o;
      } else if (BACK[c]) {
        const o = brBack(i - 1);
        if (o < 0) break;
        i = o;
      } else if (c === ';') {
        const a = k.s.lastIndexOf('&', i - 1), e = a < 0 ? null : /^&(#?\w+);$/.exec(k.s.slice(a, i));
        if (!e || OP.test(e[1])) break;
        i = a;
      } else if (c === '.' && /\d/.test(k.s[i - 2] || '') && /\d/.test(k.s[i] || '')) {
        i--;
      } else if (ATOM.test(c)) {
        i--;
      } else break;
    }
    return i;
  };
  /* AND THE TERM STARTING AT `from`, read rightwards. Returns where it ends. */
  const TAG = /<([a-zA-Z]\w*)\b[^>]*>/y;
  const termFwd = from => {
    let i = from;
    while (i < k.s.length) {
      const c = k.s[i];
      if (c === '<') {
        TAG.lastIndex = i;
        const t = TAG.exec(k.s);
        if (!t || !INLINE.test(t[1].toLowerCase())) break;
        const z = shutOf(i, t[1].toLowerCase());
        if (z < 0) break;
        i = z;
      } else if (PAIR[c]) {
        const z = brFwd(k.s, i);
        if (z < 0) break;
        i = z + 1;
      } else if (c === '&') {
        const e = /^&(#?\w+);/.exec(k.s.slice(i, i + 12));
        if (!e || OP.test(e[1])) break;
        i += e[0].length;
      } else if (c === '.' && /\d/.test(k.s[i - 1] || '') && /\d/.test(k.s[i + 1] || '')) {
        i++;
      } else if (ATOM.test(c)) {
        i++;
      } else break;
    }
    return i;
  };
  const GAP = /^(?:\s|&nbsp;)+/;
  const gapBack = at => {
    let i = at;
    for (;;) {
      if (i > 0 && /\s/.test(k.s[i - 1])) i--;
      else if (k.s.slice(i - 6, i) === '&nbsp;') i -= 6;
      else return i;
    }
  };
  const bare = t => {
    const u = t.replace(/^(?:\s|&nbsp;)+|(?:\s|&nbsp;)+$/g, '');
    return u[0] === '(' && brFwd(u, 0) === u.length - 1 ? u.slice(1, -1) : u;
  };
  const stack = (n, d) => cardBlock_({ type: 'group', tag: 'span', look: 'frac', blocks: [{ type: 'group', tag: 'span', look: 'frac-n', inner: bare(n) },
    { type: 'group', tag: 'span', look: 'frac-s', inner: '/' }, { type: 'group', tag: 'span', look: 'frac-d', inner: bare(d) }] });
  Object.assign(k, { termBack, termFwd, GAP, gapBack, bare, stack });
}

function typesetPowers_(k) {
  const { where, PAIR, brFwd } = k;
  /* ---------- POWERS FIRST, so `x^(5/2)` is a power before anything looks at its slash ---------- */
  for (let from = 0; ;) {
    const p = k.s.indexOf('^', from);
    if (p === -1) break;
    from = p + 1;
    const w = where(p);
    if (w.tag || w.raw) continue;
    let exp = '', end = p + 1;
    if (PAIR[k.s[p + 1]]) {
      const z = brFwd(k.s, p + 1);
      if (z < 0) continue;
      exp = k.s.slice(p + 2, z);
      end = z + 1;
    } else {
      const t = /^(?:-|&minus;|\u2212|\+)?(?:\d+(?:\.\d+)?|[A-Za-z\u0370-\u03ff]+|[\u00bc-\u00be\u2150-\u215e]|<i>[^<]*<\/i>)/
        .exec(k.s.slice(p + 1, p + TYPESET_.look));
      if (!t) continue;
      exp = t[0];
      end = p + 1 + t[0].length;
    }
    if (!exp.trim()) continue;
    /* A HYPHEN IN AN INDEX IS A MINUS SIGN, and set as one: 4<sup>−2</sup>, not 4<sup>-2</sup>. */
    k.s = k.s.slice(0, p) + cardBlock_({ type: 'group', tag: 'sup', inner: exp.replace(/^-/, '&minus;') }) + k.s.slice(end);
    from = p;
  }
}

function typesetFracs_(k) {
  const { where, openOf, shutOf, termBack, termFwd, GAP, gapBack, stack, FN } = k;
  /* ---------- THEN EVERY FRACTION SLASH, left to right -------------------------------------------- */
  const SL = new RegExp(TYPESET_SLASH_RE.source, 'g');
  for (let from = 0; ;) {
    SL.lastIndex = from;
    const m = SL.exec(k.s);
    if (!m) break;
    const p = m.index, q = p + m[0].length;
    from = q;
    const w = where(p);
    if (w.tag || w.raw) continue;
    /* A FRACTION IN AN INDEX IS A SMALL STACKED FRACTION (owner, 16 Nov: "x to the power of a half looks goofy"): x<sup>1/2</sup>, x<sup>n/2</sup>, x<sup>−2x/3</sup>
       and a half-typed one on the keypad (its hole and caret are one marker character each here) all set as one small top over one small bottom, its
       foot level with the index's line -- every index, every page, this one place. The slash stays in it for copying and reading aloud (`frac-s`). */
    if (w.deep) {
      const T = '[0-9A-Za-z.\u0370-\u03ff]+', a = new RegExp(T + '$').exec(k.s.slice(Math.max(0, p - 24), p)), b = new RegExp('^' + T).exec(k.s.slice(q, q + 24));
      if (!a || !b) continue;
      const ix = cardBlock_({ type: 'group', tag: 'span', look: 'frac-ix', inner: cardBlock_({ type: 'group', tag: 'span', look: 'frac-ix-n', text: a[0] })
        + cardBlock_({ type: 'group', tag: 'span', look: 'frac-s', inner: '/' }) + cardBlock_({ type: 'group', tag: 'span', look: 'frac-ix-d', text: b[0] }) });
      k.s = k.s.slice(0, p - a[0].length) + ix + k.s.slice(q + b[0].length);
      from = p - a[0].length + ix.length;
      continue;
    }
    /* THE TOP. */
    const le = gapBack(p);
    let ls = termBack(le), whole = '', num;
    if (ls === le) continue;
    if (/^<\/sup>$/.test(k.s.slice(le - 6, le))) {
      const o = openOf(le, 'sup');
      const pre = k.s.slice(ls, o), inner = k.s.slice(k.s.indexOf('>', o) + 1, le - 6);
      if (!pre) num = inner;
      else if (/^\(?\d+\)?$/.test(pre)) { whole = pre; num = inner; }
      else num = k.s.slice(ls, le);
    } else {
      const f = /(sin|cos|tan|log|ln|lg|exp)(?:\s|&nbsp;)+$/.exec(k.s.slice(0, ls));
      if (f && !/[A-Za-z]/.test(k.s[f.index - 1] || '')) ls = f.index;
      num = k.s.slice(ls, le);
    }
    /* THE BOTTOM. */
    const g = GAP.exec(k.s.slice(q, q + TYPESET_.look));
    const rs = q + (g ? g[0].length : 0);
    let re, den;
    if (/^<sub\b/i.test(k.s.slice(rs, rs + 5))) {
      re = shutOf(rs, 'sub');
      if (re < 0) continue;
      den = k.s.slice(k.s.indexOf('>', rs) + 1, re - 6);
    } else {
      re = termFwd(rs);
      if (re === rs) continue;
      if (FN.test(k.s.slice(rs, re))) {
        const h = GAP.exec(k.s.slice(re, re + TYPESET_.look));
        const more = h ? termFwd(re + h[0].length) : re;
        if (h && more > re + h[0].length) re = more;
      }
      den = k.s.slice(rs, re);
    }
    const out = whole ? cardBlock_({ type: 'group', tag: 'span', look: 'frac-mixed', inner: whole + stack(num, den) }) : stack(num, den);
    k.s = k.s.slice(0, ls) + out + k.s.slice(re);
    /* FROM WHERE THIS ONE STARTED, not after it: a fraction inside its numerator was inside a
       <sup> a moment ago and skipped as an index, and it is in a span now and should be drawn. */
    from = ls;
  }
}


/* `mathml_` — MATHS DRAWN AS MATHS (owner, 22 Dec: "the notations look goofy" — a fraction set with a slash, a root with brackets, the indices
   awkward, in the body's own type). The site's maths as it is stored (a printed fraction <sup>a</sup>&frasl;<sub>b</sub>, a paper's stacked
   spans and root bar from tools/lib/paper-maths.js, typeset_'s fraction groups, <i>x</i><sub>n</sub>, √(…), a⁄b) read once into MathML,
   which every browser draws natively: a fraction stacked (<mfrac>), a root under its bar (<msqrt>/<mroot>), indices set as indices
   (<msub>/<msup>/<msubsup>), operators spaced as maths spaces them, in the math font (css `math`). Only for the screen: the stored words, and
   so the marker's canonical text, never change, and each <math> carries its plain reading as `data-say` for Readable. A slash whose reach is
   not certain (x + 3⁄5, 2x⁄3) stays inline: precedence is never guessed. `whole` reads all of it as maths (an info card's formula).
   Strings only (no DOM), so the backend and every check read it as the page does. tools/checks/math-render.js. because: should.once+owner */
const MML_ENT = { thinsp: ' ', ensp: ' ', emsp: ' ', sup2: '²', sup3: '³', sup1: '¹', middot: '·', sdot: '⋅', cdot: '⋅', plusmn: '±', there4: '∴', ne: '≠' };
const MML_REL = /^[=<>≤≥≠≈→≡∼∝]$/, MML_ADD = /^[+\-−±∓]$/, MML_FN = /^(sin|cos|tan|log|ln|lg|exp|sec|cosec|cot)$/;
/* each operator's spoken words key (words.json, every language) */
const MML_OPSAY = { '=': 'say-equals', '+': 'say-plus', '−': 'say-minus', '-': 'say-minus', '×': 'say-times', '÷': 'say-divided', '±': 'say-plus-minus', '<': 'say-less', '>': 'say-greater', '≤': 'say-at-most', '≥': 'say-at-least', '≠': 'say-not', '≈': 'say-about' };
const mmlOver_ = (a, b) => text_('say-frac', { a, b });
const mmlEsc_ = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* THE MARKUP AS A TREE: text, elements (open tag, children, close), and what is kept whole (svg, an existing <math>, a comment, a void tag). */
function mmlTree_(h) {
  const root = { kids: [] }, st = [root], re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b[^>]*>|[^<]+|</g;
  for (let m; (m = re.exec(h));) {
    const top = st[st.length - 1];
    if (!m[2]) { top.kids.push(m[0][0] === '<' && m[0].length > 1 ? { raw: m[0] } : { t: m[0] }); continue; }
    const name = m[2].toLowerCase();
    if (m[1]) { let i = st.length - 1; while (i > 0 && st[i].tag !== name) i--; if (!i) { top.kids.push({ raw: m[0] }); continue; } st.length = i; continue; }
    if (/^(svg|math|script|style|textarea|pre|code)$/.test(name)) {
      const r = new RegExp('<(/?)' + name + '\\b[^>]*>', 'gi'); r.lastIndex = re.lastIndex; let d = 1, z = h.length;
      for (let n; (n = r.exec(h));) { d += n[1] ? -1 : 1; if (!d) { z = n.index + n[0].length; break; } }
      top.kids.push({ raw: h.slice(m.index, z) }); re.lastIndex = z; continue; }
    if (/\/>$/.test(m[0]) || /^(br|img|hr|input|wbr|col|area|source|meta|link)$/.test(name)) { top.kids.push({ raw: m[0] }); continue; }
    const n = { tag: name, open: m[0], kids: [] }; top.kids.push(n); st.push(n);
  }
  return root;
}
const mmlOut_ = n => n.raw != null ? n.raw : n.t != null ? n.t : n.tag ? n.open + n.kids.map(mmlOut_).join('') + '</' + n.tag + '>' : n.kids.map(mmlOut_).join('');
const mmlCls_ = n => (/\bclass\s*=\s*"([^"]*)"/.exec(n.open || '') || [])[1] || '';
const mmlText_ = s => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? +('0' + e.slice(1).toLowerCase()) : +e.slice(1))
  : MML_ENT[e] != null ? MML_ENT[e] : typeof HTML_ENT !== 'undefined' && HTML_ENT[e] != null ? HTML_ENT[e] : m);
const mmlPlain_ = n => n.t != null ? mmlText_(n.t) : n.kids ? n.kids.map(mmlPlain_).join('') : '';
/* AN ELEMENT AS MATHS: an index, a fraction (each way the site writes one), a root's bar, a variable; null when it is words. */
function mmlKind_(n) {
  if (!n.tag) return null;
  const c = mmlCls_(n), els = n.kids.filter(k => k.tag);
  if (n.tag === 'sup' || n.tag === 'sub') return n.tag;
  if (/\b(m-frac|frac|frac-ix)\b/.test(c) && els.length >= 2) return 'frac';
  if (/\bfrac-mixed\b/.test(c)) return 'mixed';
  if (/\binsh-rad\b/.test(c) || (n.tag === 'span' && /border-top\s*:/.test(n.open))) return 'bar';
  if ((n.tag === 'i' || n.tag === 'var' || n.tag === 'em') && !els.length) { const t = mmlPlain_(n).trim(); if (t && t.length <= 3 && !/\s/.test(t)) return 'id'; }
  return null;
}
/* A RUN OF NODES AS TOKENS. Words break a run of maths in prose (`whole` off); in maths everything is maths. */
function mmlTokens_(kids, whole) {
  const out = [];
  kids.forEach((n, ix) => {
    if (n.t == null) {
      const k = mmlKind_(n);
      if (k === 'id') return out.push({ k: 'id', v: mmlPlain_(n).trim() });
      if (k === 'sup' || k === 'sub' || k === 'bar') return out.push({ k, kids: n.kids });
      if (k === 'frac') { const e = n.kids.filter(x => x.tag && !/\bfrac-s\b/.test(mmlCls_(x))); return out.push({ k: 'frac', n: e[0].kids, d: e[e.length - 1].kids }); }
      if (k === 'mixed') { out.push(...mmlTokens_(n.kids, true)); return; }
      return out.push({ k: 'brk', node: n });
    }
    const s = mmlText_(n.t), next = kids[ix + 1], re = /(\d+(?:\.\d+)?)|([A-Za-z]+)|([\u0370-\u03ff])|(\s+)|([=+\-−×÷±∓<>≤≥≠≈→≡∼∝·⋅°%′″∞])|([(\[{])|([)\]}])|(\u2044|\/)|(\u221a)|([²³¹])|([\s\S])/gu;
    for (let m; (m = re.exec(s));) {
      if (m[1]) out.push({ k: 'num', v: m[1] });
      else if (m[2]) {
        const w = m[2], at = re.lastIndex, glued = at === s.length && next && /^(sup|sub)$/.test(next.tag || '');
        if (MML_FN.test(w)) out.push({ k: 'fn', v: w });
        else if (whole) [...w].forEach(v => out.push({ k: 'id', v })); /* in a formula, letters side by side are a product (2as, mgh) */
        else if (w.length === 1 && (glued || /(?:\d|[+\-−×÷=<>≤≥(^\/\u2044]\s*)$/.test(s.slice(0, m.index)) || /^(?:[\d)^\/\u2044²³]|\s*[+\-−×÷=<>≤≥])/.test(s.slice(at)))) out.push({ k: 'id', v: w });
        else out.push({ k: 'word', v: w });
      }
      else if (m[3]) out.push({ k: 'id', v: m[3] });
      else if (m[4]) out.push({ k: 'sp', v: m[4] });
      else if (m[5]) out.push({ k: 'op', v: m[5] === '-' ? '−' : m[5] });
      else if (m[6]) out.push({ k: 'open', v: m[6] });
      else if (m[7]) out.push({ k: 'close', v: m[7] });
      else if (m[8]) out.push({ k: 'sl', v: m[8] });
      else if (m[9]) out.push({ k: 'rad' });
      else if (m[10]) out.push({ k: 'sup', v: { '²': '2', '³': '3', '¹': '1' }[m[10]] });
      else out.push({ k: whole && /[.,;:!?]/.test(m[11]) ? 'op' : 'pc', v: m[11] });
    }
  });
  return out;
}
const mmlSayScript_ = (k, c) => ' ' + (k === 'sup' ? text_(c.say === '2' ? 'say-squared' : c.say === '3' ? 'say-cubed' : 'say-power', { n: c.say }) : c.say);
/* TOKENS TO MATHML: brackets grouped, a printed fraction joined, indices on their base, roots over what they hold, then each sure slash stacked. */
function mmlParse_(toks) {
  let it = [];
  const atom = (k, ml, say, more) => Object.assign({ k, ml, say }, more || {});
  const nb = (j, d) => { while (toks[j] && toks[j].k === 'sp') j += d; return toks[j]; };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    /* TERMS SET APART STAY APART (owner, 25 Dec: Edexcel 2025 P2 Q29's "a, 3a, 4a" read "a3a4a"): a space between two terms with no sign
       between them is a gap, drawn and read as one, never a product. tools/checks/math-render.js */
    if (t.k === 'sp') { const L = it[it.length - 1], R = nb(i, 1);
      if (L && /^(num|id|fn|grp|frac|txt)$/.test(L.k) && R && /^(num|id|fn|open|frac|rad|brk)$/.test(R.k)) it.push(atom('gap', '<mtext>\u2003</mtext>', ','));
      continue; }
    if (t.k === 'open') {
      const shut = { '(': ')', '[': ']', '{': '}' }[t.v]; let d = 0, j = i;
      for (; j < toks.length; j++) { if (toks[j].k === 'open') d++; else if (toks[j].k === 'close' && --d === 0) break; }
      if (j < toks.length && toks[j].v === shut) { const inner = mmlParse_(toks.slice(i + 1, j));
        it.push(atom('grp', '<mrow><mo>' + mmlEsc_(t.v) + '</mo>' + inner.ml + '<mo>' + mmlEsc_(shut) + '</mo></mrow>', '(' + inner.say + ')', { inner })); i = j; continue; }
      it.push(atom('mo', '<mo>' + mmlEsc_(t.v) + '</mo>', '', { v: t.v })); continue;
    }
    if (t.k === 'num') it.push(atom('num', '<mn>' + t.v + '</mn>', t.v));
    else if (t.k === 'id') { const P = toks[i - 1], A = nb(i + 1, 1), A2 = A && A.k === 'sup' ? nb(toks.indexOf(A) + 1, 1) : A;
      /* A UNIT IS UPRIGHT (owner, 25 Dec: "11m²" set italic as a variable): a unit's letter right after a number, ending the run or before
         punctuation, is the unit (m, g, s, l, N, J, W), not a variable; a variable stays italic. tools/checks/math-render.js */
      const unit = MML_UNIT.test(t.v) && P && P.k === 'num' && (!A2 || /^(pc|close)$/.test(A2.k) || (A2.k === 'op' && /^[,.;:]$/.test(A2.v)));
      it.push(atom('id', (unit ? '<mi mathvariant="normal">' : '<mi>') + mmlEsc_(t.v) + '</mi>', t.v)); }
    else if (t.k === 'fn') it.push(atom('fn', '<mi>' + t.v + '</mi>', t.v));
    else if (t.k === 'txt' || t.k === 'word') it.push(atom('txt', '<mtext>' + mmlEsc_(t.v) + '</mtext>', t.v));
    else if (t.k === 'sup' || t.k === 'sub' || t.k === 'bar') it.push(atom(t.k, '', '', { c: t.v != null ? mmlParse_([{ k: 'num', v: t.v }]) : mmlParse_(mmlTokens_(t.kids, true)) }));
    else if (t.k === 'frac') { const n = mmlParse_(mmlTokens_(t.n, true)), d = mmlParse_(mmlTokens_(t.d, true));
      it.push(atom('frac', '<mfrac>' + n.ml + d.ml + '</mfrac>', mmlOver_(n.say, d.say))); }
    else if (t.k === 'sl') it.push(atom('sl', '<mo>' + t.v + '</mo>', text_('say-over'), { v: t.v }));
    else if (t.k === 'rad') it.push(atom('rad', '<mo>√</mo>', text_('say-root')));
    else if (t.k === 'brk') it.push(atom('txt', '<mtext>' + mmlOut_(t.node) + '</mtext>', mmlPlain_(t.node)));
    else it.push(atom('mo', '<mo>' + mmlEsc_(t.v) + '</mo>', MML_OPSAY[t.v] ? text_(MML_OPSAY[t.v]) : t.v, { v: t.v }));
  }
  /* a printed fraction (<sup>a</sup>⁄<sub>b</sub>), and an index before a root (³√) */
  for (let i = 0; i < it.length; i++) {
    if (it[i].k === 'sup' && it[i + 1] && it[i + 1].k === 'sl' && it[i + 1].v === '\u2044' && it[i + 2] && it[i + 2].k === 'sub') {
      const n = it[i].c, d = it[i + 2].c; it.splice(i, 3, atom('frac', '<mfrac>' + n.ml + d.ml + '</mfrac>', mmlOver_(n.say, d.say))); }
    else if (it[i].k === 'sup' && it[i + 1] && it[i + 1].k === 'rad') { it[i + 1].idx = it[i].c; it.splice(i, 1); }
  }
  /* indices on their base */
  const BASE = /^(num|id|fn|grp|frac|scr|txt)$/;
  for (let i = 0; i < it.length; i++) {
    const s = it[i]; if (s.k !== 'sup' && s.k !== 'sub') continue;
    const b = i > 0 && BASE.test(it[i - 1].k) ? it[i - 1] : null;
    if (b && b.k === 'scr' && b.sub && !b.sup && s.k === 'sup') { it.splice(i - 1, 2, atom('scr', '<msubsup>' + b.base.ml + b.sub.ml + s.c.ml + '</msubsup>', b.say + mmlSayScript_('sup', s.c), { base: b.base, sub: b.sub, sup: s.c })); i--; continue; }
    const base = b || atom('mo', '<mrow></mrow>', ''), tag = s.k === 'sup' ? 'msup' : 'msub';
    const sc = atom('scr', '<' + tag + '>' + base.ml + s.c.ml + '</' + tag + '>', base.say + mmlSayScript_(s.k, s.c), { base, [s.k]: s.c });
    if (b) { it.splice(i - 1, 2, sc); i--; } else it.splice(i, 1, sc);
  }
  /* a root over its bar, its bracket or the term it touches */
  for (let i = it.length - 1; i >= 0; i--) {
    const r = it[i], a = it[i + 1]; if (r.k !== 'rad' || !a) continue;
    const c = a.k === 'bar' ? a.c : a.k === 'grp' ? a.inner : /^(num|id|scr|frac)$/.test(a.k) ? a : null;
    if (!c) continue;
    it.splice(i, 2, atom('sqrt', r.idx ? '<mroot>' + '<mrow>' + c.ml + '</mrow>' + r.idx.ml + '</mroot>' : '<msqrt>' + c.ml + '</msqrt>', r.idx ? text_('say-root-n', { n: r.idx.say, x: c.say }) : text_('say-root-of', { x: c.say })));
  }
  it = it.map(x => (x.k === 'bar' ? atom('grp', '<mover>' + x.c.ml + '<mo>‾</mo></mover>', x.c.say) : x));
  /* a slash stacked only where both its sides are certain: a term each side, and nothing else multiplying or added on before it */
  const TERM = /^(num|id|grp|scr|frac|sqrt)$/;
  for (let i = 1; i < it.length - 1; i++) {
    const s = it[i]; if (s.k !== 'sl') continue;
    const L = it[i - 1], R = it[i + 1], pre = it[i - 2], post = it[i + 2];
    if (!TERM.test(L.k) || !TERM.test(R.k)) continue;
    if (s.v === '/' && !(L.k === 'num' && R.k === 'num')) continue;
    if (pre && !(pre.k === 'mo' && (MML_REL.test(pre.v) || pre.v === ','))) continue;
    if (post && !(post.k === 'mo' && (MML_REL.test(post.v) || MML_ADD.test(post.v) || post.v === ','))) continue;
    const top = L.k === 'grp' && L.inner ? L.inner : L, bot = R.k === 'grp' && R.inner ? R.inner : R;
    it.splice(i - 1, 3, atom('frac', '<mfrac><mrow>' + top.ml + '</mrow><mrow>' + bot.ml + '</mrow></mfrac>', mmlOver_(L.say, R.say))); i--;
  }
  return { ml: it.length === 1 ? it[0].ml : '<mrow>' + it.map(x => x.ml).join('') + '</mrow>', say: it.map(x => x.say).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() };
}
const MML_UNIT = /^[mgslNJW]$/;
/* A PART'S LABEL IS WORDS (owner, 25 Dec: "part (a)" set italic in the maths face): a lone letter or numeral in brackets, as "(a)", "(ii)";
   and a choice's letter, "(A)" to "(E)" (live walk, 28 Dec: ENEM 2024 Q147's choices, each line holding maths, lettered in the maths face). */
const MML_PART = /^\((?:[a-h]|[A-E]|i{1,3}|iv|vi{0,3}|ix)\)$/;
const MML_SHAPE = /^(id|sup|sub|frac|bar|rad|fn)$/;
/* ONE ELEMENT'S CHILDREN: each run of maths among its words made one <math>; an element that is words itself is read the same way, inside. */
function mmlKids_(n, whole) {
  if (whole) { const t = mmlTokens_(n.kids, true); if (!t.some(x => MML_SHAPE.test(x.k) || x.k === 'sl')) return false;
    const p = mmlParse_(t); n.kids = [{ raw: '<math display="inline" data-say="' + mmlEsc_(p.say) + '">' + p.ml + '</math>' }]; return true; }
  let did = false;
  n.kids.forEach(k => { if (k.tag && !mmlKind_(k) && mmlKids_(k)) did = true; });
  const toks = mmlTokens_(n.kids), out = [];
  /* each token's source: tokens of one text node share it, so a run that is not maths is put back as its words */
  const runs = []; let cur = null;
  toks.forEach(t => { const m = !/^(word|pc|brk)$/.test(t.k) && !(t.k === 'txt'); if (m) { (cur = cur || []).push(t); } else { if (cur) runs.push(cur); cur = null; runs.push(t); } });
  if (cur) runs.push(cur);
  const back = t => t.k === 'brk' ? mmlOut_(t.node) : mmlEsc_(t.v == null ? '' : t.v);
  const said = t => t.k === 'sp' ? t.v : t.k === 'num' || t.k === 'id' || t.k === 'op' || t.k === 'open' || t.k === 'close' || t.k === 'sl' || t.k === 'fn' ? mmlEsc_(t.v) : t.k === 'rad' ? '√' : null;
  runs.forEach(r => {
    if (!Array.isArray(r)) return out.push(back(r));
    let a = 0, z = r.length; while (a < z && r[a].k === 'sp') a++; while (z > a && r[z - 1].k === 'sp') z--;
    let lead = r.slice(0, a).map(t => t.v).join(''), tail = r.slice(z).map(t => t.v).join(''), body = r.slice(a, z);
    /* A LABEL BEFORE THE MATHS IS WORDS (live walk, 28 Dec: ENEM 2023 Q170's "(A) 6,7%" set as the maths "(𝐴) 6"): "(A)", "(ii)" opening a run is
       put back as its words, and the rest of the run read alone */
    if (body.length > 3 && body[0].k === 'open' && body[2].k === 'close' && MML_PART.test(body.slice(0, 3).map(x => x.v).join(''))) {
      let b = 3; while (b < body.length && body[b].k === 'sp') b++; lead += body.slice(0, b).map(x => x.v).join(''); body = body.slice(b); }
    if (!body.some(x => MML_SHAPE.test(x.k) || (x.k === 'sl' && x.v === '\u2044'))) {
      const plain = body.map(said); if (plain.every(x => x != null)) return out.push(mmlEsc_(lead) + plain.join('') + mmlEsc_(tail));
    }
    if (!body.length) return out.push(mmlEsc_(lead + tail));
    if (MML_PART.test(body.map(x => x.v == null ? '' : x.v).join(''))) return (did = true, out.push(mmlEsc_(lead + body.map(x => x.v).join('') + tail)));
    did = true; const p = mmlParse_(body);
    out.push(mmlEsc_(lead) + '<math display="inline" data-say="' + mmlEsc_(p.say) + '">' + p.ml + '</math>' + mmlEsc_(tail));
  });
  if (did) n.kids = [{ raw: out.join('') }];
  return did;
}
function mathml_(html, whole) {
  const s = String(html == null ? '' : html);
  /* NOTHING TO DO IS THE COMMON CASE (prose): no index, variable, fraction or root, the string is returned as it came */
  if (!/<su[pb]\b|<i>|<var>|&frasl;|\u2044|&radic;|\u221a|&#8730;|&#8260;|frac|insh-rad|border-top|[²³]/.test(s) && !(whole && /[A-Za-z0-9]/.test(s))) return s;
  try { const T = mmlTree_(s); return mmlKids_(T, !!whole) ? mmlOut_(T) : s; } catch (e) { return s; }
}
