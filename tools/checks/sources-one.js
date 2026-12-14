/* @family. — tools/checks/sources-one.js EVERY SOURCE IS ONE ENTRY OF ONE FILE (settings.json contentSources; owner, 8 Dec: one importer).
   Each entry has its own id, a kind the importer knows (paper, worksheet, drive, library) and, where its files are fetched, its permission;
   no other settings file describes a source (no `boards`/`drive` in countries.json, no worksheets.json, no publisher cards in content.json,
   no permissions in settings.json sourceNames), and no tool reads a source anywhere but through tools/lib/sources.js. because: word:derive */
'use strict';
const path = require('path');
const KINDS = ['paper', 'worksheet', 'drive', 'library'];
const READERS = ['tools/gen/regulator-chain.js', 'tools/gen/paper-pdfs.js', 'tools/worksheets.js', 'tools/drive-papers.js', 'tools/content.js'];
function run(read, tracked, plant) {
  plant = plant || {};
  const bad = [], J = f => JSON.parse(plant[f] != null ? plant[f] : read(f)), has = f => plant[f] !== undefined ? plant[f] !== null : tracked.includes(f) && fs.existsSync(path.join(__dirname, '../..', f));
  const S = J('data/settings/settings.json').contentSources.value, ids = new Set();
  (S.sources || []).forEach(s => {
    if (!s.id || ids.has(s.id)) bad.push('a source with no id of its own: ' + (s.id || JSON.stringify(s).slice(0, 60))); ids.add(s.id);
    if (!KINDS.includes(s.kind)) bad.push(s.id + ' has no kind the importer knows (' + KINDS.join(', ') + ')');
    if (s.kind !== 'library' && !s.permission) bad.push(s.id + ' is fetched with no permission recorded');
  });
  const C = J('data/settings/settings.json').examCountries.value, T = J('data/settings/settings.json').contentPipeline.value, N = J('data/settings/settings.json').sourceNames.value;
  if (C.boards || C.drive) bad.push('settings.json examCountries still describes sources (boards/drive)');
  if (T.publishers) bad.push('settings.json contentPipeline still holds publisher cards');
  if (N.permissions) bad.push('settings.json sourceNames still holds permissions');
  if (has('data/settings/worksheets.json')) bad.push('data/settings/worksheets.json is back: a worksheet source is an entry of sources.json');
  READERS.forEach(f => { const s = plant.src && plant.src[f] != null ? plant.src[f] : read(f);
    if (/countries\.json'\)[^;\n]*\.(?:boards|drive)\b|settings\/worksheets\.json|content\.json[^;\n]*\)\.publishers\b/.test(s)) bad.push(f + ' reads a source outside tools/lib/sources.js'); });
  return bad;
}
const fs = require('fs'), R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const withS = f => { const S = JSON.parse(R('data/settings/settings.json')); f(S.contentSources.value.sources); return JSON.stringify(S); };
module.exports = { run,
  fail: 'every source must be one entry of settings.json contentSources, read only through tools/lib/sources.js',
  pass: 'every source is one entry of settings.json contentSources (id, kind, permission), read only through tools/lib/sources.js',
  breaks: [
    { what: 'two sources under one id', 'data/settings/settings.json': withS(L => L.push(Object.assign({}, L[0]))) },
    { what: 'a source of no known kind', 'data/settings/settings.json': withS(L => { L[0].kind = 'site'; }) },
    { what: 'a fetched source with no permission', 'data/settings/settings.json': withS(L => { delete L.find(s => s.id === 'MEDLY').permission; }) },
    { what: 'boards back in settings.json examCountries', 'data/settings/settings.json': (S => { S.examCountries.value.boards = {}; return JSON.stringify(S); })(JSON.parse(R('data/settings/settings.json'))) },
    { what: 'publisher cards back in contentPipeline', 'data/settings/settings.json': (S => { S.contentPipeline.value.publishers = {}; return JSON.stringify(S); })(JSON.parse(R('data/settings/settings.json'))) },
    { what: 'worksheets.json back', 'data/settings/worksheets.json': '{}' },
    { what: 'a reader opening the old file', src: { 'tools/worksheets.js': "JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/worksheets.json'), 'utf8'))" } }
  ]
};
