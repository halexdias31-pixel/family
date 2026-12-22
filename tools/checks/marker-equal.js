/* @family. — tools/checks/marker-equal.js AN EQUAL ANSWER IS NEVER LEFT UNMARKED (owner, 22 Dec: (n + 2)^2 typed for n^2 + 4n + 4 said "Can
   not be marked yet"; a letter in the power, 3 × 2^(n − 1), was not marked at all). For every nth-term question of the derived maths web
   (tools/lib/maths-derive.js), the same rule written the other ways its own definition gives (the terms in either order: −3 + 6n;
   the square of the moved-on place: (n + k)^2; its two factors either way round: r^(n − 1) × a) must score through the site's one marker
   (tools/checks/key-self.js marker: js/shared-marking.js, js/mark-levels.js, js/learn.js), and the rule one step off must not. Planted: a whole
   power of a tidy part ((n + 2)^2) no longer counted simplest; whole-number values not tried for a letter in a power. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PLANTS = {
  tidy: { 'js/shared-marking.js': t => t.replace("if (e.t === 'pow' && e.e && e.e.t === 'n'", "if (false && e.t === 'pow'") },
  power: { 'js/shared-marking.js': t => t.replace('if (exact === null && vs.length) {', 'if (false) {') },
};
function faults(read, plant) {
  const R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'maths-derive.js')), D = R('./maths-derive.js');
  const rd = plant ? f => (PLANTS[plant][f] ? PLANTS[plant][f](read(f)) : read(f)) : read;
  let mark; try { mark = R('../checks/key-self.js').marker(rd, null); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const W = D.build(), out = []; let n = 0;
  const nth = new Set(D.ideas().filter(x => x.rule === 'nth').map(x => x.id));
  W.questions.filter(q => q.derived && nth.has(q.derived.idea)).forEach(q => {
    const [a, d] = q.derived.nums.map(Number), seq = /repeat\.repeat\.repeat\.sequence/.test(q.derived.idea) ? 'square' : /repeat\.repeat\.sequence/.test(q.derived.idea) ? 'times' : 'add';
    const forms = seq === 'square' ? ['(n + ' + (a - 1) + ')^2', '(n+' + (a - 1) + ')²'] : seq === 'times' ? [d + '^(n - 1) × ' + a, a + '*' + d + '^(n-1)'] : [a - d >= 0 ? d + 'n + ' + (a - d) : d + 'n - ' + (d - a), (a - d >= 0 ? (a - d) + ' + ' + d + 'n' : '-' + (d - a) + ' + ' + d + 'n')];
    const off = seq === 'square' ? '(n + ' + a + ')^2' : seq === 'times' ? a + ' × ' + d + '^n' : d + 'n + ' + a;
    const X = { marks: +q.marks, html: '<p>' + q.text + '</p>', answer: '<b>' + String(q.key).split('|')[0].trim() + '</b>', accept: q.key };
    /* and with the key alone, no rule (as a borrowed paper's key comes): the algebra decides, the letter written as the page writes it */
    const head = String(q.key).split('|')[0].trim(), X2 = { marks: +q.marks, html: '<p>' + q.text.replace(/nth/, '<i>n</i>th') + '</p>', answer: '<b>' + head + '</b>', accept: head };
    forms.forEach(g => [X, X2].forEach((Y, i) => { n++; const r = mark(Y, g); if (r !== true) out.push(q.id + (i ? ' (key alone)' : '') + ': the equal rule "' + g + '" is ' + (r === null ? 'left unmarked' : 'marked wrong')); }));
    if (mark(X, off) !== false) out.push(q.id + ': the rule one step off, "' + off + '", is not marked wrong');
  });
  if (!n) out.push('no nth-term question to try');
  return out;
}
module.exports = {
  fail: 'an equal answer is left unmarked or marked wrong', pass: 'every derived nth-term rule scores in each equal writing its definition gives, and one step off does not',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'an equal untidy answer left unmarked', p: 'tidy' }, { what: 'a letter in a power never tried at whole numbers', p: 'power' }],
};
