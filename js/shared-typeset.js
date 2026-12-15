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
  /* NOTHING TO DO IS THE COMMON CASE -- most of the library is prose -- so it is the first thing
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

