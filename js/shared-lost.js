/* @family. — js/shared-lost.js WHETHER A QUESTION CAN BE SHOWN WHOLE, by its words alone (owner, 13-15 Dec): the pure rules the site (js/learn.js
   learnFigLost_, learnRowsNow_) and the backend (library-machine.gs libMachineHas_, so the deploy marks such a question broken before any
   Finder offers it) both read. learnFigNeed_: its words refer to a figure; learnWordsLost_: a placeholder left in, or words saying nothing. */
const learnFigNeed_ = t => { t = String(t || '').replace(/\b(?:a|any|or) diagram\b/gi, '') /* a diagram spoken of in general ("from a model or diagram") names no figure of its own */.replace(/\b(?:draw|sketch|show [^.<]{0,60}? in|include)\b(?:(?!\b(?:on|onto|in) (?:the|this) )[^.<]){0,40}?\bdiagram\b/gi, '').replace(/(?<=[a-z] )shown below\b(?=[\s\S]{0,160}?\d)/g, '').replace(/(?:^|<p>|<br>|\. )(?:Draw|Sketch|Label|Type)\b[^.<]*/g, m => (/\b(?:on|in|onto) (?:the|this) (?:diagram|grid|figure)\b/i.test(m) ? m : ' ')).replace(/\byour (?:diagram|sketch|drawing)\b/gi, '').replace(/\blabelled \d+ (?:to|-|and) \d+/gi, '').replace(/\bonly what is shown here\b/gi, ''); return /\b(diagram|shown (?:below|above|opposite|here)|labelled)\b|(?:^|[^t] )the figure\b|(?<!\b(?:in|name|names|naming)\s)(?<!\bname of\s)\b(?:the|this) shape\b(?!\s+of\b)(?![^.<]{0,40}\b(?:with|has|whose|of side|of sides|that has)\b)/i.test(t) || ((/<i>[A-Z]{2,3}<\/i>/.test(t) || /\b(?:[Ll]ength|[Ss]ide|[Ll]ine|[Dd]istance) (?:of )?(?:the )?(?:line )?[A-Z]{2}\b|\b[Aa]ngle [A-Z]{3}\b/.test(t)) && !/<i>[A-Z]<\/i>\s*=\s*\(|\b[A-Z]\s*=\s*\(|\bcoordinates\b|\blie\b[^.<]{0,30}\bon a (?:straight )?line\b/.test(t)); }; /* labelled points, italic or plain as a PDF's words give them; points given by their coordinates need no figure, and a diagram the question asks to be drawn (draw, sketch, show ... in, include) is its answer, not a figure it shows (14 Dec); "... shown below" mid-sentence with its numbers written after it (a working, a ratio, prices) shows text, where "Shown below is a 2p coin" still names a picture; a sentence that tells the answer what to draw, sketch, label or type, and "your diagram", are the answer, never a figure shown; sections "labelled 1 to 5" are said in words; points that "lie in order on a straight line" are given in words; a read-aloud question's note ("only what is shown here") names no picture */
const LEARN_PIC_ = /<(?:svg|img|table)\b/i; /* a picture or a table the words hold (tools/question-health.js reads it too) */
const LOST_GLYPH_ = /[\ue000-\uf8ff]/; /* a PDF font's private glyph (a bracket or fraction piece no font draws): the maths it held is lost (js/learn.js lostGlyphs_) */
const LEARN_LOST_MARK_ = /\[[^\]]*\b(NOT EXTRACTED|MISSING|TODO|PLACEHOLDER)\b[^\]]*\]/i; /* a placeholder the reader of a paper left in its words */
/* A TRANSFORMATION ASKED ON NO GRID (owner, 20 Dec: "Reflect shape A in the mirror line" drawn with no squares cannot be answered): words asking to
   reflect, rotate, translate or enlarge, whose drawn figures (<svg>) hold no grid: no pattern, nothing named grid, fewer than ten lines (a <line>
   or a path's move). A picture (<img>) is not read, so it is never called gridless. */
