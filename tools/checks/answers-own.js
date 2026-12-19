/* @family. — tools/checks/answers-own.js EACH PERSON'S ANSWERS ARE THEIRS ALONE (owner.json decisions, 9 Dec): no parent, carer or tutor is sent
   another person's answers. Run, not read: backend/doget.gs submissionsBuild_ over made-up attempts of two people. because: should.private+persons */
'use strict';
const helpOf = dg => [/const entryKey_ = [^\n]*\n/, /const entryOf_ = [^\n]*\n/, /const ENTRY_GONE_ = [^\n]*\n/].map(r => (r.exec(dg) || [''])[0]).join(''); /* the helpers submissionsBuild_ reads */
const vm = require('vm'), BUILD_RE = /function submissionsBuild_\(pid\) \{[\s\S]*?\n}\n/;
function faults(read, plant) {
  const out = [];
  let dg = read('backend/doget.gs');
  if (plant === 'relation') dg = dg.replace("    if (!who || !k || key(who) !== key(pid)) return;\n", "    if (!who || !k || (key(who) !== key(pid) && !acceptedChildren(pid).some(c => key(c.person_id) === key(who)))) return;\n");
  if (plant === 'summary') dg = dg.replace("  return { mine: land(mine), entries };\n}", "  const people = {}; attemptsAll_().forEach(x => { people[x.who] = (people[x.who] || 0) + 1; });\n  return { mine: land(mine), entries, people };\n}");
  const m = BUILD_RE.exec(dg), f = /function submissionsFor_\(me\) \{[\s\S]*?\n}\n/.exec(dg);
  if (!m || !f) return ['backend/doget.gs has no submissionsBuild_(pid) or submissionsFor_ (whose answers a viewer is sent)'];
  if (/people|isAdmin|whoMay_/.test(f[0])) out.push('submissionsFor_ sends an admin a summary of others\' attempts');
  if (/acceptedChildren|bookedCircles_|childrenOf|kids/.test(f[0])) out.push('submissionsFor_ sends answers of people the viewer is related to (a child, a student)');
  if (/submissionsKidsOf_/.test(dg)) out.push('backend/doget.gs still names whose work else a viewer may read (submissionsKidsOf_)');
  const S = v => (v == null ? '' : String(v).trim());
  const c = vm.createContext({ S, key: v => S(v).toLowerCase(), qAliasKey_: k => k, qAliasMine_: m => m, QALIAS: {}, submissionKey_: k => k,
    acceptedChildren: id => (id === 'P1' ? [{ person_id: 'P2' }] : []),
    attemptsAll_: () => [{ who: 'P1', key: 'q1', typed: 'a', got: 'right', when: 1, came: 1, id: 'x1' }, { who: 'P2', key: 'q2', typed: 'b', got: 'wrong', when: 2, came: 2, id: 'x2' }] });
  try { vm.runInContext(helpOf(dg) + m[0] + 'this.b = submissionsBuild_;', c); const o = c.b('P1'), all = JSON.stringify(o);
    if (!o.mine || !o.mine.q1) out.push('a person is not sent their own answer');
    if (Object.keys(o).some(k => k !== 'mine' && k !== 'entries')) out.push('an attempts summary of other people is sent (' + Object.keys(o).filter(k => k !== 'mine' && k !== 'entries').join(', ') + ')');
    if (all.indexOf('q2') !== -1) out.push('a relation grants sight of someone else\'s answers (a parent is sent a child\'s answer)');
  } catch (e) { out.push('submissionsBuild_ does not run: ' + e.message); }
  /* A STORED ANSWER IS THE CHILD'S ALONE, RUN (19 Dec, owner: "only a child can see their stored answers"; the backend in tools/lib/backend-vm.js,
     its stored kind `answer` as the build lays it on, schema.json sees.audience.stored): the child sees it; a parent, a tutor and the owner do not */
  { let r; try { const B = require('../lib/backend-vm.js').load({ at: true });
      r = JSON.parse(B.$(`(() => { const spec0 = taskKind_("answer"); if (!spec0) return JSON.stringify({ error: "no stored answer kind" });
        const spec = ${plant === 'widen' ? 'Object.assign({}, spec0, { see: { who: "signedIn" } })' : 'spec0'}, row = { person_id: "PK", learner_id: "PK", made_by: "PK", answer: "7" }, v = id => ({ id, row: { person_id: id } });
        return JSON.stringify({ child: taskMaySee_(spec, row, v("PK")), parent: taskMaySee_(spec, row, v("PP")), tutor: taskMaySee_(spec, row, v("PT")), owner: taskMaySee_(spec, row, Object.assign(v("PO"), { admin: true, site: true })) }); })()`)); } catch (e) { r = { error: e.message }; }
    if (r.error) out.push('the stored answer kind does not load: ' + r.error);
    else { if (!r.child) out.push('a child does not see their own stored answer');
      ['parent', 'tutor', 'owner'].forEach(w => { if (r[w]) out.push('a ' + w + ' sees a child\'s stored answer'); }); } }
  return out;
}
module.exports = {
  BUILD_RE, helpOf,
  fail: 'a person is sent someone else\'s answers (a parent a child\'s, a tutor a student\'s), or not their own',
  pass: 'each person is sent their own answers and nobody else\'s',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'a relation grants sight of someone\'s answers', p: 'relation' }, { what: 'an attempts summary of others', p: 'summary' }, { what: 'a stored answer open to every account', p: 'widen' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('answers-own: ' + x)); console.log('answers-own: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
