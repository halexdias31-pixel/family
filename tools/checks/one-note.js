/* @family. — tools/checks/one-note.js ONE NOTE PER OBJECT, ONE PLAIN ANSWER (owner, 15 Dec: fewer parts): what is kept beside a row or a record
   lives in one map (js/shell.js REC_: its source, its record, whether it is seen, its listed row), never a map of its own again; and a plain
   detail's answer is worked out one way (detailPlainOwn_) for the counts (stepRecOf_), the answers (detailAnswers_) and a record (detailOwnNow_). because: should.once */
'use strict';
const OLD = /\bconst (REC_SRC_|LIST_ROW_|REC_OF_|REC_SEES_) = new WeakMap/;
const USERS = ['stepRecOf_', 'detailAnswers_', 'detailOwnNow_'];
function run(read, tracked, plant) {
  const out = [];
  tracked.filter(f => /^js\/[\w-]+\.js$/.test(f)).forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t);
    const m = OLD.exec(t); if (m) out.push(f + ': ' + m[1] + ' is a map of its own again; keep it in shell.js REC_ (recE_)');
    if (f !== 'js/shell.js') return;
    USERS.forEach(n => { const i = t.search(new RegExp('(function ' + n + '\\(|const ' + n + ' = )')), body = i < 0 ? '' : t.slice(i).split(/\n(?:function |const [\w$]+ = )/)[0];
      if (!/detailPlainOwn_\(/.test(body)) out.push('js/shell.js: ' + n + ' works a plain detail out its own way; ask detailPlainOwn_'); }); });
  return out;
}
module.exports = { run, fail: 'a second map beside a record, or a second way to a plain answer', pass: 'one map beside a record, one plain answer',
  breaks: [{ what: 'a listed-row map back', file: 'js/learn.js', edit: t => t + '\nconst LIST_ROW_ = new WeakMap();' },
    { what: 'the counts read a column their own way', file: 'js/shell.js', edit: t => t.replace('new Set(R.plain ? detailPlainOwn_(f, x) : detailOwn_(f, x))', 'new Set(detailOwn_(f, x))') }] };
