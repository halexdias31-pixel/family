/* install-test.js - the e-ink screen's install page in jsdom with a pretend board: node tools/eink/test/install-test.js.
   No board, no network. Step 1 (Install) as tools/epaper-verse's test; step 2 (Wi-Fi and the screen address) against a pretend
   eink.cpp that answers HELLO, WIFI, PASS, URL and SAVE as the firmware does. All the values are made up. */
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const DIR = process.env.EINK_DIR || path.join(__dirname, '..');   // a planted copy (tools/checks/eink.js), else this folder

/* A pretend esptool-js: records what the page asked, fails where the case says. */
const FAKE_ESPTOOL = `
export class Transport { constructor(port) { this.port = port; } async disconnect() { LOG.push('disconnect'); }
  async setDTR(v) { LOG.push('dtr ' + v); } async setRTS(v) { LOG.push('rts ' + v); } }
export class ESPLoader {
  constructor(o) { this.t = o.transport; LOG.push('filters ' + JSON.stringify(FILTERS)); }
  async main() { if (CASE.main) { const e = new Error('x'); e.name = CASE.main; throw e; } LOG.push('main'); }
  async writeFlash(o) { LOG.push('write ' + o.fileArray[0].address + ' ' + o.fileArray[0].data.length + ' md5 ' + (o.calculateMD5Hash ? o.calculateMD5Hash() : 'none')); o.reportProgress(0, 5, 10); o.reportProgress(0, 10, 10); }
}`;

/* A pretend navigator.serial with one Espressif port whose streams answer as eink.cpp's hear() does.
   CASE.silent: never answers; CASE.verse: the old verse program; CASE.offline: saved but no Wi-Fi; CASE.slow: READY only after 3 HELLOs. */
const FAKE_SERIAL = () => {
  window.LOG = []; window.SENT = []; window.CASE = JSON.parse(decodeURIComponent(location.hash.slice(1)) || '{}');
  window.FILTERS = null;
  let push = null, held = {}, hellos = 0;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const answer = s => push && push(enc.encode(s + '\r\n'));
  const port = {
    getInfo: () => ({ usbVendorId: 0x303a }),
    async open(o) { LOG.push('open ' + o.baudRate); },
    async close() { LOG.push('close'); },
    readable: new ReadableStream({ start(c) { push = b => c.enqueue(b); } }),
    writable: new WritableStream({ write(chunk) {
      dec.decode(chunk).split('\n').filter(Boolean).forEach(l => {
        SENT.push(l);
        if (CASE.silent) return;
        if (l === 'HELLO') { if (++hellos > (CASE.slow ? 3 : 0)) answer(CASE.verse ? 'READY epaper-verse 499' : 'READY eink 1'); }
        else if (/^(WIFI|PASS|URL) ?/.test(l)) { held[l.split(' ')[0]] = l.slice(l.indexOf(' ') + 1); answer('OK'); }
        else if (l === 'SAVE') { window.NVS = Object.assign({}, held); answer('SAVED'); setTimeout(() => answer(CASE.offline ? 'DRAWN offline' : 'DRAWN fresh'), 100); }
      });
    } }),
  };
  Object.defineProperty(navigator, 'serial', { value: {
    async requestPort(o) { FILTERS = o.filters; if (CASE.none) { const e = new Error('none'); e.name = 'NotFoundError'; throw e; } return port; },
    async getPorts() { return [port]; },
  } });
};

const say = (page, id = 'say') => page.locator('#' + id).textContent();
const until = async (p, id, re, ms) => { const end = Date.now() + (ms || 10000);
  while (!re.test(p.doc.getElementById(id).textContent)) { if (Date.now() > end) throw new Error('waited for ' + re + ' in #' + id); await new Promise(r => setTimeout(r, 20)); } };
/* THE PAGE, in jsdom (no browser on the runner): install.html as served, install.js run in it with esptool-js's import replaced by the pretend
   one, fetch answering from this folder; the few page calls the cases use (click, fill, evaluate, inputValue, getAttribute, a locator's text). */
function page(c) {
  const html = fs.readFileSync(path.join(DIR, 'install.html'), 'utf8');
  if (!/<script src="install\.js"><\/script>/.test(html)) throw new Error('install.html does not load install.js');
  const dom = new JSDOM(html.replace('<script src="install.js"></script>', ''),
    { url: 'https://screen.test/install.html#' + encodeURIComponent(JSON.stringify(c)), runScripts: 'outside-only' });
  const w = dom.window, errs = [];
  Object.assign(w, { TextEncoder, TextDecoder, ReadableStream, WritableStream });
  w.fetch = async u => { const f = path.join(DIR, new URL(u, w.location.href).pathname.replace(/^\//, '')); const b = fs.readFileSync(f);
    return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), text: async () => b.toString('utf8') }; };
  w.addEventListener('error', e => errs.push(e.message)); w.addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
  w.eval('(' + FAKE_SERIAL + ')()');
  const js = fs.readFileSync(path.join(DIR, 'install.js'), 'utf8');
  if (!/^const ESPTOOL = 'https:\/\/unpkg\.com\/esptool-js@[\d.]+\/bundle\.js';$/m.test(js) || js.indexOf('await import(ESPTOOL)') === -1) errs.push('install.js does not load esptool-js as expected');
  w.eval(FAKE_ESPTOOL.replace(/export class (\w+)/g, 'window.$1 = class $1') + '\n' + js.replace('await import(ESPTOOL)', '{ ESPLoader: window.ESPLoader, Transport: window.Transport }'));
  const doc = w.document, $ = sel => doc.querySelector(sel);
  return { doc, errs, close: () => w.close(),
    click: async sel => { $(sel).click(); },
    fill: async (sel, v) => { $(sel).value = v; },
    evaluate: async fn => w.eval('(' + fn + ')()'),
    inputValue: async sel => $(sel).value,
    getAttribute: async (sel, a) => $(sel).getAttribute(a),
    locator: sel => ({ textContent: async () => $(sel).textContent }) };
}
const SSID = 'Made-up Wifi 5G', PASS = 'not a real password', URL_OK = 'https://script.example.test/macros/s/MADEUP/exec?eink=' + 'f'.repeat(64);
const fill = async (p, ssid, pass, url) => { await p.fill('#ssid', ssid); await p.fill('#pass', pass); await p.fill('#url', url); await p.click('#send'); };
const stored = p => p.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + document.cookie);

