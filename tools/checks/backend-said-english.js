/* @family. — tools/checks/backend-said-english.js NO ENGLISH JOINED INTO A READER'S BACKEND ANSWER (pt-BR walk, 26 Dec: a locked sign-in said
   "PINs errados demais. Tente de novo em 3 minutes.", a PIN-less account and an email change answered whole English sentences). Every `error`
   or `said` a reader can get back is one word key, text_('key', vars): never an English literal, never a literal joined onto text_(…).
   The owner's own tools (jobs, moves, inboxes, the texting door) answer the owner and are not read here. Planted: the English minute(s)
   joined back on; the no-PIN sentence typed in. because: persons */
'use strict';
const OWNER_ONLY = /^backend\/(access-job-|access-migrate|ledger-move|fetch-site|sms|library-machine|library\.gs|library-drive|papers-drive|items\.gs)/;
function run(read, tracked, plant) {
  const p = plant && plant.plant, out = [];
  for (const f of tracked.filter(f => /^backend\/[^/]+\.gs$/.test(f) && !OWNER_ONLY.test(f) && !/00-gen-/.test(f))) {
    let s = read(f);
    if (p === 'minutes' && f === 'backend/dopost.gs') s = s.replace("error: pinsWaitSaid_(wait) });", "error: text_('too-many-wrong-pins-wait', { n: '' }) + wait + ' minutes.' });");
    if (p === 'typed' && f === 'backend/dopost.gs') s = s.replace("error: text_('sign-no-pin') });", "error: 'That account has no PIN set yet.' });");
    s = s.replace(require('../lib/gen.js').COMMENT_RE, c => c.replace(/[^\n]/g, '')).replace(/\/\/[^\n]*/g, '');
    s.split('\n').forEach((l, i) => {
      if (/\b(error|said)\s*[:=]\s*['"`][^'"`]*[A-Za-z]{3,} [A-Za-z]/.test(l)) out.push(f + ':' + (i + 1) + ' answers an English literal: ' + l.trim().slice(0, 120));
      else if (/\btext_\([^)]*\)[^;]*\+[^;]*['"`][^'"`]*\s[^'"`]*[A-Za-z]{2,}/.test(l) && /\b(error|said)\b/.test(l)) out.push(f + ':' + (i + 1) + ' joins English onto a word: ' + l.trim().slice(0, 120));
    });
  }
  return out;
}
module.exports = { run,
  fail: 'a backend answer a reader gets says English words (a literal, or joined onto a translated word)',
  pass: 'every backend answer a reader gets is one word key, said in the asker\'s language',
  breaks: [{ what: 'the English minute(s) joined onto the lock words', plant: 'minutes' }, { what: 'the no-PIN sentence typed in English', plant: 'typed' }] };
