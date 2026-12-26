/* @family. — tools/checks/figure-shown.js A QUESTION SHOWS THE PICTURE IT NAMES (owner, 13 Dec: 1st Class Maths "3D Trig and Pythagoras":
   "Work out the length of AC" drawn with no cube, its stem and figure on a preamble row the cards never read). js/learn.js learnStems_ gives
   each part its stem (words and figure) and lends a figure to a part whose words refer to one (learnFigNeed_: a diagram, "shown below",
   labelled points such as AC). Made-up rows: the cube's two parts each get the stem and its figure; a part that names a diagram no row
   of its question holds is a fault. Where the held words are here (data-private/questions.json, never in CI) every held question is
   counted the same way (each is withheld from the site, js/learn.js learnFigLost_) and may never be more than tools/figure-ratchet.json allows (lower it as figures are added).
   Planted: no stem lent; the words not read. because: word:shows */
'use strict';
const R = require('../lib/ratchet.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
const fnSrc = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i === -1) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); };
const lineSrc = (src, name) => { const m = new RegExp('const ' + name + ' = [^\\n]*\\n').exec(src); return m ? m[0] : ''; };
function load(ln) {
  const box = {}; vm.runInNewContext('var LEARN_STEM_FIG_ = new Set();\n' + lineSrc(ln, 'learnFigNeed_') + lineSrc(ln, 'learnFigLost_') + fnSrc(ln, 'learnStems_') + '\nthis.need = learnFigNeed_; this.lost = learnFigLost_; this.stems = learnStems_;', box);
  if (typeof box.lost !== 'function') throw new Error('js/learn.js has no learnFigLost_');
  if (typeof box.stems !== 'function' || typeof box.need !== 'function') throw new Error('js/learn.js has no learnStems_ / learnFigNeed_');
  return box;
}
const PIC = /<svg|<img/i;
/* rows (with their words merged in), stems (preamble rows), words by row id -> the ids that name a figure and show none */
function missing(L, rows, stems, words, F) {
  L.stems(rows, stems, s => words[s.row_id] || null, F);
  return rows.filter(x => L.lost(x, F)).map(x => x.row_id);
}
/* A QUESTION WITH A LOST FIGURE, RUN (15 Dec; the question leaf of tools/fixtures/rich-cards.js): a shown question whose words come to name a
   diagram it does not hold is no longer among learnRowsNow_'s rows. Planted (shown): the withhold dropped. */
