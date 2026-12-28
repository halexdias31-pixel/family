/* @family. — tools/checks/apps-script-gate.js THE BACKEND MINTS A VERSION ONLY ON A CHANGE, AND STOPS AT 180 (owner 6 Dec: 195 of 200).
   A dry run of tools/apps-script-gate.js on fake Apps Script answers (no network), and the wiring in apps-script.yml / pages.yml:
   the gate runs before `clasp push`, push and deploy both skip on its `skip`, the deploy writes `h:<hash>`, the build keeps the term dates
   (GEN_KEEP), and pages.yml still goes backend -> front end -> live-check. */
'use strict';
const os = require('os'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const GATE = 'tools/apps-script-gate.js', AS = '.github/workflows/apps-script.yml', PAGES = '.github/workflows/pages.yml';
const ROOT = path.join(__dirname, '..', '..');
const SKIPS = /steps\.same\.outputs\.skip != 'true'/; /* a step that skips when the gate says skip */

/* the scenarios, each run in a child (gate() is async; the runner is sync) */
const DRIVER = `
const { gate } = require(process.argv[1]);
const fake = (desc, n, fail) => async url => {
  if (fail) throw new Error('HTTP 403');
  if (/\\/deployments\\//.test(url)) return { deploymentConfig: { description: desc } };
  const all = Array.from({ length: n }, (_, i) => ({ versionNumber: i + 1 }));
  const m = /pageToken=(\\d+)/.exec(url), at = m ? +m[1] : 0;
  return { versions: all.slice(at, at + 50), nextPageToken: at + 50 < n ? String(at + 50) : undefined };
};
const S = [
  ['same hash skips', { deploymentId: 'D', hash: 'abc', get: fake('1a2b3c4 h:abc 2026', 199) }],
  ['changed hash, room', { deploymentId: 'D', hash: 'new', get: fake('1a2b3c4 h:abc', 40) }],
  ['changed hash, 179', { deploymentId: 'D', hash: 'new', get: fake('h:abc', 179) }],
  ['changed hash, 180', { deploymentId: 'D', hash: 'new', get: fake('h:abc', 180) }],
  ['changed hash, 195 (paged)', { deploymentId: 'D', hash: 'new', get: fake('h:abc', 195) }],
  ['api fails', { deploymentId: 'D', hash: 'new', get: fake('', 0, true) }],
  ['prefix is not a match', { deploymentId: 'D', hash: 'ab', get: fake('h:abc', 10) }],
];
(async () => { const r = {}; for (const [k, a] of S) r[k] = await gate({ scriptId: 'S', ...a }); console.log(JSON.stringify(r)); })();`;

function dry(src) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')), f = path.join(dir, 'gate.js');
  fs.writeFileSync(f, src);
  const p = spawnSync(process.execPath, ['-e', DRIVER, f], { encoding: 'utf8', timeout: 20000 });
  fs.rmSync(dir, { recursive: true, force: true });
  if (p.status !== 0) return { err: (p.stderr || '').split('\n').slice(0, 3).join(' ') };
  return JSON.parse(p.stdout);
}

