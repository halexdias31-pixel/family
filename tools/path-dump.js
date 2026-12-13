#!/usr/bin/env node
/* @family. — tools/path-dump.js EVERY FINDER PATH, SAID (owner, 13 Dec: a Finder change shows its before and after): opens the built site
   (tools/lib/site-browser.js, the made-up Ledger) as a guest and as the made-up child, and from the records in hand walks the Finder's own
   rule (js/view.js nextFacet, js/shell.js facetOwn_) down every value: one line per path, its steps `field=value` and the ids it ends on.
   `node tools/path-dump.js [--as none|child] [--depth N] [--lib] > out.txt`; diff two runs to list the paths a change moves. Never a CI rule. */
'use strict';
process.env.SITE_DOCKET = process.env.SITE_DOCKET || 'full'; /* the fuller made-up Docket (tools/lib/site-browser.js), so task details split */
const SB = require('./lib/site-browser.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const AS = arg('--as', ''), DEPTH = +arg('--depth', 8), NOW = Date.UTC(2026, 11, 14, 9);
(async () => {
  for (const as of AS ? [AS] : ['none', 'child']) {
    const pg = await SB.open({ as, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, now: NOW });
    await SB.settled(pg, { timeout: 60000 }).catch(() => {});
    /* `--lib`: the library asked first (learn.js learnLoad_), so its rows (questions' papers, textbook chapters, texts) are walked too */
    if (process.argv.includes('--lib')) { await pg.evaluate(() => { learnLoad_(); }); await pg.waitForFunction(() => !!LEARN.index, null, { timeout: 120000 }).catch(() => {}); await SB.settled(pg, { timeout: 60000 }).catch(() => {}); }
    const lines = await pg.evaluate(D => { const out = [], id = x => String(x.kind || '') + ':' + String(x.row_id || x.id || x.paper_id || x.task_id || x.person_id || (typeof learnWire_ === 'function' && learnWire_(x)) || x.title || '?');
      const walk = (items, path, d) => { let f = null; try { f = d < D ? nextFacet(items) : null; } catch (e) { out.push(path.join(' › ') + ' !! ' + e.message); return; }
        if (!f) { out.push((path.join(' › ') || '(top)') + ' => ' + items.map(id).sort().join(' ')); return; }
        const by = new Map(); items.forEach(x => { let v = []; try { v = [].concat(facetOwn_(f, x) || []); } catch (e) {} (v.length ? v : ['∅']).forEach(w => { w = String(w); if (!by.has(w)) by.set(w, []); by.get(w).push(x); }); });
        if (by.size < 2 && by.has('∅')) { out.push(path.join(' › ') + ' => ' + items.map(id).sort().join(' ')); return; }
        [...by.keys()].sort().forEach(v => { const was = STUFF.filters.slice(); STUFF.filters.push({ field: f.field, value: v }); walk(by.get(v), path.concat(f.field + '=' + v), d + 1); STUFF.filters = was; }); };
      const all = joinedOf_(kept_(stuffItemsBuild_().filter(x => kindOf_(x).label))).filter(x => !(typeof signItemOf_ === 'function' && signItemOf_(x)));
      walk(all, [], 0); return out; }, DEPTH);
    lines.forEach(l => console.log(as + ' ' + l));
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); process.exit(0);
})().catch(e => { console.error('path-dump: ' + (e && e.stack || e)); process.exit(1); });
