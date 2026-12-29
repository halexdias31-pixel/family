/* @family. — tools/lib/pdf-encodings.js A PDF'S FONTS AND THE GLYPH NAMES BEHIND THEIR CODES (owner, 6 Dec: past-paper maths read by
   rule). A simple font's /Encoding /Differences names the glyph each code draws ("2 /C0 /C20 /C17 33 /exclam"). A subset font may number
   its codes afresh in every paper, but the glyph names are the original font's, so a map kept by glyph name holds for every paper set in
   that font (tools/lib/paper-maths.js FONT_MAPS). Read straight from the file: plain objects and compressed object streams (PDF 1.5). */
'use strict';
const PDF_OBJ_SRC = /(\d+)\s+0\s+obj\b/;
const STREAM_RE = /^([\s\S]*?)stream\r?\n/; /* said once (tools/ssot-audit.js) */
const LENGTH_RE = /\/Length\s+(\d+)(?!\s+\d+\s+R)/; /* said once (tools/ssot-audit.js) */
const BASEFONT_RE = /\/BaseFont\s*\/([^\s/<>\[\]]+)/; /* said once (tools/ssot-audit.js) */
const zlib = require('zlib'), crypto = require('crypto');
/* a PDF literal string's bytes: (..) with its escapes */
function literal(s, at) { const out = []; let depth = 0, i = at;
  for (; i < s.length; i++) { const c = s[i];
    if (c === '\\') { const d = s[++i]; const E = { n: 10, r: 13, t: 9, b: 8, f: 12 };
      if (E[d] !== undefined) out.push(E[d]); else if (/[0-7]/.test(d)) { let o = d; while (o.length < 3 && /[0-7]/.test(s[i + 1])) o += s[++i]; out.push(parseInt(o, 8) & 255); }
      else if (d === '\r') { if (s[i + 1] === '\n') i++; } else if (d !== '\n') out.push(d.charCodeAt(0)); continue; }
    if (c === '(') { if (depth++ === 0) continue; } else if (c === ')') { if (--depth === 0) break; }
    out.push(c.charCodeAt(0) & 255); }
  return Buffer.from(out); }