function run(text, tracked, plant) {
  const get = f => (plant && plant.files && f in plant.files) ? plant.files[f] : text(f), bad = [];
  const r = dry(get(GATE));
  if (r.err) return ['the gate does not run: ' + r.err];
  const want = (k, ok, why) => { if (!ok) bad.push(k + ': ' + why + ' (' + JSON.stringify(r[k]) + ')'); };
  want('same hash skips', r['same hash skips'].skip && !r['same hash skips'].error, 'an unchanged backend must skip, whatever the count');
  want('changed hash, room', !r['changed hash, room'].skip && !r['changed hash, room'].error && r['changed hash, room'].count === 40, 'a change with room must go ahead');
  want('changed hash, 179', !r['changed hash, 179'].error, '179 must still deploy');
  want('changed hash, 180', /180 of 200/.test(r['changed hash, 180'].error) && /Project history/.test(r['changed hash, 180'].error), 'at 180 it must stop and name Project history');
  want('changed hash, 195 (paged)', r['changed hash, 195 (paged)'].count === 195 && r['changed hash, 195 (paged)'].error, 'every page must be counted');
  want('api fails', !r['api fails'].skip && r['api fails'].error, 'an unreadable count must fail, never pass');
  want('prefix is not a match', !r['prefix is not a match'].skip, 'h:ab must not match h:abc');

  const y = get(AS), at = s => y.indexOf(s);
  const gateAt = at('node tools/apps-script-gate.js'), pushAt = at('run: clasp push --force'), depAt = at('clasp deploy --deploymentId');
  if (gateAt < 0 || pushAt < 0 || gateAt > pushAt) bad.push(AS + ': the gate must run before clasp push');
  /* NOTHING LIVE IN THE HASH: the proven-jobs strip reads the live backend, so it runs after the gate and only when the gate goes ahead */
  const stripAt = at('run: node tools/jobs-proven.js'), stripIf = stripAt < 0 ? '' : y.slice(y.lastIndexOf('if:', stripAt), stripAt);
  if (stripAt >= 0 && (stripAt < gateAt || stripAt > pushAt || !SKIPS.test(stripIf)))
    bad.push(AS + ': the proven-jobs strip must run after the gate, before the push, and skip with it (a live answer must not change the hash)');
  if (!/id: same[\s\S]*apps-script-gate\.js >> "\$GITHUB_OUTPUT"/.test(y)) bad.push(AS + ': the gate step must be `id: same` and write $GITHUB_OUTPUT');
  [['- name: Push backend/', 'push'], ['- name: Update the Active deployment', 'deploy']].forEach(([n, w]) => {
    const i = at(n), step = i < 0 ? '' : y.slice(i, i + 400).split('\n').find(l => /^\s+if:/.test(l)) || '';
    if (!SKIPS.test(step)) bad.push(AS + ': the ' + w + ' step must skip when the gate says skip');
  });
  if (depAt < 0 || !/h:\$\{\{ steps\.same\.outputs\.hash \}\}/.test(y.slice(depAt, depAt + 300))) bad.push(AS + ': the deploy must write h:<hash> into its description');
  if (!/GEN_KEEP: '1'/.test(y)) bad.push(AS + ': the build must keep the committed term dates (GEN_KEEP)');

  /* THE FRONT END WAITS FOR THE BACK END by its job (needs: backend) or, starting beside it, by the step "The back end is live" before it reads
     the Ledger (the one-off jobs, the minted cards) or publishes; that step stops red unless the backend job passed. */
  const p = get(PAGES), b = p.indexOf('uses: ./.github/workflows/apps-script.yml'), l = p.indexOf('live-check.js'), w = p.indexOf('- name: Wait for the one-off jobs'),
    g = p.indexOf('- name: The back end is live'), gs = g < 0 ? '' : p.slice(g, p.indexOf('\n      - ', g + 10)),
    d = p.indexOf('needs: [tip, backend]') >= 0 ? p.indexOf('needs: [tip, backend]') : (g > b && g < w && /completed:failure/.test(gs) && /exit 1/.test(gs) ? g : -1);
  if (b < 0 || d < b || l < d || w < d) bad.push(PAGES + ': the order must stay backend, then front end, then live-check');
  return bad;
}

const swap = (f, a, b) => ({ files: { [f]: fs.readFileSync(path.join(ROOT, f), 'utf8').replace(a, b) } });
module.exports = {
  run, fail: 'the backend must mint a version only on a change, and stop at 180 versions', pass: 'versions only on change; stops at 180',
  get breaks() { return [
    { what: 'the stop moved to 195', ...swap(GATE, 'STOP = 180', 'STOP = 195') },
    { what: 'an API failure passes', ...swap(GATE, "out.error = 'Could not read", "out.warn = 'Could not read") },
    { what: 'only the first page counted', ...swap(GATE, '} while (token);', '} while (false);') },
    { what: 'a prefix hash matches', ...swap(GATE, ".split(/\\s+/).includes('h:' + hash)", ".includes('h:' + hash)") },
    { what: 'the push no longer skips', ...swap(AS, "steps.same.outputs.skip != 'true'\n        run: clasp push", "true\n        run: clasp push") },
    { what: 'the deploy mints a version every run', ...swap(AS, "steps.same.outputs.skip != 'true'\n        env:\n          DEPLOYMENT_ID", "true\n        env:\n          DEPLOYMENT_ID") },
    { what: 'the proven-jobs strip before the gate', files: { [AS]: (t => t.replace(/(      # A ONE-OFF JOB EXPIRES[\s\S]*?run: node tools\/jobs-proven\.js\n\n)/, '').replace('      - name: Compare with the live deployment', '      - name: Strip the proven one-off jobs\n        run: node tools/jobs-proven.js\n\n      - name: Compare with the live deployment'))(fs.readFileSync(path.join(ROOT, AS), 'utf8')) } },
    { what: 'the term dates re-read on deploy', ...swap(AS, "GEN_KEEP: '1'", "GEN_KEEP: '0'") },
    { what: 'the front end before the backend', ...swap(PAGES, '- name: The back end is live', '- name: The back end, said') },
    { what: 'the backend wait that passes a failed backend', ...swap(PAGES, '*completed:failure*|', '') },
  ]; },
};
