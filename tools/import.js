#!/usr/bin/env node
/* @family. — tools/import.js THE ONE IMPORTER (owner, 8 Dec: one refined importer that handles everything; a new source is data). Every
   source is an entry of data/settings/sources.json (tools/lib/sources.js); its kind says which finder reads it, and every paper it finds goes
   the same way after: fetched by the one polite fetcher (tools/lib/fetch.js), split at its own numbers with its mark scheme and booklet,
   given its rule at import, held by the guards (too few parts, a printed total not met, a number skipped), minted under the one id scheme
   and packed for the Ledger (tools/gen/paper-pdfs.js). tools/checks/new-source.js proves a made-up entry goes through with no code.
     node tools/import.js sources                          every source: its id, kind and permission
     node tools/import.js find [<id>…]                     paper sources: their papers from their own pages into the chain (none: the country)
     node tools/import.js sheets [--only "<t>|…" | --auto [--pack <dir>] | --days]   worksheet sources (tools/worksheets.js)
     node tools/import.js drive <listing.json> <pdf-dir>   an uploaded folder, by the drive sources' name patterns
     node tools/import.js read [<paper id>…] [--budget M] [--pack <dir>]   read, check, mint and pack every paper found (or these)
     node tools/import.js shape <paper id>…               how papers print their numbers (structure only) */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const node = (args, env) => { const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, env || {}) }); if (r.status) process.exit(r.status); };
/* ONE PAPER NEVER HOLDS THE READ (31 Dec: P-AQA-8525-2406-2's read went silent ~46 minutes, twice, and a hang inside the reader's own code
   no child timeout reaches): the reader runs as a child this step watches. Before each paper it writes the paper and the time
   (.cache/papers/reading.json, tools/gen/paper-pdfs.js); one paper read longer than PAPER_MS is killed with its reader, and the reader starts
   again on what budget is left: it leaves that paper (hung.json) and reads what it read before from its cache. tools/checks/papers-budget.js */
const PAPER_MS = 6 * 6e4, WATCH_MS = 10 * 1e3;
function readWatched(args) {
  const fs = require('fs'), { spawn } = require('child_process'), at = args.indexOf('--budget'), end = at < 0 ? Infinity : Date.now() + Number(args[at + 1]) * 6e4;
  let rest = at < 0 ? args : args.filter((a, i) => i !== at && i !== at + 1), readingF = path.join(ROOT, '.cache', 'papers', 'reading.json');
  const once = () => new Promise(done => {
    const left = end === Infinity ? [] : ['--budget', String(Math.max(1, Math.floor((end - Date.now()) / 6e4)))];
    const c = spawn(process.execPath, ['--require', './tools/lib/call-timeout.js', 'tools/content.js', 'gen', 'data/machine/cards.json', '--', '--words'].concat(rest, left), { cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, { OMP_THREAD_LIMIT: '1' }) });
    let stuck = '';
    const t = setInterval(() => { let r = null; try { r = JSON.parse(fs.readFileSync(readingF, 'utf8')); } catch (e) { r = null; }
      if (r && r.at && Date.now() - r.at > PAPER_MS) { stuck = r.pid; console.log('::warning::import read: ' + r.pid + ' read for over ' + PAPER_MS / 6e4 + ' minutes: its reader stopped, started again without it'); c.kill('SIGKILL');
        /* (the paper written down as hung here, its mark struck, so the reader started again is not stopped for it before it reads) */
        const hungF = path.join(path.dirname(readingF), 'hung.json'); let h = {}; try { h = JSON.parse(fs.readFileSync(hungF, 'utf8')); } catch (e) { h = {}; }
        h[r.pid] = new Date().toISOString(); fs.writeFileSync(hungF, JSON.stringify(h)); fs.rmSync(readingF, { force: true }); } }, WATCH_MS);
    c.on('exit', code => { clearInterval(t); done({ code, stuck }); });
  });
  return (async () => { for (;;) { const r = await once(); if (!r.stuck) { if (r.code) process.exit(r.code); return; } rest = rest.filter(a => a !== r.stuck); /* (a paper asked for by name is left too) */ if (Date.now() > end) { console.log('paper-parse --words: budget spent after a stuck paper; the papers left wait for the next run'); return; } } })();
}
const STEPS = {
  sources() { require('./lib/sources.js').load().list.forEach(s => console.log(s.id.padEnd(18) + s.kind.padEnd(10) + (s.permission || '-'))); },
  find(ids) {
    const S = require('./lib/sources.js').load();
    if (!ids.length) return node(['tools/gen/regulator-chain.js', 'england']);
    ids.forEach(id => { const s = S.byId(id); if (!s || s.kind !== 'paper') throw new Error(id + ' is no paper source in data/settings/sources.json'); node(['tools/content.js', 'gen', 'data/curriculum/*/chain.json', '--', s.country || 'england', '--board=' + id]); }); /* (through the generator's shape, as `read` runs; a source of another country's papers: that country's chain) */
  },
  sheets(args) { node(['tools/worksheets.js'].concat(args)); },
  drive(args) { node(['tools/drive-papers.js'].concat(args)); },
  /* (every child program the read runs has a timeout: tools/lib/call-timeout.js) */
  /* (through the generator's shape, as the papers run always ran it: the minted cards read as held) */
  /* TESSERACT ON ONE THREAD (31 Dec, profiled: a figure's OCR, tools/pdf_redraw.py _words, took 26 s a call and a paper 7 minutes on a loaded
     machine with OpenMP's threads spinning against each other, 0.5 s on one thread, the same words read; the papers run read 16-38 papers in its
     budget): every tesseract the read starts runs on one thread. tools/checks/papers-budget.js */
  read(args) { return readWatched(args); },
  shape(args) { node(['tools/content.js', 'gen', 'data/machine/cards.json', '--', '--shape'].concat(args)); }
};
if (require.main === module) {
  const [step, ...args] = process.argv.slice(2);
  if (!STEPS[step]) { console.log('node tools/import.js ' + Object.keys(STEPS).join('|') + ' … (see the head of tools/import.js)'); process.exit(step ? 1 : 0); }
  STEPS[step](args);
}
module.exports = { STEPS };
