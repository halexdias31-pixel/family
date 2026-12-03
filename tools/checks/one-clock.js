/* @family. — tools/checks/one-clock.js ONE TIME MODEL (owner, 3 Dec; fact `site`: a thing's time is a day and a part of that day as each person
   in its set has it; the keeper's three parts from 05:00, settings.json keeperDay): every time is read as { day, part } by js/shared-when.js
   whenOf_ / keeperWhen_. Fails when backend/ or js/ reads the machine's own hour (getHours() on now), keeps a window of minutes of its own
   (a *_TTL_MS or *_WINDOW constant), or types a time of day ('HH:MM' other than the day's 00:00 and 23:59 ends) outside the generated
   settings and the expiring one-off jobs. Run in-process by tools/check.js, which also proves each break is caught. because: site.holds+keeper */
'use strict';
const GEN = /^(backend\/constants\.gs|js\/core\.js|backend\/access-job-[^/]+\.gs)$/;
const HOUR = /new Date\(\)\.getHours\(\)/, WINDOW = /\bconst \w*_(?:TTL_MS|WINDOW\w*)\s*=/, TYPED = /['"](?!00:00|23:59)(?:[01]\d|2[0-3]):[0-5]\d['"]/;
const code = l => l.replace(/\/\/.*|\/\*.*?\*\//g, '');
module.exports = {
  files: f => /^(js|backend)\/.*\.(js|gs)$/.test(f) && !GEN.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => { const c = code(l); return HOUR.test(c) || WINDOW.test(c) || TYPED.test(c) ? f + ':' + (i + 1) : null; }).filter(Boolean),
  breaks: [['x.gs', 'const h = new Date().getHours() * 60;'], ['x.gs', 'const HANDS_TTL_MS = 30 * 60 * 1000;'], ['x.js', "const DAY_PARTS = ['06:00', '12:00', '18:00'];"]],
  clean: [['x.js', "const w = keeperWhen_(iso);"], ['x.gs', "lsMin_(d0 + 'T00:00')"]],
  fail: 'read a time as a day and the person\'s day part (js/shared-when.js); no other clock or window',
  pass: 'one time model: a day and the person\'s day part'
};
