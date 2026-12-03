/* EVERY HOUR BOOKABLE (owner, 2 Dec; because: should.now+world): no fact blocks an hour of the day, so the site's teaching hours are all 24
   (backend/constants.gs AVAIL_HOURS) and data/settings/settings.json holds no `hours` list that could narrow them again. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
function faults(settings, constants) {
  const out = [];
  if (settings && Object.prototype.hasOwnProperty.call(settings, 'hours')) out.push('settings.json has an `hours` list (hours are all 24, never typed)');
  const m = /const AVAIL_HOURS = ([^;\n]*)/.exec(constants || '');
  let hrs = null; try { hrs = m && Function('return ' + m[1])(); } catch (e) { hrs = null; }
  if (!Array.isArray(hrs) || hrs.length !== 24 || hrs.some((h, i) => h !== i)) out.push('backend/constants.gs AVAIL_HOURS is not every hour 0-23');
  return out;
}
function prove() {
  const ok = 'const AVAIL_HOURS = Array.from({ length: 24 }, (_, h) => h);';
  if (faults({}, ok).length) throw new Error('hours-all --prove: a good setup was flagged');
  if (!faults({ hours: [9, 20] }, ok).length) throw new Error('hours-all --prove: an hours list was not caught');
  if (!faults({}, 'const AVAIL_HOURS = [9,10,11,12,13,14,15,16,17,18,19,20];').length) throw new Error('hours-all --prove: 9-20 was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const f = faults(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), fs.readFileSync(path.join(ROOT, 'backend/constants.gs'), 'utf8'));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('hours-all: every hour bookable');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
/* the keeper's settled way (data/settings/choices.json): choices:day-parts. because: keeper */
