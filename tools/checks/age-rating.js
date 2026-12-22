/* @family. — tools/checks/age-rating.js CHILDREN SEE LESS ONLY BY AGE RATING (owner, 22 Dec, owner.json "People, sharing and privacy"): in
   the backend VM on 12 Dec 2026, taskMaySee_ sends a task rated 12 to a person on it who turned 12 that day and to an adult, but not to one
   who turns 12 the next day, nor to a person with no birthday; the site's holder is sent it; the same task with no rating goes to the child.
   js/shared-age.js answers the same from the sign-in's three boxes, and js/access.js sees_ asks it. Made-up ids and dates only.
   Planted: the backend gate gone; the site's gate gone; a birthday counted a day late. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
function run(read, tracked, plant) {
  const rd = f => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return plant && plant.file === f ? plant.edit(t) : t; }, src = {}, out = [];
  if (plant) src[plant.file.replace(/^backend\//, '').replace(/^js\//, '../js/')] = rd(plant.file);
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 12, 12, 0), src });
  const people = { turned: '2014-12-12', notYet: '2014-12-13', adult: '1990-01-01', none: '' };
  const row = r => Object.assign({ title: 'Made-up', person_id: Object.keys(people).map(k => 'P-' + k).concat('P-site') }, r);
  const see = (data, k, site) => B.$('taskMaySee_(TASK_STORE_KINDS.kinds.task, ' + JSON.stringify(data) + ', ' + JSON.stringify({ row: { person_id: 'P-' + k, date_of_birth: people[k] || '' }, id: 'P-' + k, site: !!site, family: [], children: null, reach: null }) + ')');
  const want = { turned: true, notYet: false, adult: true, none: false };
  Object.keys(want).forEach(k => { const g = !!see(row({ age_rating: 12 }), k); if (g !== want[k]) out.push('the backend ' + (g ? 'sends' : 'withholds') + ' a task rated 12 ' + (g ? 'to' : 'from') + ' ' + k + ' (born ' + (people[k] || 'unknown') + ')'); });
  if (!see(row({ age_rating: 12 }), 'none', true)) out.push('the site\'s holder is not sent a rated task');
  if (!see(row({}), 'notYet')) out.push('a child is withheld a task with no age rating');
  const A = {}; require('vm').runInNewContext(rd('js/shared-age.js') + ';this.f = (x, y, m, d) => ageRatedOut_(x, ageFromParts_(y, m, d, new Date(2026, 11, 12)));', A);
  if (A.f({ age_rating: 12 }, '2014', '12', '12') || !A.f({ age_rating: 12 }, '2014', '12', '13') || !A.f({ age_rating: 12 }) || A.f({}, '', '', '')) out.push('js/shared-age.js does not rate by birthday as the backend does');
  if (!/ageRatedOut_\(x, u \? ageFromParts_\(u\.dob_y, u\.dob_m, u\.dob_d\) : null\)/.test(rd('js/access.js'))) out.push('js/access.js sees_ does not ask the age rating');
  return out;
}
module.exports = { run, fail: 'a record with an age rating reaches a person under that age, or a child is hidden something unrated', pass: 'an age rating hides a record from a person under it, by their birthday; nothing else',
  breaks: [{ what: 'backend gate gone', file: 'backend/items.gs', edit: t => t.replace('if (!v.site && typeof ageRatedOut_', 'if (false && typeof ageRatedOut_') },
    { what: 'site gate gone', file: 'js/access.js', edit: t => t.replace(/  if \(!\(u && u\.site\) && ageRatedOut_[^\n]*\n/, '') },
    { what: 'a day late', file: 'js/shared-age.js', edit: t => t.replace('n.getDate() < b.getDate()', 'n.getDate() <= b.getDate()') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('age-rating: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]);
  console.log('age-rating: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
