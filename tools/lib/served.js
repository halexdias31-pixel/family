/* @family. — tools/lib/served.js WHAT THE SITE SERVES (the one list, .github/workflows/pages.yml "The site's files"): the committed files and
   every built one (git's ignored files after the build, never a hand list: data/q/ was missed, 1 Dec), less the tools, the backend, the notes,
   the attic, and EVERY ANSWER (owner, 24 Dec: no key leaves the server; 26 Dec: data/gen/keys was served): a generated set's keys go to the
   backend alone (tools/gen-keys-post.js). tools/checks/keys-private.js; tools/artifact-answers.js scans what is built. */
'use strict';
const OUT = /^(\.github\/|\.claude\/|css\/|tools\/|backend\/|attic\/|shots\/|node_modules\/|data-private\/|data\/gen\/keys\/|data\/facts\.json$|\.cache\/|out\/|check\/|__pycache__\/|package(-lock)?\.json$|CLAUDE\.md$|sync\.js$|heavy\.lock$|\.gitignore$|\.ignore$)/;
const EINK = /^tools\/eink\/(install\.(html|js)|eink\.(bin|md5))$/;
function served(files) { return files.filter(f => f && ((!OUT.test(f) && f.split('/').pop() !== '.gitignore' && (!/^docs\//.test(f) || /^docs\/policies\//.test(f))) || EINK.test(f))); }
module.exports = { served };
if (require.main === module) { const { execSync } = require('child_process'), g = a => execSync('git ls-files ' + a, { maxBuffer: Infinity }).toString().split('\n');
  process.stdout.write(Array.from(new Set(served([].concat(g(''), g('--others --ignored --exclude-standard'), ['commit.txt'])))).join('\n') + '\n'); }
