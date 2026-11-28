#!/usr/bin/env node
/* @family. — tools/bank-holidays.js BANK HOLIDAYS BY FORMULA (rule 1.39, 1.75, owner 28 Nov: formula only, no list, no refresh): js/arcade.js
   tdBankHolidays_ (England and Wales; copied into backend/cards-gen.gs, read by booking.gs bankHolidays) against gov.uk's published dates for
   2019-2028 below. The government's one-off changes (2020 VE day move, 2022 Jubilee move and the State Funeral, 2023 Coronation) are listed as the
   expected differences the formula ignores on purpose; any other difference fails. The backend copy is checked to be the site's. --prove breaks
   Easter and the Christmas substitute rule and shows each break caught. Fails the build. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ROOT, report, main } = require('./lib/gen.js');

/* gov.uk https://www.gov.uk/bank-holidays.json, england-and-wales, as published (28 Nov 2026). */
const GOVUK = {
  2019: ['01-01', '04-19', '04-22', '05-06', '05-27', '08-26', '12-25', '12-26'],
  2020: ['01-01', '04-10', '04-13', '05-08', '05-25', '08-31', '12-25', '12-28'],
  2021: ['01-01', '04-02', '04-05', '05-03', '05-31', '08-30', '12-27', '12-28'],
  2022: ['01-03', '04-15', '04-18', '05-02', '06-02', '06-03', '08-29', '09-19', '12-26', '12-27'],
  2023: ['01-02', '04-07', '04-10', '05-01', '05-08', '05-29', '08-28', '12-25', '12-26'],
  2024: ['01-01', '03-29', '04-01', '05-06', '05-27', '08-26', '12-25', '12-26'],
  2025: ['01-01', '04-18', '04-21', '05-05', '05-26', '08-25', '12-25', '12-26'],
  2026: ['01-01', '04-03', '04-06', '05-04', '05-25', '08-31', '12-25', '12-28'],
  2027: ['01-01', '03-26', '03-29', '05-03', '05-31', '08-30', '12-27', '12-28'],
  2028: ['01-03', '04-14', '04-17', '05-01', '05-29', '08-28', '12-25', '12-26'],
};
/* THE GOVERNMENT'S ONE-OFFS: in gov.uk's list and not the formula's (+), or the formula's and not gov.uk's (-). */
const ONE_OFFS = {
  '2020-05-08': '+ Early May moved to VE day', '2020-05-04': '- the first Monday, moved that year',
  '2022-06-02': '+ Spring moved for the Platinum Jubilee', '2022-06-03': '+ Platinum Jubilee', '2022-05-30': '- the last Monday, moved that year',
  '2022-09-19': '+ State Funeral of Queen Elizabeth II', '2023-05-08': '+ Coronation of King Charles III',
};

function load(src) {
  const ctx = {};
  vm.createContext(ctx);
  const fn = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n').exec(src); if (!m) throw new Error('no ' + n); return m[0]; };
  vm.runInContext(fn('tdEaster_') + fn('tdBankHolidays_') + 'this.f = tdBankHolidays_;', ctx);
  return ctx.f;
}
function diffs(f) {
  const out = [];
  Object.keys(GOVUK).forEach(y => {
    const want = GOVUK[y].map(d => y + '-' + d), got = f(+y).map(h => h[0]);
    want.filter(d => got.indexOf(d) < 0).forEach(d => out.push('+' + d));
    got.filter(d => want.indexOf(d) < 0).forEach(d => out.push('-' + d));
  });
  return out;
}
const unexpected = f => diffs(f).filter(x => !(ONE_OFFS[x.slice(1)] && ONE_OFFS[x.slice(1)][0] === x[0]));
const missingOneOffs = f => { const d = diffs(f); return Object.keys(ONE_OFFS).filter(k => d.indexOf(ONE_OFFS[k][0] + k) < 0); };

function run() {
  const site = fs.readFileSync(path.join(ROOT, 'js/arcade.js'), 'utf8'), back = fs.readFileSync(path.join(ROOT, 'backend/cards-gen.gs'), 'utf8');
  const bk = fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
  const f = load(site), bad = [];
  const u = unexpected(f), mo = missingOneOffs(f);
  if (u.length) bad.push('differs from gov.uk: ' + u.join(', '));
  if (mo.length) bad.push('a listed one-off no longer differs (update ONE_OFFS): ' + mo.join(', '));
  if (!f(2022).every((h, i, a) => !i || a[i - 1][0] < h[0]) || f(2022).find(h => h[0] === '2022-12-26')[1] !== 'Boxing Day') bad.push('names and order as gov.uk (2022: Boxing Day the 26th)');
  const body = s => (/\nfunction tdBankHolidays_\([\s\S]*?\n\}\n/.exec(s) || [''])[0];
  if (!body(back) || body(back) !== body(site)) bad.push('backend/cards-gen.gs holds the site\'s tdBankHolidays_ (run node tools/build.js)');
  if (!/function bankHolidays\(y\) \{\n  return tdBankHolidays_\(y\)/.test(bk) || /SHARED_SETTINGS\.bankHolidays/.test(bk)) bad.push('booking.gs bankHolidays reads only the formula');
  /* --prove: Easter broken (a week late), and the substitute rule broken (no weekend move for Christmas). */
  const breaks = [
    ['Easter', site.replace('return D(yy, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);', 'return D(yy, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 8);')],
    ['Christmas substitute', site.replace('let c = D(11, 25); while (!wk(c)) c = add(c, 1);', 'let c = D(11, 25);')],
    ['Boxing Day substitute', site.replace('let b = add(c, 1); while (!wk(b)) b = add(b, 1);', 'let b = add(c, 1);')],
    ['New Year substitute', site.replace('let ny = D(0, 1); while (!wk(ny)) ny = add(ny, 1);', 'let ny = D(0, 1);')],
    ['last Monday', site.replace('return add(d, -((d.getDay() + 6) % 7)); };', 'return add(d, -((d.getDay() + 5) % 7)); };')],
  ];
  const missed = breaks.filter(([n, s]) => s === site || !unexpected(load(s)).length).map(([n]) => n);
  if (missed.length) bad.push('proved by mutation: missed ' + missed.join(', '));
  if (process.argv.includes('--prove')) console.log('  --prove: ' + (missed.length ? 'break(s) missed: ' + missed.join(', ') : 'every break caught (' + breaks.map(b => b[0]).join(', ') + ')'));
  console.log('bank-holidays: the formula against gov.uk 2019-2028, ' + Object.keys(ONE_OFFS).length + ' one-offs expected; ' + bad.length + ' broken' + (bad.length ? ': ' + bad.join(' | ') : ''));
  report('bank-holidays', bad, 'bank holiday rule(s) broken');
  return { n: 6, bad: bad.length };
}
module.exports = { run };
main(module, run);
