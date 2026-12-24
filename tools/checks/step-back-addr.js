/* @family. — tools/checks/step-back-addr.js THE ADDRESS STEPS BACK WITH THE PATH (sweep run 51494072052, 24 Dec: Info cards › GCSE English
   Language › Sentence Structure drew nothing, its card's words not come from the backend; the path stepped back, the address kept the topic,
   so the path showed 4 under an address of 5 and the topic row was offered again: path-lost, choice-again, no-op-choice).
   Run: the no-empty-door step back (js/shell.js paintPath_, the line after `!said`) and pathAddr_, taken from the source, are run on a path of
   chosen steps, and on one ending in a step the Finder passed by itself; the address after must name exactly the chosen steps left on the path.
   Planted: the step back taking the step from the path alone. because: site.form (the path is the address) */
'use strict';
function run(read, tracked, b) {
  let s = read('js/shell.js'); const out = [];
  if (b && b.p === 'path-only') s = s.replace(/STUFF\.filters\.pop\(\); if \(STUFF\.base\.length > STUFF\.filters\.length\) STUFF\.base\.length = STUFF\.filters\.length;/, 'STUFF.filters.pop();');
  const back = /!said && STUFF\.filters\.length && [^\n]*?\) \{ (STUFF\.filters\.pop\(\);[^\n]*?)return paintPath_\(\); \}/.exec(s);
  const addr = /^function pathAddr_\(\) \{[^\n]*\}$/m.exec(s);
  if (!back) return ['js/shell.js: the no-empty-door step back (STUFF.filters.pop() … return paintPath_()) was not found'];
  if (!addr) return ['js/shell.js: pathAddr_ was not found'];
  const ANY_ = '\u2217';
  const tryIt = (base, auto, why) => {
    const STUFF = { base: base.map(([detail, value]) => ({ detail, value })) }; STUFF.filters = STUFF.base.slice().concat(auto.map(([detail, value]) => ({ detail, value })));
    let a; try { a = new Function('STUFF', 'URLSearchParams', addr[0] + '\n' + back[1] + '\nreturn pathAddr_();')(STUFF, URLSearchParams); } catch (e) { out.push('the step back could not run: ' + e.message); return; }
    const p = new URLSearchParams(); STUFF.filters.filter((f, i) => i < STUFF.base.length).forEach(f => p.append(f.detail, f.value));
    const want = p.toString() ? '#' + p.toString() : '';
    const held = [...new URLSearchParams(a.slice(1))].length, onPath = STUFF.filters.filter((f, i) => i < STUFF.base.length).length;
    if (a !== want || held !== onPath) out.push(why + ': after the step back the address is ' + JSON.stringify(decodeURIComponent(a)) + ' (' + held + ' choices), the path holds ' + onPath);
  };
  const chosen = [['type', 'Task'], ['category', 'Info cards'], ['subject', 'English Language'], ['book', 'GCSE English Language'], ['topic', 'Sentence Structure']];
  tryIt(chosen, [], 'a chosen step that drew nothing');
  tryIt(chosen.slice(0, 4), [['keyStage', ANY_]], 'a step the Finder passed by itself');
  return out;
}
module.exports = { run, fail: 'the Finder stepped back on the path but not in the address', pass: 'a step taken back leaves the address too',
  breaks: [{ what: 'the step back taking the step from the path alone', p: 'path-only' }] };
