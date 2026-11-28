#!/usr/bin/env node
/* @family. — tools/docket-food.js ROTATING LINES: FOOD AND EXERCISE (rule 1.75; owner 28 Nov: "each line names a real food", "one push, one pull,
   one legs, one core", "a food bought comes up again", "pull-ups are out and count as time away"). What the owner would notice, on made-up lists (no
   real food or item text here, by design):
   (1) THE LINES, js/map.js dkRot_/dkTitle_/dkTick_/dkSort_ run as served: each food line says a food, not its group; the lines of a cycle share the
       protein's style; the protein is the one least recently eaten; a tap's swap holds a fitting food for that cycle only, a food that does not fit
       is never shown; a food marked bought comes first in its group until eaten; the four exercise lines each show their group's least recent row;
       an `out` exercise counts as time away (the plan keeps it off a machine's end); ticking records what was done. Each rule proved by mutating
       the served source (--prove).
   (2) ONE PLAN, TWO PLACES: backend/cards-gen.gs holds dkRot_ word for word; docketPools_ reads each rotate list's rows from its own tab and the
       Docket's read sends them; kinds.json declares the mechanism once (docket.list.rotate) and the fields.
   (3) THE JOB: backend/access.gs docketFood28NovRun_ in the backend vm does exactly the listed changes on a made-up docket, seeds made-up rows from the
       private seed tab, backup first, a re-run a no-op, no seed tab refused unchanged; MIGRATIONS runs it after the one list.
   (4) NO OWNER FOOD DATA IN THE REPO: no tracked file holds the owner's list (its rows held here only as hashes). Run by tools/build.js. */