const SVG_ALL_ = /<svg\b[\s\S]*?<\/svg>/gi; /* every drawn figure in some markup (js/learn.js partMarks_ reads it too) */
const LEARN_XFORM_ = /\b(?:reflect|rotate|translate|enlarge)\w*\b[^.<]{0,80}\b(?:shape|triangle|quadrilateral|trapezium|parallelogram|rectangle|flag|object|[A-Z])\b|\bmirror line\b|\bcentre of (?:rotation|enlargement)\b/i;
/* a shape's transformation for certain (a mirror line, a centre, "reflect shape A"): asked with no figure at all, it cannot be answered (21 Dec) */
const LEARN_XSHAPE_ = /\bmirror line\b|\bcentre of (?:rotation|enlargement)\b|\b(?:reflect|rotate|enlarge|translate)\w*\s+(?:the\s+)?(?:shape|triangle|quadrilateral|trapezium|parallelogram|rectangle|flag)\b/i;
const svgGridded_ = v => /<pattern\b|grid/i.test(v) || ((v.match(/<line\b/gi) || []).length + (v.match(/\bd\s*=\s*["'][^"']*/gi) || []).reduce((n, d) => n + (d.match(/[Mm]/g) || []).length, 0) + (v.match(/<polyline\b/gi) || []).length) >= 10;
const figNoGrid_ = (words, figs) => { const svgs = String(figs || '').match(SVG_ALL_) || [];
  /* (21 Dec) and a shape's with no figure at all; a picture (<img>) is not read, so never called gridless */
  const w = String(words || '').replace(/<[^>]*>/g, ' ');
  return LEARN_XFORM_.test(w) && !svgs.some(svgGridded_) && (svgs.length > 0 || (LEARN_XSHAPE_.test(w) && !/<img\b/i.test(String(figs || '')))); };
/* MORE THAN ONE NUMBERED QUESTION IN ONE CARD'S WORDS (owner, 20 Dec: a whole paper read as one card): two or more "Total for Question N" of
   different numbers; or three or more numbered parts that run on (1, 2, 3 …) each opening a paragraph, in words that speak of marks. */
const manyAsked_ = h => { const s = String(h || ''), t = s.replace(/<[^>]*>/g, ' ');
  if (new Set([...t.matchAll(/\bTotal for Question (\d+)/gi)].map(m => m[1])).size >= 2) return true;
  /* (owner, 21 Dec: a 1st Class Maths part held the rest of the sheet) a page's footer read into the words (a web address beside ©), or a
     paragraph opening another numbered part ("2 (a) …") after the card's own */
  if (/(?:^|<p\b[^>]*>|<br\s*\/?>)\s*(?:www\.[a-z0-9.-]+\.[a-z]{2,}\s+)?(?:©|&copy;)\s*(?:\d{4}\s*)?[a-z0-9]/i.test(s)) return true;
  if (new Set([...s.matchAll(/(?:<p\b[^>]*>|<br\s*\/?>)\s*(\d{1,2})\s*\([a-h]\)\s/g)].map(m => m[1])).size >= 2) return true;
  const at = [...s.matchAll(/(?:^|<p\b[^>]*>|<br\s*\/?>|<li\b[^>]*>)\s*(?:<[^>]+>\s*)*(\d{1,2})[.)]?\s+(?=[A-Z])/g)].map(m => +m[1]);
  let run = 1; for (let i = 1; i < at.length; i++) { run = at[i] === at[i - 1] + 1 ? run + 1 : 1; if (run >= 3 && /\bmarks?\b/i.test(t)) return true; } return false; };
/* MATHS NOTATION FLATTENED (owner, 21 Dec: Iteration read "un + 1 = un/10 + 2"): a lone small letter run straight into its index -- "un + 1", or a
   letter and a figure or n just before an equals sign ("u1 =", "xn =") -- outside <sub>/<sup>: a subscript or power the import read on the
   line ("× 10−2", "f−1(x)" too), or a tall bracket left as its pieces (⎧ ⎩, a stacked bracket the reader did not join), so the question no longer says what the paper prints. The importer writes them as <sub>/<sup> (tools/lib/paper-maths.js inlineSubs). */
const FLAT_MATHS_ = /[\u239b-\u23ad]|\u00d7 ?10 ?[\u2212\u2013-]\d{1,2}\b|(?<![\w&;#\/.])\d+[a-z]\d\b(?![.,]\d)|\b[fgh] ?[\u2212\u2013-]1 ?\(|(?<![\w&;>#\/.])[a-z](?:n ?[+\u2212-] ?1|n|\d)(?=\s*=(?!=))|(?<![\w&;>#\/.])[a-z]n ?[+\u2212-] ?1\b/;
const flatMaths_ = h => FLAT_MATHS_.test(String(h || '').replace(/<(sub|sup)>[\s\S]*?<\/\1>/gi, '\u2022').replace(SVG_ALL_, ' ').replace(/<[^>]*>/g, ' '));
const learnWordsLost_ = x => typeof x.html === 'string' && (LEARN_LOST_MARK_.test(x.html + ' ' + String(x.stem || '')) || flatMaths_(x.html)
  || manyAsked_(x.html) || figNoGrid_(x.html, x.html + String(x.stem || '') + String(x.diagram || ''))
  || (!/\p{L}|\p{N}/u.test(x.html.replace(/<[^>]*>|&#?\w+;/g, '')) && !LEARN_PIC_.test(x.html + String(x.stem || '')))
  || (/\b(tick|circle|ring)\s+(one|two|three)\b(?!\s+box)/i.test(x.html.replace(/<[^>]*>/g, '')) && !String(x.choices || '').trim() && !/<(?:ul|ol)\b/i.test(x.html) && !LEARN_PIC_.test(x.html + String(x.stem || '') + String(x.diagram || ''))));
/* WHAT THE BACKEND SAYS OF A ROW'S WORDS, beside the names of the details it holds (library-machine.gs libMachineHas_, `?cards=has`), no word
   itself: `~ph` a placeholder left in, `~glyph` a private glyph anywhere in its words, `~glyph:<detail>` each detail that holds one (its maths lost), `~fig` its words refer to a figure it does not hold itself, `~pic` its words hold a picture, `~many` more than one numbered question, `~flat` maths notation flattened (a subscript or power read on the line), `~xform` a transformation asked, `~svg` a figure drawn, `~grid` one holds a grid. */
const lostTokens_ = w => { const h = String((w && w.html) || ''), own = LEARN_PIC_.test(h) || /<svg|<img/i.test(String((w && w.diagram) || ''));
  return [LEARN_LOST_MARK_.test(h) ? '~ph' : '', Object.keys(w || {}).some(f => typeof w[f] === 'string' && LOST_GLYPH_.test(w[f])) ? '~glyph' : '', ...Object.keys(w || {}).filter(f => typeof w[f] === 'string' && LOST_GLYPH_.test(w[f])).map(f => '~glyph:' + f), learnFigNeed_(h) && !own ? '~fig' : '', LEARN_PIC_.test(h) ? '~pic' : '', manyAsked_(h) ? '~many' : '', flatMaths_(h) ? '~flat' : '',
    LEARN_XFORM_.test(h.replace(/<[^>]*>/g, ' ')) ? '~xform' : '', LEARN_XSHAPE_.test(h.replace(/<[^>]*>/g, ' ')) ? '~xshape' : '', /<svg\b/i.test(h + String((w && w.diagram) || '')) ? '~svg' : '', ((h + String((w && w.diagram) || '')).match(SVG_ALL_) || []).some(svgGridded_) ? '~grid' : ''].filter(Boolean); };
/* THE ROWS THAT CANNOT BE SHOWN WHOLE, from the public rows and those words (tools/machine-cards.js, at the deploy): a placeholder; or a figure
   referred to that no row of its question (its stem, a part: js/learn.js learnStems_) holds as a figure or a picture in its words. */
/* `details` (the schema's question answer.lostGlyphs, the site's own rule: js/learn.js lostGlyphs_): a glyph withholds a row only where it sits in
   one of them; a note, an accept list or the card's copy hides nothing (20 Dec). A row the Ledger names no glyph detail of keeps `~glyph`. */
const glyphLost_ = (t, details) => { if (t.indexOf('~glyph') === -1) return false; const at = t.filter(x => x.indexOf('~glyph:') === 0);
  return !details || !at.length || at.some(x => details.indexOf(x.slice(7)) !== -1); };
const lostIds_ = (rows, has, details) => { const k = r => r.paper_id + '|' + r.question, toks = id => String((has && has[id]) || '').split(/\s+/), fig = new Set();
  const svg = new Set(), grid = new Set(), pic = new Set(); /* a question whose rows draw a figure (~svg), and one whose figures hold a grid (~grid) */
  rows.forEach(r => { const t = toks(r.row_id); if (r.paper_id && (t.indexOf('diagram') !== -1 || t.indexOf('~pic') !== -1)) fig.add(k(r)); if (t.indexOf('~svg') !== -1) svg.add(k(r)); if (t.indexOf('~grid') !== -1) grid.add(k(r)); if (t.indexOf('~pic') !== -1 && t.indexOf('~svg') === -1) pic.add(k(r)); });
  return rows.filter(r => { const t = toks(r.row_id); return t.indexOf('~ph') !== -1 || t.indexOf('~flat') !== -1 /* maths notation flattened */ || t.indexOf('~many') !== -1 /* a card holding more than one question */ || glyphLost_(t, details) || (t.indexOf('~fig') !== -1 && !fig.has(k(r)))
    || (t.indexOf('~xform') !== -1 && !grid.has(k(r)) && (svg.has(k(r)) || (t.indexOf('~xshape') !== -1 && !pic.has(k(r))))) /* a transformation asked on figures with no grid, or a shape's on none */; }).map(r => r.row_id); };
if (typeof module !== 'undefined') module.exports = { SVG_ALL_, FLAT_MATHS_, flatMaths_, learnFigNeed_, learnWordsLost_, figNoGrid_, manyAsked_, svgGridded_, LEARN_PIC_, LEARN_LOST_MARK_, LOST_GLYPH_, lostTokens_, lostIds_ };
