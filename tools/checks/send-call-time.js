/* @family. — tools/checks/send-call-time.js A PACK'S CALL WAITS ITS WHOLE SEND_CALL_MS (1 Jan, papers runs 53090081813 and 53101420135: calls
   "dropped: fetch failed" at 301 s, Node's fetch giving up on the answer's headers after five minutes though papers.yml gives a call 420 s;
   the Ledger had done the work, and the pack went again in halves, 600-1,000 s a pack): tools/send-packs.js posts with postJson (node's https,
   no header wait of its own), following Apps Script's redirect to the answer as a GET, and gives up only at the call's own time. Driven here
   against a local door: one that redirects, one slower than the call. Planted: the post by fetch again; the redirect not followed; no time
   kept. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const DRIVE = `
const http = require('http'), S = require(process.argv[1]), plant = process.argv[2];
let post = S.postJson;
if (plant === 'hop') post = (u, b, ms) => S.postJson(u, b, ms, { 'http:': { request: (U, o, cb) => require('http').request(U, o, res => { delete res.headers.location; res.statusCode = 200; cb(res); }) } });
if (plant === 'time') post = (u, b, ms) => S.postJson(u, b, 1e9);
const srv = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
  if (q.url === '/exec' && q.method === 'POST') { r.writeHead(302, { location: '/echo?x=' + encodeURIComponent(b) }); return r.end(); }
  if (q.url.startsWith('/echo') && q.method === 'GET') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ counts: { got: decodeURIComponent(q.url.split('x=')[1]) } })); }
  if (q.url === '/slow') return setTimeout(() => { r.writeHead(200); r.end('{}'); }, 1500);
  r.writeHead(404); r.end(); }); });
srv.listen(0, '127.0.0.1', async () => { const at = 'http://127.0.0.1:' + srv.address().port, out = {};
  out.hop = await Promise.race([post(at + '/exec', '{"a":1}', 3000), new Promise(ok => setTimeout(() => ok({ error: 'hung' }), 2500))]);
  out.slow = await Promise.race([post(at + '/slow', '{}', 300), new Promise(ok => setTimeout(() => ok({ error: 'hung' }), 1200))]);
  console.log(JSON.stringify(out)); srv.close(); process.exit(0); });`;
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let src = R('tools/send-packs.js');
  if (p === 'fetch') src = src.replace(/postJson\(api, /, 'fetch(api, ');
  if (/\bfetch\(api/.test(src) || !/const post = pack => postJson\(api, [^\n]*, CALL\)/.test(src)) out.push('a pack is posted without postJson and its call\'s own time: Node\'s fetch drops it at five minutes');
  const r = spawnSync(process.execPath, ['-e', DRIVE, path.join(__dirname, '../send-packs.js'), p || ''], { encoding: 'utf8', timeout: 20000 });
  let got = null; try { got = JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { out.push('the local door could not be driven: ' + String(r.stderr || e.message).slice(0, 200)); return out; }
  if (!(got.hop && got.hop.counts && got.hop.counts.got === '{"a":1}')) out.push('the redirect to the answer is not followed: ' + JSON.stringify(got.hop).slice(0, 120));
  if (!(got.slow && /^dropped: /.test(got.slow.error || ''))) out.push('a call slower than its time is not given up at it: ' + JSON.stringify(got.slow).slice(0, 120));
  return out;
}
module.exports = { run, fail: 'a pack\'s call is dropped before its own time', pass: 'a pack\'s call waits its whole time, its redirect followed',
  breaks: [{ what: 'the post by fetch again', p: 'fetch' }, { what: 'the redirect not followed', p: 'hop' }, { what: 'no time kept', p: 'time' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]); o.forEach(x => console.error('send-call-time: ' + x));
  caught.filter(c => !c[1]).forEach(c => console.error('send-call-time: break not caught: ' + c[0]));
  const bad = o.length || caught.some(c => !c[1]); console.log('send-call-time: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
