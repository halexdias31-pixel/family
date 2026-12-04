/* @family. — tools/checks/one-place.js ONE KIND OF PLACE (owner, 4 Dec): every place is one thing with an address, a link, or both; online is
   a place with a link and no address (js/core-price.js placeOnline_), never a test of a place's name. Fails on a source line that tests a
   place, venue or location name against "online" (old migrate jobs, backend/access-job-*.gs, excepted: they read old forms), and on a
   placeOnline_ that judges by name or misses link and address. Each break is planted and must be caught. Run by tools/check.js.
   because: site.holds+world */
'use strict';
const NAME_TEST = /\b(?:norm|key|lower|S)\((?:[\w.]*(?:loc|location|venue|place)[\w.]*)\)\s*===?\s*['"]online['"]|['"]online['"]\s*===?\s*(?:norm|key)\(/i;
function placeOnlineOf(src) {
  const m = /const placeOnline_ = ([^\n]+);/.exec(src);
  try { return m ? new Function('return (' + m[1] + ')')() : null; } catch (e) { return null; }
}
function faults(text, tracked, plant) {
  const out = [];
  const files = (plant && plant.files) || tracked.filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f) && !/^backend\/access-job-/.test(f));
  files.forEach(f => {
    const src = plant && plant.texts ? plant.texts[f] : text(f);
    String(src || '').split('\n').forEach((l, i) => { if (NAME_TEST.test(l)) out.push(f + ':' + (i + 1) + ': a place judged online by its name'); });
  });
  const on = placeOnlineOf(plant && plant.price != null ? plant.price : text('js/core-price.js'));
  if (!on) out.push('js/core-price.js: no placeOnline_');
  else {
    if (on({ title: 'Online', link: '', postcode: 'N/A' })) out.push('placeOnline_: a place without a link is online');
    if (!on({ title: 'Lessons', link: 'https://meet.example/x', postcode: '' })) out.push('placeOnline_: a place with a link and no address is not online');
    if (on({ title: 'Online', link: 'https://x', postcode: 'SW19 2HR' })) out.push('placeOnline_: a place with an address is online');
  }
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, tracked, plant),
  breaks: [
    { what: 'a name test', files: ['js/x.js'], texts: { 'js/x.js': "const online = norm(loc) === 'online';" } },
    { what: 'online by name', files: [], texts: {}, price: "const placeOnline_ = v => !!v && String(v.title).toLowerCase() === 'online';" },
    { what: 'an address ignored', files: [], texts: {}, price: "const placeOnline_ = v => !!v && !!v.link;" }],
  fail: 'judge a place online by its link and no address, never by its name',
  pass: 'online is a place with a link and no address'
};
