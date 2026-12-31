/* @family. — tools/checks/get-took.js WHERE A GET'S TIME GOES, WHEN ASKED (31 Dec: uncached gets of 20 questions took 10-33 s and nothing said
   which part). The guest get door in the backend's vm: asked with `took`, it names its parts' seconds (content, public); asked without, it
   says nothing of them. Planted: the parts said on every get; none said when asked. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], VM = require('../lib/backend-vm.js'), src = {};
  let pl = fs.readFileSync(path.join(ROOT, 'backend/post-learning.gs'), 'utf8');
  if (p === 'always') pl = pl.replace('if (body.took) out.took', 'out.took'); if (p === 'never') pl = pl.replace('if (body.took) out.took', 'if (false) out.took');
  src['post-learning.gs'] = pl;
  const c = VM.load({ src, console: { log() {}, warn() {}, error() {} } });
  c.$("libContent_ = ids => ({ tasks: Object.fromEntries(ids.map(i => [i, { html: '<p>q</p>', answer: '5' }])), missing: [] }); libReady_ = () => true; jsonOut = o => ({ getContent: () => JSON.stringify(o) });");
  const ask = took => JSON.parse(c.$("postTask_(" + JSON.stringify({ door: 'get', activity: 'question', ids: ['q:A'], device: 'check', took }) + ").getContent()"));
  let a, b; try { a = ask(1); b = ask(undefined); } catch (e) { return ['the get door did not answer: ' + e.message]; }
  if (!/content [\d.]+/.test(a.took || '') || !/public [\d.]+/.test(a.took || '')) out.push('a get asked `took` does not name its parts (' + a.took + ')');
  if (b.took != null) out.push("a student's get says its parts' times");
  return out;
}
module.exports = { run, fail: "a get does not say where its time goes when asked, or says it to everyone", pass: "a get asked `took` names its parts' seconds",
  breaks: [{ what: 'said on every get', p: 'always' }, { what: 'never said', p: 'never' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('get-took: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
