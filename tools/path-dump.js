#!/usr/bin/env node
/* @family. — tools/path-dump.js EVERY FINDER PATH, SAID (owner, 13 Dec: a Finder change shows its before and after): opens the built site
   (tools/lib/site-browser.js, the made-up Ledger) as a guest and as the made-up child, and from the records in hand walks the Finder's own
   rule (js/view.js nextStep, js/shell.js detailOwn_) down every value: one line per path, its steps `field=value` and the ids it ends on.
   `node tools/path-dump.js [--as none|child] [--depth N] [--lib] > out.txt`; diff two runs to list the paths a change moves. Never a CI rule. */
'use strict';
process.env.SITE_DOCKET = process.env.SITE_DOCKET || 'full'; /* the fuller made-up Docket (tools/lib/site-browser.js), so task details split */
const SB = require('./lib/site-browser.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const AS = arg('--as', ''), DEPTH = +arg('--depth', 8), SLICES = +arg('--slices', 6), NOW = Date.UTC(2026, 11, 14, 9);
(async () => {
  for (const as of AS ? [AS] : ['none', 'child']) {
    const pg = await SB.open({ as, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, now: NOW });
    await SB.settled(pg, { timeout: 60000 }).catch(() => {});
    /* THE LIBRARY TOO (13 Dec: a library column change went unseen): SLICES of the library's slices, spread evenly over its index, fetched and
       painted in, so their rows are walked with the rest (js/learn.js learnSlice_). */
    await pg.evaluate(() => { if (typeof learnLoad_ === 'function') learnLoad_(); });
    await pg.waitForFunction(() => !!LEARN.index, null, { timeout: 60000 }).catch(() => {});
    await pg.evaluate(n => { const all = ((LEARN.index || {}).slices || []).map((_, i) => i), pick = all.filter((_, k) => n > 0 && k % Math.max(1, Math.floor(all.length / n)) === 0).slice(0, n);
      return Promise.all(pick.map(i => learnSlice_(i))).then(() => { if (typeof paint === 'function') paint(); }); }, SLICES).catch(() => {});
    await SB.settled(pg, { timeout: 60000 }).catch(() => {});
    /* `--lib`: the library asked first (learn.js learnLoad_), so its rows (questions' papers, textbook chapters, texts) are walked too */
    if (process.argv.includes('--lib')) { await pg.evaluate(() => { learnLoad_(); }); await pg.waitForFunction(() => !!LEARN.index, null, { timeout: 120000 }).catch(() => {}); await SB.settled(pg, { timeout: 60000 }).catch(() => {}); }
    const lines = await pg.evaluate(D => { const out = [], id = x => String(x.kind || '') + ':' + String(x.row_id || x.id || x.paper_id || x.task_id || x.person_id || (typeof learnWire_ === 'function' && learnWire_(x)) || x.title || '?');
      const walk = (items, path, d) => { let f = null; try { f = d < D ? nextStep(items) : null; } catch (e) { out.push(path.join(' › ') + ' !! ' + e.message); return; }
        if (!f) { out.push((path.join(' › ') || '(top)') + ' => ' + items.map(id).sort().join(' ')); return; }
        const by = new Map(); items.forEach(x => { let v = []; try { v = [].concat(detailOwn_(f, x) || []); } catch (e) {} (v.length ? v : ['∅']).forEach(w => { w = String(w); if (!by.has(w)) by.set(w, []); by.get(w).push(x); }); });
        if (by.size < 2 && by.has('∅')) { out.push(path.join(' › ') + ' => ' + items.map(id).sort().join(' ')); return; }
        [...by.keys()].sort().forEach(v => { const was = STUFF.filters.slice(); STUFF.filters.push({ detail: f.detail, value: v }); walk(by.get(v), path.concat(f.detail + '=' + v), d + 1); STUFF.filters = was; }); };
      const all = joinedOf_(kept_(stuffTasksBuild_().filter(x => kindOf_(x).label))).filter(x => !(typeof signTaskOf_ === 'function' && signTaskOf_(x)));
      walk(all, [], 0); return out; }, DEPTH);
    lines.forEach(l => console.log(as + ' ' + l));
    /* EACH LOADED LIBRARY ROW'S ANSWERS, AS COUNTS (the slices sit behind the library's own path, not in the records walked above): per facet,
       each value and how many rows answer it, so a step that stops reading a library column shows here. */
    const lib = await pg.evaluate(() => { const n = {}; [{ rows: LEARN.books || [] }].concat(Object.values(LEARN.slices || {})).forEach(sl => ((sl && sl.rows) || []).forEach(r => (TASK_KINDS.steps || []).forEach(f => {
      if (f.active === false || (f.read && f.read.by === 'fn')) return; let v = []; try { v = [].concat(detailOwn_(f, r) || []); } catch (e) { v = ['!']; } v.forEach(w => { const k = f.detail + '=' + w; n[k] = (n[k] || 0) + 1; }); })));
      return Object.keys(n).sort().map(k => k + ' ' + n[k]); }).catch(e => ['!! ' + e.message]);
    lib.forEach(l => console.log(as + ' library ' + l));
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); process.exit(0);
})().catch(e => { console.error('path-dump: ' + (e && e.stack || e)); process.exit(1); });
