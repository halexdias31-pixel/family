// Read and rewrite tags in MP3 (ID3v2.3) and M4A (MP4 ilst) files. No dependencies.
// write() replaces every tag with exactly the fields given: old comments, encoder notes, "AI" genres etc. are dropped.
'use strict';
const fs = require('fs');

// ---------- MP3 ----------
const ID3_MAP = { TIT2: 'title', TPE1: 'artist', TPE2: 'albumArtist', TALB: 'album', TRCK: 'track', TPOS: 'disc', TYER: 'year', TDRC: 'year', TCON: 'genre' };
const syncsafe = b => (b[0] << 21) | (b[1] << 14) | (b[2] << 7) | b[3];
function decodeText(b) {
  const enc = b[0], s = b.subarray(1);
  const t = enc === 1 || enc === 2 ? decodeUtf16(s, enc === 2) : enc === 3 ? s.toString('utf8') : s.toString('latin1');
  return t.replace(/\0+$/, '').split('\0')[0];
}
function decodeUtf16(s, be) {
  if (s[0] === 0xfe && s[1] === 0xff) { be = true; s = s.subarray(2); } else if (s[0] === 0xff && s[1] === 0xfe) { be = false; s = s.subarray(2); }
  s = Buffer.from(s.subarray(0, s.length & ~1));
  if (be) s.swap16();
  return s.toString('utf16le');
}
function id3Size(buf) { // bytes of the leading ID3v2 tag (0 if none)
  if (buf.length < 10 || buf.toString('latin1', 0, 3) !== 'ID3') return 0;
  return 10 + syncsafe(buf.subarray(6, 10)) + (buf[5] & 0x10 ? 10 : 0);
}
const hasV1 = b => b.length > 128 && b.toString('latin1', b.length - 128, b.length - 125) === 'TAG';
function readMp3(buf) {
  const out = {}, end = id3Size(buf), v = buf[3];
  let p = 10;
  if (end && buf[5] & 0x40) p += v === 4 ? syncsafe(buf.subarray(10, 14)) : 4 + buf.readUInt32BE(10);
  while (end && p + 10 <= end) {
    const id = buf.toString('latin1', p, p + 4);
    if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const size = v === 4 ? syncsafe(buf.subarray(p + 4, p + 8)) : buf.readUInt32BE(p + 4);
    if (ID3_MAP[id] && !out[ID3_MAP[id]]) out[ID3_MAP[id]] = decodeText(buf.subarray(p + 10, p + 10 + size));
    p += 10 + size;
  }
  if (!end && hasV1(buf)) {
    const f = (a, n) => buf.toString('latin1', buf.length - 128 + a, buf.length - 128 + a + n).replace(/[\0 ]+$/, '');
    Object.assign(out, { title: f(3, 30), artist: f(33, 30), album: f(63, 30), year: f(93, 4) });
  }
  return out;
}
function frame(id, body) {
  const h = Buffer.alloc(10); h.write(id, 0, 'latin1'); h.writeUInt32BE(body.length, 4);
  return Buffer.concat([h, body]);
}
const textFrame = (id, s) => frame(id, Buffer.concat([Buffer.from([1, 0xff, 0xfe]), Buffer.from(String(s), 'utf16le')]));
function writeMp3(buf, t) {
  let audio = buf.subarray(id3Size(buf));
  if (hasV1(audio)) audio = audio.subarray(0, audio.length - 128);
  const frames = [];
  for (const [id, k] of [['TIT2', 'title'], ['TPE1', 'artist'], ['TPE2', 'albumArtist'], ['TALB', 'album'], ['TYER', 'year'], ['TCON', 'genre']])
    if (t[k]) frames.push(textFrame(id, t[k]));
  if (t.track) frames.push(textFrame('TRCK', t.trackCount ? `${t.track}/${t.trackCount}` : t.track));
  if (t.disc) frames.push(textFrame('TPOS', t.discCount ? `${t.disc}/${t.discCount}` : t.disc));
  if (t.cover) frames.push(frame('APIC', Buffer.concat([Buffer.from([0]), Buffer.from((isPng(t.cover) ? 'image/png' : 'image/jpeg') + '\0', 'latin1'), Buffer.from([3, 0]), t.cover])));
  const body = Buffer.concat(frames), head = Buffer.from('ID3\x03\0\0\0\0\0\0', 'latin1'), n = body.length;
  head[6] = (n >> 21) & 127; head[7] = (n >> 14) & 127; head[8] = (n >> 7) & 127; head[9] = n & 127;
  return Buffer.concat([head, body, audio]);
}
const isPng = b => b[0] === 0x89 && b[1] === 0x50;

