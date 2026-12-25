/* @family. — tools/lib/backend-url.js THE BACKEND'S ADDRESS, READ FROM ITS ONE SOURCE (js/store.js `API`), for the tools that call it. */
'use strict';
const fs = require('fs'), path = require('path');
module.exports = () => (/const API = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'store.js'), 'utf8')) || [])[1] || '';
