/* @family. — tools/checks/lego-derived.js A LEGO SET'S LINK IS DERIVED (owner, 6 Dec: refactor and derive): its one root is `set_number`;
   kinds.json `derive` fills its Instructions link from that number, so no tracked file (data, js, backend) holds a building-instructions link
   typed with a set number in it, and the rule's link holds `{set_number}`. A rule of tools/ci.js. because: word:derive */
'use strict';
const TYPED = /lego\.com\/(?:[a-z]{2}-[a-z]{2}\/)?service\/building-instructions\/\d/i;
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  (files ? Object.keys(files) : tracked).filter(f => /^(data\/[^/]+\.json|data\/settings\/[^/]+\.json|js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f)).forEach(f => {
    let t = ''; try { t = files ? files[f] : text(f); } catch (e) { return; }
    t.split('\n').forEach((l, i) => { if (TYPED.test(l)) bad.push(f + ':' + (i + 1) + ' a building-instructions link typed by hand, not derived from set_number'); });
  });
  let K = {}; try { K = JSON.parse(files && files['data/settings/kinds.json'] || require('../lib/kinds-text.js').text(text)); } catch (e) { K = {}; }
  const r = (((K.derive || {}).value) || []).find(x => x.detail === 'set_number');
  if (!r || String(r.link || '').indexOf('{set_number}') === -1) bad.push('data/settings/kinds.json: no `derive` rule makes the link from {set_number}');
  return bad;
}
module.exports = { run,
  breaks: [{ what: 'a hand-typed instructions link', files: { 'data/lego-sets.json': '[{"set_number": "42212", "instructions_url": "https://www.lego.com/en-gb/service/building-instructions/42212"}]' } }],
  fail: 'keep only set_number on the item; the link comes from kinds.json `derive`', pass: 'every LEGO instructions link derived from its set_number' };
