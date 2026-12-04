#!/usr/bin/env node
/* @family. — tools/lesson-life.js A LESSON'S REPEAT, CANCEL AND END ARE PARTS OF THE ONE THING (owner, 4 Dec; docs/owner-queue.md "Patches to
   unify"): a plain daily or weekly repeat is the row's time `every` (day parts, as a Docket task's), any other rrule kept as said; the
   end is the row's time `end` and its agreement holds none of its own; one cancel door (lessonCancel, a one-tap toggle of `exdate` through
   lessonPut_, with one events_log record) and one end door (lessonEnd, the same); no child may cancel or end, and neither door sends money.
   `--prove` breaks each rule on a copy and fails unless caught; every thing said once. because: site.holds+should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function sources() {
  return { st: rd('backend/store-lessons.gs'), pb: rd('backend/post-booking.gs'), sh: rd('js/shared-things.js'),
    actions: JSON.parse(rd('data/settings/kinds-posts/actions.json')), viewers: JSON.parse(rd('data/settings/kinds-cells/lessons.json')).viewers };
}
/* THE STORE'S PURE PARTS, from a (maybe broken) copy of its source. */
function pure(s) {
  const p = s.st.slice(s.st.indexOf('/* ---------- PURE'), s.st.indexOf('/* ---------- WHERE THEY ARE READ'));
  try {
    return new Function('S', s.sh + '\nconst jsonOr_ = (v, d) => { const x = thingJson_(v); return x === undefined ? d : x; };\nconst agreementIdOf_ = l => "A-" + S(l);\n' + p +
      '; return { lessonThingsPure_, lessonJoinPure_, sameDeepPure_ };')(v => (v === undefined || v === null ? '' : String(v)));
  } catch (e) { return null; }
}
const fn = (src, name) => (new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(src) || [''])[0];
const LS = { id: 'L-x', start: '2026-12-09T18:00', minutes: 60, end: '2027-07-20', tutorId: 'T', learnerId: 'C', payerId: 'A', exdate: [], agreement: { set: ['A', 'T'], totalPence: 3000 } };

const RULES = [
  { id: 'repeat', say: "a plain repeat is the row's time `every`; any other rrule kept as said",
    bad: s => { const P = pure(s); if (!P) return ['store-lessons.gs: its pure part does not run'];
      const out = [];
      [['FREQ=WEEKLY', true], ['FREQ=DAILY;INTERVAL=3', true], ['FREQ=WEEKLY;INTERVAL=2', true], ['FREQ=WEEKLY;BYDAY=MO,WE', false], ['RRULE:FREQ=WEEKLY', false]].forEach(([rr, plain]) => {
        const ls = Object.assign({}, LS, { rrule: rr }), r = P.lessonThingsPure_(ls, ['T']), t = JSON.parse(r[0].time || '{}'), f = JSON.parse(r[0].fields);
        if (plain !== !!t.every || plain === ('rrule' in f)) out.push(rr + (plain ? ' is not held as time.every' : ' is not kept as said'));
        if (!P.sameDeepPure_(P.lessonJoinPure_(r[0], r[1]), ls)) out.push(rr + ' does not read back');
      });
      return out; } },
  { id: 'end', say: "the end is the row's time `end`, said once (the agreement holds none)",
    bad: s => { const P = pure(s); if (!P) return ['store-lessons.gs: its pure part does not run'];
      const r = P.lessonThingsPure_(LS, ['T']);
      return (JSON.parse(r[0].time || '{}').end === LS.end ? [] : ['the end is not in the time']).concat(/"end"/.test(r[0].fields + r[1].fields) ? ['the end is held twice'] : []); } },
  { id: 'cancel', say: 'one cancel door: lessonCancel toggles exdate through lessonPut_ and keeps a record',
    bad: s => { const f = fn(s.pb, 'postLessonCancel_'), out = [];
      if (!s.actions.some(a => a.name === 'lessonCancel' && a.handler === 'postLessonCancel_')) out.push('actions.json: no lessonCancel');
      if (!/ls\.exdate = back \?/.test(f) || !/lessonPut_\(ls\)/.test(f)) out.push('postLessonCancel_ does not toggle exdate through lessonPut_');
      if (!/lessonRecord_\(/.test(f)) out.push('postLessonCancel_ keeps no record');
      s.actions.filter(a => /lesson/i.test(a.name) && /cancel|skip/i.test(a.name) && a.name !== 'lessonCancel').forEach(a => out.push('a second cancel door: ' + a.name));
      return out; } },
  { id: 'endDoor', say: 'one end door: lessonEnd sets end through lessonPut_ and keeps a record',
    bad: s => { const f = fn(s.pb, 'postLessonEnd_');
      return (s.actions.some(a => a.name === 'lessonEnd' && a.handler === 'postLessonEnd_') ? [] : ['actions.json: no lessonEnd'])
        .concat(/ls\.end = end/.test(f) && /lessonPut_\(ls\)/.test(f) && /lessonRecord_\(/.test(f) ? [] : ['postLessonEnd_ does not set end through lessonPut_ with a record']); } },
  { id: 'child', say: 'no child cancels or ends, and neither door sends money to one',
    bad: s => ['cancel', 'end'].filter(k => !Array.isArray(s.viewers[k]) || s.viewers[k].some(v => /child|learner/.test(v))).map(k => 'viewers.' + k + ' lets a child')
      .concat(['postLessonCancel_', 'postLessonEnd_'].filter(n => !/lessonForViewerPure_\(res/.test(fn(s.pb, n))).map(n => n + ' sends the lesson unfiltered')) },
];
function faults(s) { const out = []; RULES.forEach(r => r.bad(s).forEach(b => out.push(r.id + ' (' + r.say + '): ' + b))); return out; }

const BREAKS = {
  repeat: s => { s.st = s.st.replace('if (every) { time.every = every; delete o.rrule; }', ''); },
  end: s => { s.st = s.st.replace('if (end !== undefined) time.end = end;', 'if (end !== undefined) o.end = end;'); },
  cancel: s => { s.actions.push({ name: 'lessonSkip', handler: 'x' }); },
  endDoor: s => { s.pb = s.pb.replace("lessonRecord_(me.person_id, 'lesson', 'end'", "(me.person_id, 'lesson', 'end'"); },
  child: s => { s.viewers.cancel.push('child'); },
};
function prove(base) {
  const missed = [];
  Object.keys(BREAKS).forEach(id => { const s = JSON.parse(JSON.stringify(base)); BREAKS[id](s); if (!faults(s).some(f => f.indexOf(id + ' ') === 0)) missed.push(id); });
  if (missed.length) throw new Error('lesson-life --prove: not caught: ' + missed.join(', '));
  console.log('lesson-life --prove: every break caught (' + Object.keys(BREAKS).length + ')');
}

if (require.main === module) {
  const s = sources();
  if (process.argv.includes('--prove')) prove(s);
  const f = faults(s);
  if (f.length) { console.error('lesson-life: ' + f.length + ' fault(s):\n  ' + f.join('\n  ')); process.exit(1); }
  console.log("lesson-life: a lesson's repeat, cancel and end are parts of the one thing, each said once, with one door each");
}
module.exports = { faults, RULES };
// @check --prove (tools/check.js runs it in CI)
