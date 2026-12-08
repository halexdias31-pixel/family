/* @family. — tools/checks/real-names.js NO REAL PERSON'S NAME IN A TRACKED FILE (CLAUDE.md, Privacy; a rule of tools/ci.js).
   (1) Always: no lesson or session id built from a word (a name) - ids come from person ids or newId_ ('L-S-S-<word>', 'S-<word>-', 'L-<word>-').
   (2) When the env FAMILY_REAL_NAMES is set (a comma list kept out of the repo, e.g. a CI secret): none of those first names, as a whole word,
   in the site's own code and docs. Skipped when absent. */
'use strict';
const ID = /['"`](?:L-)?(?:S-)+[a-z]{3,}(?=[-'"`])|['"`]L-[a-z]{3,}-/;
const BINARY = /\.(png|jpe?g|gif|pdf|woff2?|ico|webp|mp3|zip)$/;
const OWN = /^(backend|js|tools|docs|data\/settings|\.github)\/|^[^/]+$/;
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  const names = String((plant && plant.names) || process.env.FAMILY_REAL_NAMES || '').split(',').map(s => s.trim()).filter(Boolean);
  const NAME = names.length ? new RegExp('\\b(' + names.map(n => n.replace(/[^A-Za-z'-]/g, '')).join('|') + ')\\b', 'i') : null;
  (files ? Object.keys(files) : tracked).filter(f => !BINARY.test(f) && OWN.test(f) && f !== 'tools/checks/real-names.js').forEach(f => {
    let t = ''; try { t = files ? files[f] : text(f); } catch (e) { return; }
    if (ID.test(t)) bad.push('a lesson or session id made from a name in ' + f + ' (' + t.match(ID)[0] + ')');
    if (NAME && NAME.test(t)) bad.push('a real first name in ' + f);
  });
  return bad;
}
module.exports = { run, breaks: [
  { what: 'a name in a lesson id', files: { 'backend/x.gs': "const a = { id: 'L-S-S-" + 'abcde' + "-tue' };" } },
  { what: 'a name in a session id', files: { 'backend/x.gs': "const a = 'S-" + 'abcde' + "-2';" } },
  { what: 'a listed real name', names: 'Zyxwq', files: { 'docs/x.md': 'Lesson with ' + 'Zyxwq' + ' on Monday.' } }],
  fail: 'keep real names out of the repository and out of ids (derive ids from person ids)', pass: 'no name in an id (and no listed real name)' };
