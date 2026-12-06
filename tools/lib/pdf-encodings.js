/* @family. — tools/lib/pdf-encodings.js A PDF'S FONTS AND THE GLYPH NAMES BEHIND THEIR CODES (owner, 6 Dec: past-paper maths read by
   rule). A simple font's /Encoding /Differences names the glyph each code draws ("2 /C0 /C20 /C17 33 /exclam"). A subset font may number
   its codes afresh in every paper, but the glyph names are the original font's, so a map kept by glyph name holds for every paper set in
   that font (tools/lib/paper-maths.js FONT_MAPS). Read straight from the file: plain objects and compressed object streams (PDF 1.5). */
'use strict';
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
  return (num, buf) => { const ob = Buffer.from([num & 255, (num >> 8) & 255, (num >> 16) & 255, 0, 0]);
    const ok = crypto.createHash('md5').update(Buffer.concat([k, ob].concat(aes ? [Buffer.from('sAlT')] : []))).digest().slice(0, Math.min(n + 5, 16));
    if (aes) { if (buf.length < 32) return buf; const dc = crypto.createDecipheriv('aes-128-cbc', ok, buf.slice(0, 16)); return Buffer.concat([dc.update(buf.slice(16)), dc.final()]); }
    const dc = crypto.createDecipheriv('rc4', ok, null); return Buffer.concat([dc.update(buf), dc.final()]); };
}
/* every object's text by number: plain "n 0 obj ... endobj", and those packed in /Type /ObjStm streams */
function objects(buf) {
  const s = buf.toString('latin1'), out = new Map(), re = /(\d+)\s+0\s+obj\b/g, streams = []; let m;
  while ((m = re.exec(s))) {
    /* a stream's bytes are skipped by its /Length, so nothing inside one is read as an object */
    const head = s.slice(re.lastIndex, re.lastIndex + 2000), st = /^([\s\S]*?)stream\r?\n/.exec(head), len = st && /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(st[1]);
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
function fontEncodings(buf) {
  const obj = objects(buf), deref = v => { const r = /^\s*(\d+)\s+0\s+R/.exec(v || ''); return r ? obj.get(+r[1]) || '' : v || ''; }, out = [];
  for (const [, body] of obj) {
    const bf = /\/BaseFont\s*\/([^\s/<>\[\]]+)/.exec(body); if (!bf || !/\/Encoding/.test(body)) continue;
    const encRef = /\/Encoding\s+(\d+\s+0\s+R|<<[\s\S]*?>>)/.exec(body); if (!encRef) continue;
    const enc = encRef[1].startsWith('<<') ? encRef[1] : deref(encRef[1]);
    const dif = /\/Differences\s*\[([\s\S]*?)\]/.exec(enc); if (!dif) continue;
    const map = {}; let code = 0;
    dif[1].replace(/(\d+)|\/([^\s/\[\]]+)/g, (m, n, name) => { if (n) code = +n; else { map[code] = name; code++; } return m; });
    out.push({ family: bf[1].replace(/^[A-Z]{6}\+/, ''), map });
  }
  return out;
}
module.exports = { objects, fontEncodings, decrypter };
