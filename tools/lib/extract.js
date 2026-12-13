/* @family. — tools/lib/extract.js THE ONE EXTRACTOR (owner, 6 Dec): every source's paper is read here, to data/settings/schema.json `extract`.
   paperFacts(text): the paper-level facts, once per paper. marking(answer): a mark scheme answer's method marks and notes (M1, A1, B1, oe, cao...).
   A source never reads a cover itself: it is a layout (an entry of data/settings/sources.json), and tools/checks/extract-schema.js holds it so. */
'use strict';
const fs = require('fs'), path = require('path');
const SCHEMA = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/settings/schema.json'), 'utf8')).extract; /* schema.json `extract` (was extract.json) */
function paperFacts(text) {
  const t = String(text || '').slice(0, 12000), out = {};
  for (const [k, re] of Object.entries(SCHEMA.paper)) { const m = new RegExp(re, 'i').exec(t); if (m && m.groups && m.groups[k]) out[k] = m.groups[k].replace(/\s+/g, ' ').trim(); }
  if (out.barcode && out.pcode && out.barcode.startsWith(out.pcode) && out.barcode === out.pcode) delete out.barcode; /* kept only where it differs */
  return out;
}
const marking = answer => { const m = String(answer || '').match(new RegExp(SCHEMA.ms_marks, 'g')) || []; return { method_marks: m.filter(x => /^[MABPC]\d/.test(x)), notes: [...new Set(m.filter(x => !/^[MABPC]\d/.test(x)))] }; };
/* A PAPER'S PAGE TOTALS ADDED UP (an old SATs paper prints "Total out of 5" on each page): 0 where it prints none */
const pageTotal = text => [...String(text || '').matchAll(new RegExp(SCHEMA.page_total, 'gi'))].reduce((t, m) => t + +m[1], 0);
/* a line that is a page's total (its words, whatever figure follows): dropped from a question's text */
const PAGE_TOTAL_LINE = new RegExp(SCHEMA.page_total.replace(/\s*\(.*$/, ''), 'i'), pageTotalLine = l => PAGE_TOTAL_LINE.test(l);
/* the paper-level fields a text holds that a record lacks: what the check fails on */
const missing = (text, facts) => Object.keys(paperFacts(text)).filter(k => !(facts || {})[k]);
module.exports = { SCHEMA, paperFacts, pageTotal, pageTotalLine, marking, missing };
