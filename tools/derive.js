#!/usr/bin/env node
/* @family. — tools/derive.js THE ARBITRARINESS FINDER-AND-FIXER (owner, 29 Nov): mechanical, no AI. It reads data/settings/*.json, style.css, js/*.js and
   backend/*.gs and finds typed values that could be derived:
     1 duplicated facts  — one significant literal written in two places for one meaning (fix: JSON {"$ref":"file#path"}, CSS var(--token))
     2 hand-ordered lists — an array of objects whose order is exactly a sort by one field (fix: {"$sort": field, "items": [...]})
     3 hand groupings    — groups whose membership is exactly one shared field of the items they name (listed)
     4 typed arithmetic  — a number equal to a+b, a*b or a/b of two other named numbers in its file (fix: CSS calc(), JSON {"$calc":"a*b"})
   Every typed value is then classed by data/settings/principles.json as governed, owner-fact or unexplained; the unexplained count is a ratchet held
   in data/settings/derive.json that may only fall. Writes docs/derive-queue.md. `--fix 1` (or 1,4) applies the safe fixes of those categories;
   JSON fixes only in derive.json `refSafe` files (every reader of them resolves through tools/lib/site-data.js resolve()). No checks (rule 1.75). */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, read, text, srcFiles, writeIfChanged } = require('./lib/gen.js');
const { resolve } = require('./lib/site-data.js');

const CFG = 'data/settings/derive.json', PRIN = 'data/settings/principles.json', PAGE = 'docs/derive-queue.md';
const cfg = () => Object.assign({ unexplained: null, refSafe: [], skip: [] }, read(CFG) || {});
const TOL = 1e-6;
/* SIGNIFICANCE: 0, 1, -1, 2, true, '' and short words carry no fact of their own. */
const sigNum = n => typeof n === 'number' && isFinite(n) && Math.abs(n) !== 0 && Math.abs(n) !== 1 && n !== 2 && (Math.abs(n) >= 3 || !Number.isInteger(n));
const sigStr = s => typeof s === 'string' && s.length >= 12 && /\S\s*\S/.test(s);
const sig = v => sigNum(v) || sigStr(v);
const near = (a, b) => Math.abs(a - b) <= TOL * Math.max(1, Math.abs(a), Math.abs(b));

