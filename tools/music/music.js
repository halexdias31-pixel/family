#!/usr/bin/env node
// Music Inbox -> true tags -> Artist/Album/NN Title -> "Automatically Add to Music". Runs on the owner's Windows PC.
//   node tools/music/music.js install        once: starts with Windows (Startup folder), and starts now
//   node tools/music/music.js [watch]        watch the inbox (what the Startup entry runs)
//   node tools/music/music.js once           tidy what is in the inbox now, then stop
//   node tools/music/music.js song "Artist" "Title" | <appleTrackId>   the album (collection) a song belongs to
// Never downloads music: it only tidies files put in the inbox.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const tags = require('./tags'), { findRelease, collectionForSong, same } = require('./lookup');

const HOME = os.homedir();
const INBOX = process.env.MUSIC_INBOX || path.join(HOME, 'Music', 'Music Inbox');
const NOT_FOUND = path.join(INBOX, '_not found');
const REPORT = path.join(INBOX, 'report.txt');
const QUIET_MS = 20000; // an album is ready once nothing in it has changed for this long

function autoAddFolder() { // iTunes: "Automatically Add to iTunes"; Apple Music / Apple Devices: "Automatically Add to Music"
  if (process.env.MUSIC_AUTO_ADD) return process.env.MUSIC_AUTO_ADD;
  const roots = [path.join(HOME, 'Music'), path.join(HOME, 'OneDrive', 'Music'), path.join(HOME, 'OneDrive', 'Documents', 'Music')];
  const found = [];
  const walk = (d, depth) => {
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) if (e.isDirectory()) {
      const p = path.join(d, e.name);
      if (/^Automatically Add to (Music|iTunes)$/i.test(e.name)) found.push(p);
      else if (depth < 4 && p !== INBOX) walk(p, depth + 1);
    }
  };
  roots.forEach(r => walk(r, 0));
  found.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0] || null;
}

const say = msg => { const line = `${new Date().toISOString().slice(0, 16).replace('T', ' ')}  ${msg}`; console.log(line); fs.appendFileSync(REPORT, line + os.EOL); };
const safe = s => String(s).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '').trim().slice(0, 120) || '_';
const audioIn = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? audioIn(p) : tags.AUDIO.test(e.name) ? [p] : [];
});
const newest = files => Math.max(0, ...files.map(f => fs.statSync(f).mtimeMs));
const mostCommon = xs => { const c = {}; xs.filter(Boolean).forEach(x => c[x] = (c[x] || 0) + 1); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; };

function albums() { // each folder in the inbox is one album; loose files are grouped by their album tag
  const out = [], loose = {};
  for (const e of fs.readdirSync(INBOX, { withFileTypes: true })) {
    const p = path.join(INBOX, e.name);
    if (e.isDirectory() && p !== NOT_FOUND) { const files = audioIn(p); if (files.length) out.push({ name: e.name, dir: p, files }); }
    else if (e.isFile() && tags.AUDIO.test(e.name)) { const k = safeRead(p).album || e.name; (loose[k] = loose[k] || []).push(p); }
  }
  for (const [k, files] of Object.entries(loose)) out.push({ name: k, dir: null, files });
  return out;
}
const safeRead = f => { try { return tags.read(f); } catch { return {}; } };
const titleOf = (f, t) => t.title || path.basename(f, path.extname(f)).replace(/^[\d\s.\-_]+/, '');

function match(files, release) { // pair each file with a track of the release, or return null
  const tracks = release.tracks, used = new Set(), out = new Map();
  for (const f of files) {
    const t = safeRead(f), title = titleOf(f, t);
    let hit = tracks.find(x => !used.has(x) && same(x.title, title) && norm(x.title) === norm(title)) || tracks.find(x => !used.has(x) && same(x.title, title));
    if (!hit && t.track && files.length === tracks.length) hit = tracks.find(x => !used.has(x) && x.track === parseInt(t.track) && (!t.disc || x.disc === parseInt(t.disc)));
    if (hit) { used.add(hit); out.set(f, hit); }
  }
  if (out.size < files.length && files.length === tracks.length) { // same count, names unclear: file order is track order
    const rest = files.filter(f => !out.has(f)).sort(), free = tracks.filter(x => !used.has(x));
    rest.forEach((f, i) => out.set(f, free[i]));
  }
  return out.size === files.length ? out : null;
}
const norm = require('./lookup').norm;

