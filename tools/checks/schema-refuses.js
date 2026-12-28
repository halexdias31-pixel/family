/* @family. — tools/checks/schema-refuses.js THE SCHEMA REFUSES BAD DATA AT IMPORT (owner, 12 Dec "One schema": checks that only guarded stored
   rows are deleted once the schema refuses the row). Each schema a tool calls before it writes is handed made-up bad data and must refuse it: the set texts (tools/lib/texts-schema.js, called by tools/import-texts.js). Planted: each refusal
   accepted. This tests the schema, not the stored rows. */
'use strict';
function run(read, tracked, plant) {
  const out = [], TS = require('../lib/texts-schema.js'), G = require('../import-texts.js').GUTENBERG;
  const T = { id: 'x', subject: 'English Literature', url: G, licence: 'Public domain', pd: true };
  const BAD = [
    ['a book with no source URL', { texts: [Object.assign({}, T, { works: [{ name: 'Macbeth', file: 'x/m.json', parts: [], licence: 'Public domain', pd: true }] })] }],
    ['a withheld text with its words', { texts: [Object.assign({}, T, { works: [], withheld: [{ title: 'Remains', author: 'A', reason: 'withheld: in copyright', text: 'words' }] })] }],
    ['a book not flagged public domain', { texts: [Object.assign({}, T, { works: [{ name: 'Macbeth', file: 'x/m.json', parts: [], url: 'https://www.gutenberg.org/ebooks/1533', licence: 'Public domain' }] })] }],
    ['a withheld title also imported', { texts: [Object.assign({}, T, { works: [{ name: 'Macbeth', file: 'x/m.json', parts: [], url: G, licence: 'Public domain', pd: true }], withheld: [{ title: 'Macbeth', author: 'A', reason: 'withheld: x' }] })] }]];
  BAD.forEach(([what, idx]) => { let refused = false; try { if (!(plant && plant.what === what)) TS.refuse(idx, { texts: [] }, null, 'plant'); } catch (e) { refused = true; } if (!refused) out.push('the set texts\' schema let through ' + what); });
  return out;
}
module.exports = { run, breaks: ['a book with no source URL', 'a withheld text with its words', 'a book not flagged public domain', 'a withheld title also imported'].map(w => ({ what: w })),
  fail: 'a schema accepts bad data at import', pass: 'each schema refuses bad data at import' };
