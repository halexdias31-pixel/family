/* @family. — tools/checks/spoken-words.js WHAT A SCREEN READER SAYS IS IN EVERY LANGUAGE (owner, 25 Dec: all UI words from the word sources;
   docs/arbitrary-audit.md items 7, 8): chess's and chess for four's square labels and turn lines (js/chess.js, js/games.js) and maths read
   aloud (js/shared-typeset.js MML_OPSAY, fractions, powers, roots) speak through text_ keys, never typed English. Each key the code builds
   (chess-<piece>, side-<colour>, each MML_OPSAY value, every literal text_('…')) must have text in English and in every language
   settings.json words.languages names; and none of the old typed words may come back as a literal. A rule of tools/ci.js. */
'use strict';
const FILES = ['js/chess.js', 'js/games.js', 'js/shared-typeset.js'];
/* the typed English these files spoke before (a literal equal to one of these is the old way back) */
const OLD = /^ ?(?:pawn|knight|bishop|rook|queen|king|white|black|red|blue|yellow|green|empty|chess board|chess for four|equals|plus|minus|times|divided by|less than|greater than|at most|at least|is not|is about|over|root|root of|squared|cubed|to the power|to move|check|a draw) ?$/i;
function run(read, tracked, plant) {
  const W = require('../lib/words-file.js').of(read), en = W.words || {}, langs = (W.languages || []).filter(l => l !== 'en'), out = [];
  const src = {}; FILES.forEach(f => { src[f] = read(f); });
  if (plant) src[plant.file] = plant.edit(src[plant.file]);
  const keys = new Set();
  const lit = (t, name) => { const m = t.match(new RegExp('const ' + name + ' = (\\{[^\\n]*?\\});')); return m ? Function('return ' + m[1])() : null; };
  const ops = lit(src['js/shared-typeset.js'], 'MML_OPSAY'), pieces = lit(src['js/chess.js'], 'CH_NAME'), board = lit(src['js/games.js'], 'C4_BOARD_');
  if (!ops || !pieces || !board) out.push('MML_OPSAY, CH_NAME or C4_BOARD_ is gone: this rule no longer sees what is spoken');
  else { Object.values(ops).forEach(k => keys.add(k)); Object.values(pieces).forEach(p => keys.add('chess-' + p)); board.sides.concat(Object.values(lit(src['js/chess.js'], 'CH_SIDE_') || {})).forEach(s => keys.add('side-' + s)); }
  FILES.forEach(f => { for (const m of src[f].matchAll(/\btext_\('([\w-]+)'\s*[,)]/g)) keys.add(m[1]);
    for (const m of require('../ssot-audit.js').stripComments(src[f]).replace(/^const (?:CH_NAME|CH_SIDE_|C4_BOARD_) = [^\n]*/gm, '').matchAll(/'([^'\n]*)'/g)) if (OLD.test(m[1])) out.push(f + ' types the spoken word "' + m[1] + '" (should: a words key through text_)'); });
  keys.forEach(k => { if (typeof en[k] !== 'string') out.push('the spoken key ' + k + ' has no English text in settings.json words');
    langs.forEach(l => { const t = ((W.translations || {})[l] || {})[k]; if (typeof t !== 'string' || !t.trim()) out.push('the spoken key ' + k + ' has no ' + l + ' text'); }); });
  return out;
}
module.exports = { run,
  breaks: [{ what: 'an operator spoken in typed English', file: 'js/shared-typeset.js', edit: t => t.replace("'=': 'say-equals'", "'=': 'equals'") },
    { what: 'an empty square labelled in typed English', file: 'js/games.js', edit: t => t.replace("text_('square-empty')", "'empty'") },
    { what: 'a power read as typed English', file: 'js/shared-typeset.js', edit: t => t.replace("'say-squared'", "' squared'") },
    { what: 'a piece with no words key', file: 'js/chess.js', edit: t => t.replace("p: 'pawn',", "p: 'pawnling',") }],
  fail: 'a screen reader would speak typed English on chess, chess for four or read-aloud maths',
  pass: 'chess, chess for four and read-aloud maths speak words keys with text in every language' };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const o = run(R); o.forEach(x => console.error('spoken-words: ' + x)); const caught = module.exports.breaks.every(b => run(R, null, b).length);
  console.log('spoken-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
