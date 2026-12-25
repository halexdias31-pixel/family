/* @family. — tools/checks/any-word.js THE CHOICE MEANING ANY IS 'Any' (owner, 25 Dec, owner.json "Killing arbitrariness"): taken from the
   language's word source like every other word (settings.json words `any`, each language its own), never typed in code; js/shell.js anyPill_
   and js/view.js's form row say it by that word. No "Does not matter" is left in the words or said by code.
   Planted: the old words back; anyPill_ saying its own text. because: should.word */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let S = read('data/settings/settings.json'), sh = read('js/shell.js'), vw = read('js/view.js');
  if (p === 'old') S = S.replace('"any": "Any",', '"doesnt-matter": "Does not matter",');
  if (p === 'typed') sh = sh.replace("text: sayRaw_({ w: 'any' }) }", "text: 'Any' }");
  let W; try { W = JSON.parse(S).words.value; } catch (e) { return ['settings.json does not parse: ' + e.message]; }
  if (W.words.any !== 'Any') out.push('settings.json words: `any` is not "Any" (' + W.words.any + ')');
  (W.languages || []).forEach(l => { const T = (W.translations || {})[l] || null; if (T && T['doesnt-matter']) out.push(l + ': "Does not matter" kept'); });
  if (/Does not matter/.test(JSON.stringify(W.words)) || 'doesnt-matter' in W.words) out.push('settings.json words: "Does not matter" kept');
  const pill = (/^const anyPill_ = [^\n]*/m.exec(sh) || [''])[0], C = { pill_: (is, o) => o.text, sayRaw_: o => '<' + o.w + '>', ANY_: '\u2217' };
  try { vm.runInNewContext(pill + '; this.r = anyPill_({ detail: "subject" });', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== '<any>') out.push('js/shell.js anyPill_ does not say the word `any` from the words: ' + C.r);
  if (/w: 'doesnt-matter'/.test(sh + vw)) out.push('code says "doesnt-matter"');
  return out;
}
module.exports = { run, fail: 'the choice meaning any is not the word Any from the words', pass: 'the choice meaning any says Any, from the language\'s words',
  breaks: [{ what: 'Does not matter back in the words', p: 'old' }, { what: 'anyPill_ typing its own text', p: 'typed' }] };
