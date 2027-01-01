/* @family. — tools/checks/request-fresh.js A WARM INSTANCE ANSWERS AS A FRESH ONE (8 Dec, found by the Worker parity test: Apps Script reused
   one instance and people.gs PAYERS_, "once per run", kept from an earlier request made the change-PIN skip an events_log row a fresh instance wrote). Two halves:
   every top-level `let`/`var`, and every top-level `const` {} / [] / Map / Set, in the files Apps Script runs (tools/lib/backend-vm.js files)
   is put back by core.gs requestFresh_ (or clearCache, which it calls), bar the few that hold no request's state (KEEP); and the Worker
   parity calls (tools/worker-test.js CALLS) made on ONE reused backend-vm instance give the same replies, Ledger rows, event log, properties
   and mail as a fresh instance each call. Planted: the read cache kept between requests; a memo left out of requestFresh_. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
/* HELD FOR THE INSTANCE'S LIFE, never a request's: filled at load, the same for every request. */
const KEEP = { CARD_EMBEDS: 'cards-render.js: the embed makers, registered at load', FMT_WHEN_: 'date formatters by locale and zone',
  SPELL_KEYS: 'a spelling to its key, from the code alone', SCRIPT_CACHE_: 'core.gs payloadCache_: the script cache handle, the same for every request', SHEET_MARK_DATA_: 'email-sheet.gs sheetMarkData_: the word map of the constant MARK_DATA, the same for every request', _cache: 'emptied by clearCache', _open: 'emptied by clearCache' };

