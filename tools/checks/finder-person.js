/* @family. — tools/checks/finder-person.js THE PERSON STEP SHOWS PEOPLE, EACH ONCE, AND ANY NEVER EMPTIES IT (live walk, 26 Dec, four faults on Person):
   (1) signed out, a step of a detail no guest is shown (min capacity, a place's booking term) was asked before any card, the Sign in card among them;
   (2) Any on every Person step must keep every card the step had (Any never narrows);
   (3) a place (a row holding a best rate) stood on the Person step as a person: it says Place, its own first-step value;
   (4) a person's row with no title (a people-tab row: first and last name) was a card of no name, a role pill alone; and the fixture's profile now names its person as the backend does (personId = person_id), so one person is one card.
   Made-up rows only: two people and two places laid on a guest's page; the fixture's tutor (a people row and a profile of the same person) and a made-up people-tab row (no title) for a signed-in one.
   Planted: the guest rule gone (1); Any narrowing to nothing (2); a place said as a person (3); a row with no title said by no name (4).
   because: persons (find one by choosing, in turn, what it shares) */
'use strict';
const PLANTS = {
  shut: t => t.replace('if (none(step) || shut(step)) return;', 'if (none(step)) return;'),
  any: t => t.replace("STUFF.filters.forEach(f => { if (f.detail !== but && f.value !== ANY_)", "STUFF.filters.forEach(f => { if (f.detail !== but)"),
  place: t => t.replace("if (x && x.bestRate != null && x.kind === 'person') return label_(x.kind, 'place');", ''),
  name: t => t.replace(" || x.first_name || x.full_name /*", " /*"),
};
async function page(plant, as) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as, at: as === 'none' ? '#_guest=1' : '', js: PLANTS[plant], ready: () => typeof paint === 'function' && typeof TASK_KINDS === 'object' && !!document.querySelector('#s-stuff'), timeout: 90000 });
  await SB.settled(pg);
  if (as === 'none') { await pg.evaluate(() => { const g = TASK_KINDS.schema.guest;
    DATA.everybody = [{ personId: 'P-ZQ1', title: 'Quilla', handle: 'quilla1', role: 'Account', shared_with: [g] }, { personId: 'P-ZQ2', title: 'Brannoc', handle: 'brannoc2', role: 'Account', shared_with: [g] }];
    DATA.venues = [{ id: 'V-ZQ1', type: 'venue', title: 'Madeup Hall Quarter', bestRate: 5, minCapacity: 1, maxCapacity: 4, focus: ['Study room'] },
      { id: 'V-ZQ2', type: 'venue', title: 'Notreal Library', bestRate: 15, minCapacity: 4, maxCapacity: 8, focus: [] },
      { id: 'V-ZQ3', type: 'venue', title: 'Fictive Centre', bestRate: 12, minCapacity: 1, maxCapacity: 3, focus: [] }];
    DETAIL_PAINT_++; paint(); }); await SB.settled(pg); }
  else { await pg.evaluate(() => { DATA.people = (DATA.people || []).concat([{ person_id: 'P-ZQ3', role: 'student', first_name: 'Orlenna', last_name: 'Madeupson', full_name: 'Orlenna Madeupson' }]); DETAIL_PAINT_++; paint(); }); await SB.settled(pg); }
  const look = () => pg.evaluate(() => { const bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')];
    return { hash: decodeURIComponent(location.hash), steps: [...new Set(bs.filter(b => b.dataset.v !== '\u2217').map(b => b.dataset.f))], vals: bs.map(b => b.dataset.v), shown: STUFF.shown,
      names: [...document.querySelectorAll('#s-stuff > article.card')].map(c => ((c.querySelector('.pill.name') || {}).textContent || '').trim()),
      keys: [...document.querySelectorAll('#s-stuff > article.card [data-k]')].map(b => b.dataset.k).filter((k, i, a) => a.indexOf(k) === i) }; });
  const tap = v => pg.evaluate(v => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(b => b.dataset.v === v); if (b) b.click(); return !!b; }, v);
  const out = { home: await look() };
  const person = await pg.evaluate(() => label_('person', 'person')), place = await pg.evaluate(() => label_('person', 'place'));
  out.place = place; out.tapP = await tap(person); await SB.settled(pg); out.person = await look();
  const walk = async () => { const w = []; for (let i = 0; i < 6; i++) { const l = await look(); w.push(l); if (!l.steps.length || !(await tap('\u2217'))) break; await SB.settled(pg); } return w; };
  out.walk = await walk();
  if (as === 'none') { await pg.evaluate(() => { const h = document.querySelector('#s-stuff [data-do="home"]'); if (h) h.click(); }); await SB.settled(pg); out.tapL = await tap(place); await SB.settled(pg); out.places = await walk(); }
  await pg.close(); SB.closeAll && SB.closeAll();
  return out;
}
const ROLES = ['none', 'admin'];
function faults(plant) {
  const ins = [];
  [''].concat(Object.keys(PLANTS)).forEach(p => ROLES.forEach(as => ins.push({ plant: p, as })));
  const all = require('../lib/site-browser.js').pages(__filename, ins), at = (p, as) => all[ins.findIndex(i => i.plant === (p || '') && i.as === as)], out = [];
  ROLES.forEach(as => { const g = at(plant, as);
    if (!g || g.error) return out.push(as + ': the page did not open: ' + ((g && g.error) || ''));
    if (!g.tapP) return out.push(as + ': no Person on the first step: ' + g.home.vals.join(' '));
    const end = g.walk[g.walk.length - 1];
    /* (2) Any never narrows: the last screen of Any shows cards, as many as the first Person screen had behind it */
    if (!end.names.length) out.push(as + ': Any on every Person step showed no card: ' + JSON.stringify(g.walk.map(w => w.hash)));
    /* (4) every card says a name, and one person is one card */
    end.names.forEach((n, i) => { if (!n) out.push(as + ': an empty person card (no name): ' + JSON.stringify(end.keys)); });
    const dup = end.names.filter((n, i) => n && end.names.indexOf(n) !== i); if (dup.length) out.push(as + ': one person is two cards: ' + dup.join(', '));
    if (as === 'admin' && end.names.indexOf('Orlenna') === -1) out.push('signed in, a people-tab row with no title is not a named card: ' + JSON.stringify(end.names));
    if (as === 'none') {
      /* (1) signed out, no step of a detail no guest is shown */
      g.walk.concat(g.places || []).forEach(w => w.steps.forEach(f => { if (/apacity|min_students/.test(f)) out.push('signed out, the Finder asks ' + f + ': ' + w.hash); }));
      const pend = (g.places || []).slice(-1)[0] || { names: [] };
      if (!g.tapL || ['Madeup Hall Quarter', 'Notreal Library'].some(n => pend.names.indexOf(n) === -1)) out.push('the places are not under Place: ' + JSON.stringify(pend.names));
      /* (3) a place is not a person card; it has its own first-step value */
      end.names.forEach(n => { if (/Madeup Hall|Notreal Library/.test(n)) out.push('a place is a card on the Person step: ' + n); });
      if (g.home.vals.indexOf(g.place) === -1) out.push('the places have no first-step value of their own (' + g.place + '): ' + g.home.vals.join(' '));
      ['Quilla', 'Brannoc'].forEach(n => { if (end.names.indexOf(n) === -1) out.push('a person (' + n + ') is not on the Person step: ' + end.names.join(', ')); });
    }
  });
  return out;
}
module.exports = {
  fail: 'the Person step breaks: a guest-only step, Any emptying it, a place as a person, or an empty second card', pass: 'Person shows people only, each once with a name; Any keeps them; no signed-in-only step for a guest',
  run: (read, tr, p) => faults(p && typeof p === 'object' ? p.p : p),
  breaks: [{ what: 'a guest asked a capacity step', p: 'shut' }, { what: 'Any narrows to nothing', p: 'any' }, { what: 'a place said as a person', p: 'place' }, { what: 'a person row with no title drawn with no name', p: 'name' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const a = JSON.parse(s); page(a.plant, a.as).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('finder-person: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(b.p).length > 0]); caught.forEach(([w, c]) => { if (!c) console.error('finder-person: a planted break was not caught: ' + w); });
  const ok = !f.length && caught.every(c => c[1]); console.log('finder-person: ' + (ok ? module.exports.pass : 'FAIL')); process.exit(ok ? 0 : 1); }
