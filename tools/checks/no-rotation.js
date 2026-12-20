/* @family. — tools/checks/no-rotation.js NO PICKING ENGINE (owner, 10 Dec: food and exercise are notes on ordinary repeating tasks; he asks
   AI to suggest a meal from them): the rotation engine and the food rules stay gone. No code in js/ (its generated copies aside) or
   backend/*.gs (the dated access-job files and their registry aside: they are the record of what was done) names `rotate`, TICK_POOLS, tickRot, pickRank,
   boughtFirst or firstPart, or holds food-specific code (fast days, a food or exercise kind or pool); and data/settings/kinds.json holds no
   `rotate`, `of`, `buys` or `bought`, and no food or exercise kind. Comments may tell the history. because: should.once */
'use strict';
const GEN = /^js\/(core|kinds)\.js$|^backend\/(constants|cards-gen)\.gs$/;
const CODE = [[/\bTICK_POOLS\b|\btickPoolsSet_\b|\bdocketPools\w*/, 'the rotation pools'], [/\btickRot\w*/, 'tickRot'], [/\bpickRank\w*/, 'pickRank'],
  [/\bboughtFirst\b|\bfirstPart\b|\bfirstMeal\b/, 'a rotation setting'], [/\bruleRows_\b|\bTICK_EACH_\b|\btickShare_\b/, 'a rotation rule'],
  [/\.rotate\b(?!\s*\()|\brotate\s*:|['"]rotate['"]/, '`rotate`'],
  [/\b[Ff]ast[ _-]?[Dd]ays?\b|[Ff]ast[Dd]ay|[Ff]ast[Ff]ood|['"]fast['"]/, 'the fast-day food rule'],
  [/\bkind\W{1,8}['"](food|exercise)['"]|['"](food|exercise)['"]\s*:|\[\s*['"]food['"]\s*,\s*['"]exercise['"]/, 'a food or exercise kind']];
function run(read, tracked, plant) {
  const nc = require('../lib/gen.js').COMMENT_RE, out = [], top = (f, d, e) => f.indexOf(d + '/') === 0 && f.split('/').length === 2 && f.slice(-e.length) === e;
  tracked.filter(f => !GEN.test(f) && (top(f, 'js', '.js') || (top(f, 'backend', '.gs') && f.indexOf('backend/access-job') !== 0))).forEach(f => {
    let t = read(f); if (plant && plant.file === f) t = plant.edit(t);
    const c = t.replace(nc, '');
    CODE.forEach(([re, what]) => { const m = re.exec(c); if (m) out.push(f + ': ' + what + ' is back (' + c.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ') + ')'); }); });
  let K = {}; { let t = require('../lib/kinds-text.js').text(read); if (plant && plant.file === 'data/settings/kinds.json') t = plant.edit(t); try { K = JSON.parse(t); } catch (e) { return out.concat(['kinds.json does not parse']); } }
  const T = (K.details || {}).task || {}, F = [].concat((((K.kinds || {}).task || {}).list || {}).details || [], ((require('../lib/kinds-src.js').kindsJson().kinds.task || {}).list || {}).details || []);
  ['rotate', 'each'].forEach(k => { if (k in T) out.push('kinds.json details.task.' + k + ' is back'); });
  F.filter(x => x && ['rotate', 'of', 'buys', 'bought'].indexOf(x.f) >= 0).forEach(x => out.push('kinds.json task field `' + x.f + '` is back'));
  ['food', 'exercise'].forEach(k => { if ((K.kinds || {})[k] || (K.details || {})[k]) out.push('kinds.json has a ' + k + ' kind'); });
  return out;
}
module.exports = { run, fail: 'the rotation engine or food-specific code is back', pass: 'no rotation engine, no fast-day or food code, no rotate fields in kinds.json',
  breaks: [{ what: 'tickRot back', file: 'js/shared-time.js', edit: t => t + '\nfunction tickRot_(list, i) { return list[i]; }' },
    { what: 'a fast-day rule back', file: 'backend/post-account.gs', edit: t => t + '\nconst docketFastDay_ = d => d === 3 || d === 5;' },
    { what: 'the rotate field back', file: 'data/settings/kinds.json', edit: t => { const o = JSON.parse(t); (o.kinds.task.list = o.kinds.task.list || { details: [] }).details = (o.kinds.task.list.details || []).concat({ f: 'rotate', type: 'text' }); return JSON.stringify(o); } }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'); const tracked = require('child_process').execSync('git ls-files js backend data/settings', { cwd: R }).toString().split('\n').filter(Boolean);
  const f = run(x => fs.readFileSync(path.join(R, x), 'utf8'), tracked, null); f.forEach(x => console.error('no-rotation: ' + x)); console.log('no-rotation: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
