/* @family. — tools/lib/marking-rows.js THE MARKER'S ROWS, read where they live (settings.json markRows, build-only), for the checks and tools
   that mark as the site does. `read` is the caller's reader, so a planted file stands in. */
'use strict';
module.exports = read => JSON.parse(read('data/settings/settings.json')).markRows.value;
