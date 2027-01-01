/* @family. — tools/checks/no-clock-jobs.js THE DAY'S JOBS RUN FROM AN EVENT, ONCE A DAY (owner: no nightly jobs; 1 Jan: the names scan read every
   tracked file each night, ~1,200 of the day's fetches). backend/nightly.gs nightlyDue_ in the backend's vm: run twice in a day, every nightly
   job and daily job runs once; the setup run calls it; the names scan asked again at the same commit reads nothing. Planted: the setup run
   not calling it; the day not kept; the names scan reading the whole tree every time. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
/* the setup run's body (setup.gs setupRun), for this check and lib-import-event.js */
const setupRunOf = src => /function setupRun\(\) \{[\s\S]*?\n\}/.exec(src);
function run(t, tracked, plant) {
  const out = [], src = {}, props = {}, c = { fetch: 0, booked: [] };
  if (plant) Object.assign(src, plant.src());
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    UrlFetchApp: { fetch: u => { c.fetch++; const b = /\/commits\/main/.test(u) ? { sha: 'abc' } : { tree: [{ type: 'blob', path: 'js/a.js' }] }; return { getResponseCode: () => 200, getContentText: () => JSON.stringify(b) }; },
      fetchAll: rs => { c.fetch += rs.length; return rs.map(() => ({ getResponseCode: () => 200, getContentText: () => 'nothing here' })); } },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: fn => ({ timeBased: () => ({ after: () => ({ create: () => { c.booked.push(fn); } }) }) }) },
    Utilities: { formatDate: (d, tz, f) => d.toISOString().slice(0, 10) } } });
  B.$("globalThis.__ran = {}; nightlyJob_ = (id, fn) => fn(); nightlyJobs_().concat(DAILY_JOBS).forEach(fn => { if (fn !== 'namesScanNightly') globalThis[fn] = () => { __ran[fn] = (__ran[fn] || 0) + 1; }; });" +
    "readKind_ = () => ({ rows: [] }); quotaUse_ = () => {}; alarm_ = () => {}; requestFresh_ = () => {};");
  /* the first job slow past Apps Script's limit (it throws as the run is cut): the others still run, each in a run of its own */
  B.$("(() => { const f = nightlyJobs_().concat(DAILY_JOBS).filter(x => x !== 'namesScanNightly')[0]; const g = globalThis[f]; globalThis.__slow = f; globalThis[f] = () => { g(); throw new Error('Exceeded maximum execution time'); }; })()");
  let runs = 0, most = 0;
  for (let day = 0; day < 2; day++) { c.booked = []; let n0 = 0; try { B.$('setupRun_jobs_()'); } catch (e) { /* no setup in the vm */ }
    const tot = () => Object.values(JSON.parse(B.$('JSON.stringify(__ran)'))).reduce((a, b) => a + b, 0); { const t0 = tot(); try { B.$('nightlyDue_()'); } catch (e) { return ['nightlyDue_ threw: ' + e.message]; } most = Math.max(most, tot() - t0); } runs++;
    while (c.booked.length && runs < 40) { c.booked.shift(); try { const t0 = tot(); B.$('nightlyNext()'); most = Math.max(most, tot() - t0); } catch (e) { return ['nightlyNext threw: ' + e.message]; } runs++; } }
  if (most > 1) out.push('one run ran ' + most + ' day-jobs (one a run: a slow one would starve the rest)');
  const ran = JSON.parse(B.$('JSON.stringify(__ran)')), want = JSON.parse(B.$("JSON.stringify(nightlyJobs_().concat(DAILY_JOBS).filter(f => f !== 'namesScanNightly'))"));
  want.forEach(f => { if (ran[f] !== 1) out.push(f + ' ran ' + (ran[f] || 0) + ' time(s) in a day of two setup runs (once)'); });
  const f0 = c.fetch; try { B.$('namesScan_()'); } catch (e) { out.push('namesScan_ threw: ' + e.message); }
  if (c.fetch - f0 > 1) out.push('the names scan at a commit already scanned made ' + (c.fetch - f0) + ' fetches (one: the head asked)');
  const setup = plant && plant.src()['setup.gs'] || R('setup.gs'), m = setupRunOf(setup);
  if (!m || !/nightlyDue_\(\)/.test(m[0])) out.push('the setup run does not run the day\'s jobs (nightlyDue_): they would never run');
  return out;
}
module.exports = { run, setupRunOf, fail: "the day's jobs run on a clock, or more than once a day", pass: "the day's jobs run once a day from the setup run",
  breaks: [{ what: 'the setup run not calling it', src: () => ({ 'setup.gs': R('setup.gs').replace('() => nightlyDue_(), ', '') }) },
    { what: 'the day not kept', src: () => ({ 'nightly.gs': R('nightly.gs').replace("const fn = due[0]; props.setProperty('DAY_RAN_' + fn.replace(/Nightly$/, ''), today);", 'const fn = due[0];') }) },
    { what: 'all day-jobs in one run', src: () => ({ 'nightly.gs': R('nightly.gs').replace("const fn = due[0]; props.setProperty('DAY_RAN_' + fn.replace(/Nightly$/, ''), today);", "due.slice(1).forEach(f => { props.setProperty('DAY_RAN_' + f.replace(/Nightly$/, ''), today); try { globalThis[f](); } catch (e) {} }); const fn = due[0]; props.setProperty('DAY_RAN_' + fn.replace(/Nightly$/, ''), today);") }) },
    { what: 'a slow job holding the rest', src: () => ({ 'nightly.gs': R('nightly.gs').replace("if (due.length > 1) { try {", "if (false) { try {") }) },
    { what: 'the names scan reading the whole tree every time', src: () => ({ 'nightly.gs': R('nightly.gs').replace("if (was && was === head) return { scanned: 0, at: head };", '') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('no-clock-jobs: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('no-clock-jobs: break not caught: ' + b.what)); console.log('no-clock-jobs: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