// ---------- M4A ----------
function boxes(buf, start = 0, end = buf.length) {
  const out = [];
  for (let p = start; p + 8 <= end;) {
    let size = buf.readUInt32BE(p), hdr = 8;
    if (size === 1) { size = Number(buf.readBigUInt64BE(p + 8)); hdr = 16; } else if (size === 0) size = end - p;
    if (size < hdr || p + size > end) break;
    out.push({ type: buf.toString('latin1', p + 4, p + 8), start: p, hdr, end: p + size });
    p += size;
  }
  return out;
}
const child = (buf, b, type, skip = 0) => boxes(buf, b.start + b.hdr + skip, b.end).find(c => c.type === type);
const MP4_MAP = { '\xa9nam': 'title', '\xa9ART': 'artist', aART: 'albumArtist', '\xa9alb': 'album', '\xa9day': 'year', '\xa9gen': 'genre' };
function readM4a(buf) {
  const out = {}, moov = boxes(buf).find(b => b.type === 'moov');
  const udta = moov && child(buf, moov, 'udta'), meta = udta && child(buf, udta, 'meta'), ilst = meta && child(buf, meta, 'ilst', 4);
  for (const it of ilst ? boxes(buf, ilst.start + 8, ilst.end) : []) {
    const d = child(buf, it, 'data'); if (!d) continue;
    const v = buf.subarray(d.start + 16, d.end);
    if (MP4_MAP[it.type]) out[MP4_MAP[it.type]] = v.toString('utf8');
    else if (it.type === 'trkn' && v.length >= 4) out.track = String(v.readUInt16BE(2));
    else if (it.type === 'disk' && v.length >= 4) out.disc = String(v.readUInt16BE(2));
  }
  return out;
}
function box(type, ...parts) {
  const body = Buffer.concat(parts), h = Buffer.alloc(8);
  h.writeUInt32BE(8 + body.length); h.write(type, 4, 'latin1');
  return Buffer.concat([h, body]);
}
function item(type, dataType, payload) {
  const d = Buffer.alloc(8); d.writeUInt32BE(dataType);
  return box(type, box('data', d, payload));
}
function pair(n, total, len) { const b = Buffer.alloc(len); b.writeUInt16BE(+n || 0, 2); b.writeUInt16BE(+total || 0, 4); return b; }
function writeM4a(buf, t) {
  const top = boxes(buf), moov = top.find(b => b.type === 'moov');
  if (!moov) throw new Error('no moov box');
  const items = [];
  for (const [type, k] of Object.entries(MP4_MAP)) if (t[k]) items.push(item(Buffer.from(type, 'latin1').toString('latin1'), 1, Buffer.from(String(t[k]), 'utf8')));
  if (t.track) items.push(item('trkn', 0, pair(t.track, t.trackCount, 8)));
  if (t.disc) items.push(item('disk', 0, pair(t.disc, t.discCount, 6)));
  if (t.cover) items.push(item('covr', isPng(t.cover) ? 14 : 13, t.cover));
  const hdlr = box('hdlr', Buffer.alloc(8), Buffer.from('mdirappl'), Buffer.alloc(9));
  const udta = box('udta', box('meta', Buffer.alloc(4), hdlr, box('ilst', ...items)));
  const kids = boxes(buf, moov.start + moov.hdr, moov.end).filter(c => c.type !== 'udta').map(c => buf.subarray(c.start, c.end));
  const newMoov = box('moov', ...kids, udta);
  const delta = newMoov.length - (moov.end - moov.start);
  if (top.some(b => b.type === 'mdat' && b.start > moov.start)) shiftOffsets(newMoov, delta);
  return Buffer.concat(top.map(b => b === moov ? newMoov : buf.subarray(b.start, b.end)));
}
function shiftOffsets(buf, delta, start = 0, end = buf.length) { // moov sits before the audio, so its new size moves every chunk
  for (const b of boxes(buf, start, end)) {
    if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(b.type)) shiftOffsets(buf, delta, b.start + b.hdr, b.end);
    else if (b.type === 'stco' || b.type === 'co64') {
      const n = buf.readUInt32BE(b.start + 12), w = b.type === 'stco' ? 4 : 8;
      for (let i = 0, p = b.start + 16; i < n; i++, p += w)
        if (w === 4) buf.writeUInt32BE(buf.readUInt32BE(p) + delta, p); else buf.writeBigUInt64BE(buf.readBigUInt64BE(p) + BigInt(delta), p);
    }
  }
}

const isM4a = f => /\.m4a$/i.test(f);
exports.AUDIO = /\.(mp3|m4a)$/i;
exports.read = f => { const b = fs.readFileSync(f); return isM4a(f) ? readM4a(b) : readMp3(b); };
exports.write = (f, t) => { const b = fs.readFileSync(f); fs.writeFileSync(f, isM4a(f) ? writeM4a(b, t) : writeMp3(b, t)); };
