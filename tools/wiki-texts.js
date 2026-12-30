/* @family. — tools/wiki-texts.js MODERN PROSE FOR THE READING WEBS (owner, 22 Dec: dialect and old forms removed at the source): Wikipedia's
   own plain-text dump (Wikimedia's CirrusSearch content dump, CC BY-SA), Simple English Wikipedia for English and Wikipédia for Portuguese.
   Chosen by rule, never by a list: the ARTICLES most read articles by the dump's own popularity score. Kept: only the sentences a reading web
   can use (one line of letters, spaces and commas, ending . or ?, at most WORDS words), each article as one text in the library's text shape, with `at`, each sentence's place in the article (two sentences run on only where their places do)
   (title, its address, licence, the dump's address, sha256 and date) in data/pdtexts-wiki-<lang>. Run by hand: node tools/wiki-texts.js en|pt|es
   [dump file, or - to read it as it downloads]. Never online in CI. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), ARTICLES = 1500, WORDS = 12;
const WIKI = { en: { site: 'simple.wikipedia.org', db: 'simplewiki', letters: 'A-Za-z', upper: 'A-Z' }, pt: { site: 'pt.wikipedia.org', db: 'ptwiki', letters: 'A-Za-zÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç', upper: 'A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ' },
  es: { site: 'es.wikipedia.org', db: 'eswiki', letters: 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ', upper: 'A-ZÁÉÍÓÚÜÑ' } };
const DUMPS = 'https://dumps.wikimedia.org/other/cirrussearch/';
async function run(lang, file) {
  const W = WIKI[lang]; if (!W) throw new Error('wiki-texts: ' + Object.keys(WIKI).join(', '));
  /* the newest weekly dump that has this wiki's content file */
  const days = (execFileSync('curl', ['-sSfL', DUMPS]).toString('utf8').match(/href="(\d{8})\/"/g) || []).map(x => x.slice(6, 14)).sort().reverse();
  let url = null; for (const d of days) { const name = W.db + '-' + d + '-cirrussearch-content.json.gz'; if (execFileSync('curl', ['-sSfL', DUMPS + d + '/']).toString('utf8').includes(name)) { url = DUMPS + d + '/' + name; break; } }
  /* with no file, or `-`, the dump is read as it downloads (a large wiki's dump is bigger than the disk), hashed on the way */
  const h = crypto.createHash('sha256'); let src, shaP;
  if (!file || file === '-') { const c = require('child_process').spawn('curl', ['-sSfL', '-A', 'family-texts/1.0', url], { stdio: ['ignore', 'pipe', 2] }); src = c.stdout;
    shaP = new Promise(res => c.stdout.on('end', () => res())); }
  else { src = fs.createReadStream(file); shaP = new Promise(res => src.on('end', () => res())); }
  src.on('data', d => h.update(d));
  const ok = new RegExp('^[' + W.upper + '][' + W.letters + ' ,]+[.?]$');   /* a whole sentence: a capital first, cut only where one ends */
  const top = []; const rl = readline.createInterface({ input: src.pipe(zlib.createGunzip()), crlfDelay: Infinity });
  for await (const line of rl) { if (line.startsWith('{"index"')) continue; let d; try { d = JSON.parse(line); } catch (e) { continue; }
    if (d.namespace !== 0 || !d.text || d.redirect && d.redirect.length && !d.text) continue;
    const p = +d.popularity_score || 0; if (top.length >= ARTICLES && p <= top[top.length - 1].p) continue;
    const all = d.text.split(/(?<=[.?!])\s+/), sents = all.map(s => s.trim()).map((s, i) => [s.trim(), i]).filter(([s]) => ok.test(s) && s.split(/\s+/).length >= 3 && s.split(/\s+/).length <= WORDS);
    if (!sents.length) continue;
    top.push({ p, title: d.title, id: d.page_id, sents }); top.sort((a, b) => b.p - a.p); if (top.length > ARTICLES) top.pop(); }
  await shaP; const sha = h.digest('hex');
  const dir = path.join(ROOT, 'data/pdtexts-wiki-' + lang); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const date = new Date().toISOString().slice(0, 10);
  top.forEach(a => fs.writeFileSync(path.join(dir, 'TX-WIKI-' + lang.toUpperCase() + '-' + a.id + '.json'), JSON.stringify({ id: 'TX-WIKI-' + lang.toUpperCase() + '-' + a.id, title: a.title, language: lang, texts: ['Wikipedia article'],
    sources: [{ text: a.title + ' (Wikipedia)', url: 'https://' + W.site + '/wiki/' + encodeURIComponent(a.title.replace(/ /g, '_')), licence: 'CC BY-SA 4.0', file: url, sha256: sha, fetched: date }], cards: [a.sents.map(x => x[0])], at: a.sents.map(x => x[1]) }) + '\n'));
  console.log('wiki-texts: ' + lang + ' ' + top.length + ' articles, ' + top.reduce((n, a) => n + a.sents.length, 0) + ' sentences');
}
if (require.main === module) run(process.argv[2], process.argv[3]).catch(e => { console.error(e.message); process.exit(1); });
module.exports = { run };
