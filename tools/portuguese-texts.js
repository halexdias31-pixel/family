/* @family. — tools/portuguese-texts.js THE PORTUGUESE READING WEB'S TEXTS (owner, 22 Dec: each language is its own web of sounds and words).
   Public-domain Portuguese books, chosen by a rule, never by a list: Project Gutenberg's most read Portuguese books (gutendex, sort=popular,
   languages=pt, not under copyright, a story or poem by its own subjects, its author a Brazilian citizen by Wikidata), the first COUNT that have a plain-text file, each up to PARAS paragraphs. Each is written to data/pdtexts-pt/<id>.json in the
   library's text shape (title, sources with address, licence, the download's sha256 and date, and its paragraphs as cards), the
   Gutenberg header and licence footer cut off. Run by hand: node tools/portuguese-texts.js. Never online in CI. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'data/pdtexts-pt'), COUNT = 8, PARAS = 2000, PAGES = 12;
/* A STORY OR POEM (Gutenberg's own subjects and shelves), not a dictionary, an index or a scripture */
const STORY = /fiction|literature|poetry|novel/i;
const get = url => execFileSync('curl', ['-sSfL', '--retry', '4', '--retry-all-errors', url], { maxBuffer: 64 << 20 });
function run() {
  fs.mkdirSync(DIR, { recursive: true });
  /* THE VIEW IS BRAZILIAN (pt-BR): only books whose author Wikidata holds a citizen of Brazil (Q155), found by the name and birth year
     Gutenberg gives; the most read first, over its first PAGES pages */
  let list = []; for (let pg = 1; pg <= PAGES; pg++) list = list.concat(JSON.parse(get('https://gutendex.com/books/?languages=pt&sort=popular&page=' + pg).toString('utf8')).results);
  const seen = {}, brazilian = a => (a && a.name in seen ? seen[a.name] : (seen[(a || {}).name] = isBrazilian(a))), isBrazilian = a => { if (!a || !a.name) return false; const name = a.name.includes(',') ? a.name.split(',').slice(1).join(',').trim() + ' ' + a.name.split(',')[0].trim() : a.name;
    const q = 'SELECT ?p WHERE { ?p wdt:P27 wd:Q155; rdfs:label ?l. FILTER(LCASE(STR(?l)) = "' + name.toLowerCase().replace(/"/g, '') + '") ' + (a.birth_year ? '?p wdt:P569 ?b. FILTER(YEAR(?b) = ' + a.birth_year + ') ' : '') + '} LIMIT 1';
    try { return JSON.parse(execFileSync('curl', ['-sSfL', '--retry', '6', '--retry-all-errors', '-G', '-A', 'reading-web-builder/1.0', require('./gen/science-tables.js').WD, '--data-urlencode', 'query=' + q, '-H', 'Accept: application/sparql-results+json'], { maxBuffer: 1 << 20 }).toString('utf8')).results.bindings.length > 0; } catch (e) { return false; } };
  let n = 0;
  for (const b of list) {
    if (n >= COUNT) break;
    const url = Object.entries(b.formats || {}).find(([k]) => /^text\/plain/.test(k));
    if (!url || !(b.languages || []).includes('pt') || b.copyright || !(b.subjects || []).concat(b.bookshelves || []).some(x => STORY.test(x)) || !(b.authors || []).some(brazilian)) continue;
    const raw = get(url[1]), text = raw.toString('utf8').replace(/\r/g, '');
    const a = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/), z = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/);
    if (a < 0 || z < 0) continue;
    const body = text.slice(text.indexOf('\n', a) + 1, z), paras = body.split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(p => p.length > 1).slice(0, PARAS);   /* at most PARAS paragraphs a book: enough sentences for every level */
    const cards = []; for (let i = 0; i < paras.length; i += 40) cards.push(paras.slice(i, i + 40));
    const id = 'TX-PT-' + b.id, author = (b.authors || []).map(x => x.name).join('; ');
    fs.writeFileSync(path.join(DIR, id + '.json'), JSON.stringify({ id, title: b.title, language: 'pt', texts: ['Project Gutenberg text'],
      sources: [{ text: b.title + (author ? ', ' + author : ''), url: require('./import-texts.js').pgUrl(b.id), licence: 'Public domain', file: url[1], sha256: crypto.createHash('sha256').update(raw).digest('hex'), fetched: new Date().toISOString().slice(0, 10) }], cards }) + '\n');
    n++; console.log('portuguese-texts: ' + id + ' ' + b.title);
  }
}
if (require.main === module) run();
module.exports = { DIR: 'data/pdtexts-pt' };
