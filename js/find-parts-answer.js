/* @family. — js/find-parts-answer.js THE ANSWER AND ITS REASON, AS THE QUESTION CARD SAYS IT: a piece of find-parts.js (found by the glob; backend/files.json takes js/find-parts*.js). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- THE ANSWER: SHOWN, THEN SPLIT BY WHO WAS READING, AND NOW ONE PAGE FOR EVERYBODY § */
/* ---------- THE RESULT, AND THE REASON FOR IT, AS TWO THINGS § */
function answerParts_(raw) {
  const s = String(raw || '');
  const DASH = /\s+(?:—|–|&mdash;|&ndash;|&#8212;|&#8211;)\s+/g;
  const VOID = /^(?:br|img|hr|wbr|input)$/i;
  const BLOCK = /^(?:table|thead|tbody|tfoot|tr|td|th|ul|ol|li|dl|dt|dd|div|figure)$/i;
  const CODE = '(?:[BMAPC][1-5]|SC[1-5]?|cao|oe|ft|isw|awrt)';
  /* A READER, not a maker: the pattern's pieces are regex literals. */
  const OPEN = /(?:<b>)?\(?\b/.source, SHUT = /\b\)?(?:<\/b>)?/.source;
  const RUN = new RegExp(OPEN + CODE + SHUT + '(?:[\\s,]+' + OPEN + CODE + SHUT + ')*', 'g');
  const seen = t => String(t).replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;/g, ' ').trim();
  let head = s, why = '', m;
  while ((m = DASH.exec(s))) {
    const before = s.slice(0, m.index);
    const open = [];
    const T = /<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi;
    let t;
    while ((t = T.exec(before))) {
      const name = t[2].toLowerCase();
      if (VOID.test(name)) continue;
      if (t[1]) {
        const k = open.map(o => o[0]).lastIndexOf(name);
        if (k >= 0) open.splice(k);
      } else open.push([name, t[0]]);
    }
    if (open.some(o => BLOCK.test(o[0]))) continue;
    if (!seen(before)) continue;
    head = before + open.slice().reverse().map(o => '</' + o[0] + '>').join('');
    why = open.map(o => o[1]).join('') + s.slice(m.index + m[0].length);
    break;
  }
  /* THE HEAD: every code, wherever it stands, and the commas it leaves behind. § */
  head = head.replace(/\s+(?:\(\d(?: marks?)?\)|\[\d\])|\s*✓/g, '');
  /* AN ENTITY'S OWN SEMICOLON IS NOT PUNCTUATION. The first version of `tidy` took the `;` off
     `50&deg;` because it ended the head, and drew "50&deg". Entities are parked while it works. */
  const tidy = h => h.replace(/&(#?\w+);/g, '&$1\u0001').replace(/<(b|i|em|strong)>\s*<\/\1>/g, '')
    .replace(/[ \t]+([,;.])/g, '$1').replace(/([,;])(?:\s*[,;])+/g, '$1').replace(/,(\s*[.;])/g, '$1')
    .replace(/[\s,;:]+((?:<\/[a-z]+>)*)\s*$/i, '$1').replace(/^\s*[,;]\s*/, '').trim()
    .replace(/\u0001/g, ';');
  const bare = tidy(head.replace(RUN, ''));
  /* AN ANSWER THAT IS NOTHING BUT CODES ("B1 — and the scheme accepts 8 or −8") would be drawn as
     an empty line with the meaning behind the fold, which is worse than leaving the codes in. */
  if (seen(bare)) head = bare;
  /* THE WHY: only the codes that stand alone. § */
  const KEEP_AFTER = /^[\s,]*(?:for\b|dependent\b|following\b|follows\b|is\b|mark|on\b|&rdquo;|”)/i;
  const KEEP_BEFORE = /(?:\b(?:the|a|an|its|that|this|of)\s+(?:<b>)?|&ldquo;|“)$/i;
  why = why.replace(RUN, (run, at, all) =>
    (KEEP_AFTER.test(all.slice(at + run.length, at + run.length + 16))
      || KEEP_BEFORE.test(all.slice(Math.max(0, at - 12), at))) ? run : '\u0002');
  const cap = (a, c) => a + (c || '').toUpperCase();
  why = why
    /* "— B1, cao, and nothing else scores" -- a code opening the why, or a sentence. FIRST, or
       "= 3. B1 cao. The" is read as a code closing a clause and comes out "= 3.. The". */
    .replace(/^(\s*(?:<[^>]+>)*)\u0002[\s,;:.]*(?:and\s+)?((?:[a-z](?=[a-z]))?)/, (w, a, c) => cap(a, c))
    .replace(/([.!?]\s+(?:<[^>]+>)*)\u0002[\s,;:.]*(?:and\s+)?((?:[a-z](?=[a-z]))?)/g, (w, a, c) => cap(a, c))
    /* "36, cao." -- a code closing a clause takes its comma with it. */
    .replace(/[\s,;]*\u0002[\s,;]*(?=[.!?]|$)/g, '')
    .replace(/\s*\u0002[\s,;]*/g, ' ');
  why = tidy(why);
  /* A WHY THAT STARTS MID-SENTENCE starts with a capital in the fold, which is a box of its own.
     A WORD, not a letter: "<i>x</i> = 3 is a vertical line" must not become "X = 3". */
  why = why.replace(/^((?:\s*<[a-z][^>]*>)*\s*)([a-z])(?=[a-z])/, (w, tags, c) => tags + c.toUpperCase());
  return { head: head, why: seen(why) ? why : '' };
}

/* THE ANSWER AS THE ONE QUESTION CARD SAYS IT (owner, 22 Nov: the site and the Sunday email alike, the backend runs this file): the mark
   scheme's head (answerParts_); a pick question its key's letters and their options' words ("C 0.15 × 0.08 = 0.012"), never the scheme's
   text. No letter where the options are letters themselves. `right` is the 1-based right options; `order` an ordering, said by its head. */
function keySay_(answer, choices, right, order) {
  const opts = choices || [], ks = (right || []).filter(k => k > 0 && k <= opts.length);
  /* ONE ANSWER FORMAT (UNIFY AFTER 7, 23 Nov): a pick's answer is its key alone -- the letters and their options' words; `answer` is its working, not said here. */
  if (ks.length && !order) {
    const words = ks.map(k => opts[k - 1]).join(', ');
    return opts.every(c => /^\s*[A-Za-z]\s*$/.test(String(c).replace(/<[^>]*>/g, ''))) ? words : '<b>' + ks.map(k => CHOICE_LETTERS[k - 1]).join(', ') + '</b> ' + words;
  }
  return String(answer || '').trim() ? answerParts_(answer).head : ks.map(k => opts[k - 1]).join(', ');
}

/* OPENING ONE SHOWS THE STEM, THE LEAD AND THE PART — in that order, because that is the order it is printed and because a part without them cannot be answered. § */

