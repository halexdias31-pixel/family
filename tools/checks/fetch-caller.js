/* @family. — tools/checks/fetch-caller.js EVERY FETCH COUNTED BY WHO ASKED, AND A DRIVEN BROWSER'S PICTURES READ THROUGH DRIVEAPP (1 Jan: 15,006 of
   the day's fetches went to Drive and nothing named the caller). backend's vm: a fetch made in a request is counted as 'by action:door:who';
   a deploy's and a driven browser's requests read pictures through DriveApp, a guest's do not; the site sends `bot` from navigator.webdriver.
   Planted: the caller not counted; a bot's pictures fetched; the site not saying it is driven. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function run(t, tracked, plant) {
  const out = [], src = plant && plant.src ? plant.src() : {};
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2027, 0, 1, 12, 0), console: { log() {}, warn() {}, error() {} }, src: Object.fromEntries(Object.entries(src).filter(([k]) => /\.gs$/.test(k))) });
  B.$(`(() => { globalThis.__k = {}; quotaUse_ = (k, n) => { __k[k] = (__k[k] || 0) + n; }; payloadCache_ = () => ({ get: () => null, put() {} });
    UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200 }), fetchAll: r => r.map(() => ({ getResponseCode: () => 200 })) }; })()`);
  const who = b => { B.$('requestFresh_ = requestFresh_; FIGS_BY_DRIVE_ = false; fetchCaller_(' + JSON.stringify(b) + ')'); return B.$('FIGS_BY_DRIVE_'); };
  if (!who({ action: 'task', door: 'get', device: 'deploy' })) out.push('a deploy\'s read does not read pictures through DriveApp');
  if (!who({ action: 'task', door: 'get', bot: 1 })) out.push('a driven browser\'s read does not read pictures through DriveApp');
  if (who({ action: 'task', door: 'get' })) out.push('a guest\'s read reads pictures through DriveApp (slow for a person)');
  B.$("urlFetch_('https://www.googleapis.com/x'); urlFetchAll_([{ url: 'https://www.googleapis.com/y' }])");
  const k = B.$('__k'); if (k['by task:get:guest'] !== 2) out.push('two fetches a guest\'s read made were counted as ' + JSON.stringify(k) + ' (by task:get:guest 2)');
  const js = src['js/store.js'] || R('js/store.js');
  if (!/if \(typeof navigator === 'object' && navigator\.webdriver\) b\.bot = 1;/.test(js)) out.push('the site does not say a driven browser is one (`bot`)');
  return out;
}
module.exports = { run, fail: 'a fetch is not counted by who asked', pass: 'every fetch counted by who asked; a deploy\'s or driven browser\'s pictures through DriveApp',
  breaks: [{ what: 'the caller not counted', src: () => ({ 'fetch-site.gs': R('backend/fetch-site.gs').replace("quotaUse_('by ' +", "(() => {})('by ' +") }) },
    { what: "a bot's pictures fetched", src: () => ({ 'fetch-site.gs': R('backend/fetch-site.gs').replace("if (who === 'deploy' || who === 'bot')", "if (who === 'deploy')") }) },
    { what: 'the site not saying it is driven', src: () => ({ 'js/store.js': R('js/store.js').replace('navigator.webdriver) b.bot = 1;', 'false) b.bot = 1;') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('fetch-caller: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('fetch-caller: break not caught: ' + b.what)); console.log('fetch-caller: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
