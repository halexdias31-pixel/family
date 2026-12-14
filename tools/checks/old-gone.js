/* @family. — tools/checks/old-gone.js OLD RECORDS OF REMOVED FEATURES GONE (owner, 9 Dec): no backend or site code names a person's xp,
   credits, high scores or avatar, or the old AI settings. Planted: xp read again. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const AI = ['gemini_model', 'gemini_model_fallback', 'ai_marks_per_day', 'ai_thinking', 'ai_thinking_essay', 'assistant_questions_per_day', 'rewrite_coach_per_day'];
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const RE = new RegExp('[\'"](?:xp|credits|avatar|avatar_owned|high_score_\\w*|' + AI.join('|') + ')[\'"]|\\br\\.(?:xp|credits|avatar|avatar_owned|high_score_\\w*)\\b');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f)).concat(['data/settings/schema.json']);
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t = t.replace(plant.find, plant.put); const m = strip(t).match(RE); if (m) out.push(f + ' still names ' + m[0]); });
  return out;
}
module.exports = { fail: 'code still names a removed feature\'s records', pass: 'no code names the removed features\' records',
  run: (t, tr, p) => named(t, p),
  breaks: [{ what: 'xp read again', file: 'backend/get-people.gs', find: 'title: name, handle: S(r.handle),', put: 'title: name, handle: S(r.handle), xp: N(r.xp),' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = named(rd, null); f.forEach(x => console.error('old-gone: ' + x)); console.log('old-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
