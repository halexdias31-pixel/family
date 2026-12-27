/* @family. — tools/checks/collections.js EVERY RECORDED COLLECTION IS REACHED BY THE ONE FINDER (owner, 26 Dec, owner.json "Taxonomy is knowledge
   too"): each library activity naming a `collection` (data/settings/schema.json) is a set of records the Finder reaches by Subject › its genre,
   so each must have its file, a subject the site lists (the register, data/settings/settings.json subjectsRegister) and a genre, and every row a
   name and its own id; and every text of data/texts/index.json is a library record (tools/lib/bible-rows.js, text-rows.js) under a listed subject.
   A picture is kept only with its licence and its Wikimedia Commons file page (none invented). One source of truth: no two activities read one
   file, and no data file outside data/texts holds a text's first line (the Bible once lived twice, data/archive/bible.json). because: site.form */
'use strict';
const path = require('path');
function faults(read, tracked, plant) {
  const out = [], J = f => JSON.parse(read(f));
  const S = J('data/settings/schema.json'), A = Object.assign({}, S.activities);
  const subs = new Set(Object.keys(((J('data/settings/settings.json').subjectsRegister || {}).value || {}).subjects || {}));
  if (plant === 'unreached') A.planted = { library: true, file: 'data/manuscripts.json', name: 'planted', key: ['_in', 'row_id'], collection: { idFrom: 'id', genre: 'Planted' } }; /* no subject: no step leads to it */
  const files = {};
  Object.keys(A).filter(a => A[a] && A[a].collection).forEach(a => { const c = A[a], C = c.collection;
    if (!A[a].library || !c.file || !c.name) return out.push(a + ': a collection must be a library activity with a file and a name (read by tools/split-library.js)');
    if (plant === 'twice' && a === 'figure') c.file = 'data/timeline.json';
    if (files[c.file] && plant !== 'unreached') out.push(c.file + ' is read by two activities (' + files[c.file] + ', ' + a + '): one source of truth');
    files[c.file] = a;
    if (!C.subject || !subs.has(C.subject)) out.push(a + ': no subject the Finder lists (' + C.subject + '), so no step reaches it');
    if (!C.genre) out.push(a + ': no genre, so its records are not told from the rest of their subject');
    let rows; try { const j = J(c.file); rows = (C.list ? j[C.list] : j); } catch (e) { return out.push(a + ': ' + c.file + ' unreadable'); }
    if (!Array.isArray(rows)) return out.push(a + ': ' + c.file + ' holds no list ' + (C.list || ''));
    const ids = new Set();
    rows.forEach((r, i) => { const id = r[C.idFrom || 'id'];
      if (!id || ids.has(id)) out.push(a + ' row ' + i + ': no id of its own'); ids.add(id);
      if (!String(r[C.title || 'name'] || '').trim()) out.push(a + ' ' + id + ': no name');
      if (C.image) { const u = r[C.image.url], lic = plant === 'nolicence' ? '' : r[C.image.licence], pg = r[C.image.page];
        if (u && (!lic || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(pg || '') || !/^https:\/\/upload\.wikimedia\.org\//.test(u))) out.push(a + ' ' + id + ': a picture with no licence or no Commons file page'); } }); });
  /* the texts: every text of the index set for a subject (set texts) or under the writings' subject */
  const W = (A.libcard || {}).writings; if (!W || !subs.has(W)) out.push('activities.libcard.writings names no listed subject: the writings are reached by no step');
  /* one source: a text's first line held by a data file outside data/texts */
  let ix = {}; try { ix = J('data/texts/index.json'); } catch (e) { /* none */ }
  const firsts = (ix.texts || []).map(t => { const w = (t.works || [])[0]; if (!w) return null; try { const l = ((J('data/texts/' + w.file).chapters || [])[0] || [])[0]; return l && String(l).length > 30 ? String(l).replace(/^#\s*/, '') : null; } catch (e) { return null; } }).filter(Boolean);
  const others = tracked.filter(f => /^data\/.*\.json$/.test(f) && !/^data\/(texts|q|pdtexts[^/]*)\//.test(f));
  if (plant === 'dupe') others.push('planted-bible.json');
  others.forEach(f => { let t; try { t = f === 'planted-bible.json' ? JSON.stringify([{ text: firsts[0] }]) : read(f); } catch (e) { return; }
    if (t.length > 5e7) return; const hit = firsts.find(l => t.indexOf(l) !== -1); if (hit) out.push(f + ' holds a text data/texts already holds ("' + hit.slice(0, 40) + '…"): one source of truth'); });
  return out;
}
module.exports = { fail: 'a recorded collection the Finder does not reach, a picture with no licence, or a text held twice',
  pass: 'every recorded collection is reached by the Finder, every picture has its licence, every text is held once',
  run: (read, tracked, b) => faults(read, tracked, b && b.p),
  breaks: [{ what: 'a collection unreachable in the Finder', p: 'unreached' }, { what: 'an image with no licence', p: 'nolicence' }, { what: 'a duplicate source of truth', p: 'dupe' }, { what: 'one file read by two collections', p: 'twice' }] };
if (require.main === module) { const fs = require('fs'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
  const o = faults(read, tracked); o.forEach(x => console.error('collections: ' + x));
  const missed = module.exports.breaks.filter(b => faults(read, tracked, b.p).length <= o.length).map(b => b.what);
  missed.forEach(m => console.error('collections: planted break not caught: ' + m));
  console.log('collections: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
