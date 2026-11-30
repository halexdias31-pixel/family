// Find the real release for an album: Apple's catalogue first (iTunes Search/Lookup, no key), then MusicBrainz + Cover Art Archive.
// Returns { source, album, albumArtist, year, cover:Buffer|null, tracks:[{title, artist, track, trackCount, disc, discCount, genre}] } or null. Never guesses.
'use strict';
const UA = { 'User-Agent': 'family-music-tidy/1.0 ( https://github.com/halexdias31-pixel/family )' };
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/\s*[([].*?(remaster|deluxe|edition|version|explicit|bonus).*?[)\]]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const same = (a, b) => { a = norm(a); b = norm(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function json(url) { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); }
async function bytes(url) { try { const r = await fetch(url, { headers: UA }); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; } catch { return null; } }

async function itunesSongs(collectionId) {
  const res = (await json(`https://itunes.apple.com/lookup?id=${collectionId}&entity=song&limit=200`)).results;
  const col = res.find(r => r.wrapperType === 'collection'), songs = res.filter(r => r.wrapperType === 'track' && r.kind === 'song');
  return { col, songs };
}
async function fromItunes(artist, album, n) {
  const q = encodeURIComponent(`${artist || ''} ${album}`.trim());
  const hits = (await json(`https://itunes.apple.com/search?term=${q}&entity=album&limit=25`)).results
    .filter(c => same(c.collectionName, album) && (!artist || same(c.artistName, artist)));
  hits.sort((a, b) => Math.abs(a.trackCount - n) - Math.abs(b.trackCount - n));
  const c = hits[0]; if (!c) return null;
  const { col, songs } = await itunesSongs(c.collectionId);
  return {
    source: 'Apple', album: col.collectionName, albumArtist: col.artistName, year: (col.releaseDate || '').slice(0, 4),
    cover: col.artworkUrl100 ? await bytes(col.artworkUrl100.replace(/\/\d+x\d+bb\./, '/3000x3000bb.')) : null,
    tracks: songs.map(s => ({ title: s.trackName, artist: s.artistName, track: s.trackNumber, trackCount: s.trackCount, disc: s.discNumber, discCount: s.discCount, genre: s.primaryGenreName })),
  };
}
async function fromMusicBrainz(artist, album, n) {
  const q = encodeURIComponent(`release:"${album}"` + (artist ? ` AND artist:"${artist}"` : ''));
  const hits = (await json(`https://musicbrainz.org/ws/2/release?query=${q}&fmt=json&limit=25`)).releases
    .filter(r => same(r.title, album) && r.score >= 90);
  hits.sort((a, b) => Math.abs(a['track-count'] - n) - Math.abs(b['track-count'] - n));
  const h = hits[0]; if (!h) return null;
  await sleep(1100); // MusicBrainz allows one request a second
  const r = await json(`https://musicbrainz.org/ws/2/release/${h.id}?inc=recordings+artist-credits+genres+release-groups&fmt=json`);
  const credit = ac => (ac || []).map(a => a.name + (a.joinphrase || '')).join('');
  const top = g => (g || []).slice().sort((a, b) => b.count - a.count)[0];
  const genre = (top(r.genres) || top(r['release-group'] && r['release-group'].genres) || {}).name;
  const cap = s => s && s.replace(/\b\w/g, c => c.toUpperCase());
  const media = r.media || [];
  return {
    source: 'MusicBrainz', album: r.title, albumArtist: credit(r['artist-credit']), year: (r.date || '').slice(0, 4),
    cover: r['cover-art-archive'] && r['cover-art-archive'].front ? await bytes(`https://coverartarchive.org/release/${r.id}/front`) : null,
    tracks: media.flatMap(m => (m.tracks || []).map(t => ({ title: t.title, artist: credit(t['artist-credit']) || credit(r['artist-credit']),
      track: t.position, trackCount: m['track-count'], disc: m.position, discCount: media.length, genre: cap(genre) }))),
  };
}
exports.findRelease = async (artist, album, n) => {
  for (const f of [fromItunes, fromMusicBrainz]) {
    try { const r = await f(artist, album, n); if (r && r.tracks.length) return r; } catch (e) { console.warn(`  ${f.name}: ${e.message}`); }
  }
  return null;
};

// Collection for a song: given { artist, title } or an Apple track id, return its album from the iTunes Lookup API.
exports.collectionForSong = async song => {
  let t;
  if (typeof song === 'number' || /^\d+$/.test(song)) t = (await json(`https://itunes.apple.com/lookup?id=${song}`)).results[0];
  else {
    const res = (await json(`https://itunes.apple.com/search?term=${encodeURIComponent(`${song.artist || ''} ${song.title}`.trim())}&entity=song&limit=25`)).results;
    t = res.find(r => same(r.trackName, song.title) && (!song.artist || same(r.artistName, song.artist)));
  }
  if (!t || !t.collectionId) return null;
  const { col } = await itunesSongs(t.collectionId);
  return { collectionId: col.collectionId, album: col.collectionName, artist: col.artistName, year: (col.releaseDate || '').slice(0, 4),
    trackNumber: t.trackNumber, trackCount: col.trackCount, genre: col.primaryGenreName,
    artwork: col.artworkUrl100 && col.artworkUrl100.replace(/\/\d+x\d+bb\./, '/3000x3000bb.'), url: col.collectionViewUrl };
};
exports.norm = norm;
exports.same = same;
