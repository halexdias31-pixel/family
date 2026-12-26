/* @family. — tools/lib/one-settings.js THE ONE SETTINGS FILE, READ ONE WAY (owner, 4 Dec): every number and choice, and every outside
   source's card, is an entry of data/settings/settings.json ({value, unit, limits, because, uses}); tools read its parts only here. `read`
   is a path → text function (a checkout or a commit); a commit from before the one file still reads its own old files. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const own = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
const json = t => { try { return JSON.parse(t || '{}'); } catch (e) { return {}; } };
function part(name, old, read) {
  const r = read || own, S = json(r('data/settings/settings.json'));
  return S[name] || json(r(old));
}
/* THE CHECKOUT'S OWN FILE, PARSED ONCE PER CHANGE (it holds the build-only tables too, so every reader parsing it afresh slowed the build):
   kept while its size and time are the same. Frozen: a reader that would change what it reads fails at once, never quietly for the next. */
let OWN = null;
const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
const top = o => Object.assign({}, o);
const ownSettings = () => { const f = path.join(ROOT, 'data/settings/settings.json'); let st; try { st = fs.statSync(f); } catch (e) { return {}; }
  const k = st.mtimeMs + ':' + st.size; if (!OWN || OWN.k !== k) OWN = { k, o: freeze(json(own('data/settings/settings.json'))) }; return OWN.o; };
let VAL = null;
module.exports = {
  settings: read => (read ? json(read('data/settings/settings.json')) : top(ownSettings())),
  sources: read => part('sources', 'data/settings/sources.json', read),
  choices: read => part('choices', 'data/settings/choices.json', read),
};
/* THE VALUES ALONE: each entry's `value` (choices and sources stay whole cards), the shape the site's code reads as SHARED_SETTINGS. */
/* THE SCHOOL LEVELS' RUNGS AND KEY STAGES, DERIVED (owner, 6 Dec, docs/ssot.md D4): a level the school years name (data/settings/isced.json
   school.uk: an exam that ends a stage, or a stage with none) gets its stages and its rung on that ladder; every reader of `levels` (the build's
   SHARED_SETTINGS, tools/content.js, the library schema, the paper fetcher) gets the same whole table from here. Pure. */
/* A COUNTRY'S OWN LEVEL NAMED BY ITS STAGE (`stageOf`: a country's code; ssot-ratchet, 26 Dec: "Ensino Médio" was typed in levels and in
   iscedLevels): its name is the one stage of iscedLevels.stages.<country> on its `isced` level, said once there. Pure. */
module.exports.levelNames = (levels, stages) => (!levels || !Array.isArray(levels.list) ? levels : Object.assign({}, levels, { list: levels.list.map(e => {
  if (!e || !e.stageOf || e.level) return e; const st = ((stages || {})[e.stageOf] || []).filter(s => s.isced === e.isced);
  if (st.length !== 1) throw new Error('levels: stageOf ' + e.stageOf + ' at isced ' + e.isced + ' names ' + st.length + ' stages, not one');
  const { stageOf, ...rest } = e; return Object.assign({ level: st[0].stage }, rest); }) }));
module.exports.deriveLevels = (levels, school) => {
  if (!levels || !Array.isArray(levels.list) || !school || !school.years) return levels;
  const ladder = [];
  school.years.forEach(y => { const l = (school.exams || {})[y.stage] || y.stage, g = ladder.find(x => x.level === l); if (g) { if (g.stages.indexOf(y.stage) === -1) g.stages.push(y.stage); } else ladder.push({ level: l, stages: [y.stage] }); });
  return Object.assign({}, levels, { list: levels.list.map(e => { const i = ladder.findIndex(g => g.level === e.level);
    if (i === -1 || e.rung !== undefined || e.stages !== undefined) return e;
    const { level, ...rest } = e; return Object.assign({ level, rung: i + 1, stages: ladder[i].stages.slice() }, rest); }) });
};
module.exports.values = read => {
  if (!read && VAL && (ownSettings(), VAL.k === OWN.k)) return Object.assign({}, VAL.v); /* its own top, the entries shared and frozen */
  const S = module.exports.settings(read), out = {};
  Object.keys(S).forEach(k => { const e = S[k]; out[k] = (e && typeof e === 'object' && !Array.isArray(e) && 'value' in e && k !== 'choices' && k !== 'sources') ? e.value : e; });
  if (out.levels) { const I = (S.iscedLevels || {}).value || json((read || own)('data/settings/isced.json')); out.levels = module.exports.deriveLevels(module.exports.levelNames(out.levels, I.stages), (I.school || {}).uk); }
  if (!read) { VAL = { k: OWN.k, v: freeze(out) }; return Object.assign({}, out); }
  return out;
};
/* A LEVEL'S TIERS, FROM THE REGISTER (settings.json levels): the names in order, and by their paper letter (F, H: the first two). */
module.exports.tiers = (level = 'GCSE', read) => ((module.exports.values(read).levels || { list: [] }).list.find(l => l.level === level) || {}).tiers || [];
module.exports.tierByLetter = (level, read) => { const t = module.exports.tiers(level, read); return { F: t[0], H: t[1] }; };
/* THE ENTRIES GEN FILLS (owner, 14 Dec): a settings.json entry that some card's `gen` names as its target ('data/settings/settings.json#<key>',
   tools/gen.js) is the world's data written by the code from a fetched card, a copy, never typed by hand; every other entry is. One rule, read by
   the checks that tell typed from fetched (tools/checks/subjects-derived.js, tools/ssot-audit.js). */
module.exports.genFilled = S => { const out = new Set();
  (function walk(o, k) { if (o && typeof o === 'object') Object.keys(o).forEach(c => { if (k === 'gen') { const m = /^data\/settings\/settings\.json#(\w+)$/.exec(c); if (m) out.add(m[1]); } walk(o[c], c); }); })(S);
  return out; };
