/* @family. — tools/lib/site-re.js A SITE PATTERN, READ FROM THE SITE (one fact, one place; as tools/lib/month-names.js reads MONTH_NAMES):
   siteRe('js/x.js', 'NAME') is the regular expression `const NAME = /…/flags` in that file, so no tool types it again. */
'use strict';
const fs = require('fs'), path = require('path');
const memo = {};
module.exports = (file, name) => {
  const k = file + ':' + name; if (memo[k]) return memo[k];
  const src = fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
  const m = new RegExp('(?:const|,)\\s*' + name + ' = (\\/(?:[^/\\\\\\n[]|\\\\.|\\[(?:[^\\]\\\\\\n]|\\\\.)*\\])+\\/[a-z]*)').exec(src);
  if (!m) throw new Error('site-re: ' + file + ' says no ' + name);
  return (memo[k] = require('vm').runInNewContext(m[1]));
};
