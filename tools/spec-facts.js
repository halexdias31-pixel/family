#!/usr/bin/env node
/* @step — the facts tables (data/chemistry/*.json) -> data/settings/qgen-facts.json: one template per question form, its row picked from the table, and the rules binding each to the statements naming what it asks */
/* @family. — tools/spec-facts.js QUESTIONS FROM THE FACTS TABLES (owner, 30 Nov: "nothing hand-made"; Science job). The science facts the
   site already holds as data (data/chemistry/elements.json, substances.json, reactions.json) -> data/settings/qgen-facts.json, never edited
   by hand: one template per question form, in data/settings/qgen.json's format (tools/lib/qgen.js serves them with that file's), the row
   chosen by a number `i` and its words picked from the table (helper `nth`), so ten questions a set come from ten rows; and one rule per
   template (statement patterns, as data/settings/curriculum/rules.json's; tools/spec-tree.js reads both) binding it to every statement that
   names what it asks. The words of each form are its one sentence frame below; the facts are the tables'. Which rows a form uses is a rule on
   the table's own fields (the first four periods; a main-group element for its group), never a hand list. because: world:dfe */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');

const OUT = 'data/settings/qgen-facts.json';
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const q = s => "'" + String(s).replace(/'/g, '’') + "'";
const pick = (k, list) => 'nth(' + k + ', ' + list.map(q).join(', ') + ')';

/* THE UK GROUP of a main-group element (1, 2, 3–7, 0), from the table's IUPAC group; none for the d and f blocks. */
const ukGroup = e => { const g = +String(e.group).replace(/\D/g, ''); return e.block === 's-block' || e.block === 'p-block' ? (g === 18 ? '0' : g <= 2 ? String(g) : String(g - 10)) : ''; };
/* THE ELECTRONIC STRUCTURE a GCSE learner writes (2, 8, 8, 2 shells), for the first twenty. */
const shells = z => { const out = []; [2, 8, 8, 2].forEach(c => { if (z > 0) { out.push(Math.min(c, z)); z -= c; } }); return out.join(','); };
const isMetal = e => /metal/i.test(e.category) && !/non-metal|metalloid/i.test(e.category);

/* ONE FORM: its id, the rows it uses, the words (frame), its answer from a row, a near miss from a row, the statements it serves. */
function form(id, rows, frame, show, ans, near, any, none) {
  rows = rows.filter(r => show(r).every(s => s !== '' && s != null) && ans(r) !== '' && ans(r) != null);
  const lets = {}; if (!rows.length) return null;
  show(rows[0]).forEach((_, k) => { lets['w' + k] = pick('i', rows.map(r => show(r)[k])); });
  lets.ans = pick('i', rows.map(ans));
  /* a form whose answers have other spellings is typed as the first (a new form only: an older form's words and ids stay as they were) */
  const alt = !/^fx-(unit|el|sub|rx)-/.test(id) && rows.some(r => / \| /.test(ans(r)));
  if (alt) lets.one = pick('i', rows.map(r => String(ans(r)).split(' | ')[0])); lets.near = pick('i', rows.map(near));
  const t = { id, answer_type: 'short', marks: 1, vars: { i: [0, rows.length - 1] }, let: lets, text: frame, key: '{ans}', typed: [alt ? '{one}' : '{ans}'], wrong: '{near}' };
  return { t, rule: { subject: 'science', form: id, any, none: none || [], skills: [id] } };
}

function build() {
  const E = J('data/chemistry/elements.json').elements.filter(e => +String(e.period).replace(/\D/g, '') <= 4);
  const S = J('data/chemistry/substances.json').substances, R = J('data/chemistry/reactions.json').reactions;
  const other = (rows, f) => r => { const v = f(r); const o = rows.find(x => f(x) !== v); return o ? f(o) : ''; };
  const F = [], push = F.push.bind(F); F.push = (...a) => push(...a.filter(Boolean));
  const PT = ['periodic table', '\\belements?\\b', 'chemical symbols?', 'atomic number'];
  F.push(form('fx-el-symbol', E, 'What is the chemical symbol for {w0}?', e => [e.name], e => e.symbol, e => e.symbol.toLowerCase() === e.symbol ? e.symbol + 'x' : e.symbol.toLowerCase() + 'x', PT));
  F.push(form('fx-el-name', E, 'Which element has the chemical symbol {w0}?', e => [e.symbol], e => e.name, other(E, e => e.name), PT));
  F.push(form('fx-el-number', E, 'What is the atomic number of {w0}?', e => [e.name], e => String(e.number), e => String(e.number + 1), PT.concat(['protons?', 'atomic structure'])));
  const MG = E.filter(e => ukGroup(e));
  F.push(form('fx-el-group', MG, 'Which group of the periodic table is {w0} in? (Give the group number; the noble gases are group 0.)', e => [e.name], ukGroup, other(MG, ukGroup),
    ['periodic table', '\\bgroups?\\b.*(element|periodic)', 'alkali metals', 'halogens', 'noble gases', 'group (1|7|0)\\b']));
  const mn = e => (isMetal(e) ? 'metal' : 'non-metal'), MN = E.filter(e => !/metalloid/i.test(e.category));
  F.push(form('fx-el-metal', MN, 'Is {w0} a metal or a non-metal?', e => [e.name], mn, e => (isMetal(e) ? 'non-metal' : 'metal'), ['metals and non-?metals', 'non-?metals?', '\\bmetallic\\b']));
  const ST = E.filter(e => e.state);
  F.push(form('fx-el-state', ST, 'Is {w0} a solid, a liquid or a gas at room temperature?', e => [e.name], e => e.state.toLowerCase(), e => (e.state === 'Gas' ? 'solid' : 'gas'),
    ['solids?, liquids? (and|or) gas', 'states of matter', 'three states', '\\bsolid, liquid']));
  const Z20 = E.filter(e => e.number <= 20);
  F.push(form('fx-el-shells', Z20, 'Write the electronic structure of an atom of {w0} (atomic number {w1}), shells separated by commas.', e => [e.name, String(e.number)], e => shells(e.number), e => shells(e.number + 1),
    ['electronic structures?', 'electron (shells|arrangement|configuration)', 'energy levels']));
  const AM = Z20.filter(e => !/\(/.test(e.mass));
  F.push(form('fx-el-neutrons', AM, 'An atom of {w0} has atomic number {w1} and mass number {w2}. How many neutrons does it have?', e => [e.name, String(e.number), String(Math.round(+e.mass))],
    e => String(Math.round(+e.mass) - e.number), e => String(Math.round(+e.mass)), ['neutrons?', 'mass number', 'isotopes?', 'sub-?atomic particles']));
  const SF = S.filter(s => /\d|[A-Z][a-z]?[A-Z]/.test(s.formula) && !/[()\s]/.test(s.formula) && ['Acid', 'Alkali', 'Base', 'Oxide', 'Salt', 'Covalent compound'].includes(s.type));
  F.push(form('fx-sub-formula', SF, 'What is the chemical formula of {w0}?', s => [s.name.toLowerCase()], s => s.formula, s => s.formula.replace(/\d/g, ''),
    ['chemical formulae?', 'formulae of', 'formula of', '\\bcompounds?\\b.*formula', 'formula.*\\bcompounds?\\b']));
  const ACB = S.filter(s => ['Acid', 'Alkali'].includes(s.type));
  F.push(form('fx-sub-acid', ACB, 'Is {w0} an acid or an alkali?', s => [s.name.toLowerCase()], s => s.type.toLowerCase(), s => (s.type === 'Acid' ? 'alkali' : 'acid'), ['\\bacids?\\b', 'alkalis?\\b', '\\bph\\b', 'neutralis']));
  const RX = []; R.forEach(r => (r.examples || []).slice(0, 1).forEach(x => { if (x.equation) RX.push({ type: r.type, eq: x.equation }); }));
  const RT = RX.filter(r => ['Neutralisation', 'Combustion', 'Displacement', 'Thermal decomposition', 'Oxidation', 'Precipitation', 'Electrolysis', 'Polymerisation'].includes(r.type));
  F.push(form('fx-rx-type', RT, 'What type of reaction is this? {w0}', r => [r.eq], r => r.type.toLowerCase(), other(RT, r => r.type.toLowerCase()),
    ['neutralis', 'combustion', 'displacement', 'thermal decomposition', 'oxidation', 'precipitat', 'electrolysis', 'polymeris', 'types of (chemical )?reactions?']));
  /* THE UNITS (the GCSE documents' Appendix 2 names and symbols, the quantities' units solved by tools/spec-formulas.js): one form per unit,
     its rows the quantities measured in it, bound to the statements naming one of them */
  const D = J('data/settings/qgen-derived.json'), U = require('./spec-formulas.js').readSources('uk').units, name = {};
  U.named.forEach(u => { name[u.symbol] = u.name; }); Object.keys(U.base).forEach(n => { name[U.base[n]] = n; });
  const ascii = s => s.replace(/²/g, '^2').replace(/³/g, '^3'), plain = s => s.replace(/²/g, '2').replace(/³/g, '3');
  const byUnit = {}; Object.keys(D.quantities).sort().forEach(k => { const u = D.quantities[k].unit; if (u && !/[|']/.test(k)) (byUnit[u] = byUnit[u] || []).push(k); });
  const units = Object.keys(byUnit).sort();
  units.forEach((u, j) => {
    const keys = [...new Set([u, ascii(u), plain(u)].concat(name[u] ? [name[u], name[u] + 's'] : []))].join(' | '), near = units[(j + 1) % units.length];
    const slug = (name[u] || ascii(u).replace(/\//g, ' per ')).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const qs = byUnit[u].map(k => ({ k })), esc = k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    F.push(form('fx-unit-' + slug, qs, 'What is the SI unit of {w0}?', r => [r.k], () => keys, () => near, qs.map(r => '^(?=.*(?:\\bunits?\\b|measur|calculat|equation|quantit|relationship|\\bsi\\b))(?=.*\\b' + esc(r.k) + '\\b)')));
  });
  /* THE LIVING THINGS (classes, diets, habitats, organs) AND THE CONSTANTS (data/science/*.json, fetched from Wikidata and CODATA by tools/gen.js, its card world:wikidata) */
  const latin = n => /^[A-Z][a-z]+ [a-z]+$/.test(n) || /^[A-Z][a-z]+$/.test(n) && /(idae|inae|us|um)$/.test(n);   /* a scientific name, not a child's word */
  const T = f => { try { return J('data/science/' + f + '.json').rows; } catch (e) { return []; } };
  const AN = T('animals').filter(r => !/[|'’]/.test(r.name) && /^[A-Za-z][A-Za-z -]+$/.test(r.name) && !latin(r.name)).slice(0, 300), CL = [...new Set(AN.map(r => r.class))].sort();
  const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
  F.push(form('fx-an-class', AN, 'Which group of animals is {w0} in: ' + CL.map(c => c + 's').join(', ') + '?', r => [r.name.toLowerCase()], r => r.class + ' | ' + r.class + 's | ' + an(r.class),
    r => CL[(CL.indexOf(r.class) + 1) % CL.length], ['fish, amphibians, reptiles, birds', 'vertebrates?', 'invertebrates?', '\\binsects?\\b', 'classif', 'group(s|ing)? (of )?(living things|animals|organisms)', 'common animals']));
  /* A DIET BY RULE: every main food a plant, herbivore; every one an animal, carnivore; both, omnivore */
  const by = {}, unknown = new Set(); T('diet').forEach(r => { if (!r.kingdom) unknown.add(r.name); else (by[r.name] = by[r.name] || new Set()).add(r.kingdom); });
  unknown.forEach(n => { delete by[n]; });   /* a food of no known kingdom (carrion, fruit): the diet is not decided by rule */
  const DI = Object.keys(by).sort().filter(n => /^[A-Za-z][A-Za-z -]+$/.test(n) && !latin(n)).map(n => ({ name: n, diet: by[n].size === 2 ? 'omnivore' : by[n].has('plant') ? 'herbivore' : 'carnivore' }));
  F.push(form('fx-an-diet', DI, 'Is {w0} a herbivore, a carnivore or an omnivore?', r => [an(r.name.toLowerCase())], r => r.diet + ' | ' + r.diet + 's | ' + an(r.diet), r => (r.diet === 'carnivore' ? 'herbivore' : 'carnivore'),
    ['carnivores?', 'herbivores?', 'omnivores?', 'food chains?', 'food webs?', 'producers?', 'consumers?', 'predators?', '\\bprey\\b']));
  const FC = T('diet').filter(r => /^[A-Za-z][A-Za-z -]+$/.test(r.name + r.food) && !latin(r.name) && !latin(r.food) && r.kingdom);
  F.push(form('fx-an-eats', FC, 'In a food chain, {w0} → {w1}. Which is the consumer that eats the other: {w0} or {w1}?', r => [r.food.toLowerCase(), r.name.toLowerCase()], r => r.name.toLowerCase(), r => r.food.toLowerCase(),
    ['food chains?', 'food webs?', 'consumers?', 'predators?', '\\bprey\\b', 'feeding relationships', 'trophic']));
  /* WHERE AN ANIMAL LIVES (Wikidata P2974): its habitat against one it is not given (a habitat named in lower case: a place name is not a habitat) */
  const HB = T('habitats').filter(r => /^[a-z][a-z -]+$/.test(r.habitat) && /^[A-Za-z][A-Za-z -]+$/.test(r.name) && !latin(r.name)), HN = [...new Set(HB.map(r => r.habitat))].sort();
  const notIn = r => HN.find((h, j) => j >= (HN.indexOf(r.habitat) + 1) % HN.length && !HB.some(x => x.name === r.name && x.habitat === h)) || HN.find(h => !HB.some(x => x.name === r.name && x.habitat === h)) || '';
  F.push(form('fx-an-habitat', HB.map(r => Object.assign({}, r, { other: notIn(r) })).filter(r => r.other), 'Which is a habitat of the {w0}: {w1} or {w2}?', r => [r.name.toLowerCase()].concat(r.name.length % 2 ? [r.habitat, r.other] : [r.other, r.habitat]), r => r.habitat, r => r.other,
    ['habitats?', 'live in', 'adapt(ed|ation)s? to', 'environments?', 'micro-?habitats?']));
  const OR = T('organs').filter(r => /^[A-Za-z][A-Za-z -]+$/.test(r.name + r.system)).map(r => ({ name: r.name.replace(/^human /, ''), system: r.system.replace(/^human /, '') })).filter((r, i, a) => a.findIndex(x => x.name === r.name) === i);
  const sys = [...new Set(OR.map(r => r.system))].sort();
  F.push(form('fx-organ-system', OR, 'Which organ system is the {w0} part of?', r => [r.name.toLowerCase()], r => r.system.toLowerCase() + ' | the ' + r.system.toLowerCase(), r => sys[(sys.indexOf(r.system) + 1) % sys.length].toLowerCase(),
    ['\\borgans?\\b', 'organ systems?', 'digestive system', 'circulatory', 'respiratory system', 'nervous system', 'skeleton', 'body systems?']));
  /* CODATA: the exact constants a statement names (a short value), asked as value and unit */
  T('constants').filter(r => r.exact && r.unit && r.value.length <= 12 && !/e/.test(r.value) && !/[|']|relationship|conventional|natural unit|hyperfine/.test(r.name)).forEach(r => {
    const k = r.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    F.push(form('fx-const-' + k, [r], 'What is the value of the {w0}, in {w1}?', x => [x.name, x.unit], x => x.value, x => x.value + '0',
      ['^(?=.*' + r.name.replace(/ in vacuum$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')']));
  });
  /* TUTOR-MARKED TASKS (owner, 30 Nov: open answers marked by the tutor, the way English did them): the statement's own words are the task
     (`stmt`), asked through each point of the GCSE science assessment objectives (data/science/objectives.json, from Ofqual), one question a
     point; the scheme the statement and that objective as printed. Bound to every science statement: each is something a learner can say. */
  const AO = []; T('objectives').forEach(o => o.points.forEach(p => AO.push({ ao: o.ao, w: o.weight, ask: o.stem.replace(/:$/, '') + ' ' + p })));
  if (AO.length) F.push({ t: { id: 'sc-task', answer_type: 'essay', marks: 6, stmt: true, scheme: true, vars: { i: [0, AO.length - 1] },
    let: { ao: pick('i', AO.map(a => a.ao)), w: pick('i', AO.map(a => a.w)), ask: pick('i', AO.map(a => a.ask)) },
    text: 'Science task, written for your tutor to mark. The statement: {stmt}. {ask}, for this statement.',
    key: 'Marked by the tutor against the statement this task practises: {stmt}. Assessment objective {ao} ({w} of a GCSE science): {ask}.' },
    rule: { subject: 'science', form: 'sc-task', any: ['[a-z]'], none: [], skills: ['sc-task'] } });
  return { about: 'GENERATED by tools/spec-facts.js from the facts tables (data/chemistry/*.json; data/science/*.json, fetched from Wikidata, Ofqual and CODATA by tools/fetch-science.js) — never edit by hand. `templates`: one per question form, in data/settings/qgen.json\'s format, the row picked by `i`; `rules`: statement patterns as data/settings/curriculum/rules.json\'s, each binding its form to every statement naming what it asks (tools/spec-tree.js reads both).',
    generated: 'tools/spec-facts.js', rules: F.map(f => f.rule), templates: F.map(f => f.t) };
}
/* rules.json's rules with these (tools/spec-tree.js) */
function withFacts(RU) { let D; try { D = J(OUT); } catch (e) { D = { rules: [] }; } return Object.assign({}, RU, { rules: RU.rules.concat(D.rules.map(r => ({ subject: r.subject, any: r.any, none: r.none, skills: r.skills }))) }); }

function run() {
  const d = build(), wrote = writeIfChanged(path.join(ROOT, OUT), JSON.stringify(d, null, 1) + '\n');
  console.log('spec-facts: ' + d.templates.length + ' fact forms from the facts tables (' + d.templates.map(t => t.id + ' ' + (t.vars.i[1] + 1)).join(', ') + '); ' + OUT + (wrote ? ' written' : ' unchanged'));
}
main(module, run);
module.exports = { run, build, withFacts, OUT };
module.exports.io = { reads: ['data/chemistry/*.json', 'data/science/*.json', 'data/settings/qgen-derived.json', 'data/settings/curriculum/*/sources/*.tsv'], writes: ['data/settings/qgen-facts.json'] };
