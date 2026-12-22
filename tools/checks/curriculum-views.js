/* @family. — tools/checks/curriculum-views.js EVERY COUNTRY VIEW POINTS AT REAL CONTENT (owner, 22 Dec: any country, any language; a country's
   curriculum is only a view). settings.json curriculumViews: each view's skills match its document's code pattern and count, once each, each
   with its statement; each view lists only skills it has, and every node it names is a node of that subject's tree
   (data/settings/curriculum/<country>/<subject>.json). Planted: a view naming a node no tree has; a skill gone. because: should.true */
'use strict';
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/settings.json')), V = ((S.curriculumViews || {}).value) || {}, out = [];
  if (plant && plant.p === 'node') { const k = Object.keys(V)[0], c = k && Object.keys(V[k].views)[0]; if (c) V[k].views[c] = ['dfe.ma.no-such-node']; }
  if (plant && plant.p === 'skill') { const k = Object.keys(V)[0]; if (k) V[k].skills = V[k].skills.slice(1); }
  if (!Object.keys(V).length) return ['no curriculum view'];
  const nodes = {}; tracked.filter(f => /^data\/settings\/curriculum\/[^/]+\/[^/]+\.json$/.test(f)).forEach(f => { let T = null; try { T = JSON.parse(read(f)); } catch (e) { T = null; }
    const subject = f.split('/').pop().replace(/\.json$/, ''); if (T && Array.isArray(T.nodes)) T.nodes.forEach(n => { (nodes[subject] = nodes[subject] || new Set()).add(n.id); }); });
  Object.keys(V).forEach(k => { const v = V[k], subject = k.split('-').slice(1).join('-'), src = v.source || {}, re = new RegExp(src.pattern || '^$'), have = new Set();
    (v.skills || []).forEach(s => { if (!re.test(s.code)) out.push(k + ': ' + s.code + ' is not a code of its document'); if (have.has(s.code)) out.push(k + ': ' + s.code + ' twice'); have.add(s.code);
      if (!String(s.statement || '').trim()) out.push(k + ': ' + s.code + ' has no statement'); });
    if (src.count != null && have.size !== src.count) out.push(k + ': ' + have.size + ' skills, the document has ' + src.count);
    Object.keys(v.views || {}).forEach(c => { if (!have.has(c)) out.push(k + ': a view for ' + c + ', which is no skill');
      (v.views[c] || []).forEach(id => { if (!(nodes[subject] || new Set()).has(id)) out.push(k + ': ' + c + ' points at ' + id + ', no node of the ' + subject + ' trees'); }); });
    have.forEach(c => { if (!(c in (v.views || {}))) out.push(k + ': ' + c + ' has no view (an empty list says no node teaches it yet)'); }); });
  return out;
}
module.exports = { run,
  fail: 'a curriculum view names a node no tree has, or its skills are not its document\'s',
  pass: 'every country view\'s skills are its document\'s, and every node it names is real',
  breaks: [{ what: 'a view naming a node no tree has', p: 'node' }, { what: 'a skill gone', p: 'skill' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const o = run(read, tracked); o.forEach(x => console.error('curriculum-views: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, tracked, b).length);
  miss.forEach(b => console.error('curriculum-views: planted not caught: ' + b.what));
  console.log('curriculum-views: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