'use strict';
const SD = require('./lib/site-data.js');
const { report, main, text, ROOT } = require('./lib/gen.js');
const { world } = require('./docket-onelist.js');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const text_ = SD.textOf();
const fnOf = (src, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n').exec(src); if (!m) throw new Error('docket-food: no ' + n); return m[0]; };
const lineOf = (src, n) => { const m = new RegExp('\\nconst ' + n + ' = .*;\\n').exec(src); if (!m) throw new Error('docket-food: no const ' + n); return m[0]; };
const CONSTS = ['dkMin_', 'dkIso_', 'dkEv_', 'dkRep_', 'DK_CYCLE', 'dkOn_', 'dkIsDone_', 'DK_POOLS'], FNS = ['dkOccur_', 'dkSlot_', 'dkRot_', 'dkTick_', 'dkSort_', 'dkLeaves_', 'dkOption_', 'dkTitle_', 'dkWhen_', 'dkNowNextOf_'];
function planner(src, clash) {
  clash = clash || src;
  return new Function('text_', lineOf(clash, 'CLASH_DAYS') + fnOf(clash, 'clashDays_') + fnOf(clash, 'clashMin_') + CONSTS.map(n => lineOf(src, n)).join('')
    + FNS.map(n => fnOf(src, n)).join('') + 'return { ' + FNS.concat(CONSTS).join(', ') + ' };')(text_);
}
const DAY = '2026-11-28', KINDS = JSON.parse(text('data/settings/kinds.json')).kinds, ROT = KINDS.docket.list.rotate;
const FOOD = [['Made-up hen', 'Protein', 'breakfast,bowl'], ['Made-up fish', 'Protein', 'bowl,pasta'], ['Made-up shake', 'Protein', 'breakfast,bowl'],
  ['Made-up flakes', 'Carbs', 'breakfast'], ['Made-up oats', 'Carbs', 'breakfast'], ['Made-up grain', 'Carbs', 'bowl'], ['Made-up noodle', 'Carbs', 'pasta'], ['Made-up grain two', 'Carbs', 'bowl'],
  ['Made-up leaf', 'Veg', 'bowl,pasta'], ['Made-up root', 'Veg', 'breakfast'], ['Made-up berry', 'Fruit', 'any'], ['Made-up pear', 'Fruit', 'any'],
  ['Made-up curd', 'Dairy', 'breakfast,any'], ['Made-up rind', 'Dairy', 'pasta'], ['Made-up seed', 'Fats', 'any'], ['Made-up oil', 'Fats', 'bowl,pasta']]
  .map(([name, group, styles]) => ({ name, group, styles, place: '' }));
const EXER = [['Made-up press A', 'push'], ['Made-up press B', 'push'], ['Made-up hang', 'pull', 'out'], ['Made-up row', 'pull'], ['Made-up squat', 'legs'], ['Made-up step', 'legs'],
  ['Made-up hold', 'core'], ['Made-up curl', 'core']].map(([name, group, place]) => ({ name, group, styles: '', place: place || 'home' }));
const GROUPS = ['Protein', 'Carbs', 'Veg', 'Fruit', 'Dairy', 'Fats'], EG = ['push', 'pull', 'legs', 'core'];
const pools = P => { Object.keys(P.DK_POOLS).forEach(k => delete P.DK_POOLS[k]); P.DK_POOLS.food = { spec: ROT.food, rows: FOOD }; P.DK_POOLS.exercise = { spec: ROT.exercise, rows: EXER }; };
const LIST = () => GROUPS.map(g => ({ title: g, repeat: '8h', group: 'meal', minutes: 5, rotate: 'food', of: g }))
  .concat(EG.map(g => ({ title: g, repeat: '8h', minutes: 10, rotate: 'exercise', of: g, before: ['Shower'] })))
  .concat([{ title: 'Shower', repeat: '8h', minutes: 10 }, { title: 'Shopping', repeat: '8h', minutes: 40, place: 'out', buys: 'food', bought: [] }]);
const CYC = ['06:05', '12:05', '18:05'], at = n => (n < 3 ? DAY : '2026-11-29') + ' ' + CYC[n % 3];
const row = (P, L, i, now) => { const r = P.dkRot_(L, i, now); return r && r.row; };
const sty = r => String(r.styles || '').split(',').map(s => s.trim().toLowerCase());
const tickAll = (P, L, now) => L.forEach((it, i) => { if (it.rotate) P.dkTick_(L, i, true, now); });
const RULES = [
  ['each food line says a food of its group, not the group; each exercise line an exercise of its group', P => { pools(P); const L = LIST(), m = P.dkNowNextOf_(L, at(0), []);
    return L.every((it, i) => !it.rotate || (() => { const r = m.rows.find(x => x.at === String(i)), pool = it.rotate === 'food' ? FOOD : EXER;
      return r && r.title !== it.title && pool.some(f => f.name === r.title && f.group === it.of); })()); }],
  ['with no rows the line keeps its own words', P => { Object.keys(P.DK_POOLS).forEach(k => delete P.DK_POOLS[k]); const L = LIST(); return P.dkTitle_(L[0], at(0), L) === 'Protein'; }],
  ['over six cycles every food line shares the protein\'s style (any fits all)', P => { pools(P); const L = LIST();
    for (let n = 0; n < 6; n++) { const now = at(n), lead = row(P, L, 0, now), s = P.dkRot_(L, 1, now).style;
      if (!s || sty(lead).indexOf(s) < 0) return false;
      for (let i = 1; i < 6; i++) { const r = row(P, L, i, now); if (!r || !sty(r).some(x => x === s || x === 'any')) return false; }
      tickAll(P, L, now); }
    return true; }],
  ['the protein is the least recently eaten: three cycles, three proteins, then the first again', P => { pools(P); const L = LIST(), seen = [];
    for (let n = 0; n < 4; n++) { seen.push(row(P, L, 0, at(n)).name); tickAll(P, L, at(n)); }
    return new Set(seen.slice(0, 3)).size === 3 && seen[3] === seen[0]; }],
  ['a swap holds a fitting food for this cycle only; one that does not fit is never shown', P => { pools(P); const L = LIST(), r = P.dkRot_(L, 1, at(0));
    const other = r.fits.find(f => f !== r.row), wrong = FOOD.find(f => f.group === 'Carbs' && r.fits.indexOf(f) < 0);
    if (!other || !wrong) return false;
    L[1].chose = other.name; L[1].choseOn = P.dkOn_(at(0));
    const held = row(P, L, 1, at(0)) === other, next = row(P, L, 1, at(3)) !== other || P.dkRot_(L, 1, at(3)).fits[0] === other;
    L[1].chose = wrong.name; return held && next && row(P, L, 1, at(0)) !== wrong && P.dkRot_(L, 1, at(0)).fits.every(f => sty(f).some(x => x === r.style || x === 'any')); }],
  ['a swapped protein moves the style of every line with it', P => { pools(P); const L = LIST(); L[0].chose = 'Made-up fish'; L[0].choseOn = P.dkOn_(at(0));
    const s = P.dkRot_(L, 2, at(0)).style; return row(P, L, 0, at(0)).name === 'Made-up fish' && ['bowl', 'pasta'].indexOf(s) >= 0; }],
  ['a food marked bought comes first in its group until eaten, then rotates as before', P => { pools(P); const L = LIST(); tickAll(P, L, at(0)); tickAll(P, L, at(1));
    const r0 = P.dkRot_(L, 3, at(2)), last = r0.fits[r0.fits.length - 1];
    L[11].bought = [last.name]; const up = row(P, L, 3, at(2)) === last;
    P.dkTick_(L, 3, true, at(2)); return up && L[11].bought.length === 0 && L[3].picks[L[3].picks.length - 1] === last.name && row(P, L, 3, at(3)) !== last; }],
  ['the four exercise lines each show their group\'s least recent, in turn', P => { pools(P); const L = LIST(), a = [6, 7, 8, 9].map(i => row(P, L, i, at(0)).name);
    tickAll(P, L, at(0)); const b = [6, 7, 8, 9].map(i => row(P, L, i, at(1)).name);
    return a.every((x, k) => x !== b[k]) && [6, 7, 8, 9].every((i, k) => EXER.find(e => e.name === a[k]).group === EG[k]); }],
  ['an exercise that is out counts as time away: kept off a machine\'s end, as Shopping is', P => { pools(P);
    const mk = () => [{ title: 'Made-up laundry', repeat: '8h', minutes: 2, runs: 10, stay: true }, { title: 'pull', repeat: '8h', minutes: 30, rotate: 'exercise', of: 'pull' }];
    const L = mk(), o = P.dkSort_(L, at(0), []).open; P.DK_POOLS.exercise = { spec: ROT.exercise, rows: EXER.map(e => Object.assign({}, e, { place: 'home' })) };
    const M = mk(), h = P.dkSort_(M, at(0), []).open; return o.join() === '1,0' && h.join() === '0,1'; }],
  ['the first meal\'s style (breakfast) only in the first cycle: a breakfast-only food never at lunch or dinner', P => { pools(P); const L = LIST();
    for (let n = 0; n < 6; n++) { const now = at(n), later = n % 3 !== 0;
      for (let i = 0; i < 6; i++) { const r = row(P, L, i, now); if (later && (!r || sty(r).every(x => x === 'breakfast'))) return false; }
      if (later && P.dkRot_(L, 1, now).style === 'breakfast') return false; tickAll(P, L, now); }
    return true; }],
  ['a tick records what was done; an untick takes it off', P => { pools(P); const L = LIST(), r = row(P, L, 2, at(0)).name; P.dkTick_(L, 2, true, at(0));
    const ok1 = L[2].pick === r && L[2].picks.join() === r && P.dkTitle_(L[2], at(0), L) === r; P.dkTick_(L, 2, false, at(0)); return ok1 && L[2].picks.length === 0; }],
];
const MUTS = [
  ['the group shown, not the food', s => s.replace('  if (r && r.row) return String(r.row.name);\n', '')],
  ['style ignored', s => s.replace('f = style ? fit(all, style) : all', 'f = all')],
  ['least recent ignored', s => s.replace('.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3])', '.sort((a, b) => a[3] - b[3])')],
  ['bought ignored', s => s.replace('bought.indexOf(n) >= 0 ? 0 : ', '')],
  ['a swap that does not fit kept', s => s.replace('(x.choseOn === cyc && x.chose && has(x.chose))', '(x.choseOn === cyc && x.chose && P.rows.find(r => nm(r.name) === nm(x.chose)))')],
  ['a swap ignored', s => s.replace(' || (x.choseOn === cyc && x.chose && has(x.chose))', '')],
  ['a swap for ever', s => s.replace('(x.choseOn === cyc && x.chose', '(x.chose')],
  ['eaten stays bought', s => s.replace("    if (got) items.forEach(x => { if (x && x.buys === it.rotate", "    if (false) items.forEach(x => { if (x && x.buys === it.rotate")],
  ['a tick not recorded', s => s.replace('.concat(on && got ? [got] : []);', '.concat([]);')],
  ['place of the row ignored', s => s.replace("return (r && r.row && r.row.place) || it.place; };", 'return it.place; };')],
  ['breakfast at dinner', s => s.replace('filter(v => first || !S.first || v !== nm(S.first))', 'filter(v => true)')],
  ['the style not the protein\'s', s => s.replace('sty(lead).filter(s => s !== nm(S.any))', "['pasta']")],
];
const ok = P => RULES.every(([, f]) => { try { return f(P); } catch (e) { return false; } });

/* (3) THE JOB, on a made-up docket and made-up seed rows */
const JOB_ITEMS = () => [{ name: 'Docket', items: [{ title: 'shower', repeat: '8h', minutes: 10, before: ['one-offs'] }, { title: 'MINOX', repeat: '8h', minutes: 2 },
  { title: 'Floss', repeat: '8h', minutes: 2 }, { title: 'Brush  Teeth', repeat: '8h', minutes: 3, before: ['meal'] }, { title: 'Short walk', repeat: '8h' }, { title: 'wash UP', repeat: '8h' },
  { title: 'Exercise', repeat: '8h', minutes: 40, place: 'home', before: ['Shower', 'one-offs'] }, { title: 'Shopping', repeat: '8h', minutes: 40, place: 'out', before: ['meal'] },
  { title: 'Protein', repeat: '8h', group: 'meal', minutes: 5, before: ['one-offs'], options: ['Protein'], picks: ['Protein'], doneOn: DAY + '/1' }, { title: 'Carbs', repeat: '8h', group: 'meal', minutes: 5 },
  { title: 'veg', repeat: '8h', group: 'meal', minutes: 5 }, { title: 'Fruit', repeat: '8h', group: 'meal', minutes: 5 }, { title: 'Dairy', repeat: '8h', group: 'meal', minutes: 5, before: ['one-offs'] },
  { title: 'Made-up other', repeat: '8h', before: ['*'] }, { title: 'Made-up walk shortly' }] }];
const SEED = [['list', 'name', 'group', 'styles', 'place', 'kit'], ['food', 'Made-up hen', 'protein', 'breakfast,bowl', '', ''], ['food', 'Made-up grain', 'Carbs', 'bowl', '', ''],
  ['food', 'MADE-UP HEN', 'Protein', 'bowl', '', ''], ['food', 'Made-up kept', 'Fats', 'any', '', ''], ['exercise', 'Made-up hang', 'pull', '', 'out', 'Made-up bar'], ['exercise', 'Made-up squat', 'legs', '', 'home', '']];
function jobWorld(seed) {
  const w = world(JOB_ITEMS);
  w.B.tabs.items.v.push(['food-old', 'food', JSON.stringify({ food_id: 'old', name: 'made-up KEPT', shop: 'Made-up shop', group: '' })]);
  if (seed) w.B.tabs.docket_seed_28nov = w.B.sheet('docket_seed_28nov', seed.map(r => r.slice()));
  return w;
}
const rowsOf = (w, kind) => w.B.tabs.items.v.filter(r => r[1] === kind).map(r => JSON.parse(r[2]));
function jobScene() {
  const w = jobWorld(SEED), was = w.cell(), run = () => { w.ctx.clearCache(); return w.ctx.docketFood28NovRun_(); };
  const said = run(), cell = w.cell(), food = rowsOf(w, 'food'), ex = rowsOf(w, 'exercise'), again = run(), cellAgain = w.cell(), n2 = w.B.tabs.items.v.length;
  return { said, again, was, cell, cellAgain, items: JSON.parse(cell).lists[0].items, old: JSON.parse(was).lists[0].items, food, ex, foodAgain: rowsOf(w, 'food'), exAgain: rowsOf(w, 'exercise'),
    backup: w.B.tabs.backup_docket_food_28nov, rowsAgain: n2 };
}
const by = (m, t) => m.items.find(it => it.title === t), old = (m, t) => m.old.find(it => it.title === t), J = JSON.stringify;
const JOB_RULES = [
  ['Shower goes before Minox (its own title), Floss before Brush teeth, the rest of each kept', m => J(by(m, 'shower')) === J(Object.assign({}, old(m, 'shower'), { before: ['one-offs', 'MINOX'] }))
    && J(by(m, 'Floss')) === J(Object.assign({}, old(m, 'Floss'), { before: ['Brush  Teeth'] }))],
  ['Short walk and Wash up are gone (any case), and nothing else', m => !by(m, 'Short walk') && !by(m, 'wash UP') && !!by(m, 'Made-up walk shortly') && !!by(m, 'MINOX') && !!by(m, 'Brush  Teeth')],
  ['each meal line rotates its group\'s food, the rest of it kept', m => ['Protein', 'Carbs', 'veg', 'Fruit', 'Dairy'].every(t => J(by(m, t)) === J(Object.assign({}, old(m, t), { rotate: 'food', of: t === 'veg' ? 'Veg' : t })))],
  ['a Fats line is added after the last meal line, made like it', m => { const k = m.items.findIndex(it => it.title === 'Fats');
    return k > 0 && m.items[k - 1].title === 'Dairy' && J(m.items[k]) === J({ title: 'Fats', repeat: '8h', group: 'meal', minutes: 5, before: ['one-offs'], rotate: 'food', of: 'Fats' }); }],
  ['Exercise is four lines, push, pull, legs, core, where it was, before Shower kept, its minutes shared', m => { const k = m.old.findIndex(it => it.title === 'Exercise') - 2;
    return !by(m, 'Exercise') && EG.every((g, n) => J(m.items[k + n]) === J({ title: g[0].toUpperCase() + g.slice(1), repeat: '8h', minutes: 10, place: 'home', before: ['Shower', 'one-offs'], rotate: 'exercise', of: g })); }],
  ['Shopping marks food bought, the rest of it kept; an unmatched item exactly as it was', m => J(by(m, 'Shopping')) === J(Object.assign({}, old(m, 'Shopping'), { buys: 'food' }))
    && J(by(m, 'Made-up other')) === J(old(m, 'Made-up other')) && J(by(m, 'MINOX')) === J(old(m, 'MINOX')) && m.items.length === m.old.length - 2 + 1 + 3],
  ['the seed rows are in their own lists, once each (any case), group as the list spells it; an existing row only has its blanks filled', m => {
    const f = n => m.food.filter(r => r.name.toLowerCase() === n.toLowerCase()), x = n => m.ex.filter(r => r.name === n);
    return f('Made-up hen').length === 1 && f('Made-up hen')[0].group === 'Protein' && f('Made-up hen')[0].styles === 'breakfast,bowl' && f('Made-up grain')[0].styles === 'bowl'
      && f('made-up kept').length === 1 && f('made-up kept')[0].group === 'Fats' && f('made-up kept')[0].shop === 'Made-up shop' && f('made-up kept')[0].styles === 'any' && f('made-up kept')[0].name === 'made-up KEPT'
      && x('Made-up hang').length === 1 && x('Made-up hang')[0].place === 'out' && x('Made-up hang')[0].kit === 'Made-up bar' && x('Made-up squat')[0].group === 'legs' && m.food.length === 3 && m.ex.length === 2; }],
  ['the backup holds the whole old cell, once; a re-run is a no-op', m => !!m.backup && m.backup.v.length === 1 && m.backup.v[0][1] === m.was && /nothing to do/.test(m.again)
    && m.cellAgain === m.cell && J(m.foodAgain) === J(m.food) && J(m.exAgain) === J(m.ex)],
];
function proveJob(m) {
  const c = o => JSON.parse(JSON.stringify(o));
  const breaks = [x => { x.items[0].before = ['one-offs']; }, x => { x.items[0].before = ['one-offs', 'Minox']; }, x => { delete x.items[2].before; }, x => { x.items.push({ title: 'Short walk' }); },
    x => { x.items = x.items.filter(it => it.title !== 'Made-up walk shortly'); }, x => { delete x.items.find(it => it.title === 'veg').rotate; }, x => { x.items.find(it => it.title === 'Protein').options = []; },
    x => { x.items = x.items.filter(it => it.title !== 'Fats'); }, x => { x.items.find(it => it.title === 'Fats').minutes = 6; }, x => { x.items.find(it => it.title === 'Pull').before = ['one-offs']; },
    x => { x.items.find(it => it.title === 'Legs').minutes = 40; }, x => { delete x.items.find(it => it.title === 'Shopping').buys; }, x => { x.items.find(it => it.title === 'Made-up other').before = []; },
    x => { x.food.push(c(x.food[0])); }, x => { x.food.find(r => r.name === 'made-up KEPT').shop = ''; }, x => { x.ex[0].place = 'home'; }, x => { x.food[1].group = 'protein'; },
    x => { x.backup = null; }, x => { x.cellAgain = 'x'; }, x => { x.foodAgain = x.foodAgain.concat([{}]); }];
  return breaks.map((b, i) => { const x = Object.assign({}, m, { items: c(m.items), food: c(m.food), ex: c(m.ex) }); b(x);
    return JOB_RULES.some(([, r]) => { try { return !r(x); } catch (e) { return true; } }) ? -1 : i; }).filter(i => i >= 0);
}

/* (4) NO OWNER FOOD DATA: the owner's rows as hashes of "name|group" (todoBase_ of their words); a tracked file with LEAK (8) or more of them on its lines fails (a word or two in a note is not the list). */
const LEAK = 8;
const OWNER_ROWS = new Set(['c.8qr6ho', 'd.15tgcln', 'f.1rlrlnb', 'i.qy0vdw', 'c.q0y498', 'e.t187t8', 'd.1x5walz', 'i.31v35l', 'a.1bdbq1l', 'c.19kzfhs', 'b.r9lqzc', 'b.eze1xf', 'a.11l1m1t', 'h.nsxv2',
  'e.n8cykg', 'b.znod99', 'e.1euogyb', 'j.j5s52c', 'a.8tzzyd', 'c.xjdmnz', 'c.p2i8xo', 'b.1vsdzso', 'b.hyluvt', 'c.9htvgh', 'f.7g00xc', 'c.7q6kgy', 'e.16v95n0', 'f.t8dyds', 'c.1qy2fau', 'b.17objd1',
  'b.121c2p8', 'i.q6xt72', 'k.sn9s2h', 'd.18nzfmt', 'j.moxl8m', 'd.op5c27', 'e.ku7xvh', 'g.457vu6', 'b.1ykhunv', 'b.90kyq2', 'c.du9r8c', 'a.m7odry']);
const todoBase_ = new Function(/\nfunction todoBase_\(cell\) \{[\s\S]*?\n\}\n/.exec(text('js/map.js'))[0] + '; return todoBase_;')();
const GW = GROUPS.concat(EG).map(g => g.toLowerCase());
function ownerHits(src, set) {
  const hit = new Set();
  String(src).split('\n').forEach(line => { const w = line.toLowerCase().match(/[a-z0-9]+/g) || [], gs = GW.filter(g => w.indexOf(g) >= 0);
    if (!gs.length || w.length > 400) return;
    for (let a = 0; a < w.length; a++) for (let n = 1; n <= 3 && a + n <= w.length; n++) { const name = w.slice(a, a + n).join(' ');
      gs.forEach(g => { const h = todoBase_(name + '|' + g); if (set.has(h)) hit.add(h); }); } });
  return hit.size;
}
function repoLeaks() {
  const files = cp.execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(f => f && /\.(js|gs|json|md|html|css|txt|tsv|csv|py)$/.test(f));
  return files.filter(f => { let s = ''; try { const st = fs.statSync(path.join(ROOT, f)); if (st.size > 30e6) return false; s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return false; } return ownerHits(s, OWNER_ROWS) >= LEAK; });
}

function run() {
  const bad = [], checks = [], prove = process.argv.includes('--prove'), js = text('js/map.js'), form = text('js/form.js'), gen = text('backend/cards-gen.gs'), acc = text('backend/access.gs'), pa = text('backend/post-account.gs');
  let P = null; try { P = planner(js, form); } catch (e) { bad.push(String(e.message)); }
  if (P) RULES.forEach(([n, f]) => checks.push(['(1) ' + n, () => f(P)]));
  checks.push(['(1) every mutation of the rotating lines caught', () => { const missed = MUTS.filter(([, mut]) => { const s2 = mut(js);
    if (s2 === js) return true; let P2; try { P2 = planner(s2, form); } catch (e) { return false; } return ok(P2); });
    if (missed.length || prove) console.log('  --prove (1): ' + (MUTS.length - missed.length) + '/' + MUTS.length + ' breaks caught' + (missed.length ? '; missed ' + missed.map(x => x[0]).join(', ') : ''));
    return !missed.length; }]);
  checks.push(['(2) the backend holds dkRot_ and DK_POOLS word for word, and its plan gives the site\'s lines', () => fnOf(js, 'dkRot_') === fnOf(gen, 'dkRot_') && lineOf(js, 'DK_POOLS') === lineOf(gen, 'DK_POOLS')
    && (B => { pools(P); pools(B); const L = LIST(), M = LIST(); for (let n = 0; n < 6; n++) { if (J(P.dkNowNextOf_(L, at(n), [])) !== J(B.dkNowNextOf_(M, at(n), []))) return false; tickAll(P, L, at(n)); tickAll(B, M, at(n)); } return true; })(planner(gen))]);
  checks.push(['(2) docketPools_ reads each rotate list\'s rows from its own tab; the Docket\'s read sends them; the address sets them', () => {
    const w = world(() => [{ name: 'Docket', items: [] }]);
    w.B.tabs.items.v.push(['f1', 'food', J({ food_id: 'f1', name: 'Made-up hen', group: 'Protein', styles: 'bowl' })], ['e1', 'exercise', J({ exercise_id: 'e1', name: 'Made-up hang', group: 'pull', place: 'out' })]);
    w.ctx.clearCache(); const p = w.ctx.docketPools_();
    return J(p.food.rows) === J([{ name: 'Made-up hen', group: 'Protein', styles: 'bowl', place: '' }]) && J(p.exercise.rows) === J([{ name: 'Made-up hang', group: 'pull', styles: '', place: 'out' }])
      && J(p.food.spec) === J(ROT.food) && /if \(body\.read\) return jsonOut\(\{[^}]*pools: docketPools_\(\) \}\)/.test(pa) && /docketPoolsSet_\(\);\n  const r = docketAnswer_/.test(pa)
      && /dkTake_\(d\.todo, d\.base, d\.pools\)/.test(js); }]);
  checks.push(['(2) kinds.json declares the mechanism once and its fields: rotate on the docket, group and styles on food, the exercise list', () => {
    const f = k => (KINDS[k].list.fields || []).map(x => x.f); return ROT.food.list === 'food' && ROT.exercise.list === 'exercise' && ['rotate', 'of', 'chose', 'choseOn', 'buys', 'bought'].every(x => f('docket').indexOf(x) >= 0)
      && ['group', 'styles'].every(x => f('food').indexOf(x) >= 0) && J(KINDS.food.list.fields.find(x => x.f === 'group').options) === J(GROUPS) && J(KINDS.exercise.list.fields.find(x => x.f === 'group').options) === J(EG); }]);
  let m = null; try { m = jobScene(); } catch (e) { console.log(e.stack); }
  if (!m) checks.push(['(3) docketFood28NovRun_ ran', () => false]);
  else {
    JOB_RULES.forEach(([n, f]) => checks.push(['(3) ' + n, () => f(m)]));
    checks.push(['(3) every break of the job caught', () => { const p = proveJob(m); if (p.length || prove) console.log('  --prove (3): ' + (20 - p.length) + '/20 breaks caught' + (p.length ? '; missed ' + p.join(',') : '')); return !p.length; }]);
    checks.push(['(3) no seed rows yet: it refuses, unchanged, no backup', () => { const w = jobWorld(null), was = w.cell(), n = w.B.tabs.items.v.length; let threw = false;
      try { w.ctx.docketFood28NovRun_(); } catch (e) { threw = true; } return threw && w.cell() === was && w.B.tabs.items.v.length === n && !w.B.tabs.backup_docket_food_28nov; }]);
  }
  checks.push(['(3) MIGRATIONS runs it after docket-before-2-28nov, retried until it works', () => { const a = acc.indexOf("id: 'docket-before-2-28nov'"), b = acc.indexOf("id: 'docket-food-28nov'");
    return a > 0 && b > a && /\{ id: 'docket-food-28nov',\s*retry: true,[\s\S]*?run: \(\) => docketFood28NovRun_\(\) \}/.test(acc); }]);
  checks.push(['(4) no tracked file holds the owner\'s food or exercise list', () => { const leaks = repoLeaks(); if (leaks.length) console.log('  owner rows in: ' + leaks.join(', '));
    /* --prove: the private seed beside the repo (data-private/, never tracked) is caught, and a made-up list is not. */
    if (prove) { const p = path.join(ROOT, 'data-private/docket-seed-28nov.tsv'), made = FOOD.map(f => f.name + '|' + f.group + '|' + f.styles).join('\n');
      const seen = fs.existsSync(p) ? ownerHits(fs.readFileSync(p, "utf8"), OWNER_ROWS) >= LEAK : null;
      console.log('  --prove (4): the private seed ' + (seen == null ? 'not here (skipped)' : seen ? 'caught' : 'NOT caught') + '; a made-up list ' + (ownerHits(made, OWNER_ROWS) >= LEAK ? "wrongly caught" : "passes"));
      if (seen === false || ownerHits(made, OWNER_ROWS) >= LEAK) return false; }
    return !leaks.length; }]);
  checks.forEach(([name, f]) => { let good = false; try { good = f(); } catch (x) { good = false; } if (!good) bad.push(name); });
  console.log('docket-food: ' + checks.length + ' rules (the rotating lines, one plan front and back, the job' + (m ? ': ' + m.said : '') + ', no owner data); ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  report('docket-food', bad, 'rotating-line rule(s) broken');
  return { n: checks.length, bad: bad.length };
}
module.exports = { run };
main(module, run);
