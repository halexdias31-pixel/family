/* @family. — tools/lib/patterns.js THE TOOLS' SHARED PATTERNS, SAID ONCE (one fact, one place; tools/ssot-audit.js): each a regular
   expression two or more tools used to type for themselves. No g or y flag, so none carries a lastIndex between uses. */
'use strict';
module.exports = {
  /* A PAPER'S MARGIN NOTE, ITS BARCODE, OR A LINE OF NOTHING ("Turn over" alone): a row no question's words are in (tools/gen/paper-pdfs.js, tools/lib/paper-maths.js) */
  NOT_WRITE_RE: /DO NOT WRITE|\*[A-Z0-9]{6,}\*|^\s*(?:Turn over\s*)?$/i,
  /* an answer type that has one key (question-health no-key; tools/gen/paper-pdfs.js awaitsKey) */
  KEYED_TYPE: /^(calculation|number|numeric|short|multiple.?choice|one word|fill)/i,
  APPS_SCRIPT_URL: /https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/,
  SPEC_NUMBER_LEAD: /^\s*(?:[A-Z]{1,2}\d+[a-z]?|\d+(?:\.\d+)+|L\d)\s+/,
  CARD_START: /^<article class="card"/,
  ROW_ID_JSON: /"row_id":"([^"]+)"/,
  KIND_QUESTION_JSON: /"kind":"question"/,
  ES_PLURAL: /(ch|sh|x|ss|s)es$/,
  APPS_SCRIPT_HOST: /script\.google\.com/,
  TICK_WORDS: /tick|done|try|answer|submit/i,
  INACTIVE_JSON: /"active":"False"/,
  DFE_JSON: /"dfe":"([^"]*)"/,
  SOURCE_TEXT_WORD: /\bsource_text\b/,
  SVG_BLOCK: /<svg[\s\S]*?<\/svg>/,
  SCRIPT_STYLE_BLOCK: /<(script|style)[\s\S]*?<\/\1>/,
  CONTROL_CHARS: /[\u0000-\u0008\u000b\u000e-\u001f]/,
  NBSP_ENTITY: /&nbsp;|&#160;/,
  REGEX_SPECIAL: /[.+?^${}()|[\]\\]/
};
/* AN ENGLISH WORD'S SINGULAR, roughly (ies -> y, a -es after ch/sh/x/s, a last s not after s or u): the one lemma the topic and concept tools match words by */
module.exports.singular = w => w.replace(/ies$/, 'y').replace(module.exports.ES_PLURAL, '$1').replace(/([^su])s$/, '$1');
