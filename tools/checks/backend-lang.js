/* @family. — tools/checks/backend-lang.js THE BACKEND ANSWERS IN THE ASKER'S PHONE LANGUAGE (owner: each reader sees the one language in
   theirs; live walk, pt-BR, 26 Dec: New task answered "Added … to Docket." in English). The site sends lang_() with every ask
   (js/store.js apiSend_), the backend runs the whole answer inside inLang_(body.lang) (backend/dopost.gs), and on the backend that pick
   comes before the record's language (js/shared-country.js langNow_). Proved by running the backend's word lookup: text_('dk-say-added')
   inside inLang_('pt-BR') for a person whose record says English is the Portuguese text.
   Planted: the ask sent without its language; the answer not wrapped; the record's language before the pick. because: persons */
'use strict';
function run(read, tracked, b) { const p = b && b.plant, out = [];
  let st = read('js/store.js'), dp = read('backend/dopost.gs'), sc = read('js/shared-country.js');
  if (p === 'send') st = st.replace('b.lang = lang_();', 'void 0;');
  if (p === 'wrap') dp = dp.replace('return inLang_(S(body.lang), () => signInWithPayload_(body, action, postRun_(body, action, began)));', 'return signInWithPayload_(body, action, postRun_(body, action, began));');
  if (p === 'order') sc = sc.replace('[pick, u && u.language]', '[u && u.language, pick]');
  if (!/b\.lang = lang_\(\)/.test(st)) out.push('js/store.js apiSend_ sends no language with the ask');
  if (!/inLang_\(S\(body\.lang\), \(\) => signInWithPayload_/.test(dp)) out.push('backend/dopost.gs does not answer inside inLang_(body.lang)');
  const S = JSON.parse(read('data/settings/settings.json')).words.value, want = (S.translations['pt-BR'] || {})['dk-say-added'];
  const box = { WORDS_FILE: S.words, WORDS_LANG: { 'pt-BR': S.translations['pt-BR'] }, USER: { language: 'en' } };
  try { require('vm').runInNewContext(sc + '\nthis.got = inLang_("pt-BR", () => text_("dk-say-added", { title: "x", name: "y" }));', box); }
  catch (e) { out.push('the backend word lookup did not run: ' + e.message); return out; }
  if (box.got !== want.replace('{title}', 'x').replace('{name}', 'y')) out.push('inside inLang_("pt-BR") the backend said "' + box.got + '", not the Portuguese');
  return out;
}
module.exports = { run,
  fail: 'a backend answer is said in the record\'s language (or English), not the asker\'s phone language',
  pass: 'every backend answer is said in the language the asker\'s phone reads',
  breaks: [{ what: 'the ask sent without its language', plant: 'send' }, { what: 'the answer not wrapped in inLang_', plant: 'wrap' }, { what: 'the record\'s language before the phone\'s', plant: 'order' }] };
