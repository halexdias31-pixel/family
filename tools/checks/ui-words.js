/* @family. — tools/checks/ui-words.js NO UI WORD TYPED IN THE PAGE'S CODE (owner, 25 Dec, owner.json Model and tasks: the site speaks one
   language-free meaning layer; English, Portuguese and every other language are views of it, never hand-typed word by word): a word the page
   shows (a quoted literal starting with a capital, letters and spaces only) written in a hand-made js/*.js file is counted; each is said by its
   key in settings.json words (text_, sayRaw_) instead. Not a UI word: one compared (=== a value a source stores, a key's name), a named
   constant's value (NAME = 'Summer', a source's own series name) and a stored field's value (active: 'True'). Comments are not code; the
   word files are out of scope, and generated files are not tracked. A ratchet (1: js/games.js's Flappy Bird canvas label, the games' own file; lower it when that reads the task's title as the other boards do), with tools/checks/js-literals.js (colours and sizes) and the words
   total (tools/checks/schema.js). Planted: a typed fallback title; a typed word on a pill. because: owner */
'use strict';
const MAX = 1, OUT_OF_SCOPE = /^js\/(?:kinds|settings|words-lang|words)\.js$/, SHOWN = /\b(?:text|title|label|placeholder|say|html|alt)\s*:\s*$/;
const LIT = /(['"`])([A-Z][a-z]+(?: [A-Za-z]+)*)\1/g;
const PLANTS = {
  fallback: (f, s) => f === 'js/shared-time.js' ? s + "\nconst planted_ = it => String(it.title || '') || 'Nameless';" : s,
  pill: (f, s) => f === 'js/view.js' ? s + "\nconst plantedPill_ = () => pill_('choice', { text: 'Choose' });" : s,
};
function typed(f, s) { const out = [];
  s.replace(require('../lib/gen.js').COMMENT_RE, m => m.replace(/[^\n]/g, ' ')).split('\n').forEach((l, i) => { let m; LIT.lastIndex = 0; if (/^\s*\/\//.test(l)) return; /* a line comment */
    while ((m = LIT.exec(l))) { const before = l.slice(0, m.index), after = l.slice(m.index + m[0].length);
      if (/(?:===|!==|==|!=)\s*$/.test(before) || /^\s*(?:===|!==|==|!=)/.test(after)) continue; /* compared: a value a source stores */
      if (/\b[A-Z][A-Z0-9_]*\s*=\s*$/.test(before)) continue; /* a named constant's value */
      if (/\[[^\]]*$/.test(before)) continue; /* part of a key read (x[part + 'In']) */
      if (/\b\w+\s*:\s*$/.test(before) && !SHOWN.test(before) && !/\?[^:]*$/.test(before)) continue; /* a stored field's value, not a ternary's */
      out.push(f + ':' + (i + 1) + ' ' + m[0]); } });
  return out; }
function count(read, files, plant) {
  return [].concat(...files.filter(f => /^js\/[\w-]+\.js$/.test(f) && !OUT_OF_SCOPE.test(f)).map(f => typed(f, (PLANTS[plant] || ((f, s) => s))(f, read(f))))); }
module.exports = { fail: 'a word the page shows is typed in its code: say it by its key in settings.json words', pass: 'every word the page shows comes from the words, none typed in js/',
  run: (read, tracked, plant) => { const c = count(read, tracked || [], plant && plant.p); return c.length > MAX ? [c.length + ' typed (at most ' + MAX + ')'].concat(c.slice(0, 20)) : []; },
  breaks: [{ what: 'a typed fallback title', p: 'fallback' }, { what: 'a typed word on a pill', p: 'pill' }] };
