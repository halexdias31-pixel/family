#!/usr/bin/env node
/* @family. — tools/admin-kinds.js THE ADMIN'S KINDS (owner's screen, 2 Dec: signed in as the owner, Find offered a guest's four kinds). On an
   iPhone 13, signed in as the admin, against each payload shape the backend may send (the one that says whose it is, `familyFor`, and one
   from a backend that does not): Find holds every kind the payload and the admin's asks hold rows of (Docket, Profiles, films, posts, ...),
   and the viewer is still signed in. And a payload the backend built for nobody (`familyFor` '', its token unknown) never shows a guest's
   view under the admin's name: the PIN is asked again. `--prove` breaks each and fails unless caught. Run in CI (checks.yml). because: word:shows */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');

const base = () => JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'lib/payload.json'), 'utf8'));
const SHAPES = [
  { name: 'says whose (familyFor)', payload: () => Object.assign(base(), { familyFor: 'P001', family: [] }) },
  { name: 'says nothing of whose', payload: () => { const d = base(); delete d.familyFor; delete d.family; return d; } },
];
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const answer = q => (q.action === 'docketImport' ? { success: true, todo: { lists: [{ name: 'Docket', items: [{ title: 'Shopping', date: day(0) + 'T14:00' }] }] } } : null);
const BREAKS = [
  { name: 'none' },
  { name: 'a signed-in viewer drawn as a guest', js: () => { sees_ = (x, f) => (f ? true : readable_('anyone', x)); paint(); } },
  { name: 'an unknown token kept signed in', stale: true, init: () => { sessionEnded_ = () => {}; } },
];
const ready = () => typeof stuffItemsBuild_ === 'function' && !!window.PAYLOAD_IN;

async function look(brk) {
  const bad = [];
  for (const sh of SHAPES) {
    const d = sh.payload();
    const pg = await SB.open({ as: 'admin', ready, payload: JSON.stringify(d), answer });
    try {
      if (brk && brk.js) await pg.evaluate(brk.js);
      await pg.waitForFunction(() => stuffItemsBuild_().some(x => x.kind === 'docket'), null, { timeout: 15000, polling: 250 }).catch(() => {});
      const r = await pg.evaluate(() => {
        const K = ITEM_KINDS.kinds || {}, held = Object.keys(K).filter(k => { const rows = DATA[k + 's'] || DATA[(K[k].sheet || {}).tab]; return Array.isArray(rows) && rows.length; });
        return { held: held.concat('docket'), shown: [...new Set(stuffItemsBuild_().map(x => x.kind))], signed: !!USER };
      });
      const missing = r.held.filter(k => r.shown.indexOf(k) === -1);
      if (!r.signed) bad.push(sh.name + ': the admin was signed out');
      if (missing.length) bad.push(sh.name + ': Find lacks ' + missing.join(', ') + ' (shows ' + r.shown.join(', ') + ')');
      if (!brk) console.log('  ' + sh.name + ': ' + r.shown.length + ' kinds, every one of ' + r.held.length + ' held');
    } finally { await pg.close(); }
  }
  /* A PAYLOAD FOR NOBODY: the backend did not know the token. */
  const stale = Object.assign(base(), { familyFor: '', family: [] });
  const pg = await SB.open({ as: 'admin', ready, payload: JSON.stringify(stale), answer });
  try {
    if (brk && brk.init) { await pg.evaluate(brk.init); await pg.evaluate(u => { USER = u; SIGN.step = ''; return load(); }, SB.USERS ? SB.USERS.admin : { name: 'Test Admin', handle: 'testadmin', personId: 'P001', role: 'admin', roles: ['admin'], rank: 'admin', token: 'tok' }); }
    const r = await pg.evaluate(() => ({ signed: !!USER, step: typeof SIGN === 'object' ? SIGN.step : '' }));
    if (r.signed || r.step !== 'pin') bad.push('a payload for nobody: still signed in (step ' + JSON.stringify(r.step) + ')');
  } finally { await pg.close(); }
  return bad;
}

async function run(argv = process.argv.slice(2)) {
  if (argv.indexOf('--prove') !== -1) {
    const missed = [];
    for (const b of BREAKS.slice(1)) { const bad = await look(b); if (!bad.length) missed.push(b.name); }
    await SB.done();
    if (missed.length) throw new Error('admin-kinds --prove: missed ' + missed.join(', '));
    console.log('admin-kinds --prove: every break caught (' + (BREAKS.length - 1) + ')');
    return;
  }
  const bad = await look(null);
  await SB.done();
  console.log('admin-kinds: signed in as the admin, Find holds every kind its payload holds, in ' + SHAPES.length + ' shapes; a payload for nobody asks the PIN' + (bad.length ? '' : ' — ok'));
  bad.forEach(b => console.log('  ' + b));
  if (bad.length) throw new Error('admin-kinds: ' + bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
// @check (tools/check.js runs it in CI)
