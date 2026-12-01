#!/usr/bin/env node
/* @step fast — the owner's Docket drawn in jsdom from a made-up owner shaped like the real one (owner, 30 Nov: "I open Docket and see nothing"); empty fails the build */
/* @family. — tools/docket-render.js THE DOCKET DRAWS (owner, 30 Nov: "I open Docket and see nothing"). The real app, as index.html's FILES load it,
   in jsdom, signed in as the owner, the backend answered with a made-up owner's Docket shaped like the real one (repeating lines with steps and a
   reading plan, one rule per rotating list, a timed weekly event, one-offs with and without dates, the day's divisions, a lesson he teaches).
   Fails if Find offers no Docket card, if the card draws nothing, or if a line or the lesson is missing from it. Run by tools/build.js. because: lawful */
'use strict';
const { JSDOM, VirtualConsole } = require('jsdom');
const { text, report, main } = require('./lib/gen.js');
const NOW = Date.UTC(2026, 11, 1, 8, 0);
const ITEMS = [
  { title: 'Made-up morning', repeat: '8h', before: ['*', 'one-offs'], minutes: 5, steps: ['Step one\nits note', 'Read\nfrom the plan'], tracks: ['2@06:00=plan-a'], marks: ['plan-a=0'] },
  { title: 'Glass of water', repeat: '8h', group: 'meal', minutes: 1, before: ['one-offs'] },
  { title: 'Food', repeat: '8h', of: '*', rotate: 'food', minutes: 30, group: 'meal', picks: ['Rice'] },
  { title: 'Exercise', repeat: '8h', of: '*', rotate: 'exercise', minutes: 32, place: 'home' },
  { title: 'Laundry', repeat: '8h', runs: 50, minutes: 5, stay: true, place: 'home', from: '09:00', until: '21:00' },
  { title: 'Made-up essay', date: '2026-12-04', until: '23:59', minutes: 360 },
  { title: 'Made-up call', note: 'a made-up note' },
  { title: 'Made-up weekly', minutes: 150, place: 'out', start: '2026-11-29T09:30', rrule: 'FREQ=WEEKLY;BYDAY=SU' }];
const TODO = JSON.stringify({ v: 1, cycle: ['06:00', '12:00', '18:00'], lists: [{ name: 'Docket', items: ITEMS }],
  plans: [{ id: 'plan-a', name: 'Made-up plan', loop: true, parts: [['made-up/none.json', 0, 2]] }] });
const POOLS = { food: { spec: { list: 'food', by: 'group', share: 'styles', any: 'any', lead: 'Protein', first: 'breakfast' },
    rows: [{ name: 'Eggs', group: 'Protein', styles: 'breakfast,bowl' }, { name: 'Rice', group: 'Carbs', styles: 'bowl' }, { name: 'Oats', group: 'Carbs', styles: 'breakfast' }] },
  exercise: { spec: { list: 'exercise', by: 'group' }, rows: [{ name: 'Push-ups', group: 'push', place: 'home' }, { name: 'Squats', group: 'legs', place: 'home' }] } };
const LESSONS = [{ id: 'L-made-up', title: 'Lesson', learner: 'Made-up Learner', as: 'admin', start: '2026-11-30T09:30', rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  minutes: 180, dates: ['2026-12-01T09:30', '2026-12-02T09:30'] },
  /* a lesson whose learners vary each week, as the server sends it to the owner (who, came, seat prices, rdate/moved lists) */
  { id: 'L-made-up-we', title: 'Lesson', learner: 'Made-up Sibling A, Made-up Sibling B', tutor: 'Made-up Owner', as: 'admin', start: '2026-12-02T18:30', rrule: 'FREQ=WEEKLY;BYDAY=WE', rdate: [], exdate: [], moved: [],
    varies: true, kind: 'lesson', minutes: 60, dates: ['2026-12-02T18:30', '2026-12-09T18:30'], term: 'from 02/12/2026', from: '2026-11-30', end: '', tutorId: 'P-OWNER', learnerId: 'P-A',
    learners: ['P-A', 'P-B'], payerId: 'P-P', through: '@family', placeId: '', venue: '', room: '', meet: '', paid: {}, totalPence: 1000, perLessonPence: 100, came: {}, seatPence: [70, 100],
    who: [{ id: 'P-A', name: 'Made-up Sibling A' }, { id: 'P-B', name: 'Made-up Sibling B' }], swaps: { 'P-A': [], 'P-B': [] } }];
