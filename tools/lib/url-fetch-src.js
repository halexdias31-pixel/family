/* @family. — tools/lib/url-fetch-src.js THE BACKEND'S ONE WAY OUT (fetch-site.gs urlFetch_, urlFetchAll_), as source, for a check that loads
   one .gs file in a box of its own: added beside it so the file's outside calls reach the box's UrlFetchApp stand-in. */
'use strict';
module.exports = read => (read('backend/fetch-site.gs').match(/^(function (urlFetch\w*|fetchCount)_\(|const fetchHost_ ).*$/gm) || []).join('\n');
