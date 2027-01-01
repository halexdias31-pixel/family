/* @family. — tools/checks/answer-said.js EVERY ANSWER SAYS SOMETHING (sweep, 26 Dec: a print request whose answer held neither `error` nor
   `said` left the card silent, js/learn.js printSend_). In the front end, no card's words are set from an answer as `r.error || r.said` with an
   empty fallback: each goes through answerSaid_, which, run as written, says the error, else the said, else that no answer came; and each
   such ask says no connection on the card too. Planted: answerSaid_ falling back to nothing; the print ask's failure leaving its card silent. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], files = (tracked || require('fs').readdirSync(require('path').join(__dirname, '../../js')).map(f => 'js/' + f)).filter(f => /^js\/[^/]+\.js$/.test(f) && f !== 'js/settings.js');
  files.forEach(f => { let s = read(f);
    if (f === 'js/learn.js' && p === 'fail') s = s.replace('() => { REQ_.said.print[key] = answerLost_(); STORE.said', '() => { STORE.said');
    (s.match(/[\w.[\]]+ = r && \(r\.error \|\| r\.said\) \|\| ''/g) || []).forEach(m => out.push(f + ': ' + m + ' leaves the card silent when the answer says nothing; use answerSaid_'));
    (s.match(/\.then\(r => \{[^\n]*?(\w+(?:\.said)?(?:\[key\])?) = answerSaid_\(r\)[^\n]*?\}, \(\) => \{([^}]*)\}/g) || []).forEach(m => {
      const who = /\{ ?([\w.]+(?:\[key\])?) = answerSaid_/.exec(m) || /([\w.]+(?:\[key\])?) = answerSaid_/.exec(m), fail = m.slice(m.lastIndexOf('() => {'));
      if (who && fail.indexOf(who[1] + ' = answerLost_()') === -1) out.push(f + ': when ' + who[1] + '\'s ask finds no connection, its card says nothing'); }); });
  let src = read('js/learn.js'); if (p === 'empty') src = src.replace("|| sayRaw_({ w: 'try-again' })", "|| ''");
  const line = (src.match(/const answerSaid_ = [^\n]*\n/) || [''])[0];
  if (!line) return out.concat(['js/learn.js: answerSaid_ not found']);
  const C = { sayRaw_: v => (v && v.w) || '' }; try { vm.runInNewContext(line + 'this.f = answerSaid_;', C); } catch (e) { return out.concat(['answerSaid_ does not run: ' + e.message]); }
  [undefined, null, {}, { ok: true }, { said: '' }].forEach(r => { if (!C.f(r)) out.push('an answer ' + JSON.stringify(r) + ' says nothing'); });
  if (C.f({ error: 'E' }) !== 'E' || C.f({ said: 'S' }) !== 'S') out.push('answerSaid_ does not say the backend\'s own words');
  return out;
}
module.exports = { run, fail: 'an answer can leave its card silent', pass: 'every answer says something: the error, the said, or Try again',
  breaks: [{ what: 'answerSaid_ falling back to nothing', p: 'empty' }, { what: 'the print ask\'s failure leaving its card silent', p: 'fail' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('answer-said: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('answer-said: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
