/* @family. — tools/checks/owner.js THE OWNER'S ONE DOCUMENT (owner, 8 Dec: "everything centralised in ONE document ... every feature I've told
   you about must have a seedling in the site"). data/settings/owner.json is the one place for his wishes:
   - every feature there with status `idea` is a seedling: a task of the list Ideas made by the site's own account (`madeBy` `$site`, js/access.js siteAccount_) in the built kinds (js/kinds.js task.items); seen by that account alone (made by you, or shared with you), and on its page
     (jsdom, tools/lib/site-browser.js) one item in the Finder's Ideas, drawn by the one card_ with its one line, a tick that marks it and
     never hides it; no one else is shown them;
   - no wish is said twice: no run of 10 words from owner.json appears again in a committed doc (docs/*.md, CLAUDE.md).
   Planted: a new idea in the json with no seedling; a wish copied into docs/derive.md. because: should.once */
'use strict';
const SHINGLE = 10;
const norm = s => String(s).toLowerCase().replace(/[`*_"'’()[\]]/g, '').replace(/[^a-z0-9@$/+.-]+/g, ' ').replace(/\.(\s|$)/g, ' ').trim().split(/\s+/).filter(Boolean);
const strings = o => typeof o === 'string' ? [o] : Array.isArray(o) ? [].concat(...o.map(strings)) : o && typeof o === 'object' ? [].concat(...Object.keys(o).filter(k => k !== '_about').map(k => strings(o[k]))) : [];
const PLANT_ROLE = t => t.replace("return !!x.sharedId || (!!by && me.indexOf(by) !== -1); };", "return !!u; };");
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = {};
  /* by account, never by role: the site's own account (P001, its sign-in reply saying `owner`), a student, and an admin of another account (P999) */
  const SITE = Object.assign({}, SB.USERS.admin, { site: true }), OTHER = Object.assign({}, SB.USERS.admin, { personId: 'P999', handle: 'otheradmin', name: 'Other Admin' });
  for (const as of ['admin', 'student', 'other']) {
    const pg = await SB.open(Object.assign(as === 'other' ? { user: OTHER } : as === 'admin' ? { user: SITE } : { as }, { js: plant === 'role' ? PLANT_ROLE : undefined, at: '#', ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 }));
    await SB.settled(pg);
    out[as] = await pg.evaluate(now => {
      const xs = stuffTasksBuild_().filter(x => x.madeBy && x.list === 'Ideas'), rows = listRows_(xs), x = rows[0];
      const k = x ? learnKeyOf_(x) : '', html = x ? card_(x, null, false, rows, [x]) /* the seedling alone: on a list the pill shows only when due today (owner, 13 Dec card spec) */ : '';
      if (k) LEARN.tried[k] = { given: '1', ok: true, at: now };
      const after = listRows_(stuffTasksBuild_().filter(y => y.madeBy && y.list === 'Ideas')).map(y => y.id);
      return { by: xs.map(y => madeByOf_(y)).filter((v, i, a) => a.indexOf(v) === i), site: siteAccount_(), ids: xs.map(y => y.id), label: x ? detailOwn_(detailDef_('list'), x).join() : '', html, k, stays: !!x && after.indexOf(x.id) !== -1 };
    }, SB.NOW);
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); return out;
}
function faults(read, tracked, plant) {
  const P = plant && plant.p, out = [];
  const txt = read('data/settings/owner.json');
  const o = JSON.parse(txt);
  if (P === 'newidea') o.features.push({ id: 'planted-seed', area: 'Later', status: 'idea', name: 'Planted', say: 'A planted idea.', where: '' });
  const ideas = o.features.filter(f => f.status === 'idea').map(f => 'feature-' + f.id).sort();
  /* the built kinds hold each idea once */
  const ks = read('js/kinds.js'), a = ks.indexOf('{'), K = JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, '')).kinds;
  const built = [].concat((K.task || {}).items || []).filter(x => x.madeBy && x.list === 'Ideas').map(x => x.id).sort();
  if (built.join() !== ideas.join()) out.push('the seedlings (' + built.length + ') are not owner.json\'s ideas (' + ideas.length + '): missing ' + ideas.filter(i => built.indexOf(i) < 0).slice(0, 5).join(', ') + '; extra ' + built.filter(i => ideas.indexOf(i) < 0).slice(0, 5).join(', '));
  /* the page: the owner's alone, in Ideas, by the one card, a tick that stays */
  if (!P || P === 'role') {
    const g = require('../lib/site-browser.js').pages(__filename, [{ plant: P || '' }])[0];
    if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || ''));
    else {
      if (g.admin.ids.slice().sort().join() !== built.join()) out.push('the owner\'s Finder holds ' + g.admin.ids.length + ' seedlings, not ' + built.length);
      if (g.admin.label !== 'Ideas') out.push('a seedling is not a task in the list Ideas: ' + g.admin.label);
      if (!require('../lib/patterns.js').CARD_START.test(g.admin.html) || !/data-task=/.test(g.admin.html)) out.push('a seedling is not drawn by the one card with its tick: ' + g.admin.html.slice(0, 200));
      if (!g.admin.stays) out.push('a ticked seedling disappeared: a tick only marks');
      if (g.student.ids.length) out.push('a student is shown ' + g.student.ids.length + ' seedlings: they are the owner\'s alone');
      if (g.other.ids.length) out.push('another account (an admin, not the site\'s) is shown ' + g.other.ids.length + ' seedlings: seen by account, never by role');
      if (!g.admin.site || g.admin.by.join() !== g.admin.site) out.push('the seedlings are not made by the site\'s own account from the data: ' + JSON.stringify([g.admin.by, g.admin.site]));
    }
  }
  /* nothing said twice: a 10-word run of owner.json in a committed doc */
  const sh = new Map(); strings(o).forEach(s => { const w = norm(s); for (let i = 0; i + SHINGLE <= w.length; i++) sh.set(w.slice(i, i + SHINGLE).join(' '), s); });
  const docs = tracked.filter(f => /^docs\/[^/]+\.md$/.test(f) || f === 'CLAUDE.md');
  docs.forEach(f => { let t = read(f); if (P === 'dupwish' && f === 'docs/derive.md') t += '\n- ' + o.model[1] + '\n';
    const w = norm(t); for (let i = 0; i + SHINGLE <= w.length; i++) { const s = sh.get(w.slice(i, i + SHINGLE).join(' ')); if (s) { out.push(f + ' says again what owner.json says: "' + s.slice(0, 80) + '"'); break; } } });
  return out;
}
module.exports = {
  fail: 'the owner\'s wishes are not in one document, or an idea has no seedling',
  pass: 'every idea in owner.json is a seedling in the owner\'s Ideas, ticked without hiding, and no doc says a wish again',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'a new idea in owner.json with no seedling', p: 'newidea' }, { what: 'a wish copied into docs/derive.md', p: 'dupwish' }, { what: 'an idea seen by any signed-in account, not by its maker', p: 'role' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page((JSON.parse(s || '{}') || {}).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: R }).toString().split('\n').filter(f => f && fs.existsSync(path.join(R, f)));
  const f = faults(read, tracked); f.forEach(x => console.error('owner: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, tracked, b).length > 0); if (!caught) console.error('owner: a planted break was not caught');
  console.log('owner: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