function move(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  try { fs.renameSync(from, to); } catch { fs.copyFileSync(from, to); fs.unlinkSync(from); }
}
function removeEmpty(d) {
  if (!d || !fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) removeEmpty(path.join(d, e.name));
  const left = fs.readdirSync(d).filter(n => !/^(desktop\.ini|thumbs\.db|\.ds_store|folder\.jpg|cover\.(jpg|png))$/i.test(n));
  if (!left.length) fs.rmSync(d, { recursive: true, force: true });
}

async function tidy(a, dest) {
  const read = a.files.map(safeRead);
  let artist = mostCommon(read.map(t => t.albumArtist || t.artist)), album = mostCommon(read.map(t => t.album));
  if (!album && a.dir) { const m = a.name.split(/\s+-\s+/); [artist, album] = m.length > 1 ? [m[0], m.slice(1).join(' - ')] : [artist, a.name]; }
  const rel = album && await findRelease(artist, album, a.files.length);
  const pairs = rel && match(a.files, rel);
  if (!pairs) {
    say(`NOT FOUND  "${artist || '?'} - ${album || a.name}" (${a.files.length} files): no source knows it; tags left as they are, moved to "_not found".`);
    for (const f of a.files) move(f, path.join(NOT_FOUND, safe(a.name), path.relative(a.dir || INBOX, f)));
    return removeEmpty(a.dir);
  }
  for (const [f, tr] of pairs) {
    const t = { title: tr.title, artist: tr.artist, albumArtist: rel.albumArtist, album: rel.album, year: rel.year, genre: tr.genre,
      track: tr.track, trackCount: tr.trackCount, disc: tr.disc, discCount: tr.discCount, cover: rel.cover };
    tags.write(f, t);
    const nn = String(tr.track).padStart(2, '0'), d = tr.discCount > 1 ? `${tr.disc}-` : '';
    move(f, path.join(dest, safe(rel.albumArtist), safe(rel.album), `${d}${nn} ${safe(tr.title)}${path.extname(f).toLowerCase()}`));
  }
  removeEmpty(a.dir);
  say(`OK  "${rel.albumArtist} - ${rel.album}" (${rel.year}) from ${rel.source}: ${pairs.size} tracks${rel.cover ? ', cover' : ', no cover found'}.`);
}

let busy = false;
async function sweep(force) {
  if (busy) return; busy = true;
  try {
    const dest = autoAddFolder();
    if (!dest) { console.log('No "Automatically Add to Music" folder found: open Apple Music or iTunes once, then it appears.'); return; }
    for (const a of albums()) {
      if (!force && Date.now() - newest(a.files) < QUIET_MS) continue;
      try { await tidy(a, dest); } catch (e) { say(`ERROR  "${a.name}": ${e.message}`); }
    }
  } finally { busy = false; }
}

function install() {
  const startup = path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
  if (process.platform !== 'win32' || !fs.existsSync(startup)) { console.log('install is for Windows; run "node tools/music/music.js watch" instead.'); return; }
  const cmd = `"${process.execPath}" "${path.resolve(__filename)}" watch`;
  fs.writeFileSync(path.join(startup, 'family-music.vbs'), `CreateObject("WScript.Shell").Run "${cmd.replace(/"/g, '""')}", 0, False\r\n`);
  require('child_process').spawn(process.execPath, [__filename, 'watch'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  console.log(`Installed. Drop albums into:\n  ${INBOX}\nThey go to:\n  ${autoAddFolder() || '(Apple Music\'s auto-add folder, once the app has been opened)'}\nNotes land in ${REPORT}`);
}

async function main() {
  const [cmd = 'watch', ...args] = process.argv.slice(2);
  if (cmd === 'song') {
    const r = await collectionForSong(args.length === 1 ? args[0] : { artist: args[0], title: args[1] });
    return console.log(JSON.stringify(r, null, 2));
  }
  fs.mkdirSync(INBOX, { recursive: true });
  if (cmd === 'install') return install();
  if (cmd === 'once') return sweep(true);
  console.log(`Watching ${INBOX}`);
  let t; fs.watch(INBOX, { recursive: true }, () => { clearTimeout(t); t = setTimeout(sweep, QUIET_MS + 1000); });
  setInterval(sweep, 60000); sweep();
}
if (require.main === module) main();
module.exports = { sweep, match, autoAddFolder };