/* ---------- THE SOURCES ---------- */
function jsonFiles() {
  const skip = new Set(cfg().skip);
  return fs.readdirSync(path.join(ROOT, 'data/settings')).filter(f => f.endsWith('.json')).map(f => 'data/settings/' + f)
    .filter(f => f !== CFG && f !== PRIN && !skip.has(f));
}
/* leaves(o): every primitive under o as {path, key, value}; a key is the last non-index step. */
function leaves(o, file) {
  const out = [];
  (function walk(x, p, key) {
    if (Array.isArray(x)) return x.forEach((v, i) => walk(v, p.concat(i), key));
    if (x && typeof x === 'object') return Object.entries(x).forEach(([k, v]) => { if (k[0] !== '_' && k[0] !== '$') walk(v, p.concat(k), k); });
    out.push({ file, path: p, key: key || '', value: x });
  })(o, [], '');
  return out;
}
const ptr = p => p.join('.');
const tail = p => p.filter(s => typeof s === 'string').slice(-2).join('.');
/* CSS: the :root tokens (name -> value) and every declaration outside :root and outside generated blocks. */
function cssParts() {
  const src = text('style.css'), tokens = {}, redefined = new Set(), decls = [];
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(noComments))) {
    const sel = m[1].trim(), body = m[2], at = m.index + m[0].indexOf('{') + 1;
    const dre = /([-\w]+)\s*:\s*([^;]+)/g; let d;
    while ((d = dre.exec(body))) {
      const prop = d[1], val = d[2].trim(), off = at + d.index + d[0].indexOf(d[2]);
      const scoped = /@/.test(noComments.slice(Math.max(0, noComments.lastIndexOf('}', m.index)), m.index));
      if (prop.startsWith('--') && scoped) { redefined.add(prop); continue; }
      if (prop.startsWith('--')) { if (sel === ':root') { if (tokens[prop] !== undefined) redefined.add(prop); tokens[prop] = val; } else redefined.add(prop); continue; }
      if (sel === ':root') continue;
      decls.push({ sel, prop, val, off });
    }
  }
  const line = off => src.slice(0, off).split('\n').length;
  return { src, tokens, redefined, decls, line };
}
const CSS_LEN = /(^|[\s(,])(-?\d*\.\d+|\d+)(px|rem|em|ms|s)(?=$|[\s),])/g;
/* JS and GS: `name: 12.5` / `name = 300` literals, with the name. */
function codeLiterals() {
  const out = [];
  srcFiles(['js'], /\.js$/).concat(srcFiles(['backend'], /\.gs$/)).filter(f => !new Set(cfg().skip).has(f)).forEach(f => {
    if (/generated|kinds\.js$|finder-tags\.js$/.test(f)) return;
    const t = text(f, ''); if (/^\s*\/\*[^\n]*generated/.test(t)) return;
    const re = /\b([A-Za-z_$][\w$]*)\s*[:=]\s*(-?\d+(?:\.\d+)?)\b(?!\s*[\w.(])/g; let m;
    while ((m = re.exec(t))) { const v = Number(m[2]); if (sigNum(v)) out.push({ file: f, key: m[1], value: v, line: t.slice(0, m.index).split('\n').length }); }
  });
  return out;
}

/* ---------- 1 DUPLICATED FACTS ---------- */
function dupFacts(J) {
  const by = new Map(), found = [];
  J.forEach(({ file, leaves: L }) => L.forEach(l => { if (!sig(l.value)) return; const k = typeof l.value + ':' + l.value; (by.get(k) || by.set(k, []).get(k)).push(l); }));
  for (const [, ls] of by) {
    if (ls.length < 2) continue;
    const first = ls[0];
    ls.slice(1).forEach(l => {
      const same = l.key === first.key || tail(l.path) === tail(first.path);
      found.push({ cat: 1, where: 'json', value: l.value, at: l.file + '#' + ptr(l.path), base: first.file + '#' + ptr(first.path), key: l.key,
        fixable: same && l.key !== '', reach: ls.length, l, first });
    });
  }
  return found;
}
function dupCss(C) {
  const found = [], byVal = {};
  Object.entries(C.tokens).forEach(([t, v]) => { if (!C.redefined.has(t) && /\d/.test(v) && !/var\(/.test(v)) (byVal[v] = byVal[v] || []).push(t); });
  const lit = new Map(), uses = new Set();
  C.decls.forEach(d => { const re = /var\((--[-\w]+)/g; let u; while ((u = re.exec(d.val))) uses.add(d.prop + '|' + u[1]); });
  C.decls.forEach(d => {
    const v = d.val.replace(/\s*!important$/, '');
    if (byVal[v] && v !== '0' && sig(parseFloat(v)) && /^-?[\d.]+[a-z%]*$/.test(v)) {
      /* the same meaning: the token is already what this property reads elsewhere; a token only equal by chance (left: 50% and --r-circle) is listed */
      const meant = byVal[v].filter(t => uses.has(d.prop + '|' + t)), tok = (meant.length ? meant : byVal[v]).slice().sort((a, b) => a.length - b.length)[0];
      found.push({ cat: 1, where: 'css', value: v, at: 'style.css:' + C.line(d.off) + ' ' + d.sel.slice(0, 40) + ' { ' + d.prop + ' }', base: 'style.css :root ' + tok, key: d.prop, fixable: meant.length === 1, css: { off: d.off, from: d.val, to: d.val.replace(v, 'var(' + tok + ')') }, reach: 1, seen: true });
      return;
    }
    let m; CSS_LEN.lastIndex = 0;
    while ((m = CSS_LEN.exec(d.val))) { const lv = m[2] + m[3]; if (sig(Number(m[2]))) (lit.get(lv) || lit.set(lv, []).get(lv)).push(d); }
  });
  for (const [v, ds] of lit) if (ds.length >= 3) found.push({ cat: 1, where: 'css', value: v, at: ds.length + ' declarations (' + [...new Set(ds.map(d => d.prop))].slice(0, 4).join(', ') + ')', base: 'no token: name one on :root', key: ds[0].prop, fixable: false, reach: ds.length, seen: true });
  return found;
}
function dupCode(J, code) {
  const byKey = new Map(); J.forEach(({ leaves: L }) => L.forEach(l => { if (sigNum(l.value)) (byKey.get(l.key) || byKey.set(l.key, []).get(l.key)).push(l); }));
  return code.filter(c => c.key.length >= 3 && (byKey.get(c.key) || []).some(l => near(l.value, c.value))).map(c => {
    const l = byKey.get(c.key).find(x => near(x.value, c.value));
    return { cat: 1, where: 'code', value: c.value, at: c.file + ':' + c.line + ' ' + c.key, base: l.file + '#' + ptr(l.path), key: c.key, fixable: false, reach: 2, seen: /^js\//.test(c.file) };
  });
}

/* ---------- 2 HAND-ORDERED LISTS ---------- */
function arraysOfObjects(o, file, cb) {
  (function walk(x, p) {
    if (Array.isArray(x)) { if (x.length >= 4 && x.every(v => v && typeof v === 'object' && !Array.isArray(v))) cb(x, p); x.forEach((v, i) => walk(v, p.concat(i))); }
    else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => walk(v, p.concat(k)));
  })(o, []);
}
const cmp = (a, b) => (typeof a === 'number' && typeof b === 'number') ? a - b : String(a).localeCompare(String(b), 'en');
function sortedBy(arr, f) {
  const vals = arr.map(o => o[f]);
  if (vals.some(v => v === undefined || (v && typeof v === 'object'))) return null;
  if (new Set(vals.map(String)).size < Math.max(3, arr.length * 0.75)) return null; // ties make any order look sorted
  const ok = s => vals.every((v, i) => i === 0 || s * cmp(vals[i - 1], v) <= 0);
  return ok(1) ? 'asc' : ok(-1) ? 'desc' : null;
}
function handOrders(J) {
  const out = [];
  J.forEach(({ file, data }) => arraysOfObjects(data, file, (arr, p) => {
    const fields = Object.keys(arr[0]).filter(f => f[0] !== '_' && arr.every(o => f in o));
    const hit = fields.map(f => ({ f, dir: sortedBy(arr, f) })).find(x => x.dir);
    if (hit) out.push({ cat: 2, where: 'json', at: file + '#' + ptr(p), value: arr.length + ' items', base: '{"$sort": "' + (hit.dir === 'desc' ? '-' : '') + hit.f + '"}', key: hit.f, fixable: false, reach: arr.length });
  }));
  return out;
}

/* ---------- 3 HAND GROUPINGS ---------- */
function collections(o) {
  const out = [];
  (function walk(x, p) {
    if (!x || typeof x !== 'object') return;
    const vals = Object.values(x);
    if (!Array.isArray(x) && vals.length >= 3 && vals.every(v => v && typeof v === 'object' && !Array.isArray(v))) out.push({ p, items: x });
    else if (Array.isArray(x) && x.length >= 3 && x.every(v => v && typeof v === 'object' && typeof v.id === 'string')) out.push({ p, items: Object.fromEntries(x.map(v => [v.id, v])) });
    Object.entries(x).forEach(([k, v]) => walk(v, p.concat(k)));
  })(o, []);
  return out;
}
function handGroups(J) {
  const out = [];
  J.forEach(({ file, data }) => {
    const cols = collections(data);
    if (!cols.length) return;
    (function walk(x, p) {
      if (!x || typeof x !== 'object') return;
      const groups = Array.isArray(x) ? null : Object.entries(x).filter(([k, v]) => Array.isArray(v) && v.length && v.every(s => typeof s === 'string'));
      if (groups && groups.length >= 2) {
        const members = groups.flatMap(([, v]) => v);
        cols.forEach(c => {
          if (!members.every(m => c.items[m])) return;
          const fields = [...new Set(members.flatMap(m => Object.keys(c.items[m])))].filter(f => members.every(m => { const v = c.items[m][f]; return v !== undefined && typeof v !== 'object'; }));
          const f = fields.find(f => groups.every(([, v]) => {
            const fv = String(c.items[v[0]][f]);
            const all = Object.keys(c.items).filter(id => String(c.items[id][f]) === fv);
            return v.every(m => String(c.items[m][f]) === fv) && all.length === v.length;
          }) && new Set(groups.map(([, v]) => String(c.items[v[0]][f]))).size === groups.length);
          if (f) out.push({ cat: 3, where: 'json', at: file + '#' + ptr(p), value: groups.length + ' groups', base: 'items of ' + ptr(c.p) + ' grouped by `' + f + '`', key: f, fixable: false, reach: members.length });
        });
      }
      Object.entries(x).forEach(([k, v]) => walk(v, p.concat(k)));
    })(data, []);
  });
  return out;
}

/* ---------- 4 TYPED ARITHMETIC ---------- */
const OPS = [['+', (a, b) => a + b], ['*', (a, b) => a * b], ['/', (a, b) => a / b], ['-', (a, b) => a - b]];
function arith(nums, label) {
  const out = [];
  if (nums.length > 250) nums = nums.slice(0, 250);
  nums.forEach(x => {
    for (let i = 0; i < nums.length; i++) for (let j = 0; j < nums.length; j++) {
      const a = nums[i], b = nums[j];
      if (a === x || b === x || a.name === b.name && i === j) continue;
      if (a.unit !== b.unit && a.unit && b.unit) continue;
      for (const [op, fn] of OPS) {
        if ((op === '+' || op === '*') && j < i) continue;
        const r = fn(a.v, b.v);
        if (Number.isInteger(x.v) && Number.isInteger(a.v) && Number.isInteger(b.v) && Math.abs(x.v) < 20) continue; // small integers coincide
        if (!x.unit && !(x.path && a.path && b.path && [a, b].every(n => n.path.slice(0, x.path.length - 2).join('.') === x.path.slice(0, -2).join('.')))) continue; // a and b near x in its file
        if (Number.isInteger(x.v) && Math.abs(x.v) < 20 && !x.unit) continue;
        if (op === '-' && !x.unit) continue; // a gap between two ordinals is no fact
        if (a.key && (a.key === x.key || b.key === x.key || a.key === b.key)) continue; // three sort orders or three of a list's items coincide
        if (near(r, x.v) && !near(a.v, x.v) && !near(b.v, x.v)) { out.push({ cat: 4, x, a, b, op, label }); return; }
      }
    }
  });
  return out;
}
function arithJson(J) {
  const out = [];
  J.forEach(({ file, leaves: L }) => {
    const nums = L.filter(l => sigNum(l.value) && l.key).map(l => ({ name: ptr(l.path), path: l.path, v: l.value, key: l.key, unit: '' }));
    if (nums.length < 3) return;
    arith(nums, file).forEach(h => out.push({ cat: 4, where: 'json', at: file + '#' + h.x.name, value: h.x.v, base: '{"$calc": "' + h.a.name + ' ' + h.op + ' ' + h.b.name + '"}', key: h.x.key, fixable: false, reach: 1 }));
  });
  return out;
}
function arithCss(C) {
  const nums = Object.entries(C.tokens).map(([t, v]) => { const m = /^(-?[\d.]+)(px|rem|em|ms|s|)$/.exec(v); return m && sigNum(Number(m[1])) ? { name: t, v: Number(m[1]), unit: m[2] } : null; })
    .filter(Boolean).filter(n => !/^--(u|um|f|fm)\d+$/.test(n.name)); // the generated scale is derived already
  return arith(nums, 'style.css').filter(h => h.op !== '-' || h.x.unit).map(h => ({ cat: 4, where: 'css', at: 'style.css :root ' + h.x.name, value: h.x.v + h.x.unit, base: 'calc(var(' + h.a.name + ') ' + h.op + ' ' + (h.op === '*' || h.op === '/' ? h.b.v : 'var(' + h.b.name + ')') + ')', key: h.x.name, fixable: false, reach: 1, seen: true }));
}

/* ---------- THE PRINCIPLES ---------- */
const TESTS = {
  /* a length is base (16px a rem) or finger (44px) x ratio^n for a whole n, to the 4 places the scale is written to */
  scale: (v, ctx) => {
    const m = /^(-?[\d.]+)(rem|px|em)$/.exec(v); if (!m) return null;
    const ratio = parseFloat(ctx.tokens['--ratio']) || 1.1448, base = 16, finger = parseFloat(ctx.tokens['--finger']) || 44, px = Math.abs(Number(m[1])) * (m[2] === 'px' ? 1 : base);
    if (px === 0) return true;
    return [base, finger].some(b => { const n = Math.round(Math.log(px / b) / Math.log(ratio)); return Math.abs(b * Math.pow(ratio, n) - px) / px < 0.005; });
  },
  travel: v => Number(v) === 5,
};
function globOk(g, f) { return new RegExp('^' + g.replace(/[.]/g, '\\.').replace(/\*/g, '[^/]*') + '$').test(f); }
function classify(values, ctx) {
  const P = read(PRIN) || { principles: [], facts: {} }, factKeys = new Set((P.facts && P.facts.keys) || []), factPaths = (P.facts && P.facts.paths) || [];
  const tally = { governed: 0, breaks: 0, fact: 0, unexplained: 0 }, breaks = [], byPrin = {}, unexplainedKeys = new Map();
  values.forEach(t => {
    const vs = String(t.value);
    if (factKeys.has(t.key) || factPaths.some(p => t.at.endsWith(p))) { tally.fact++; return; }
    const p = (P.principles || []).find(p => { const g = p.governs || {};
      return (!g.in || g.in.some(x => globOk(x, t.file))) && (!g.key || new RegExp(g.key).test(t.key)) && (!g.value || new RegExp(g.value).test(vs)); });
    if (!p) { if (process.env.DERIVE_DUMP) console.log("U", t.file, t.key, JSON.stringify(t.value).slice(0,80)); tally.unexplained++; unexplainedKeys.set(t.key, (unexplainedKeys.get(t.key) || 0) + 1); return; }
    byPrin[p.id] = (byPrin[p.id] || 0) + 1;
    const r = p.test && TESTS[p.test] ? TESTS[p.test](vs, ctx) : true;
    if (r === false) { tally.breaks++; breaks.push({ p: p.id, at: t.at, value: vs }); } else tally.governed++;
  });
  return { tally, breaks, byPrin, unexplainedKeys };
}

/* ---------- THE FIXES ---------- */
function getAt(o, p) { return p.reduce((x, k) => x == null ? x : x[k], o); }
function setAt(o, p, v) { getAt(o, p.slice(0, -1))[p[p.length - 1]] = v; }
function fix(cats, found) {
  const C = cfg(), done = { css: 0, json: 0 };
  if (cats.has(1)) {
    const css = found.filter(f => f.cat === 1 && f.where === 'css' && f.css && f.fixable).sort((a, b) => b.css.off - a.css.off);
    if (css.length) {
      let src = text('style.css');
      css.forEach(f => { if (src.substr(f.css.off, f.css.from.length) === f.css.from) { src = src.slice(0, f.css.off) + f.css.to + src.slice(f.css.off + f.css.from.length); done.css++; } });
      writeIfChanged(path.join(ROOT, 'style.css'), src);
    }
    const files = {};
    found.filter(f => f.cat === 1 && f.where === 'json' && f.fixable && C.refSafe.includes(f.l.file)).forEach(f => {
      const o = files[f.l.file] = files[f.l.file] || read(f.l.file);
      setAt(o, f.l.path, { $ref: f.first.file + '#' + ptr(f.first.path) }); done.json++;
    });
    Object.entries(files).forEach(([f, o]) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(o, null, 2) + '\n'));
  }
  return done;
}

/* ---------- THE QUEUE ---------- */
const NAMES = { 1: 'Duplicated facts', 2: 'Hand-ordered lists', 3: 'Hand groupings', 4: 'Typed arithmetic' };
function scan() {
  const J = jsonFiles().map(file => { const data = read(file); return data && { file, data, leaves: leaves(data, file) }; }).filter(Boolean);
  const C = cssParts(), code = codeLiterals();
  const found = [].concat(dupFacts(J), dupCss(C), dupCode(J, code), handOrders(J), handGroups(J), arithJson(J), arithCss(C));
  found.forEach(f => { if (f.seen === undefined) f.seen = /^data\/settings\/(words|labels|kinds|facets|settings|brand|content|tiers|splashes)\.json/.test(f.at); f.rank = f.reach * (f.seen ? 2 : 1); });
  const values = [];
  J.forEach(({ file, leaves: L }) => L.forEach(l => { if (sig(l.value)) values.push({ file, key: l.key, value: l.value, at: file + '#' + ptr(l.path) }); }));
  C.decls.forEach(d => { let m; CSS_LEN.lastIndex = 0; while ((m = CSS_LEN.exec(d.val))) if (sigNum(Number(m[2]))) values.push({ file: 'style.css', key: d.prop, value: m[2] + m[3], at: 'style.css:' + C.line(d.off) }); });
  Object.entries(C.tokens).forEach(([t, v]) => { if (/^-?[\d.]+[a-z]*$/.test(v) && !/^--(u|um|f|fm)\d+$/.test(t) && sigNum(parseFloat(v))) values.push({ file: 'style.css', key: t, value: v, at: 'style.css :root ' + t }); });
  code.forEach(c => values.push({ file: c.file, key: c.key, value: c.value, at: c.file + ':' + c.line }));
  return { found, cls: classify(values, C), values: values.length };
}
function page(r, ratchet) {
  const { found, cls } = r, out = ['# The derive queue — typed values that could be derived', '',
    '<!-- generated by node tools/derive.js (a build step); edit data/settings/principles.json to explain a value, run `node tools/derive.js --fix 1` to apply the safe fixes -->', '',
    '| category | found | auto-fixable |', '|---|---|---|'];
  [1, 2, 3, 4].forEach(c => { const f = found.filter(x => x.cat === c); out.push('| ' + c + ' ' + NAMES[c] + ' | ' + f.length + ' | ' + f.filter(x => x.fixable).length + ' |'); });
  out.push('', '## Every typed value, by the owner\'s principles (data/settings/principles.json)', '',
    '- ' + r.values + ' significant typed values', '- governed (a principle makes them): ' + cls.tally.governed, '- governed but off their principle (fix to it): ' + cls.tally.breaks,
    '- owner facts: ' + cls.tally.fact, '- **unexplained: ' + cls.tally.unexplained + '** (the ratchet in ' + CFG + ': ' + ratchet + '; it may only fall)', '',
    'By principle: ' + Object.entries(cls.byPrin).map(([k, n]) => k + ' ' + n).join(', '), '',
    'Most common unexplained keys (a principle or fact for these explains the most): ' +
    [...cls.unexplainedKeys].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => '`' + (k || '(array item)') + '` ' + n).join(', '));
  if (cls.breaks.length) { out.push('', '### Off their principle (first 60)', ''); cls.breaks.slice(0, 60).forEach(b => out.push('- ' + b.p + ': `' + b.value + '` at ' + b.at)); }
  [1, 2, 3, 4].forEach(c => {
    const f = found.filter(x => x.cat === c).sort((a, b) => b.rank - a.rank || (a.at < b.at ? -1 : 1));
    out.push('', '## ' + c + '. ' + NAMES[c] + ' (' + f.length + '; ranked by reach, children/parents seeing it counts double; first 150)', '');
    f.slice(0, 150).forEach(x => out.push('- ' + (x.fixable ? '[fix] ' : '') + '`' + String(x.value).slice(0, 60) + '` at ' + x.at + ' -> ' + x.base + ' (reach ' + x.reach + (x.seen ? ', seen' : '') + ')'));
  });
  return out.join('\n') + '\n';
}
function run(opts) {
  const o = opts || {}, argv = o.argv || [];
  const fa = argv.indexOf('--fix'), cats = new Set(fa < 0 ? [] : String(argv[fa + 1] || '1').split(',').map(Number));
  let r = scan(), fixed = null;
  if (cats.size) { fixed = fix(cats, r.found); r = scan(); }
  const C = cfg(), n = r.cls.tally.unexplained;
  if (C.unexplained != null && n > C.unexplained) throw new Error('derive: unexplained typed values rose ' + C.unexplained + ' -> ' + n + ' (explain the new ones in ' + PRIN + ', or derive them; see ' + PAGE + ')');
  if (C.unexplained == null || n < C.unexplained) { C.unexplained = n; fs.writeFileSync(path.join(ROOT, CFG), JSON.stringify(Object.assign({ _about: C._about }, C), null, 2) + '\n'); }
  writeIfChanged(path.join(ROOT, PAGE), page(r, C.unexplained));
  const counts = [1, 2, 3, 4].map(c => c + ':' + r.found.filter(x => x.cat === c).length + '(' + r.found.filter(x => x.cat === c && x.fixable).length + ' fixable)').join(' ');
  console.log('derive: ' + counts + '; unexplained ' + n + (fixed ? '; fixed css ' + fixed.css + ', json ' + fixed.json : '') + ' -> ' + PAGE);
  return { r, fixed };
}
module.exports = { run: () => run({ argv: [] }), scan, TESTS, handGroups, handOrders };
if (require.main === module) run({ argv: process.argv.slice(2) });
