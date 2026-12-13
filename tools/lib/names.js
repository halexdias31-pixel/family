/* @family. — tools/lib/names.js THE ONE NAME RULE FOR THE TOOLS: js/shared-names.js (the piece the site and the backend both run), loaded
   here so a tool never writes the field<->column replace again (schema step 3, 13 Dec: one camelCase<->snake_case mapping, used everywhere).
   colName('firstName') -> 'first_name'; detailName('first_name') -> 'firstName'; libTitle(content, fallback): a library task's title. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const box = {};
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js/shared-names.js'), 'utf8') + '\n;this.N = { colName: colName_, detailName: detailName_, libTitle: libTitle_ };', box);
module.exports = box.N;
