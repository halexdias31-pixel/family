/* @family. — tools/checks/place-no-library.js A PATH OF ANOTHER KIND NEEDS NO LIBRARY (signed walk, 31 Dec: Place › 1 slow, the library's books,
   cars, texts and figures fetched for a place's step). On the guest's page (tools/lib/site-browser.js): a Place path with a step chosen asks
   for no library (js/learn.js learnNeeded_ false); a Task path with a step does. Planted: every chosen step needs the library again. because: should.now */
'use strict';
const PLANTS = { all: t => t.replace('return own.length > 0 && own.indexOf(String(t.value)) < 0; };', 'return false; };'), task: t => t.replace('return own.length > 0 && own.indexOf(String(t.value)) < 0; };', 'return true; };') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '', ready: () => window.PAYLOAD_IN === true && typeof learnNeeded_ === 'function', timeout: 90000, settle: 0, js: plant ? PLANTS[plant] : undefined });
  try { return await pg.evaluate(() => { const was = STUFF.filters, J = libOf_('question').joined || {};
      try { STUFF.filters = [{ detail: 'type', value: kindSay_({ kind: 'place' }) }, { detail: 'people_max', value: '1' }]; const place = learnNeeded_([]);
        STUFF.filters = [{ detail: 'type', value: 'Task' /* the Finder's own word for the library's records, as an address says it */ }, { detail: 'subject', value: 'Maths' }]; const task = learnNeeded_([]);
        return { place, task, kind: J.kind }; } finally { STUFF.filters = was; } }); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'all' }, { plant: 'task' }])[{ all: 1, task: 2 }[plant] || 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const f = []; if (!g.kind) f.push('the library names no card kind'); if (g.place) f.push('a Place path with a step chosen asks for the library'); if (!g.task) f.push('a Task path with a step chosen does not ask for the library'); return f; }
module.exports = { run, fail: 'a path of another kind fetches the library', pass: 'only a path the library can answer asks for it', breaks: [{ what: 'every chosen step needs the library again', p: 'all' }, { what: 'a Task path taken for another kind', p: 'task' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
