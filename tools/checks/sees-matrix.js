/* @family. — tools/checks/sees-matrix.js WHO SEES WHAT, HELD BYTE FOR BYTE (docs/schema-plan.md step 5: each permission fact moves into
   data/settings/schema.json `sees`/`can`, and nothing a viewer sees may change on the way). On one made-up page (jsdom, tools/lib/site-browser.js)
   every kind's rows (its items, its sample, a made-up row, the payload's first rows, two library rows per activity) are asked, for each viewer
   (guest, self, parent, tutor, the site's holder): who the row opens to (kindWho_), whether it is seen (sees_) and which of its fields are not;
   and every permissions row (can_) for every role word. The answer must equal tools/fixtures/sees-matrix.json, captured before the first move.
   `node tools/checks/sees-matrix.js --write` captures it again (only when a change of who sees what is wanted). Planted: a guest shown a
   member's task. because: should.private+should.once */
'use strict';
const fs = require('fs'), path = require('path'), FILE = path.join(__dirname, '..', 'fixtures', 'sees-matrix.json');
const PLANTS = { guest: t => t.replace("if (u) return allowedFor_(x, u);", "if (u) return allowedFor_(x, u); if (x && x.kind === 'task') return true;") };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), { USERS } = require('../fixtures/made-up.js');
  const pg = await SB.open({ as: 'admin', js: PLANTS[plant], ready: () => typeof sees_ === 'function' && typeof KINDS_ === 'function' && typeof DATA === 'object' && !!DATA, timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(U => {
    const viewers = { guest: null, self: { personId: 'P-E1', person_id: 'P-E1', id: 'P-E1' }, parent: U.family, tutor: U.tutor, site: Object.assign({}, U.admin, { site: true }) };
    const K = KINDS_(), rows = [];
    const add = (k, x, from) => { if (x && typeof x === 'object' && !Array.isArray(x)) rows.push({ k, from, x: Object.assign({ kind: k }, x) }); };
    Object.keys(K).sort().forEach(k => { const D = K[k] || {};
      [].concat(D.items || []).forEach((x, i) => add(k, x, 'items' + i)); [].concat(D.sample || []).slice(0, 3).forEach((x, i) => add(k, x, 'sample' + i));
      add(k, { id: 'made-' + k, title: 'Made-up', person_id: 'P-E1', made_by: 'P-E1' }, 'made'); add(k, { id: 'made2-' + k, title: 'Made-up', madeBy: 'P002' }, 'madeBy'); });
    /* A TASK'S MONEY, SEEN BY ITS MAKER ALONE (owner, 13 Dec: the client and the tutor should not see the price; schema.json sees.maker). */
    add('task', { id: 'priced-task', title: 'Made-up', made_by: 'P-E1', shared_with: [U.tutor.personId || 'P002'], price: 5, costs: { tutor_pay: 1 } }, 'priced');
    Object.keys(DATA).sort().forEach(a => { if (Array.isArray(DATA[a])) DATA[a].slice(0, 2).forEach((x, i) => x && typeof x === 'object' && add(x.kind || a, x, 'data.' + a + i)); });
    const acts = {}; try { stuffTasksBuild_().filter(x => !(typeof newTaskOf_ === 'function' && newTaskOf_(x)) /* the New task card is made in the page, no stored row (js/sign.js newTask_) */).forEach(x => { const a = x.activity || ''; acts[a] = (acts[a] || 0) + 1; if (acts[a] <= 2) add(x.kind, x, 'lib.' + a + acts[a]); }); } catch (e) { rows.push({ k: 'lib', from: 'error', x: { error: String(e.message) } }); }
    const out = rows.map(({ k, from, x }) => { const fields = Array.from(new Set(Object.keys(x).concat(((K[k] || {}).see || {}).hide ? [].concat(...Object.values(K[k].see.hide).filter(Array.isArray)) : []))).sort();
      const v = {}; Object.keys(viewers).forEach(n => { const u = viewers[n]; let s, hid; try { s = !!sees_(x, null, u); hid = fields.filter(f => !sees_(x, f, u)); } catch (e) { s = 'threw'; hid = [String(e.message)]; } v[n] = [s, hid.join(',')]; });
      let who; try { who = kindWho_(x).join(','); } catch (e) { who = 'threw'; }
      return [k, from, String(x.id || x.title || ''), who, v]; });
    const roles = ['anyone', 'signedIn', 'member', 'self', 'parent', 'tutor', 'admin'], P = DATA.permissions || {}, can = [];
    Object.keys(P).sort().forEach(kind => Object.keys(P[kind]).sort().forEach(a => can.push([kind, a, roles.map(r => can_(r, kind, a) ? 1 : 0).join('')])));
    return { rows: out, can };
  }, USERS);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'guest'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  let want; try { want = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return ['no tools/fixtures/sees-matrix.json (node tools/checks/sees-matrix.js --write)']; }
  const out = [], key = r => r.slice(0, 3).join(' '), W = new Map(want.rows.map(r => [key(r), JSON.stringify(r)])), G = new Map(g.rows.map(r => [key(r), JSON.stringify(r)]));
  W.forEach((v, k) => { if (!G.has(k)) out.push('a row is gone: ' + k); else if (G.get(k) !== v) out.push('who sees ' + k + ' changed: ' + v + ' -> ' + G.get(k)); });
  G.forEach((v, k) => { if (!W.has(k)) out.push('a new row: ' + k + ' ' + v); });
  if (JSON.stringify(g.can) !== JSON.stringify(want.can)) out.push('the permissions rows changed');
  return out.slice(0, 20);
}
module.exports = { fail: 'who sees what changed', pass: 'every kind\'s rows seen by guest, self, parent, tutor and the site\'s holder exactly as captured, and every permissions row the same',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'a guest shown a member\'s task', p: 'guest' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module && process.argv[2] === '--write') {
  const g = got(''); if (!g || g.error) { console.error(g && g.error); process.exit(1); }
  fs.writeFileSync(FILE, '{"rows":[\n' + g.rows.map(r => JSON.stringify(r)).join(',\n') + '\n],"can":' + JSON.stringify(g.can) + '}\n'); console.log('sees-matrix: wrote ' + g.rows.length + ' rows, ' + g.can.length + ' permissions');
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('sees-matrix: ' + x)); console.log('sees-matrix: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
