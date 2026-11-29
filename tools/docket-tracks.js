#!/usr/bin/env node
/* @family. — tools/docket-tracks.js READING TRACKS (rule 1.75; owner 28 Nov). What the owner would notice, made-up items only:
   (1) THE TRACKS, data/tracks.json as made by tools/tracks-gen.js from kinds.json: Bible in a year is 365 readings covering every chapter once, in
       order, of near-equal length; Wisdom is the owner's list, one chapter each, and loops; Fathers is Church and Desert Fathers only (none of the
       councils, the histories, Schaff, Calvin, Aquinas or the service book), one chapter each, in order, then every chapter of Budge's Paradise
       (data/fathers/paradise.json, tools/paradise-gen.py) in order, one each, named and linked. The file is what the generator makes now.
   (2) THE BOOKMARK, js/map.js as served (dkTick_, dkReading_): ticking moves it one passage on; not ticking keeps the same passage next time; an
       untick in the cycle moves it back, a re-tick does not move it twice; each cycle shows its own track (06:00 Bible, 12:00 Wisdom, 18:00 Fathers);
       the step shows the reference and every verse or the whole chapter, in full; the stepped item draws it (dkSteps_).
   (3) THE OWNER'S JOB, docketTracks28NovRun_ with made-up keys: the reading step gets the three tracks by cycle, bookmarks at the start; backup
       first; a re-run a no-op; MIGRATIONS runs it after the prayer job.
   --prove breaks each and must be caught. Run by tools/build.js. */
'use strict';
const path = require('path');
const { ROOT, report, main, text } = require('./lib/gen.js');
const { planner } = require('./docket-plan.js');
const { world } = require('./docket-onelist.js');
const { make } = require('./tracks-gen.js');
const PROVE = process.argv.includes('--prove');
const DAY = '2026-11-28', NEXT = '2026-11-29';
const J = f => require(path.join(ROOT, 'data', f));
const keyOf = ctx => t => ctx.todoBase_((String(t == null ? '' : t).toLowerCase().match(/[a-z0-9]+/g) || []).slice(0, 4).join(' '));
const NOT_FATHERS = /Calvin|Aquinas|Schaff|Hapgood|Eusebius|Socrates|Sozomen|Theodoret|Nicaea|Constantinople|Ephesus|Chalcedon|Trullo|Local synods|Apostolic Canons/;
const WISDOM = [['Psalms', 1, 150], ['Proverbs', 1, 31], ['Ecclesiastes', 1, 12], ['Matthew', 5, 7], ['John', 14, 17], ['Romans', 8, 8], ['Romans', 12, 12], ['1 Corinthians', 13, 13],
  ['Ephesians', 6, 6], ['Philippians', 4, 4], ['Colossians', 3, 3], ['Hebrews', 11, 12], ['James', 1, 5], ['1 John', 1, 5]];
const PARADISE = 'fathers/paradise.json';
const FATHERS = ['OR-0016', 'OR-0017', 'OR-0018', 'OR-0019', 'OR-0020', 'OR-0021', 'OR-0022', 'OR-0023'];

