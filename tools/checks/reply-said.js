/* @family. — tools/checks/reply-said.js EVERY REPLY SAYS SOMETHING (sweep, 26 Dec: a print request whose reply held neither `error` nor
   `said` left the card silent, js/learn.js printSend_). In the front end, no card's words are set from a reply as `r.error || r.said` with an
   empty fallback: each goes through replySaid_, which, run as written, says the error, else the said, else that no answer came; and each
   such ask says no connection on the card too. Planted: replySaid_ falling back to nothing; the print ask's failure leaving its card silent. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], files = (tracked || require('fs').readdirSync(require('path').join(__dirname, '../../js')).map(f => 'js/' + f)).filter(f => /^js\/[^/]+\.js$/.test(f) && f !== 'js/settings.js');
  files.forEach(f => { let s = read(f);
    if (f === 'js/learn.js' && p === 'fail') s = s.replace('() => { PRINT_SAID[key] = replyLost_(); STORE.said', '() => { STORE.said');
    (s.match(/[\w.[\]]+ = r && \(r\.error \|\| r\.said\) \|\| ''/g) || []).forEach(m => out.push(f + ': ' + m + ' leaves the card silent when the reply says nothing; use replySaid_'));
    (s.match(/\.then\(r => \{[^\n]*?(\w+(?:\.said)?(?:\[key\])?) = replySaid_\(r\)[^\n]*?\}, \(\) => \{([^}]*)\}/g) || []).forEach(m => {
      const who = /\{ ?([\w.]+(?:\[key\])?) = replySaid_/.exec(m) || /([\w.]+(?:\[key\])?) = replySaid_/.exec(m), fail = m.slice(m.lastIndexOf('() => {'));
      if (who && fail.indexOf(who[1] + ' = replyLost_()') === -1) out.push(f + ': when ' + who[1] + '\'s ask finds no connection, its card says nothing'); }); });
  let src = read('js/learn.js'); if (p === 'empty') src = src.replace("|| sayRaw_({ w: 'reply-unsaid' })", "|| ''");
  const line = (src.match(/const replySaid_ = [^\n]*\n/) || [''])[0];
  if (!line) return out.concat(['js/learn.js: replySaid_ not found']);
  const C = { sayRaw_: v => (v && v.w) || '' }; try { vm.runInNewContext(line + 'this.f = replySaid_;', C); } catch (e) { return out.concat(['replySaid_ does not run: ' + e.message]); }
  [undefined, null, {}, { ok: true }, { said: '' }].forEach(r => { if (!C.f(r)) out.push('a reply ' + JSON.stringify(r) + ' says nothing'); });
  if (C.f({ error: 'E' }) !== 'E' || C.f({ said: 'S' }) !== 'S') out.push('replySaid_ does not say the backend\'s own words');
  return out;
}
module.exports = { run, fail: 'a reply can leave its card silent', pass: 'every reply says something: the error, the said, or that no answer came',
  breaks: [{ what: 'replySaid_ falling back to nothing', p: 'empty' }, { what: 'the print ask\'s failure leaving its card silent', p: 'fail' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('reply-said: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('reply-said: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