const PAD = Buffer.from('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a', 'hex');
/* THE STANDARD SECURITY HANDLER with an empty user password (a board's paper opens without one): RC4 (R2-3) or AES-128 (R4) object keys */
function decrypter(s) {
  const er = /\/Encrypt\s+(\d+)\s+0\s+R/.exec(s); if (!er) return null;
  const at = new RegExp('(?:^|[^0-9])' + er[1] + '\\s+0\\s+obj').exec(s); if (!at) return null;
  const d = s.slice(at.index, s.indexOf('endobj', at.index));
  if (!/\/Filter\s*\/Standard/.test(d)) return null;
  const R = +((/\/R\s+(\d+)/.exec(d) || [])[1]), V = +((/\/V\s+(\d+)/.exec(d) || [])[1]), P = +((/\/P\s+(-?\d+)/.exec(d) || [])[1]);
  if (R > 4) return null;
  const O = /\/O\s*</.test(d) ? Buffer.from(/\/O\s*<([0-9a-fA-F]+)>/.exec(d)[1], 'hex') : literal(d, d.search(/\/O\s*\(/) + d.slice(d.search(/\/O\s*\(/)).indexOf('('));
  const id = Buffer.from((/\/ID\s*\[\s*<([0-9a-fA-F]+)>/.exec(s) || [, ''])[1], 'hex');
  const n = V === 4 ? 16 : R >= 3 ? (+((/\/Length\s+(\d+)/.exec(d) || [])[1]) || 128) / 8 : 5, aes = V === 4 && /\/CFM\s*\/AESV2|\/StmF\s*\/StdCF/.test(d) && !/\/CFM\s*\/V2/.test(d);
  const p = Buffer.alloc(4); p.writeInt32LE(P);
  let k = crypto.createHash('md5').update(Buffer.concat([PAD, O.slice(0, 32), p, id].concat(R >= 4 && /\/EncryptMetadata\s+false/.test(d) ? [Buffer.from([255, 255, 255, 255])] : []))).digest();
  if (R >= 3) for (let i = 0; i < 50; i++) k = crypto.createHash('md5').update(k.slice(0, n)).digest();
  k = k.slice(0, n);
  const keyOf = num => { const ob = Buffer.from([num & 255, (num >> 8) & 255, (num >> 16) & 255, 0, 0]);
    return crypto.createHash('md5').update(Buffer.concat([k, ob].concat(aes ? [Buffer.from('sAlT')] : []))).digest().slice(0, Math.min(n + 5, 16)); };
  const dec = (num, buf) => { const ok = keyOf(num);
    if (aes) { if (buf.length < 32) return buf; const dc = crypto.createDecipheriv('aes-128-cbc', ok, buf.slice(0, 16)); return Buffer.concat([dc.update(buf.slice(16)), dc.final()]); }
    const dc = crypto.createDecipheriv('rc4', ok, null); return Buffer.concat([dc.update(buf), dc.final()]); };
  /* and the other way, for a revision this file is given */
  dec.encrypt = (num, buf) => { const ok = keyOf(num);
    if (aes) { const iv = crypto.randomBytes(16), c = crypto.createCipheriv('aes-128-cbc', ok, iv); return Buffer.concat([iv, c.update(buf), c.final()]); }
    const c = crypto.createCipheriv('rc4', ok, null); return Buffer.concat([c.update(buf), c.final()]); };
  return dec;
}
/* every object's text by number: plain "n 0 obj ... endobj", and those packed in /Type /ObjStm streams */
function objects(buf) {
  const s = buf.toString('latin1'), out = new Map(), re = new RegExp(PDF_OBJ_SRC.source, 'g'), streams = []; let m;
  while ((m = re.exec(s))) {
    /* a stream's bytes are skipped by its /Length, so nothing inside one is read as an object */
    const head = s.slice(re.lastIndex, re.lastIndex + 2000), st = STREAM_RE.exec(head), len = st && LENGTH_RE.exec(st[1]);
    if (st && len && !/endobj/.test(st[1])) { const from = re.lastIndex + st[0].length; out.set(+m[1], st[1]); streams.push([st[1], s.slice(from, from + +len[1]), +m[1]]); re.lastIndex = from + +len[1]; continue; }
    const end = s.indexOf('endobj', re.lastIndex); if (end < 0) break; out.set(+m[1], s.slice(re.lastIndex, end)); re.lastIndex = end;
  }
  const dec = decrypter(s);
  for (const [dict, raw, num] of streams) {
    if (!/\/Type\s*\/ObjStm/.test(dict)) continue;
    const n = +((/\/N\s+(\d+)/.exec(dict) || [])[1]), first = +((/\/First\s+(\d+)/.exec(dict) || [])[1]); if (!n) continue;
    const body = raw, start = 0, stop = raw.length;
    let data; try { let bytes = Buffer.from(body.slice(start, stop), 'latin1'); if (dec) bytes = dec(num, bytes);
      data = zlib.inflateSync(bytes, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1'); } catch (e) { continue; }
    const head = data.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n; i++) { const num = head[2 * i], off = head[2 * i + 1], next = i + 1 < n ? head[2 * i + 3] : data.length - first;
      if (!out.has(num)) out.set(num, data.slice(first + off, first + next)); }
  }
  return out;
}
/* each simple font with a /Differences: its family (subset prefix aside) and code -> glyph name */
/* one font dictionary's code -> glyph name from its /Differences (its /Encoding inline or by reference), or null */
function differencesOf(body, obj) {
  const deref = v => { const r = /^\s*(\d+)\s+0\s+R/.exec(v || ''); return r ? obj.get(+r[1]) || '' : v || ''; };
  const bf = BASEFONT_RE.exec(body); if (!bf || !/\/Encoding/.test(body)) return null;
  const encRef = /\/Encoding\s+(\d+\s+0\s+R|<<[\s\S]*?>>)/.exec(body); if (!encRef) return null;
  const enc = encRef[1].startsWith('<<') ? encRef[1] : deref(encRef[1]);
  const dif = /\/Differences\s*\[([\s\S]*?)\]/.exec(enc); if (!dif) return null;
  const map = {}; let code = 0;
  dif[1].replace(/(\d+)|\/([^\s/\[\]]+)/g, (m, n, name) => { if (n) code = +n; else { map[code] = name; code++; } return m; });
  return { family: bf[1].replace(/^[A-Z]{6}\+/, ''), map };
}
function fontEncodings(buf) {
  const obj = objects(buf), out = [];
  for (const [, body] of obj) { const e = differencesOf(body, obj); if (e) out.push(e); }
  return out;
}

/* A FONT WHOSE ToUnicode SAYS NOTHING TRUE, MENDED IN A COPY (owner, 6 Dec). Word's Cambria Math writes its stretchy glyphs (tall brackets,
   integral, sum, radical) as <cid> <FFFD>, and each math letter twice (<cid> <𝑥𝑥>). Under Identity-H a cid is the full font's glyph number,
   so a glyph is known by it in every paper: the map below was read off the glyphs once. The copy carries a new ToUnicode for each such font
   as an incremental update (the file untouched, a revision appended, encrypted with the file's own key), so every reader of the copy
   (pdftotext, pdftohtml) reads the true letters. */
const CAMBRIA_GLYPHS = { '0D45': '+', '0D46': '−', '0D4C': '=', '0D4F': '<', '0D50': '>', '0D63': '[', '0D64': '[', '0D65': '[', '0D66': '[',
  '0D67': ']', '0D68': ']', '0D69': ']', '0D6A': ']', '0D6B': '(', '0D6C': '(', '0D6D': '(', '0D6F': ')', '0D70': ')', '0D71': ')',
  '0DA5': '√', '0DA7': '√', '0DA8': '√', '0DB1': '∫', '0DCD': '∑',
  /* larger sizes of the same: ( ) [ ] { } in three steps, and the tall upright bar */
  '1240': '(', '1241': ')', '1242': '[', '1243': ']', '1244': '{', '1245': '}', '1246': '(', '1247': ')', '1248': '[', '1249': ']',
  '124A': '{', '124B': '}', '124C': '(', '124D': ')', '124E': '[', '124F': ']', '125A': '|', '1264': '|', '0E2D': '|',
  /* and the last four seen in AQA's mark schemes: a tall solidus, a tall bar, an arrow over a vector, a bar over a mean */
  '0D57': '/', '0E2B': '|', '122C': '\u20d7', '0D25': '\u0305' };
const hex4 = s => [...s].map(ch => { const c = ch.codePointAt(0); return c > 0xffff ? String.fromCharCode(0xd800 + ((c - 0x10000) >> 10), 0xdc00 + ((c - 0x10000) & 1023)) : ch; }).join('').split('').map(c => c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');
function cmapFix(text, glyphs) {
  let changed = false;
  const out = text.replace(/<([0-9A-Fa-f]{4})>\s*<([0-9A-Fa-f]+)>/g, (m, cid, dst) => {
    const D = dst.toUpperCase(), C = cid.toUpperCase();
    if (D === 'FFFD' && glyphs[C]) { changed = true; return '<' + C + '> <' + hex4(glyphs[C]) + '>'; }
    /* a math letter written twice (two surrogate pairs alike, D835...) is one letter */
    if (D.length === 16 && D.slice(0, 8) === D.slice(8) && /^D835/.test(D)) { changed = true; return '<' + C + '> <' + D.slice(0, 8) + '>'; }
    return m; });
  if (!glyphs || !Object.keys(glyphs).length) return changed ? out : null;
  /* TWO GLYPHS, ONE LETTER: Word names some of Cambria Math's italic letters by a neighbour's name (its n as l, its A, t and x as d). The
     italic letters lie in glyph order in runs, one glyph number per letter, so a glyph in a run is its run's letter whatever the map says.
     The runs (first glyph, last, the letter of the first) were read off the glyphs once: Latin italic in three sets, Greek italic in one. */
  const RUNS = [[0x0723, 0x0756, 0x1d440 - 0x072f], [0x0bba, 0x0bed, 0x1d434 - 0x0bba], [0x0cbe, 0x0cf1, 0x1d443 - 0x0cc1], [0x0c08, 0x0c20, 0x1d6fc - 0x0c08]];
  const fixed = out.replace(/<([0-9A-Fa-f]{4})>(\s*)<(D835[0-9A-Fa-f]{4})>/g, (m, cid, sp, d) => { const n = parseInt(cid, 16), run = RUNS.find(r => n >= r[0] && n <= r[1]); if (!run) return m;
    const want = n + run[2], cp = 0x10000 + ((0xd835 - 0xd800) << 10) + (parseInt(d.slice(4), 16) - 0xdc00); if (cp === want) return m;
    changed = true; return '<' + cid + '>' + sp + '<' + hex4(String.fromCodePoint(want)) + '>'; });
  return changed ? fixed : null;
}
/* (one math letter written twice, or a run of them: <𝐴𝐴𝐴𝐴> over the glyphs of e and a) */
const doubledLetters = hex => /^(?:(D835[0-9A-F]{4})\1)+$/.test(hex.toUpperCase());
/* (written as hex <FEFF...> or as a literal string (\376\377...)) */
const actualFix = text => text.replace(/\/Span\s*<<\s*\/ActualText\s*<FEFF([0-9A-Fa-f]+)>\s*>>\s*BDC/g, (m, h) => (doubledLetters(h) ? '/Span <<>> BDC' : m))
  .replace(/\/Span\s*<<\s*\/ActualText\s*(\((?:\\[\s\S]|[^\\)])*\))\s*>>\s*BDC/g, (m, lit) => { const b = literal(lit, 0);
    return b.length > 2 && b[0] === 0xfe && b[1] === 0xff && doubledLetters(b.slice(2).toString('hex')) ? '/Span <<>> BDC' : m; });
/* SymbolMT SET AS A CUSTOM-ENCODED SUBSET, WITH NO ToUnicode (Pearson's maths papers, 29 Dec: 9MA0 June 2024 Paper 1 "y = 3|x − 2| + 5"
   read "y ^_3x^^2 ^]5", its signs lost as control codes; the text layer then dropped them, "y 3x2 5"): each page's subset numbers its codes
   afresh (27 is "+" on one page, "(" on the next), but its /Differences names each glyph by its index in the full SymbolMT ("g32"), the same
   in every paper. Each name below was read off the glyph itself, once; the mended copy gives such a font a ToUnicode from them, so every
   reader of the copy reads its true signs; a code whose glyph is not listed stays unread.
   (A tall bracket's pieces, g167-g169, g183-g185 and a brace's g189-g191, are left unread as before: the layout set apart from the words they
   stand around, they would read as loose pieces, "tan ⎛⎜ x ⎞⎟".) */
const SYMBOLMT_GLYPHS = { g11: '(', g12: ')', g14: '+', g16: '\u2212', g32: '=', g122: '\u2260', g143: '\u2208', g159: '\u21d2', g179: '\u222b' };
/* MathType's Euclid Math Two maps its slanted less- and greater-or-equal to private codes in its own ToUnicode (U+F084, U+F085; 29 Dec, 9MA0
   June 2024 Paper 32 "t \u2a7e 1" read "t \uf085 1", withheld as a lost glyph): read off the glyphs, they are \u2264 and \u2265 */
const EUCLID_TWO_DST = { F084: '\u2264', F085: '\u2265' };
/* a ToUnicode for a simple font's codes, from its /Differences names (the codes of names known; null when none is) */
const namedCmap = (map, glyphs) => { const codes = Object.keys(map).map(Number).filter(c => glyphs[map[c]]).sort((a, b) => a - b); if (!codes.length) return null;
  return '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n' +
    '1 begincodespacerange\n<00> <FF>\nendcodespacerange\n' + codes.length + ' beginbfchar\n' + codes.map(c => '<' + c.toString(16).toUpperCase().padStart(2, '0') + '> <' + hex4(glyphs[map[c]]) + '>').join('\n') +
    '\nendbfchar\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n'; };
function repairToUnicode(buf) {
  const s = buf.toString('latin1'), obj = objects(buf), dec = decrypter(s), fixes = [];
  const news = []; /* (a font given a ToUnicode it lacked: its number, its dictionary, the new map) */
  for (const [num0, body] of obj) {
    /* any font may write a math letter twice; only Cambria Math's glyph numbers are known */
    const bf = BASEFONT_RE.exec(body); if (!bf) continue; const cambria = /^(?:[A-Z]{6}\+)?CambriaMath\b/.test(bf[1]) && /\/Type0/.test(body);
    const tu = /\/ToUnicode\s+(\d+)\s+0\s+R/.exec(body);
    if (!tu) { if (/^(?:[A-Z]{6}\+)?SymbolMT$/.test(bf[1]) && /\/Subtype\s*\/Type1\b/.test(body)) { const e = differencesOf(body, obj), cm = e && namedCmap(e.map, SYMBOLMT_GLYPHS); if (cm) news.push([num0, body, cm]); } continue; }
    const num = +tu[1], raw = rawStream(s, num); if (!raw) continue;
    let bytes = Buffer.from(raw.data, 'latin1'); if (dec) bytes = dec(num, bytes);
    let text; try { text = /FlateDecode/.test(raw.dict) ? zlib.inflateSync(bytes, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1') : bytes.toString('latin1'); } catch (e) { continue; }
    const euclid = /^(?:[A-Z]{6}\+)?EuclidMathTwo$/.test(bf[1]) ? text.replace(/(<[0-9A-Fa-f]{2,4}>\s*)<(F08[45])>/gi, (m, a, d) => a + '<' + hex4(EUCLID_TWO_DST[d.toUpperCase()]) + '>') : text;
    const fixed = cmapFix(euclid, cambria ? CAMBRIA_GLYPHS : {}) || (euclid !== text ? euclid : null); if (fixed) fixes.push([num, fixed]);
  }
  /* WORD'S ActualText OVER A MATH LETTER: Word wraps a math letter in an /ActualText span that names it as some other letter, twice
     (<FEFF D835DC51 D835DC51> over the glyph of A), and readers take the span's text over the glyph's. Such a span is emptied, so the glyph
     reads through its (mended) ToUnicode. Only a span whose text is one math letter written twice is touched. */
  { const re = new RegExp(PDF_OBJ_SRC.source, 'g'); let m; const done = new Set();
    while ((m = re.exec(s))) { const num = +m[1]; if (done.has(num)) continue; done.add(num);
      const head = s.slice(re.lastIndex, re.lastIndex + 600); if (!/stream\r?\n/.test(head) || /\/Type\s*\/(?:ObjStm|XRef)|\/Subtype\s*\/Image|\/Length1/.test(head.split('stream')[0])) continue;
      const raw = rawStream(s, num); if (!raw || !/FlateDecode/.test(raw.dict)) continue;
      let bytes = Buffer.from(raw.data, 'latin1'); if (dec) { try { bytes = dec(num, bytes); } catch (e) { continue; } }
      let text; try { text = zlib.inflateSync(bytes, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1'); } catch (e) { continue; }
      if (text.indexOf('ActualText') < 0) continue;
      const out = actualFix(text);
      if (out !== text) fixes.push([num, out]); } }
  if (!fixes.length && !news.length) return null;
  const enc = dec && dec.encrypt, prevX = +((/startxref\s+(\d+)\s*%%EOF\s*$/.exec(s) || [])[1]);
  if (!prevX && prevX !== 0) return null;
  const trailerInfo = s.slice(prevX, prevX + 3000), size = +((/\/Size\s+(\d+)/.exec(trailerInfo) || [])[1]);
  const keep = k => (new RegExp('/' + k + '\\s*(\\d+\\s+0\\s+R|\\[[^\\]]*\\])').exec(trailerInfo) || [])[0] || '';
  let tail = '\n', offs = [], next = size;
  /* each new ToUnicode a new stream object, numbered past the file's last; its font written again with it */
  news.forEach(([num, body, cm]) => { const n = next++; let data = Buffer.from(cm, 'latin1'); if (enc) data = enc(n, data);
    offs.push([n, buf.length + Buffer.byteLength(tail, 'latin1')]); tail += n + ' 0 obj\n<< /Length ' + data.length + ' >>\nstream\n' + data.toString('latin1') + '\nendstream\nendobj\n';
    offs.push([num, buf.length + Buffer.byteLength(tail, 'latin1')]); tail += num + ' 0 obj\n' + body.trim().replace(/>>\s*$/, '/ToUnicode ' + n + ' 0 R\n>>') + '\nendobj\n'; });
  fixes.forEach(([num, text]) => { let data = Buffer.from(text, 'latin1'); if (enc) data = enc(num, data);
    offs.push([num, buf.length + Buffer.byteLength(tail, 'latin1')]);
    tail += num + ' 0 obj\n<< /Length ' + data.length + ' >>\nstream\n' + data.toString('latin1') + '\nendstream\nendobj\n'; });
  const xref = buf.length + Buffer.byteLength(tail, 'latin1');
  tail += 'xref\n' + offs.map(([n, o]) => n + ' 1\n' + String(o).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + next + ' /Prev ' + prevX + ' ' + ['Root', 'Info', 'Encrypt', 'ID'].map(keep).filter(Boolean).join(' ') + ' >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.concat([buf, Buffer.from(tail, 'latin1')]);
}
/* one stream object's dictionary and raw bytes, by number (a plain object; a stream is never inside an object stream) */
function rawStream(s, num) {
  const re = new RegExp('(?:^|[^0-9])' + num + '\\s+0\\s+obj\\b', 'g'); let m, last = null;
  while ((m = re.exec(s))) last = m; if (!last) return null;
  const at = last.index + last[0].length, st = STREAM_RE.exec(s.slice(at, at + 4000)); if (!st) return null;
  const len = LENGTH_RE.exec(st[1]); if (!len) return null;
  const from = at + st[0].length; return { dict: st[1], data: s.slice(from, from + +len[1]) };
}

module.exports = { actualFix, objects, fontEncodings, decrypter, repairToUnicode, cmapFix, CAMBRIA_GLYPHS };
