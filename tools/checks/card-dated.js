/* @family. — tools/checks/card-dated.js EVERY DATED TASK SAYS ITS DATE (owner's Docket order; live walk, 26 Dec: a Made by me card and a
   shared card showed their notes but not their When, every sibling task being due that day, so cardAlike_ took the date as telling nothing
   apart). js/shell.js cardSplit_ keeps a detail read from a task's when or deadline (cardDated_, run over kinds.json's own steps) out of
   that rule. Planted: the date dropped where every sibling shares it. because: word:time */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let sh = read('js/shell.js');
  if (p === 'drop') sh = sh.replace('if (!f.attempt && !(one && cardDated_(f)) && view && view.length > 1 && cardAlike_(f, v, view)) return;', 'if (!f.attempt && view && view.length > 1 && cardAlike_(f, v, view)) return;');
  const d = (/^const cardDated_ = [^\n]*/m.exec(sh) || [''])[0], guard = (/^\s*if \(!f\.attempt[^\n]*cardAlike_\(f, v, view\)\) return;/m.exec(sh) || [''])[0];
  if (!d || !guard) return ['js/shell.js cardDated_ or the cardAlike_ rule in cardSplit_ not found'];
  const C = {}; vm.runInNewContext(d + '\nthis.f = cardDated_;', C);
  const ks = read('js/kinds.js'), a = ks.indexOf('{'), steps = ks ? [].concat(...[JSON.parse(ks.slice(a, ks.indexOf('\n', a)).replace(/;\s*$/, ''))].map(K => (JSON.stringify(K).match(/\{"detail":"(whenDue|deadlineOn)"[^}]*\}[^}]*\}/g) || []).map(t => JSON.parse(t)))) : [];
  ['whenDue', 'deadlineOn'].forEach(n => { const f = steps.find(s => s.detail === n); if (!f) out.push('kinds: no ' + n + ' step'); else if (!C.f(f)) out.push('a task\'s ' + n + ' is not kept as its date by cardDated_'); });
  if (C.f({ detail: 'subject', of: 'subject' })) out.push('cardDated_ keeps a detail that is no date');
  if (!/!\(one && cardDated_\(f\)\)/.test(guard)) out.push('cardSplit_ drops a lone card\'s date where every sibling shares it');
  return out;
}
module.exports = { run, fail: 'a dated task can lose its date on its card', pass: 'every dated task says its date on its card',
  breaks: [{ what: 'the date dropped where every sibling shares it', p: 'drop' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-dated: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-dated: planted break not caught: ' + missed.join(', '));
  console.log('card-dated: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