const PAGE_LIST = ['', 'shown'];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js'), js = plant === 'shown' ? (t => t.replace(' && !learnFigLost_(x, F)', '')) : undefined;
  const pg = await SB.open({ as: 'none', at: F.QUESTION_LEAF, js, ready: () => !!document.querySelector('#s-stuff .card .ans-box'), timeout: 120000 });
  await SB.settled(pg, { timeout: 60000 });
  const r = await pg.evaluate(() => { try { const use = new Set(Object.keys(LEARN.slices)), rows = learnRowsNow_(use), x = rows.find(y => y.kind === 'question' && LEARN.words[learnWire_(y)]); if (!x) return { error: 'no question with words' };
      const w = LEARN.words[learnWire_(x)]; w.html = '<p>The diagram shows a prism. Work out its volume.</p>'; ['diagram', 'figure', 'stem'].forEach(k => { delete w[k]; delete x[k]; });
      return { id: x.row_id, before: true, after: learnRowsNow_(use).some(y => y.row_id === x.row_id) }; } catch (e) { return { error: e.message }; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(q => ({ plant: q })))[Math.max(0, PAGE_LIST.indexOf(plant || ''))];
function faults(read, plant) {
  let ln = read('js/learn.js') + '\n' + read('js/shared-lost.js');
  if (plant === 'stem') ln = ln.replace("const w = wordsOf(s); if (!w) return;", "return;");
  if (plant === 'shown') ln = ln.replace(' && !learnFigLost_(x, F)', '');
  if (plant === 'below') ln = ln.replace(".replace(/(?<=[a-z] )shown below\\b(?=[.:,]?\\s*(?:<[^>]+>\\s*)*(?:[\\d£$(−-]|[a-z]))/g, '')", ".replace(/shown below/gi, '')");
  if (plant === 'later') ln = ln.replace(".replace(/(?<=[a-z] )shown below\\b(?=[.:,]?\\s*(?:<[^>]+>\\s*)*(?:[\\d£$(−-]|[a-z]))/g, '')", ".replace(/(?<=[a-z] )shown below\\b(?=[\\s\\S]{0,160}?\\d)/g, '')").replace('|\\b(?:the|this) (?:grid|graph|axes|chart|figure|picture) (?:below|above|opposite)\\b|', '|');
  if (plant === 'later') ln = ln.replace(".replace(/(?<=[a-z] )shown below\\b(?=[.:,]?\\s*(?:<[^>]+>\\s*)*(?:[\\d£$(−-]|[a-z]))/g, '')", ".replace(/(?<=[a-z] )shown below\\b(?=[\\s\\S]{0,160}?\\d)/g, '')").replace('|\\b(?:the|this) (?:grid|graph|axes|chart|figure|picture) (?:below|above|opposite)\\b|', '|');
  if (plant === 'drawn') ln = ln.replace("m => (/\\b(?:on|in|onto) (?:the|this) (?:diagram|grid|figure)\\b/i.test(m) ? m : ' ')", "' '");
  if (plant === 'shape') ln = ln.replace('(?:the|this) shape\\b', '(?:the|this) shapeless\\b');
  if (plant === 'number') ln = ln.replace('|\\b(?:Figure|Fig\\.) ?\\d+[a-z]?\\b|', '|');
  if (plant === 'words') ln = ln.replace("const learnFigNeed_ = t => {", "const learnFigNeed_ = t => { return false;");
  let L; try { L = load(ln); } catch (e) { return [e.message]; }
  const out = [], P = 'W-X-cube', svg = '<svg viewBox="0 0 10 10"></svg>';
  const words = { 'S-Q-X-1': { html: '<p><i>ABCDEFGH</i> is a cube.</p><!--fig--><p><i>BF</i> = 9 cm</p>', diagram: svg } };
  const rows = [{ row_id: 'Q-X-1', paper_id: P, question: '1', html: '<p>Work out the length of <i>AC</i>.</p>' },
    { row_id: 'Q-X-1b', paper_id: P, question: '1', html: '<p>Work out the length of <i>CE</i>.</p>' },
    { row_id: 'Q-X-2', paper_id: P, question: '2', html: '<p>The diagram shows a prism. Work out its volume.</p>' },
    { row_id: 'Q-X-3', paper_id: P, question: '3', html: '<p>Work out 3 + 4</p>' },
    { row_id: 'Q-X-4', paper_id: P, question: '4', html: '<p>Work out the length of AC giving your answer to 1 decimal place.</p><p>Answer cm</p>' }, /* a minted card: its words read off the PDF, plain */
    /* SHOWN BELOW (14 Dec): words written after it are what is shown (a working, a ratio); "Shown below is a 2p coin" names a picture */
    { row_id: 'Q-X-5', paper_id: P, question: '5', html: '<p>Phil works out the mean. His working is shown below.</p><p>3 + 5 + 7 = 15</p><p>What mistake has he made?</p>' },
    /* A FIGURE NAMED BY ITS NUMBER (26 Dec, 1BS0 Nov 2021 3b "Using the information in Figure 2" with no chart) */
    { row_id: 'Q-X-5f', paper_id: P, question: '5', html: '<p>Using the information in Figure 2, calculate the market share of Business E.</p>' },
    /* a new sentence after "shown below" is not what is shown; "the grid below" is a figure (26 Dec, H556 June 2025 18, 7366 2D 2a) */
    { row_id: 'Q-X-5g', paper_id: P, question: '5', html: '<p>The cross-section is shown below. The height of the drum is 2.0 m.</p>' },
    { row_id: 'Q-X-5h', paper_id: P, question: '5', html: '<p>Construct a Cayley table, using the grid below, for S.</p>' },
    { row_id: 'Q-X-6', paper_id: P, question: '6', html: '<p>Shown below is a 2 pence coin.</p><p>Each 2 pence coin is 0.185cm thick. How tall is a tower of 450 coins?</p>' },
    /* THE ANSWER'S OWN DRAWING AND DATA IN WORDS (14 Dec): a sketch asked for, sections labelled in numbers, points in order on a line; a drawing on the diagram still needs it */
    { row_id: 'Q-X-7', paper_id: P, question: '7', html: '<p>Draw a sketch of circle <b>B</b>.</p><p>Type the coordinates your sketch would be labelled with. Your diagram should show the centre.</p>' },
    { row_id: 'Q-X-8', paper_id: P, question: '8', html: '<p>Lily has a spinner that has sections labelled 1 to 5.</p><p>Here are her scores. 1 4 4 2 3</p>' },
    { row_id: 'Q-X-9', paper_id: P, question: '9', html: '<p>The points <i>A</i>, <i>B</i>, <i>C</i> and <i>D</i> lie in order on a straight line.</p><p><i>AB</i> : <i>BD</i> = 1 : 5</p>' },
    { row_id: 'Q-X-10', paper_id: P, question: '10', html: '<p>Draw the line of symmetry on the diagram.</p>' },
    /* THE SHAPE (14 Dec): "the shape" or "this shape" with no picture names one; its name asked for, or a shape told in words, does not */
    { row_id: 'Q-X-11', paper_id: P, question: '11', html: '<p>What is the perimeter of the shape?</p>' },
    { row_id: 'Q-X-12', paper_id: P, question: '12', html: '<p>Write down the name of the shape.</p>' },
    { row_id: 'Q-X-13', paper_id: P, question: '13', html: '<p>The shape of a box is a cuboid with sides 2 cm, 3 cm and 4 cm.</p>' },
    /* A DIAGRAM IN GENERAL (15 Dec: a generated science task quoting "from a model or diagram" was withheld): "a" or "or diagram" names no figure; "the diagram" does */
    { row_id: 'Q-X-14', paper_id: P, question: '14', html: '<p>Science task. The statement: deduce the formula from a model or diagram. Explain, for this statement.</p>' }];
  const stems = [{ row_id: 'S-Q-X-1', paper_id: P, question: '1' }];
  const miss = missing(L, rows, stems, words, 'diagram');
  /* EACH PART ONLY WHAT SITS UNDER IT (owner, 25 Dec): the shared start is its own card above the parts, so a part is lent neither its words nor its figure, and is not withheld for naming the figure that card shows */
  rows.slice(0, 2).forEach(x => { if (x.diagram === svg) out.push(x.row_id + ' is drawn its shared start\'s figure (it is on the card above)'); if (x.stem != null) out.push(x.row_id + ' is drawn its shared start\'s words (they are on the card above)'); });
  if (miss.join() !== 'Q-X-2,Q-X-4,Q-X-5f,Q-X-5g,Q-X-5h,Q-X-6,Q-X-10,Q-X-11') out.push('a question naming a figure with none is not found (found: ' + (miss.join() || 'none') + ')');
  { const g = got(plant === 'shown' ? 'shown' : ''); if (!g || g.error) out.push('the question leaf did not open: ' + ((g && g.error) || ''));
    else if (!g.before || g.after) out.push('js/learn.js learnRowsNow_ still shows a question that names a figure it can not show: ' + JSON.stringify(g)); }
  if (plant) return out;
  /* THE HELD WORDS, where they are here */
  let held = null; try { held = JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || path.join(__dirname, '../..'), 'data-private/questions.json'), 'utf8')); } catch (e) { held = null; }
  if (held) {
    const all = JSON.parse(read('data/questions.json')), R = Array.isArray(all) ? all : all.rows || [];
    const on = R.filter(r => r && String(r.active) !== 'False');
    const qs = on.filter(r => r.kind === 'question').map(r => Object.assign({}, r, held[r.row_id] || {}));
    const n = missing(L, qs, on.filter(r => r.kind === 'preamble'), held, 'diagram');
    const max = JSON.parse(read('tools/figure-ratchet.json')).max, cov = require('../question-health.js').audit(read);
    if (cov.wordless) { console.log('figure-shown: words for ' + (cov.total - cov.wordless) + ' of ' + cov.total + ' questions here, so not held: ' + n.length + ' name a figure and show none'); return out; } /* COVERAGE: held only where the local words cover every question */
    if (n.length > max) out.push(n.length + ' questions name a figure and show none, above tools/figure-ratchet.json ' + max + ': ' + n.slice(0, 8).join(', '));
    else if (n.length < max) R.json('tools/figure-ratchet.json', ['max'], n.length);
  }
  return out;
}
module.exports = { fail: 'a question refers to a figure (a diagram, labelled points) and shows no picture', pass: 'every question that names a figure is shown one (its own, its stem\'s or its part\'s)',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'no stem lent', p: 'stem' }, { what: 'a figure named by its number read as words', p: 'number' }, { what: 'shown below then a new sentence, or the grid below, read as words', p: 'later' }, { what: 'shown below then a new sentence, or the grid below, read as words', p: 'later' }, { what: '"the shape" with no picture read as words', p: 'shape' }, { what: 'the words not read', p: 'words' }, { what: 'a question with no figure shown all the same', p: 'shown' }, { what: 'every "shown below" read as words: Shown below is a 2p coin, with no coin, shown', p: 'below' }, { what: 'every drawing asked for taken as the answer: Draw the line of symmetry on the diagram, with no diagram, shown', p: 'drawn' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
