function songsSeed30NovRun_() {
  const t = read('songs');
  if (t.rows.some(r => S(r.itunes_id) === '1170699703')) return 'nothing to do';
  addRow(t, listTidy_('song', [{ song_id: 'song-closer', title: 'Closer', artist: 'The Chainsmokers', itunes_id: '1170699703', lists: 'white girl party songs', downloaded: '' }], 'as-is')[0]);
  clearCache();
  if (!read('songs').rows.some(r => S(r.itunes_id) === '1170699703')) throw new Error('the song did not read back');
  return '1 song added';
}
