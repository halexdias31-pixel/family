/* @family. — tools/checks/phone-region.js DATES AND TIMES IN THE PHONE'S REGION FORMAT (owner, 25 Dec, owner.json "Sources, more"):
   js/shared-country.js locale_ takes the region of the phone's language setting (navigator.language), so one fmtWhen_ writes every date and time
   as the phone's region does: 12-hour in the US, 24-hour in Britain and Brazil; a server or a check with no phone keeps the school year's country.
   Planted: the region ignored; the clock forced to 24 hours. because: persons+world:cldr */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let sc = read('js/shared-country.js');
  if (p === 'noregion') sc = sc.replace("r = !c && phoneRegion_();", "r = '';");
  if (p === 'h23') sc = sc.replace("const CLOCK_ = { hour: '2-digit', minute: '2-digit' };", "const CLOCK_ = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };");
  const g = re => (re.exec(sc) || [''])[0], src = [/^const COUNTRY_ = [^\n]*/m, /^const CLOCK_ = [^\n]*/m, /^const phoneRegion_ = [^\n]*/m, /^const locale_ = [^\n]*/m, /^const FMT_WHEN_ = [^\n]*/m, /^const fmtWhen_ = [^\n]*/m].map(g).join('\n');
  const say = (nav, lang) => { const C = { lang_: () => lang, SHARED_SETTINGS: { schoolYear: { country: 'GB' } }, Intl, navigator: nav };
    vm.runInNewContext(src + '\nthis.l = locale_(); this.t = fmtWhen_(new Date(2000, 0, 1, 13, 5), CLOCK_);', C); return C.l + ' ' + C.t; };
  [[{ language: 'en-US' }, 'en', /^en-US 0?1:05\sPM$/i], [{ language: 'en-GB' }, 'en', /^en-GB 13:05$/], [{ language: 'pt-BR' }, 'pt-BR', /^pt-BR 13:05$/], [null, 'en', /^en-GB 13:05$/]].forEach(([nav, lang, want]) => {
    let got; try { got = say(nav, lang); } catch (e) { got = 'throws ' + e.message; }
    if (!want.test(got)) out.push('js/shared-country.js: a phone in ' + (nav ? nav.language : 'no region') + ' reads ' + got + ' (want ' + want + ')'); });
  return out;
}
module.exports = { run, fail: 'dates and times do not follow the phone\'s region format', pass: 'dates and times follow the phone\'s region format (12-hour in the US, 24-hour in Britain)',
  breaks: [{ what: 'the phone\'s region ignored', p: 'noregion' }, { what: 'the clock forced to 24 hours', p: 'h23' }] };
