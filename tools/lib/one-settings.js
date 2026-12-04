/* @family. — tools/lib/one-settings.js THE ONE SETTINGS FILE, READ ONE WAY (owner, 4 Dec): every number and choice, and every outside
   source's card, is an entry of data/settings/settings.json ({value, unit, limits, because, uses}); tools read its parts only here. `read`
   is a path → text function (a checkout or a commit); a commit from before the one file still reads its own old files. because: keeper */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const own = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
const json = t => { try { return JSON.parse(t || '{}'); } catch (e) { return {}; } };
function part(name, old, read) {
  const r = read || own, S = json(r('data/settings/settings.json'));
  return S[name] || json(r(old));
}
module.exports = {
  settings: read => json((read || own)('data/settings/settings.json')),
  sources: read => part('sources', 'data/settings/sources.json', read),
  choices: read => part('choices', 'data/settings/choices.json', read),
};