function bodyOf(src, fn) { const i = src.indexOf('function ' + fn + '('); if (i < 0) return ''; const j = src.indexOf('\n}', i); return src.slice(i, j); }
function staticFaults(plant) {
  const BV = require('../lib/backend-vm.js'), dir = path.join(ROOT, 'backend'), out = [];
  const srcs = BV.files(dir).filter(f => /\.(gs|js)$/.test(f)).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
  let core = (srcs.find(([f]) => f === 'core.gs') || [, ''])[1];
  if (plant && plant.drop) core = core.replace(plant.drop, '');
  const reset = bodyOf(core, 'requestFresh_') + bodyOf(core, 'clearCache');
  const FRESH = /requestFresh_\(\)/;
  if (!FRESH.test(bodyOf(fs.readFileSync(path.join(dir, 'doget.gs'), 'utf8'), 'doGet'))) out.push('doGet does not begin with requestFresh_()');
  if (!FRESH.test(bodyOf(fs.readFileSync(path.join(dir, 'dopost.gs'), 'utf8'), 'doPost'))) out.push('doPost does not begin with requestFresh_()');
  srcs.forEach(([f, s]) => s.split('\n').forEach(line => {
    let names = [];
    const d = /^(?:let|var)\s+([^;]*)/.exec(line);
    if (d) { let m; const re = /(?:^|,\s*)([A-Za-z_$][\w$]*)\s*(?==|,|$)/g; while ((m = re.exec(d[1]))) names.push(m[1]); }
    const c = /^const\s+([A-Za-z_$][\w$]*)\s*=\s*(\{\}|\[\]|new (?:Map|Set)\(\))/.exec(line);
    if (c) names.push(c[1]);
    names.filter(n => !KEEP[n] && !new RegExp('\\b' + n.replace(/\$/g, '\\$') + '\\b').test(reset))
      .forEach(n => out.push(f + ': `' + n + '` lives at the top level and core.gs requestFresh_ does not put it back, so a warm instance carries it into the next request'));
  }));
  return out;
}
function dynFaults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--replay'], { encoding: 'utf8', timeout: 180000, env: Object.assign({}, process.env, { REQUEST_FRESH_PLANT: (plant && plant.code) || '' }) });
  if (r.status === 0) return [];
  const said = String(r.stderr || '').split('\n').filter(l => /^request-fresh: /.test(l)).map(l => l.slice(15));
  return said.length ? said.slice(0, 8) : ['request-fresh replay stopped: ' + String(r.stderr || r.error || '').slice(-400)];
}
async function replay(plant) {
  const W = require('../worker-test.js'), BV = require('../lib/backend-vm.js'), F = require('../lib/worker-fixture.js');
  const { google } = await import(path.join(ROOT, 'worker/src/google.mjs'));
  const tabs = () => { const t = F.tabs(); const B0 = BV.load({ google: google({ book: { ss: null }, props: new Map(), cache: new Map(), outbox: [] }), console: { log() {} } }); t.lib_questions = F.libTab(B0.$); return t; };
  const run = async reuse => { const g = await W.gasSide(google, tabs(), reuse, plant), v = {}, rep = [];
    W.CALLS.forEach(([m, o], i) => { const a = g.call(m, W.fill(o, v), i); rep.push(a); ['token', 'base'].forEach(k => { v[k] = W.said(a, k) || v[k]; }); });
    /* THE LEDGER CHANGED BETWEEN TWO REQUESTS (the owner edits a person's row in the sheet): the next request must read it, never what an
       earlier request read; a warm instance holding its read cache answers with the old name. */
    g.edit(bk => { const t = bk.tabs.tasks, r = t && t.v.find(x => x[1] === 'person' && String(x[0]) === W.U.tutor.personId);
      if (r) { const d = JSON.parse(r[6]); d.first_name = 'Edited'; r[6] = JSON.stringify(d); r[2] = 'Edited'; } });
    g.changed(); /* the sheet's change trigger, as an edit by hand fires it: the kept store image's stamp moves (core.gs onSheetChange) */
    rep.push(g.call('GET', W.fill({ person: W.U.tutor.personId, token: '$token', asks: '1', _: '3' }, v), W.CALLS.length));
    return { rep, st: g.state() }; };
  const fresh = await run(false), warm = await run(true), out = [];
  W.CALLS.concat([[, , 'the signed-in open after the Ledger was edited elsewhere']]).forEach(([, , what], i) => { if (fresh.rep[i] !== warm.rep[i]) out.push(what + ': a warm instance answers otherwise\n    fresh: ' + fresh.rep[i].slice(0, 200) + '\n    warm:  ' + warm.rep[i].slice(0, 200)); });
  const tn = [...new Set(Object.keys(fresh.st.tabs).concat(Object.keys(warm.st.tabs)))].sort();
  tn.forEach(n => { const a = fresh.st.tabs[n] || [], b = warm.st.tabs[n] || [];
    if (JSON.stringify(a) === JSON.stringify(b)) return;
    const k = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i).find(i => JSON.stringify(a[i]) !== JSON.stringify(b[i]));
    out.push('the ' + n + ' tab differs (' + a.length + ' rows fresh, ' + b.length + ' warm), first at row ' + (k + 1) + ': ' + JSON.stringify(a[k]).slice(0, 160) + ' | ' + JSON.stringify(b[k]).slice(0, 160)); });
  if (JSON.stringify(fresh.st.props) !== JSON.stringify(warm.st.props)) out.push('the script properties differ');
  if (JSON.stringify(fresh.st.outbox) !== JSON.stringify(warm.st.outbox)) out.push('the mail differs');
  return out;
}
module.exports = { fail: 'a warm Apps Script instance carries one request\'s state into the next',
  pass: 'every top-level variable is put back by requestFresh_; the parity calls on one reused instance answer and write as fresh instances do',
  run: (text, tracked, plant) => (plant && plant.drop ? staticFaults(plant) : plant && plant.code ? dynFaults(plant) : staticFaults(null).concat(dynFaults(null))),
  breaks: [{ what: 'the read cache kept between requests (a warm instance answers from an earlier request; the PAYERS_ leak the parity test once found is no longer reachable once no reply is price-filtered)', code: 'requestFresh_ = (f => function () { const c = clearCache; clearCache = () => {}; try { f(); } finally { clearCache = c; } })(requestFresh_);' },
    { what: 'a memo left out of requestFresh_', drop: ' DOCKET_ON_ = null;' }] };
if (require.main === module && process.argv[2] === '--replay') replay(process.env.REQUEST_FRESH_PLANT || '').then(f => { f.forEach(x => console.error('request-fresh: ' + x)); process.exit(f.length ? 1 : 0); }, e => { console.error(e); process.exit(1); });
else if (require.main === module) { const f = module.exports.run(null, null, null); f.forEach(x => console.error('request-fresh: ' + x)); console.log('request-fresh: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
