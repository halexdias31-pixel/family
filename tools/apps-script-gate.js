#!/usr/bin/env node
/* @family. — tools/apps-script-gate.js WHETHER THE BACKEND MINTS A VERSION (apps-script.yml; owner 6 Dec: 195 of 200 versions, deploys stopped).
   Apps Script keeps at most 200 versions, and the API cannot delete one (its discovery document, checked 6 Dec: projects.versions has only
   get, list, create), so the only cure is to mint fewer. This decides, before `clasp push`:
     1. THE HASH of exactly what clasp pushes (backend/ after the build, sorted by path). The live deployment's description carries
        `h:<12 hex>` (written by the deploy step); an equal hash means nothing changed: skip the push and the version.
     2. THE COUNT, read from projects.versions.list (every page). At or above STOP (180) it fails, naming the fix. An unreadable count fails
        too: never a silent pass.
   Usage on the runner: node tools/apps-script-gate.js   (env SCRIPT_ID, DEPLOYMENT_ID; ~/.clasprc.json written by the step before)
   prints `hash=…` and `skip=true|false` for $GITHUB_OUTPUT. tools/checks/apps-script-gate.js runs `gate()` on fake answers. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const STOP = 180, WARN = 150, CAP = 200, API = 'https://script.googleapis.com/v1/projects/';
const PRUNE = 'Prune by hand: open the Apps Script project > Project history (clock icon, left) > delete old versions (bin icon on each),'
  + ' keeping the newest ones and the version the Active deployment uses (Deploy > Manage deployments shows it). Then re-run the Pages workflow.';

function hashDir(dir) {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const h = crypto.createHash('sha256');
  walk(dir).sort().forEach(f => { h.update(f + '\0'); h.update(fs.readFileSync(f)); h.update('\0'); });
  return h.digest('hex').slice(0, 12);
}

/* every version, following nextPageToken; get(url) -> parsed JSON (throws on HTTP error) */
async function countVersions(get, scriptId) {
  let n = 0, token = '', pages = 0;
  do {
    const j = await get(API + scriptId + '/versions?pageSize=50' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
    if (!j || typeof j !== 'object') throw new Error('versions.list gave no answer');
    n += (j.versions || []).length; token = j.nextPageToken || '';
    if (++pages > 20) throw new Error('versions.list paged more than 20 times');
  } while (token);
  return n;
}

/* -> { hash, skip, count, warn, error } ; never throws: an API failure is an error the step prints and fails on */
async function gate({ get, scriptId, deploymentId, hash }) {
  const out = { hash, skip: false, count: null, warn: '', error: '' };
  try {
    if (deploymentId) {
      const d = await get(API + scriptId + '/deployments/' + deploymentId);
      const desc = String(((d || {}).deploymentConfig || {}).description || '');
      if (desc.split(/\s+/).includes('h:' + hash)) { out.skip = true; return out; }
    }
    out.count = await countVersions(get, scriptId);
  } catch (e) {
    out.error = 'Could not read the Apps Script deployment or versions (' + e.message + '), so no version was made. Is the Apps Script API on'
      + ' (https://script.google.com/home/usersettings) and CLASP_CREDENTIALS current?';
    return out;
  }
  if (out.count >= STOP) out.error = 'Apps Script project has ' + out.count + ' of ' + CAP + ' versions (this deploy stops at ' + STOP
    + ', the API cannot delete versions). ' + PRUNE;
  else if (out.count >= WARN) out.warn = 'Apps Script project has ' + out.count + ' of ' + CAP + ' versions; deploys stop at ' + STOP + '. ' + PRUNE;
  return out;
}

/* the runner's fetch, with clasp 2's stored refresh token exchanged for an access token */
async function realGet() {
  const rc = JSON.parse(fs.readFileSync(path.join(require('os').homedir(), '.clasprc.json'), 'utf8'));
  const t = rc.token || (rc.tokens && rc.tokens.default) || {}, o = rc.oauth2ClientSettings || {};
  const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh_token || '',
    client_id: o.clientId || t.client_id || '', client_secret: o.clientSecret || t.client_secret || '' });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body });
  const tok = await r.json();
  if (!r.ok || !tok.access_token) throw new Error('token refresh failed: HTTP ' + r.status);
  return async url => {
    const res = await fetch(url, { headers: { authorization: 'Bearer ' + tok.access_token } });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' from ' + url.replace(/projects\/[^/]+/, 'projects/…'));
    return res.json();
  };
}

if (require.main === module) (async () => {
  const hash = hashDir('backend');
  let get; try { get = await realGet(); } catch (e) { get = async () => { throw e; }; }
  const r = await gate({ get, scriptId: process.env.SCRIPT_ID, deploymentId: process.env.DEPLOYMENT_ID, hash });
  console.log('hash=' + r.hash); console.log('skip=' + r.skip);
  if (r.skip) { console.error('::notice::Skipped: the live deployment already runs these exact files (h:' + hash + '); no version made.'); return; }
  console.error('versions: ' + r.count + ' of ' + CAP);
  if (r.warn) console.error('::warning::' + r.warn);
  if (r.error) { console.error('::error::' + r.error); process.exit(1); }
})();

module.exports = { gate, hashDir, countVersions, STOP, WARN };
