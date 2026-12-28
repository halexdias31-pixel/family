/* @family. — tools/checks/schema-refuses.js THE SCHEMA REFUSES BAD DATA AT IMPORT (owner, 12 Dec "One schema": checks that only guarded stored
   rows are deleted once the schema refuses the row). Each schema a tool calls before it writes is handed made-up bad data and must refuse it: the set texts (tools/lib/texts-schema.js, called by tools/import-texts.js), the icons and the PD texts (tools/lib/files-schema.js, called by tools/write-data.js). Planted: each refusal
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
  /* THE LIBRARY (tools/lib/library-schema.js validate, called through refuse by tools/content.js import and library split): unclean names, a
     level stored in another language, a Finder value in another language. */
  const SC = require('../lib/library-schema.js'), ROWS = [
    ['a name with an HTML entity', { row_id: 'D-PLANT-1', paper_id: 'PLANT-1', kind: 'document', name: 'Le Chatelier and rsquo;s Principle (AQA)', subject: 'Chemistry', level: 'GCSE', exam_board: 'AQA', active: 'True' }, 'clean'],
    ['a name holding its maker', { row_id: 'D-PLANT-4', paper_id: 'PLANT-4', kind: 'document', name: 'Cell biology (AQA)', exam_board: 'AQA', active: 'True' }, 'clean'],
    ['a level stored in Portuguese', { row_id: 'Q-PLANT-5', paper_id: 'PLANT-5', kind: 'question', active: 'True', web_level: 'N\u00edvel de leitura 1' }, 'web-level'],
    ['a subject stored in Portuguese', { row_id: 'Q-PLANT-6', paper_id: 'PLANT-6', kind: 'question', active: 'True', subject: 'Matem\u00e1tica' }, 'english']];
  ROWS.forEach(([what, r, rule]) => { if ((plant && plant.what === what) || !SC.validate(r, 'questions').some(x => x.rule === rule)) out.push('the library\'s schema let through ' + what); });
  const FS = require('../lib/files-schema.js');
  const DATA = [['an icon dated by a year', 'icons', [{ id: 'planted', century: '1453' }]], ['a PD text titled with its maker', 'pdtexts', { texts: [{ id: 'TX-PLANT', title: 'Macbeth (AQA)', made_by: 'AQA' }] }]];
  DATA.forEach(([what, f, data]) => { let refused = false; try { if (!(plant && plant.what === what)) FS.refuse(f, data, null, 'plant'); } catch (e) { refused = true; } if (!refused) out.push(f + '\'s schema let through ' + what); });
  BAD.forEach(([what, idx]) => { let refused = false; try { if (!(plant && plant.what === what)) TS.refuse(idx, { texts: [] }, null, 'plant'); } catch (e) { refused = true; } if (!refused) out.push('the set texts\' schema let through ' + what); });
  return out;
}
module.exports = { run, breaks: ['a book with no source URL', 'a withheld text with its words', 'a book not flagged public domain', 'a withheld title also imported', 'an icon dated by a year', 'a PD text titled with its maker', 'a name with an HTML entity', 'a name holding its maker', 'a level stored in Portuguese', 'a subject stored in Portuguese'].map(w => ({ what: w })),
  fail: 'a schema accepts bad data at import', pass: 'each schema refuses bad data at import' };
