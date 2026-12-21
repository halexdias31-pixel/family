/* @family. — tools/checks/path-once.js ONE MEANING, ONE STEP ON THE PATH (owner, 21 Dec: "Task › Questions › … › Question › Iteration"):
   the Finder's path draws a tag only when its words are new (js/shell.js pathOnce_, derived from the words, no hand list). Read: the path
   is filtered by pathOnce_; Run: pathOnce_ and meaning_, taken from the source, are tried on real paths (a plural and its singular, any
   activity beside a value of the same word) and every tag a path keeps says something no earlier tag said.
   Planted: the path drawn unfiltered; a meaning that ignores plurals. because: word:word */
'use strict';
const PATHS = [['@f.', 'Task', 'Questions', 'Maths', '1st Class Maths', 'KS4', 'Question', 'Iteration'], ['Task', 'Videos', 'Video', 'Maths'], ['Task', 'Tools', 'Tool'], ['Task', 'Questions', 'Mark scheme']];
function run(read, tracked, b) { const plant = b && b.p;
  const out = []; let s = read('js/shell.js');
  if (plant === 'raw') s = s.replace('.filter(pathOnce_()))', ')');
  if (plant === 'plural') s = s.replace(".replace(/(es|s)$/, '')", '');
  if (!/STUFF\.filters\.map\([\s\S]{0,4000}?\.filter\(pathOnce_\(\)\)\)/.test(s)) out.push('the path is drawn without pathOnce_ (a meaning can show twice)');
  const src = ['meaning_', 'pathOnce_'].map(n => (new RegExp('^const ' + n + ' = .*$', 'm').exec(s) || [''])[0]).join('\n');
  let once; try { once = new Function(src + '\nreturn pathOnce_;')(); } catch (e) { return out.concat(['pathOnce_ could not be read: ' + e.message]); }
  const m = t => t.toLowerCase().replace(/(es|s)$/, '');
  PATHS.forEach(p => { const kept = p.map(t => '<button>' + t + '</button>').filter(once()).map(h => h.replace(/<[^>]*>/g, ''));
    const seen = new Set(); kept.forEach(t => { if (seen.has(m(t))) out.push('the path "' + kept.join(' › ') + '" says "' + t + '" twice'); seen.add(m(t)); });
    if (kept.length < new Set(p.map(m)).size) out.push('the path "' + p.join(' › ') + '" lost a step that was new'); });
  return out;
}
module.exports = { run, fail: 'a Finder path shows one meaning twice', pass: 'every path tag says something new',
  breaks: [{ what: 'the path drawn unfiltered', p: 'raw' }, { what: 'a meaning blind to plurals', p: 'plural' }] };
