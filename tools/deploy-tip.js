#!/usr/bin/env node
/* @family. — tools/deploy-tip.js THE NEWEST GREEN COMMIT ON MAIN, A MERGED PULL REQUEST'S GREEN COUNTING (31 Dec: main's own Checks runs were
   cancelled one after another while PRs merged every few minutes, so "the newest main commit whose Checks passed" was an hour behind: Pages
   run fc3d4f4 pushed the backend of 1881963, and a fix merged green waited deploy after deploy). A merge commit counts as green when its pull
   request's head passed `checks` (merged only then, CLAUDE.md), as does a commit whose own Checks on main passed. Reads main's order from git
   (newest first, on stdin) and prints the newest that counts. Run by pages.yml's tip job. tools/checks/deploy-tip.js */
'use strict';
/* commits: [{ sha, parents: [sha] }] newest first; greenMain: Set of shas; prGreen(sha) -> bool for a pull request head */
function pick(commits, greenMain, prGreen) {
  for (const c of commits) { if (greenMain.has(c.sha)) return c.sha; if (c.parents.length === 2 && prGreen(c.parents[1])) return c.sha; }
  return '';
}
module.exports = { pick };
if (require.main === module) {
  const { execSync } = require('child_process'), repo = process.env.GITHUB_REPOSITORY;
  const lines = require('fs').readFileSync(0, 'utf8').split('\n').filter(Boolean), commits = lines.map(l => { const [sha, ...parents] = l.trim().split(/\s+/); return { sha, parents }; });
  const greenMain = new Set((process.env.GREEN || '').split(/\s+/).filter(Boolean));
  const prGreen = sha => { try { return execSync('gh api "repos/' + repo + '/commits/' + sha + '/check-runs?check_name=checks" --jq \'[.check_runs[]|select(.conclusion=="success")]|length\'', { encoding: 'utf8' }).trim() !== '0'; } catch (e) { return false; } };
  process.stdout.write(pick(commits, greenMain, prGreen));
}
