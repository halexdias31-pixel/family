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
  const S = JSON.parse(read('data/settings/settings.json')).words.value, want = (S.translations['pt-BR'] || {})['dk-say-added'];
  const box = { WORDS_FILE: S.words, WORDS_LANG: { 'pt-BR': S.translations['pt-BR'] }, USER: { language: 'en' } };
  try { require('vm').runInNewContext(sc + '\nthis.got = inLang_("pt-BR", () => text_("dk-say-added", { title: "x", name: "y" }));', box); }
  catch (e) { out.push('the backend word lookup did not run: ' + e.message); return out; }
  const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i) + 3); };
  /* THE ASK: apiSend_ run on a made-up body, the phone reading pt-BR; what it posts must say the language */
  const ask = { API_USE: '', sessionEnded_: () => {}, STORE: {}, sayRaw_: x => x, USER: null, navigator: { onLine: true }, guestUnkept_: () => false, lang_: () => 'pt-BR', sent: null,
    get_: (u, o) => { ask.sent = JSON.parse(o.body); return Promise.resolve({}); } };
  try { require('vm').runInNewContext(fn(st, 'apiSend_') + '\napiSend_({ action: "task" });', ask); } catch (e) { out.push('apiSend_ did not run: ' + e.message); }
  if (!ask.sent || ask.sent.lang !== 'pt-BR') out.push('js/store.js apiSend_ sends no language with the ask');
  /* THE ANSWER: doPost run on a made-up ask in pt-BR, its handler saying dk-say-added; the answer must be the Portuguese */
  const S2 = JSON.parse(read('data/settings/settings.json')).words.value;
  const bx = { WORDS_FILE: S2.words, WORDS_LANG: { 'pt-BR': S2.translations['pt-BR'] }, USER: { language: 'en' }, S: x => String(x == null ? '' : x),
    requestFresh_: () => {}, quotaHold_: () => {}, quotaFlush_: () => {}, ledgerId_: () => {}, alarm_: () => {}, jsonOut: o => o, said: null };
  bx.postRun_ = () => { bx.said = bx.text_('dk-say-added', { title: 'x', name: 'y' }); return {}; }; bx.signInWithPayload_ = (b, a, o) => o;
  try { require('vm').runInNewContext(sc + '\nthis.text_ = text_;\n' + fn(dp, 'doPost') + '\ndoPost({ parameter: {}, postData: { contents: JSON.stringify({ action: "task", lang: "pt-BR" }) } });', bx); } catch (e) { out.push('doPost did not run: ' + e.message); }
  if (bx.said !== want.replace('{title}', 'x').replace('{name}', 'y')) out.push('backend/dopost.gs answered "' + bx.said + '", not in the asker\'s language');
  if (box.got !== want.replace('{title}', 'x').replace('{name}', 'y')) out.push('inside inLang_("pt-BR") the backend said "' + box.got + '", not the Portuguese');
  return out;
}
module.exports = { run,
  fail: 'a backend answer is said in the record\'s language (or English), not the asker\'s phone language',
  pass: 'every backend answer is said in the language the asker\'s phone reads',
  breaks: [{ what: 'the ask sent without its language', plant: 'send' }, { what: 'the answer not wrapped in inLang_', plant: 'wrap' }, { what: 'the record\'s language before the phone\'s', plant: 'order' }] };
