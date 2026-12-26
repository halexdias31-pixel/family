#!/usr/bin/env node
/* @family. — tools/gen-keys-post.js THE GENERATED SETS' KEYS TO THE BACKEND, NEVER THE SITE (owner, 24 Dec: no key leaves the server):
   run by the deploy's backend job (.github/workflows/apps-script.yml) after the build wrote data/gen/keys/*.json, it sends them through the
   machine door (backend/library-machine.gs, CI key) in parts (backend/gen-keys.gs genKeysPart_, the same sum here); a part whose hash the
   backend already holds is not sent. The Pages artifact never carries data/gen/keys (tools/lib/served.js). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PARTS = +(/parts: (\d+)/.exec(fs.readFileSync(path.join(__dirname, '..', 'backend', 'gen-keys.gs'), 'utf8')) || [])[1]; /* backend/gen-keys.gs GEN_KEYS_.parts, read from there */
const part = pid => { let n = 0; for (const ch of String(pid)) n += ch.charCodeAt(0); return n % PARTS; };
module.exports = { part, PARTS };
if (require.main === module) (async () => {
  const API = require('./lib/backend-url.js')(), cred = process.env.CLASP_CREDENTIALS;
  if (!API || !cred) { console.log('gen-keys-post: no backend address or credentials: skipped'); return; }
  const key = crypto.createHash('sha256').update(cred + ':papers').digest('hex'), dir = path.join(__dirname, '..', 'data', 'gen', 'keys');
  const parts = Array.from({ length: PARTS }, () => ({}));
  fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().forEach(f => { const p = f.slice(0, -5); parts[part(p)][p] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); });
  const call = async b => { for (let t = 0; t < 4; t++) { try { const r = await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(Object.assign({ action: 'libImportMachine', ciKey: key }, b)), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(5 * 6e4) }); const j = JSON.parse(await r.text()); if (j && j.success) return j; throw new Error(JSON.stringify(j)); } catch (e) { if (t === 3) throw e; await new Promise(r => setTimeout(r, 5 * 1e3 * (t + 1))); } } };
  const held = (await call({ genKeysHashes: 1 })).hashes || []; let sent = 0;
  for (let i = 0; i < PARTS; i++) { const h = crypto.createHash('sha256').update(JSON.stringify(parts[i])).digest('hex');
    if (held[i] === h) continue; await call({ genKeys: { part: i, hash: h, sets: parts[i] } }); sent++; }
  console.log('gen-keys-post: ' + sent + ' of ' + PARTS + ' part(s) sent, ' + parts.reduce((n, p) => n + Object.keys(p).length, 0) + ' sets');
})().catch(e => { console.error('gen-keys-post: ' + e.message); process.exit(1); });