const CABLE = /Try a different cable/, NOT_SCREEN = /not the screen address/;
const cases = [
  /* STEP 1: INSTALL */
  ['install: no board in the list', { none: 1 }, async p => { await p.click('#go'); await until(p, 'say', CABLE); return true; }],
  ['install: port busy', { main: 'NetworkError' }, async p => { await p.click('#go'); await until(p, 'say', /Close other tabs/); return true; }],
  ['install: will not enter download mode, told to hold ☀', { main: 'Error' }, async p => { await p.click('#go'); await until(p, 'say', /hold ☀/); return true; }],
  ['install: filtered, written at 0 against the md5, reset, told to replug', {}, async p => {
    await p.click('#go'); await until(p, 'say', /^Installed/);
    const log = await p.evaluate(() => LOG.join('; '));
    const bin = fs.readFileSync(path.join(DIR, 'eink.bin')), md5 = require('crypto').createHash('md5').update(bin).digest('hex');
    return fs.readFileSync(path.join(DIR, 'eink.md5'), 'utf8').trim() === md5 && log.includes('filters [{"usbVendorId":12346}]')
      && log.includes('write 0 ' + bin.length + ' md5 ' + md5) && log.includes('dtr false; rts true; rts false; disconnect');
  }],
  /* STEP 2: WI-FI AND THE SCREEN ADDRESS */
  ['settings: sent in order, kept by the board, drawn, nothing kept by the page, password field cleared', {}, async p => {
    await fill(p, SSID, PASS, URL_OK); await until(p, 'say2', /^Done/);
    const sent = await p.evaluate(() => SENT.join('\n')), nvs = await p.evaluate(() => NVS), log = await p.evaluate(() => LOG.join('; '));
    return sent === ['HELLO', 'WIFI ' + SSID, 'PASS ' + PASS, 'URL ' + URL_OK, 'SAVE'].join('\n') && nvs.WIFI === SSID && nvs.PASS === PASS && nvs.URL === URL_OK
      && log.includes('open 115200') && log.includes('close') && (await p.inputValue('#pass')) === ''
      && !/password|eink=/.test(await stored(p)) && (await p.getAttribute('#cfg', 'autocomplete')) === 'off';
  }],
  ['settings: an open network (no password) is sent as an empty PASS', {}, async p => {
    await fill(p, SSID, '', URL_OK); await until(p, 'say2', /^Done/);
    return (await p.evaluate(() => SENT)).includes('PASS ');
  }],
  ['settings: a board still drawing answers after a few HELLOs', { slow: 1 }, async p => { await fill(p, SSID, PASS, URL_OK); await until(p, 'say2', /^Done/, 15000); return true; }],
  ['settings: saved but no Wi-Fi says check the Wi-Fi', { offline: 1 }, async p => { await fill(p, SSID, PASS, URL_OK); await until(p, 'say2', /could not reach the site/); return true; }],
  ['settings: the verse program asks for step 1', { verse: 1 }, async p => {
    await fill(p, SSID, PASS, URL_OK); await until(p, 'say2', /Do step 1/);
    return !(await p.evaluate(() => SENT.some(l => /^(WIFI|PASS|URL)/.test(l))));
  }],
  ['settings: not the screen address is refused before anything is sent', {}, async p => {
    await fill(p, SSID, PASS, 'http://example.test/?eink=x'); await until(p, 'say2', NOT_SCREEN);
    await fill(p, SSID, PASS, 'https://example.test/exec?docket=' + 'f'.repeat(64)); await until(p, 'say2', NOT_SCREEN);
    return (await p.evaluate(() => SENT.length)) === 0;
  }],
  ['settings: no screen in the list', { none: 1 }, async p => { await fill(p, SSID, PASS, URL_OK); await until(p, 'say2', CABLE); return true; }],
];

(async () => {
  const fails = [];
  /* The .bin and the repo hold none of the made-up secrets' shapes: no Wi-Fi details or screen address are built in. */
  const bin = fs.readFileSync(path.join(DIR, 'eink.bin')).toString('latin1');
  if (/eink=[0-9a-f]{16}|docket=[0-9a-f]{16}|script\.google\.com\/macros\/s\//.test(bin)) fails.push('the .bin holds a screen address');
  for (const [name, c, ok] of cases) {
    const p = page(c);
    let good = false;
    try { good = await ok(p); } catch (e) { p.errs.push(e.message.split('\n')[0]); }
    if (!good || p.errs.length) fails.push(name + ': says "' + (await say(p)) + '" / "' + (await say(p, 'say2')) + '" ' + p.errs.join(' '));
    p.close();
  }
  if (fails.length) { console.log('FAILED — e-ink screen install page\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('install-test: ' + cases.length + ' cases with a pretend board');
  process.exit(0);
})();