/* ---------- (1) THE TRACKS ---------- */
const bix = () => J('bible/index.json').books;
const words = ([f, c]) => J(f).chapters[c].join(' ').split(/\s+/).filter(Boolean).length;
const byId = (T, id) => (T.tracks || []).find(t => t.id === id) || { passages: [] };
const TRACK_RULES = [
  ['Bible in a year: 365 readings, every chapter once, in canonical order', T => { const t = byId(T, 'bible-year'), all = [].concat(...t.passages.map(p => p.parts)).map(x => x.join(':'));
    const want = []; bix().forEach(b => { for (let c = 0; c < b.chapters; c++) want.push('bible/' + b.file + ':' + c); });
    return t.passages.length === 365 && all.length === 1189 && all.join() === want.join() && t.passages.every(p => p.parts.length); }],
  ['Bible in a year: near-equal length (each reading within 0.4 to 1.6 of the mean words, unless one chapter alone)', T => { const t = byId(T, 'bible-year');
    const w = t.passages.map(p => p.parts.reduce((s, x) => s + words(x), 0)), m = w.reduce((a, b) => a + b, 0) / w.length;
    return w.every((x, i) => (x >= 0.4 * m && x <= 1.6 * m) || t.passages[i].parts.length === 1); }],
  ['Wisdom: the owner\'s list, one chapter each, in order, and it loops', T => { const t = byId(T, 'wisdom'), B = bix(), want = [];
    WISDOM.forEach(([b, a, z]) => { const f = B.find(x => x.book === b); for (let c = a; c <= z; c++) want.push('bible/' + f.file + ':' + (c - 1)); });
    return t.loop === true && t.passages.every(p => p.parts.length === 1) && t.passages.map(p => p.parts[0].join(':')).join() === want.join(); }],
  ['Fathers: only Church and Desert Fathers, every chapter of each, one each, in order', T => { let t = byId(T, 'fathers'), W = J('orthodox/index.json').works, want = [];
    FATHERS.forEach(id => { const w = W.find(x => x.id === id); J('orthodox/' + w.file).chapters.forEach((c, n) => want.push('orthodox/' + w.file + ':' + n)); });
    const auth = t.passages.filter(p => p.parts[0][0] !== PARADISE).map(p => W.find(w => 'orthodox/' + w.file === p.parts[0][0]));
    t = { passages: t.passages.filter(p => p.parts[0][0] !== PARADISE) };
    return t.passages.length > 0 && t.passages.every(p => p.parts.length === 1) && auth.every(w => w && !NOT_FATHERS.test(w.author + ' ' + w.title) && w.era !== 'Ecumenical Councils')
      && t.passages.map(p => p.parts[0].join(':')).join() === want.join(); }],
  ['Fathers: then every chapter of Budge\'s Paradise of the Holy Fathers (1907), in its order, one each, after the Church Fathers, each named and linked', T => {
    const t = byId(T, 'fathers'), d = J(PARADISE), at = t.passages.findIndex(p => p.parts[0][0] === PARADISE), tail = t.passages.slice(at);
    return at > 0 && d.chapters.length >= 180 && tail.length === d.chapters.length && tail.every((p, n) => p.parts.length === 1 && p.parts[0][0] === PARADISE && p.parts[0][1] === n
      && p.ref.indexOf(d.chapters[n].say) >= 0 && /^https:\/\/en\.wikisource\.org\/wiki\/The_Paradise\//.test(d.chapters[n].url)); }],
];
const TRACK_BREAKS = [
  ['a chapter dropped', T => { byId(T, 'bible-year').passages[10].parts.pop(); }],
  ['a chapter twice', T => { const p = byId(T, 'bible-year').passages; p[11].parts.unshift(p[10].parts[p[10].parts.length - 1]); }],
  ['364 readings', T => { const p = byId(T, 'bible-year').passages; p[0].parts = p[0].parts.concat(p[1].parts); p.splice(1, 1); }],
  ['lopsided', T => { const p = byId(T, 'bible-year').passages; p[0].parts = p[0].parts.concat(p[1].parts.splice(0, p[1].parts.length - 1), p[2].parts.splice(0, p[2].parts.length - 1)); }],
  ['Wisdom no loop', T => { byId(T, 'wisdom').loop = false; }],
  ['Wisdom a chapter missing', T => { byId(T, 'wisdom').passages.pop(); }],
  ['Calvin among the Fathers', T => { byId(T, 'fathers').passages.push({ ref: 'x', parts: [['orthodox/OR-0024.json', 0]] }); }],
  ['a Paradise chapter dropped', T => { const p = byId(T, 'fathers').passages; p.splice(p.length - 5, 1); }],
  ['two Paradise chapters swapped', T => { const p = byId(T, 'fathers').passages, a = p[p.length - 3]; p[p.length - 3] = p[p.length - 2]; p[p.length - 2] = a; }],
  ['two Paradise chapters in one reading', T => { const p = byId(T, 'fathers').passages; p[p.length - 2].parts.push(p.pop().parts[0]); }],
  ['the Paradise before the Church Fathers', T => { const p = byId(T, 'fathers').passages, k = p.findIndex(x => x.parts[0][0] === 'fathers/paradise.json'); p.unshift(...p.splice(k)); }],
  ['a council among the Fathers', T => { byId(T, 'fathers').passages.unshift({ ref: 'x', parts: [['orthodox/OR-0001.json', 0]] }); }],
];

/* ---------- (2) THE BOOKMARK, as served ---------- */
const constOf = (src, n) => { const m = new RegExp('\\nconst ' + n + ' = .*;\\n').exec(src); if (!m) throw new Error('no ' + n); return m[0]; };
const fnOf = (src, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n').exec(src); if (!m) throw new Error('no ' + n); return m[0]; };
const readerOf = js => new Function(['DK_CYCLE', 'dkOn_', 'dkTrackOf_', 'dkMarks_'].map(n => constOf(js, n)).join('') + fnOf(js, 'dkReading_') + 'return dkReading_;')();
const get = T => f => (f === 'tracks.json' ? T : J(f));
const ITEM = () => ({ title: 'Made-up stepped', repeat: '8h', steps: ['Made-up first', 'Made-up reading'], tracks: ['2@06:00=bible-year', '2@12:00=wisdom', '2@18:00=fathers'], marks: ['bible-year=0', 'wisdom=0', 'fathers=0'] });
function scene(js, T) {
  const P = planner(js, text('js/form.js')), R = readerOf(js), g = get(T), o = {};
  const head = (it, now) => { const b = R(it, 2, now, g); return b.length ? b[0].text : ''; };
  o.none1 = R(ITEM(), 1, DAY + ' 07:00', g).length;
  { const it = ITEM(); o.b0 = head(it, DAY + ' 07:00'); P.dkTick_([it], 0, true, DAY + ' 07:30'); o.bDone = head(it, DAY + ' 07:40'); o.bNext = head(it, NEXT + ' 07:00');
    P.dkTick_([it], 0, true, DAY + ' 08:00'); o.twice = head(it, NEXT + ' 07:00'); P.dkTick_([it], 0, false, DAY + ' 08:10'); o.undone = head(it, NEXT + ' 07:00');
    o.wNoon = head(it, DAY + ' 12:30'); }
  { const it = ITEM(); o.skip = head(it, NEXT + ' 07:00'); o.noon = head(it, DAY + ' 12:30'); o.eve = head(it, DAY + ' 19:00'); o.night = head(it, NEXT + ' 03:00');
    P.dkTick_([it], 0, true, DAY + ' 12:40'); o.noon2 = head(it, NEXT + ' 12:30'); o.morn2 = head(it, NEXT + ' 07:00');
    const w = Object.assign(ITEM(), { marks: ['wisdom=' + byId(T, 'wisdom').passages.length] }); o.wrap = head(w, DAY + ' 12:30'); }
  { const b = R(ITEM(), 2, DAY + ' 07:00', g), t = b.map(x => x.text).join('\n'); o.full = J('bible/01-genesis.json').chapters.slice(0, 3).every(ch => ch.every(v => t.indexOf(v) >= 0));
    const f = R(ITEM(), 2, DAY + ' 19:00', g).map(x => x.text).join('\n'), c1 = J('orthodox/OR-0016.json').chapters[0]; o.fullF = f.indexOf(c1.en) >= 0 && f.indexOf(c1.say) >= 0; }
  return o;
}
const T0 = J('tracks.json'), P0 = byId(T0, 'bible-year').passages, W0 = byId(T0, 'wisdom').passages, F0 = byId(T0, 'fathers').passages;
const has = (s, p) => s.indexOf(p.ref + ' (') >= 0;
const MARK_RULES = [
  ['ticking moves the bookmark one passage on (the passage read stays shown while ticked)', o => has(o.b0, P0[0]) && /^Bible in a year: /.test(o.b0) && has(o.bDone, P0[0]) && has(o.bNext, P0[1])],
  ['not ticking keeps the same passage next time', o => has(o.skip, P0[0])],
  ['a re-tick does not move it twice; an untick in the cycle moves it back', o => has(o.twice, P0[1]) && has(o.undone, P0[0])],
  ['each cycle shows its track: 06:00 Bible in a year, 12:00 Wisdom, 18:00 Fathers (and the night is still 18:00\'s)', o => has(o.noon, W0[0]) && /^Wisdom: /.test(o.noon)
    && has(o.eve, F0[0]) && /^Fathers: /.test(o.eve) && has(o.night, F0[0]) && has(o.wNoon, W0[0])],
  ['a tick moves only the track of its cycle', o => has(o.noon2, W0[1]) && has(o.morn2, P0[0])],
  ['Wisdom loops: after the last, the first again', o => has(o.wrap, W0[0])],
  ['the text is shown in full: every verse of the reading, a Father\'s whole chapter', o => o.full && o.fullF],
  ['only the step the track names shows a reading', o => o.none1 === 0],
];
const MARK_MUTS = [
  ['tick does not move it', s => s.replace('mk[t] = (mk[t] || 0) + 1;', 'mk[t] = mk[t] || 0;')],
  ['moves when not ticked (shown one on)', s => s.replace("Math.max(0, (mk[x.id] || 0) - back)", "Math.max(0, (mk[x.id] || 0) + 1 - back)")],
  ['moves twice', s => s.replace("const c = dkOn_(now), mk = dkMarks_(it), was = String(it.markOn || ''), hit = was.split('=')[0] === c;", "const c = dkOn_(now), mk = dkMarks_(it), was = String(it.markOn || ''), hit = false;")],
  ['untick keeps it', s => s.replace("mk[t] = Math.max(0, (mk[t] || 0) - 1);", '')],
  ['every cycle the first track', s => s.replace("filter(m => m && m[2] === hm)", "filter(m => m && m[2] === DK_CYCLE[0])")],
  ['no loop', s => s.replace('tr.loop ? k % tr.passages.length', 'false ? k % tr.passages.length')],
  ['text cut short', s => s.replace("C.map((v, j) => (j + 1) + ' ' + v).join(' ')", "C.slice(0, 3).map((v, j) => (j + 1) + ' ' + v).join(' ')")],
  ['Father\'s chapter cut', s => s.replace("String(C.en || '')", "String(C.en || '').slice(0, 200)")],
  ['reading not drawn', s => s.replace('.concat(dkReading_(it, n + 1, dkNow_(), dkTrackFile_))', '')],
];
const drawn = js => /\.concat\(dkReading_\(it, n \+ 1, dkNow_\(\), dkTrackFile_\)\)/.test(js);
const markOk = (js, T) => { let o; try { o = scene(js, T); } catch (e) { return false; } return drawn(js) && MARK_RULES.every(([, f]) => { try { return f(o); } catch (e) { return false; } }); };

/* ---------- (3) THE JOB ---------- */
const PRAY = () => [{ name: 'Docket', items: [{ title: 'Made-up prayer', repeat: '8h', steps: ['Made-up one\nnote one', 'Made-up two', 'Made-up reading'] }, { title: 'Made-up other', repeat: '8h' }] }];
function jobScene(ctx0) {
  const w = world(PRAY), k = t => keyOf(w.ctx)(t);
  w.ctx.dkPrayerKeys_ = () => ({ item: [k('Made-up prayer')], steps: [[k('Made-up one')], [k('Made-up two')], [k('nope'), k('Made-up reading')]], gone: [], standing: [] });
  if (ctx0) ctx0(w.ctx);
  const was = w.cell(), r = () => { w.ctx.clearCache(); return w.ctx.docketTracks28NovRun_(); };
  const said = r(), cell = w.cell(), again = r();
  return { said, again, was, cell, cellAgain: w.cell(), c: JSON.parse(cell), backup: w.B.tabs.backup_docket_tracks_28nov };
}
const JOB_RULES = [
  ['the reading step reads Bible in a year at 06:00, Wisdom at 12:00, Fathers at 18:00, each bookmark at the start', m => { const p = m.c.lists[0].items[0];
    return (p.tracks || []).join() === '3@06:00=bible-year,3@12:00=wisdom,3@18:00=fathers' && (p.marks || []).join() === 'bible-year=0,wisdom=0,fathers=0' && p.steps.length === 3 && !m.c.lists[0].items[1].tracks; }],
  ['the backup holds the whole old cell, once; a re-run is a no-op', m => !!m.backup && m.backup.v.length === 1 && m.backup.v[0][1] === m.was && /nothing to do/.test(m.again) && m.cellAgain === m.cell],
];
function run() {
  const bad = [], checks = [], js = text('js/map.js'), acc = text('backend/access.gs');
  checks.push(['(1) data/tracks.json is what tools/tracks-gen.js makes from kinds.json now', () => JSON.stringify(make()) === JSON.stringify(T0)]);
  TRACK_RULES.forEach(([n, f]) => checks.push(['(1) ' + n, () => f(T0)]));
  checks.push(['(1) every break of the tracks caught', () => { const missed = TRACK_BREAKS.filter(([, b]) => { const T = JSON.parse(JSON.stringify(T0)); b(T); return TRACK_RULES.every(([, f]) => { try { return f(T); } catch (e) { return false; } }); });
    if (PROVE || missed.length) console.log('  --prove (1): ' + (TRACK_BREAKS.length - missed.length) + '/' + TRACK_BREAKS.length + ' breaks caught' + (missed.length ? '; missed ' + missed.map(x => x[0]).join(', ') : ''));
    return !missed.length; }]);
  let o = null; try { o = scene(js, T0); } catch (e) { console.log(e.stack); }
  if (!o) checks.push(['(2) the bookmark scenes ran', () => false]);
  else MARK_RULES.forEach(([n, f]) => checks.push(['(2) ' + n, () => f(o)]));
  checks.push(['(2) the stepped item draws its reading (dkSteps_)', () => drawn(js)]);
  checks.push(['(2) every mutation of the bookmark caught', () => { const missed = MARK_MUTS.filter(([, mu]) => { const s2 = mu(js); return s2 === js || markOk(s2, T0); });
    if (PROVE || missed.length) console.log('  --prove (2): ' + (MARK_MUTS.length - missed.length) + '/' + MARK_MUTS.length + ' breaks caught' + (missed.length ? '; missed ' + missed.map(x => x[0]).join(', ') : ''));
    return !missed.length; }]);
  let m = null; try { m = jobScene(); } catch (e) { console.log(e.stack); }
  if (!m) checks.push(['(3) the job ran', () => false]);
  else {
    JOB_RULES.forEach(([n, f]) => checks.push(['(3) ' + n, () => f(m)]));
    checks.push(['(3) every break of the job caught', () => { const more = [x => { x.backup = null; }, x => { x.cellAgain = 'x'; }, x => { x.c.lists[0].items[0].tracks = ['2@06:00=bible-year']; }, x => { x.c.lists[0].items[0].marks = ['bible-year=4']; }]
      .filter(b => { const x = Object.assign({}, m, { c: JSON.parse(m.cell) }); b(x); return JOB_RULES.every(([, f]) => { try { return f(x); } catch (e) { return false; } }); });
      let wrong = false; try { const x = jobScene(c => { const K = c.dkPrayerKeys_(); c.dkPrayerKeys_ = () => Object.assign({}, K, { steps: K.steps.slice(0, 2) }); }); wrong = JOB_RULES.every(([, f]) => f(x)); } catch (e) { wrong = false; }
      if (PROVE || more.length || wrong) console.log('  --prove (3): ' + (5 - more.length - (wrong ? 1 : 0)) + '/5 breaks caught');
      return !more.length && !wrong; }]);
    checks.push(['(3) no Prayer of steps: it throws, nothing changed', () => { const w = world(() => [{ name: 'Docket', items: [{ title: 'Made-up prayer', repeat: '8h' }] }]), k = t => keyOf(w.ctx)(t), was = w.cell();
      w.ctx.dkPrayerKeys_ = () => ({ item: [k('Made-up prayer')], steps: [[k('x')]], gone: [], standing: [] }); let threw = false; try { w.ctx.docketTracks28NovRun_(); } catch (e) { threw = true; }
      return threw && w.cell() === was && !w.B.tabs.backup_docket_tracks_28nov; }]);
  }
  checks.push(['(3) MIGRATIONS runs docket-tracks-28nov after docket-prayer-28nov, retried', () => { const a = acc.indexOf("{ id: 'docket-prayer-28nov',"), b = acc.indexOf("{ id: 'docket-tracks-28nov',");
    return a > 0 && b > a && /\{ id: 'docket-tracks-28nov',\s*retry: true,[\s\S]*?run: \(\) => docketTracks28NovRun_\(\) \}/.test(acc); }]);
  checks.forEach(([name, f]) => { let good = false; try { good = f(); } catch (x) { good = false; } if (!good) bad.push(name); });
  console.log('docket-tracks: ' + checks.length + ' rules (' + T0.tracks.map(t => t.name + ' ' + t.passages.length).join(', ') + '; the bookmark; the job' + (m ? ': ' + m.said : '') + '); ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  report('docket-tracks', bad, 'reading-track rule(s) broken');
  return { n: checks.length, bad: bad.length };
}
module.exports = { run };
main(module, run);