const tick = ms => new Promise(o => setTimeout(o, ms));
async function one(who, bad) {
  const html = text('index.html').replace(/<script[\s\S]*?<\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.org/', virtualConsole: new VirtualConsole() });
  const w = dom.window;
  w.eval('const __D = Date; Date = class extends __D { constructor(...a) { if (a.length) super(...a); else super(' + NOW + '); } static now() { return ' + NOW + '; } };');
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.scrollTo = () => {}; w.scrollBy = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.requestAnimationFrame = cb => w.setTimeout(() => cb(Date.now()), 0);
  w.localStorage.setItem('familyUser', JSON.stringify(who.user));
  const reply = t => ({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(t)), json: () => Promise.resolve(t) });
  const payload = JSON.parse(text('tools/lib/payload.json'));
  payload.features = [...new Set((payload.features || []).concat(['profile:save', 'todo:save']))];
  w.fetch = (u, o) => {
    if (o && o.body) { let b = {}; try { b = JSON.parse(o.body); } catch (e) { b = {}; }
      if (b.action === 'docketImport') return Promise.resolve(reply({ success: true, todo: who.todo, base: 'made-up', pools: POOLS, leads: {} }));
      if (b.action === 'lessons') return Promise.resolve(reply({ success: true, lessons: who.lessons }));
      return Promise.resolve(reply({ success: true })); }
    const f = /(data\/[a-z0-9_\-\/]+\.json)/.exec(String(u));
    if (f) { let j = null; try { j = JSON.parse(text(f[1])); } catch (e) { j = null; } return Promise.resolve(reply(j)); }
    return Promise.resolve(reply(payload));
  };
  const errs = [];
  w.console.error = (...a) => errs.push(a.join(' ').slice(0, 200)); w.console.warn = () => {}; w.console.log = () => {};
  const m = /window\.FILES\s*=\s*\[([\s\S]*?)\]/.exec(text('index.html'));
  const src = (m ? [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]) : []).map(n => text('js/' + n + '.js')).join('\n');
  try { w.eval(src + '\n;window.__ev=function(s){return eval(s);};'); } catch (e) { bad.push('the app does not load: ' + e.message); }
  await tick(1500);
  const ev = s => { try { return w.__ev(s); } catch (e) { return { threw: e.message }; } };
  const say = m => bad.push(who.name + ': ' + m);
  if (ev("may_('owner')") !== who.owner) say('may_(owner) is not ' + who.owner);
  if (ev('DK.fresh') !== true) say('the Docket was never read fresh (' + JSON.stringify(ev('DK.say')) + ')');
  const items = ev('dkItems_().map(x => x.kind)');
  if (!Array.isArray(items) || items.indexOf('docket') < 0) say('Find offers no Docket card: ' + JSON.stringify(items));
  ev('dkLessonsFetch_()'); await tick(500);
  /* BOOK A LESSON (owner, 1 Dec): a grown-up's Docket opens its booking form, a tutor's free hours offered. */
  if (who.books) { ev("DKB.open = true; DKB.tutor = dkbTutors_()[0] && dkbTutors_()[0].title"); }
  const card = ev('dkCard_()'), words = typeof card === 'string' ? card.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : '';
  if (!words.trim()) say('the Docket card draws nothing: ' + JSON.stringify(card).slice(0, 200));
  else who.sees.forEach(t => { if (words.indexOf(t) < 0) say('the Docket card does not show "' + t + '"'); });
  (who.never || []).forEach(t => { if (words.indexOf(t) >= 0) say('the Docket card shows "' + t + '"'); });
  if (who.books && !/data-dkb="at"[^>]*>[\s\S]*?<option value="\d{4}-/.test(String(card))) say('Book a lesson offers no free time of the tutor');
  await tick(2000); w.close();
  return words;
}
const PARENT_TODO = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'Made-up parent task' }] }] });
const PARENT_LESSON = [{ id: 'L-made-up-p', title: 'Lesson', learner: 'Made-up Child', tutor: 'Made-up Tutor', as: 'payer', start: '2026-12-02T16:00', rrule: 'FREQ=WEEKLY;BYDAY=WE',
  minutes: 60, dates: ['2026-12-02T16:00'], perLessonPence: 3000, totalPence: 3000, term: 'from 02/12/2026' }];
const VIEWERS = [
  { name: 'owner', owner: true, todo: TODO, lessons: LESSONS, user: { name: 'Made-up Owner', personId: 'P-OWNER', role: 'Admin', roles: ['admin', 'tutor'], owner: true, token: 'made-up', todo: TODO },
    sees: ['Made-up morning', 'Step one', 'Glass of water', 'Eggs', 'Push-ups', 'Laundry', 'Made-up essay', 'Made-up call', 'Made-up weekly', 'Made-up Learner', 'Made-up Sibling A'] },
  { name: 'parent', owner: false, books: true, todo: PARENT_TODO, lessons: PARENT_LESSON, user: { name: 'Made-up Parent', personId: 'P-PARENT', role: 'Parent', roles: ['client'], token: 'made-up', todo: PARENT_TODO, children: ['Made-up Child'] },
    sees: ['Made-up parent task', 'Made-up Child', 'Book a lesson'], never: ['Made-up morning'] }];
async function run() {
  const bad = [], said = [];
  for (const v of VIEWERS) said.push(v.name + ' ' + (await one(v, bad)).trim().split(' ').length);
  report('docket-render', bad, 'Docket drawing failure(s)');
  console.log('docket-render: every Docket draws (' + said.join(', ') + ' words)');
}
module.exports = { run };
main(module, run);
module.exports.io = { reads: ['index.html#files', 'js/**', 'tools/lib/payload.json', 'data/**'], writes: [] };
