/* @family. — tools/checks/link-lang.js AN ADDRESS IS ONE LANGUAGE (live walk, 25 Dec: a shared English link, #type=Task&…, opened the home
   screen on a pt-BR phone, whose path holds "Tarefa"): js/shell.js writes each value of the address in English (wordsEn_, js/shared-country.js)
   and reads it back in the phone's words (sayWords_), so a link from any phone opens on any phone. Planted: the reverse word taken out; the
   address read as typed; a word the site says by key (Made by: Me) written back as translated (live, 26 Dec: whose=Feito+por+mim). because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let c = read('js/shared-country.js'), sh = read('js/shell.js'); const out = [];
  if (plant && plant.p === 'noreverse') c = c.replace("const t = String(s ?? ''), l = lang_(); if (l === 'en' || !t) return t;\n  const D = typeof DERIVED_LANG", "const t = String(s ?? ''), l = lang_(); return t;\n  const D = typeof DERIVED_LANG");
  if (plant && plant.p === 'nosaid') c = c.replace("if (t.toLowerCase() in RS) return RS[t.toLowerCase()];", '');
  let lv = read('js/shared-levels.js'); if (plant && plant.p === 'astyped') lv = lv.replace(/\(typeof wordsEn_ === 'function' \? wordsEn_\(raw\) : raw\)/, 'raw');
  const C = { DERIVED_LANG: { 'pt-BR': { task: 'tarefa', answer: 'responder' } }, lang_: () => 'pt-BR', locale_: () => 'pt-BR', Intl, String, Object, Date, WORDS_LANG: { 'pt-BR': { 'made-mine': 'Feito por mim' } }, WORDS_FILE: { 'made-mine': 'Made by me' }, SHARED_SETTINGS: { country: 'BR' }, navigator: { language: 'pt-BR' } };
  try { vm.runInNewContext(c.replace(/^\/\*[\s\S]*?\*\//, ''), C); } catch (e) { return ['js/shared-country.js did not run alone: ' + e.message]; }
  C.lang_ = () => 'pt-BR'; C.phoneRegion_ = () => ''; /* the phone's language, set after the file declares its own */
  if (typeof C.wordsEn_ !== 'function') return ['js/shared-country.js: no wordsEn_'];
  const said = v => C.sayWords_(C.wordsEn_(v));
  if (C.wordsEn_('Tarefa') !== 'Task') out.push('under pt-BR "Tarefa" is not written back as "Task" (wordsEn_ gave "' + C.wordsEn_('Tarefa') + '")');
  if (said('Task') !== 'Tarefa' || said('Tarefa') !== 'Tarefa') out.push('an English or pt-BR link is not read in the phone\'s words');
  if (C.wordsEn_('Feito por mim') !== 'Made by me') out.push('under pt-BR a word said by key, "Feito por mim", is written back as "' + C.wordsEn_('Feito por mim') + '", not its English "Made by me" (whose=Feito+por+mim)');
  if (C.wordsEn_('Novembro') !== 'November') out.push('a month is not written back in English');
  const pa = /function pathAddr_\(\)[^\n]*/.exec(sh); if (!pa) return out.concat('js/shell.js: no pathAddr_');
  C.STUFF = { base: [{ detail: 'type', value: 'Tarefa' }] }; C.URLSearchParams = URLSearchParams; vm.runInContext(pa[0] + '; this.pathAddr_ = pathAddr_;', C);
  if (C.pathAddr_() !== '#type=Task') out.push('js/shell.js pathAddr_ writes ' + C.pathAddr_() + ' under pt-BR, not the English #type=Task');
  const m = /const spellKey_ = v => \{[\s\S]*?\n\};/.exec(lv); if (!m) return out.concat('js/shared-levels.js: no spellKey_');
  vm.runInContext('const SPELL_KEYS = new Map(); ' + m[0] + '; this.spellKey_ = spellKey_;', vm.createContext(C));
  if (C.spellKey_('Tarefa') !== C.spellKey_('Task') || C.spellKey_('Responder') !== C.spellKey_('Answer')) out.push('under pt-BR "Task" and "Tarefa" are two choices (shared-levels.js spellKey_), so an English link chooses nothing');
  return out;
}
module.exports = { run, fail: 'a link opens only on a phone in the language it was made in', pass: 'the address is written in English and a choice is one in any language',
  breaks: [{ what: 'the reverse word taken out', p: 'noreverse' }, { what: 'a word said by key written as translated', p: 'nosaid' }, { what: 'a choice keyed as typed', p: 'astyped' }] };
