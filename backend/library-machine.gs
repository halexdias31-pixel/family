/* @family. — backend/library-machine.gs THE MACHINE'S PAST PAPERS INTO THE LEDGER (L11, owner 30 Nov: nothing waits on a person).
   The papers workflow (.github/workflows/papers.yml) reads each public paper and its mark scheme (tools/paper-parse.js --words) and posts
   the words of every paper that came through whole here. This door takes only that: question words (html, answer) under ids the Ledger
   already holds, or under a new paper's ids the pack vouches for in `cards.questions` (minted by the parser; their public cards reach the
   site through the deploy, tools/machine-cards.js), nothing else, from a caller holding the CI key. The key is never stored: the deploy writes only its hash (CI_KEY_HASH,
   backend/ci-key.gs, made from the deploy's own credentials and never committed), so it changes whenever those do. The words then go in
   through the one importer (libImport_: checked, written, read back, all or nothing), which replaces the hand-made words; `accept` and every
   field not sent are kept. */
function postLibImportMachine_(body) {
  return jsonTry_(() => {
    const want = typeof CI_KEY_HASH === 'string' ? CI_KEY_HASH : '';
    if (!want) return { error: 'no CI key deployed' };
    const got = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(body.ciKey || ''), Utilities.Charset.UTF_8)
      .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
    if (got !== want) return { error: 'refused' };
    const pack = body.pack || {}, files = pack.files || {}, rows = files.questions || [];
    const vouch = pack.cards ? pack.cards.questions : [], have = {};
    rows.forEach(r => { if (r) have[String(r.id)] = 1; });
    const cardsOk = (!pack.cards || (Object.keys(pack.cards).join() === 'questions' && Array.isArray(vouch))) &&
      (vouch || []).every(c => c && Object.keys(c).join() === 'id' && have[String(c.id)]);
    if (!cardsOk) return { error: 'cards may only vouch for ids this pack carries (cards.questions: [{id}])' };
    /* a pack at most 300 rows, as the parser writes them (one request within Apps Script's limits). because: small */
    const only = Object.keys(files).join() === 'questions' && rows.length > 0 && rows.length <= 300 &&
      rows.every(r => r && /^Q-/.test(String(r.id)) && Object.keys(r).every(k => k === 'id' || k === 'html' || k === 'answer') && typeof r.html === 'string' && r.html && typeof r.answer === 'string' && r.answer);
    if (!only) return { error: 'this door takes question words only (id, html, answer), at most 300' };
    /* the note kept short in the log. because: small */
    return libImport_({ version: 1, note: 'machine papers: ' + String(pack.note || '').slice(0, 200), files: { questions: rows }, cards: { questions: vouch || [] } }, null);
  });
}
