/* @family. — tools/checks/key-self.js A KEY SCORES ITSELF (owner, 7 Dec: Edexcel June 2024 1H Q1 was thought marked wrong): every form a question's
   key declares typed (each accept that is not a rule, and the expression of each `rule: expr`/`rule: eqn`) is put through the site's own marker
   (js/shared-marking.js, js/mark-levels.js, and js/shared-mark-one.js markOne_, the server's one mark: owner, 24 Dec) and must get full marks. Made-up rows always: equivalent forms
   of 4n - 3 score, 4n + 1 and n = 4n - 3 do not, a worked answer's bullets never take marks from its own accept. Where the private words are held
   (data-private/questions.json, never in CI), every held question too. Planted: the expr rule blind, the bullets overriding the accept, the
   spoiled n = 4n - 3 let through. And each rule type of the one marker (js/mark-levels.js markRule_: points, count, lowest, mixed, standard,
   set, ordered, sum) scores a right answer and refuses a wrong one, each with its rule planted blind. because: owner */
'use strict';
const vm = require('vm');
const A = { key: 'answer', accept: 'accept', or: '|' };
const Q1 = { marks: 2, answer: '<b>4<i>n</i> &minus; 3</b> &mdash; B2, oe.', accept: '4n − 3 | rule: expr 4n - 3' };
const ROWS = [
  /* A RULE THAT DOES NOT SCORE ITS OWN KEY MARKS NOTHING: "Can not be marked yet" (null), never a wrong score. */
  [{ marks: 1, answer: 'subtract 0.5 N from each reading', accept: 'rule: points max 1; subtract~minus~take away 0.5' }, 'subtract 0.5', null],
  /* WORKING AS ONE LINE OF EQUAL SIDES (audit, 29 Dec: 5-a-day "24/36 = 2/3" scored wrong): the last side the answer, every side before it of
     its value; a side of another value or with a letter is not working */
  [{ marks: 1, answer: '<b>2/3</b>', accept: '2/3|24/36' }, '24/36 = 2/3', true], [{ marks: 1, answer: '<b>252</b>', accept: '252' }, '7 × 36 = 252', true],
  [{ marks: 1, answer: '<b>2/3</b>', accept: '2/3|24/36' }, '5 = 2/3', false], [{ marks: 1, answer: '<b>2/3</b>', accept: '2/3|24/36' }, '2/3 = 5', false],
  /* THE SAME ANSWER WRITTEN ANOTHER WAY (audit, 29 Dec: 9MA0 "3.09 m s⁻¹", 1MA1 "About −2.5 m/s²", "x = −5 ± √10", 5-a-day "13/20 (0.65)"
     scored wrong against their own keys); a wrong value in any of these ways stays wrong */
  [{ marks: 1, answer: '<b>3.09</b>', accept: '3.09 | 3.09 m/s' }, '3.09 m s^-1', true], [{ marks: 1, answer: '<b>0.1</b>', accept: '0.1 mol/dm^3' }, '0.1 mol dm^-3', true],
  [{ marks: 1, answer: '<b>0.1</b>', accept: '0.1 mol/dm^3' }, '0.2 mol dm^-3', false], [{ marks: 1, answer: '<b>-2.5</b>', accept: '-2.5' }, 'about -2.5', true],
  [{ marks: 1, answer: '<b>-2.5</b>', accept: '-2.5' }, 'about -3', false], [{ marks: 1, answer: '<b>7.5</b>', accept: '7.5' }, 'u = 7 1/2', true],
  [{ marks: 1, answer: '<b>7.5</b>', accept: '7.5' }, 'u = 8 1/2', false], [{ marks: 1, answer: '<b>-5 ± √10</b>', accept: '-5 ± √10' }, 'x = -5 ± √10', true],
  [{ marks: 1, answer: '<b>13/20</b>', accept: '13/20|0.65' }, '13/20 (0.65)', true], [{ marks: 1, answer: '<b>13/20</b>', accept: '13/20|0.65' }, '13/20 (0.6)', false],
  [{ marks: 1, answer: '<b>x = 2.5 or x = −1</b>', accept: '2.5, -1 | x = 2.5, x = -1' }, 'x = 2.5 or x = -1', true], [{ marks: 1, answer: '<b>2.5</b>', accept: '2.5' }, '2.5 or 3', false],
  [{ marks: 1, answer: '<b>46.98</b>', accept: '46.98 | 46.99' }, '46.98...°', true], [{ marks: 1, answer: '<b>46.98</b>', accept: '46.98 | 46.99' }, '46.97...', false],
  [{ marks: 1, answer: '<b>w = (y − a)/7</b>', accept: 'w = (y - a)/7' }, 'w = (y − a) ÷ 7', true], [{ marks: 1, answer: '<b>(y − a)/7</b>', accept: '(y - a)/7' }, '(y − a) ÷ 7', true], /* an expression alone: an equation is also the key's by its sides (shared-marking.js markEqnSame_) */ [{ marks: 1, answer: '<b>(x + 1)/3</b>', accept: '(x + 1)/3 | (x+1)/3' }, 'f^-1(x) = (x + 1)/3', true],
  [{ marks: 1, answer: '<b>(x + 1)/3</b>', accept: '(x + 1)/3 | (x+1)/3' }, 'f^-1(x) = (x + 2)/3', false], [{ marks: 1, answer: '<b>0 m/s^2</b>', accept: '0 m/s^2' }, '2(0 m/s^2)', false],
  /* (30 Dec) ≈ in working, the calculation as the answer, values each named, a number without its unit word, a range as an accept */
  [{ marks: 1, answer: '<b>0.0932</b>', accept: '0.0932 | 34/365' }, '34/365 ≈ 0.0932', true], [{ marks: 1, answer: '<b>0.0932</b>', accept: '0.0932 | 34/365' }, '34/365 ≈ 0.0942', false],
  [{ marks: 1, answer: '<b>6×(7+3)-8</b>', accept: '6×(7+3)-8' }, '6 × (7 + 3) - 8 = 52', true], [{ marks: 1, answer: '<b>6×(7+3)-8</b>', accept: '6×(7+3)-8' }, '6 × (7 + 3) - 8 = 50', false],
  [{ marks: 1, answer: '<b>8, -1/2</b>', accept: '8, -1/2' }, 'y = 8 or y = -1/2', true], [{ marks: 1, answer: '<b>8, -1/2</b>', accept: '8, -1/2' }, 'y = 8 or y = 1/2', false],
  [{ marks: 1, answer: '<b>5</b> litres', accept: '5 litres' }, '5', true], [{ marks: 1, answer: '<b>5</b> litres', accept: '5 litres' }, '6', false],
  [{ marks: 1, answer: '<b>67&deg;</b>', accept: '65 to 69' }, '66°', true], [{ marks: 1, answer: '<b>67&deg;</b>', accept: '65 to 69' }, '70°', false],
  /* (30 Dec) a fraction key in its printed markup, another unit, the key's unit after standard form, a Greek letter on a value */
  [{ marks: 1, answer: '<b><sup>5</sup>&frasl;<sub>9</sub></b> &mdash; 9<i>x</i> = 5' }, '5/9', true], [{ marks: 1, answer: '<b><sup>5</sup>&frasl;<sub>9</sub></b> &mdash; 9<i>x</i> = 5' }, '4/9', false],
  [{ marks: 1, answer: '<b>5 kg</b>', accept: '5 kg' }, '5', true], [{ marks: 1, answer: '<b>5 kg</b>', accept: '5 kg' }, '5 g', false],
  [{ marks: 1, answer: '<b>5.8 × 10<sup>−4</sup> mol</b>', accept: '5.8 × 10^-4' }, '5.8 × 10^−4 mol', true], [{ marks: 1, answer: '<b>5.8 × 10<sup>−4</sup> mol</b>', accept: '5.8 × 10^-4' }, '5.9 × 10^−4 mol', false],
  [{ marks: 1, answer: '<b>5.8 × 10<sup>−4</sup> mol</b>', accept: '5.8 × 10^-4' }, '5.8 × 10^−4 g', false],
  [{ marks: 1, answer: '<b>8/19</b>', accept: '8/19' }, 'μ = 8/19', true], [{ marks: 1, answer: '<b>8/19</b>', accept: '8/19' }, 'μ = 9/19', false],
  [{ marks: 1, answer: '<b>2</b>', accept: '2' }, '2...', false], [{ marks: 1, answer: '<b>2</b>', accept: '2' }, '2', true],
  [Q1, '4n-3', true], [Q1, '4x - 3', true], [Q1, '-3 + 4n', true], [Q1, '4×n − 3', true], [Q1, 'T = 4n - 3', true], [Q1, '4 n - 3', true],
  [Q1, '4n+1', false], [Q1, 'n = 4n - 3', false], [Q1, '4n', false],
  [{ marks: 1, answer: 'x', accept: 'rule: expr 16x^2 - 40x, nobracket' }, '8x(2x - 5)', false],
  [{ marks: 1, answer: 'x', accept: 'rule: expr 16x^2 - 40x, nobracket' }, '-40x + 16x^2', true],
  [{ marks: 1, answer: '<p>100</p><ul><li>Round each size to 1 significant figure: 20 nm and 0.2 nm.</li><li>20 ÷ 0.2 = 100 times larger.</li></ul>', accept: '100 | 100 times' }, '100', true]].concat(
  /* THE ONE MARKER'S RULE TYPES (docs/derive.md "One marker"), each with an answer that scores and one that does not; keys the rule alone holds. */
  [['points max 2; less~reduced sweat~sweating / sweating decreases; [1] heat lost~loss / keeps~retains heat', 2, 'Less sweating so more heat is retained', true, 'It gets hotter', null],
    ['points max 2; noble gases; [2] full outer shell', 2, 'they have a full outer shell', true, 'they are noble', null],
    ['count 2, distinct, each prime over 20 under 40', 1, '23 and 29', true, '23 and 23', false],
    ['count 1, each over 3 under 4', 1, 'about 3.5 kg', true, '3.5 and 3.6', false],
    ['count 2, sum 3, diff 5', 1, '4 and −1', true, '−4 and −1', false],
    ['count 2, at 1 over 50.5 under 55.5, at 2 over 124.5 under 129.5', 1, '127°, 53°', true, '53° and 140°', false],
    ['count 3, at 1 eq 0.45, at 2 eq 0.5, at 3 eq 0.55', 1, '45%, 1/2, 0.55', true, '45%, 1/2, 0.6', false],
    ['lowest, sum 61/40', 1, '61/40', true, '122/81', false],
    ['mixed, sum 7/3', 1, '2 1/3', true, '8/3', false],
    ['standard 10370', 1, '1.037 × 10^4', true, '10.37 × 10^3', false],
    ['set hhh/hht/hth/htt/thh/tht/tth/ttt, spell h~heads t~tails', 1, 'HHH, HHT, HTH, HTT, THH, THT, TTH, TTT', true, 'HHH, HHT, HTH, HTT', false],
    ['ordered', 1, 'B → A → E → C', true, 'A, B, E, C', false, 'B, A, E, C'],
    ['sum 3.21, from 2/1/1/50p/20p/1p/1p', 1, '£2, £1, 20p, 1p', true, '£2, £1, 10p, 10p, 1p', false]]
    .flatMap(([r, m, yes, y, no, n, key]) => { const q = { marks: m, answer: key || yes, accept: (key ? key + ' | ' : '') + 'rule: ' + r }; return [[q, yes, y], [q, no, n]]; }));
/* A KEY'S OWN ANSWER, AND A KEY THAT IS NOT FIRM (owner: never a wrong score; AQA 8461 June 2024 2F, keyed by the Ledger refresh of 9 Dec):
   the words before a key's explanation and an AQA cell's one-mark answer are right; an answer unlike a scheme cell or a worked paragraph can
   not be marked yet (null), never wrong; unlike a short plain key it is wrong. [row, typed, verdict] */
const CELL = '<p>black-backed jackal     ignore jackal                  1       AO3</p><p>4.6.4</p><p>do not accept golden jackal</p><p>AO /</p><p>Question    Answers    Mark</p>';
const FIRM = [[{ answer: '<b>coordinator</b> &mdash; the coordinator takes the impulse from the receptor.' }, 'coordinator', true],
  [{ answer: '<b>coordinator</b> &mdash; the coordinator takes the impulse from the receptor.' }, 'effector', false],
  [{ answer: CELL }, 'black-backed jackal', true], [{ answer: CELL }, 'golden jackal', null],
  [{ answer: 'The boys are taller on average and their heights are more spread out, as the median and range show' }, 'boys are taller', null], [{ answer: '<p>12</p>' }, '13', false],
  [{ marks: 2, answer: 'x', accept: 'rule: points max 2; fast~rapid; automatic / involuntary' }, 'it is a movement', null],
  [{ marks: 1, answer: '12', accept: 'rule: count 1, each eq 12' }, '13', false],
  [{ marks: 2, answer: '<p>any two from:</p><ul><li>fast / rapid</li><li>automatic / involuntary</li></ul>' }, 'it is quick', null],
  [{ answer: 'Any three of <b>1, 2, 4, 5, 10, 20</b> with no wrong ones, B2', accept: '1, 2, 4 | 2, 5, 10' }, '1, 2, 3', false]];
/* A WHOLE SCHEME PAGE AS THE KEY (AQA 8525 June 2022 1A Q7, June 2023 1B Q1.5 and 1C Q8, June 2024 1B Q2.4, June 2025 1C Q9: headers, "2 marks
   for AO3", "MARK SCHEME – GCSE COMPUTER SCIENCE"), each answered, and kept as "wrong" by an older marker: its own key scores, any other
   answer can not be marked yet, never 0. Made-up words in the same shape. [ids, typed, stored verdict, verdict] */
const PAGE = '<p>2 marks for AO3 (design), 3 marks for AO3 (program)                                5</p><p>Program Design</p><p>Mark A for using meaningful variable names;</p><p>MARK SCHEME – GCSE COMPUTER SCIENCE – 8525/1A – JUNE 2022</p><p>Question    Part    Marking guidance    Total marks</p>';
const PAGES = ['8525-2206-1A-07', '8525-2306-1B-015', '8525-2306-1C-08', '8525-2406-1B-024', '8525-2506-1C-09'].flatMap(id => [[id, PAGE, 'wrong', true], [id, '42', 'wrong', null], [id, '42', 'sent', null]]);
const STRONG = 'The writer uses the metaphor "beyond redemption" to suggest that the hyena is utterly hopeless, which makes the reader feel disgust. ' +
  'The adjective "classy" is ironic: it implies the opposite, and emphasises how ugly the animal is.\n\nFurthermore, the simile "like the symptoms of a skin disease" ' +
  'creates a vivid image of sickness, conveying revulsion. The phrase "receding hairline" personifies the hyena, so that the reader sees it as a shabby, ' +
  'ageing man; this humour suggests the narrator is mocking it, although the fear underneath remains. The short sentence at the end highlights his tension.';
const P1Q2 = 'rule: levels p1q2; beyond redemption; classy; receding hairline; like the symptoms of a skin disease';
/* QUOTE, LENGTH AND ACCURACY: [rule, answer, marks wanted] */
const ENGLISH = [['rule: quote 2', 'He says "the dark sea" and "a cold wind" here.', 2], ['rule: quote 2', 'He says the sea is dark.', 0],
  ['rule: length 1..9:1; 10..99:2', 'One two three four five six seven eight nine ten eleven.', 2], ['rule: length 1..9:1; 10..99:2', 'Too short.', 1],
  ['rule: accuracy spell 0.95, demarc 0.9, punct 2', 'The sea was dark; the wind was cold. It was late, and we were tired.', 3],
  ['rule: accuracy spell 0.95, demarc 0.9, punct 2', 'teh sea wsa drak the wnid wsa clod', 0]];
const ESSAYS = [[P1Q2, STRONG, 3, 4], [P1Q2, 'The hyena is ugly and I do not like it.', 0, 1]];
function marker(read, plant) {
  let mk = read('js/shared-marking.js');
  if (plant === 'blind') mk = mk.replace('function markExprSame_(given, rule) {', 'function markExprSame_(given, rule) { return false;');
  if (plant === 'loose') mk = mk.replace('if (!K.lhs && G.lhs && g.vars.indexOf(G.lhs) !== -1) return false;', '');
  let lv = read('js/mark-levels.js');
  const P2 = { points: ['if (hit) { got += weight;', 'if (true) { got += weight;'], count: ["ok = ok && nums.length === +m[1];", ''], at: ['ok = ok && fit(0, new Set());', ''],
    method: ['const met = pts.filter(p => p.calcs.some(shows))', 'const met = pts'], quote: ['return { marks: Math.min(n, sig.quote)', 'return { marks: n'], length: ['b = bands.find(b => sig.words >= b.lo && sig.words <= b.hi)', 'b = bands[bands.length - 1]'],
    accuracy: ['const met = C.filter(c => sig[c[1]] >= +c[2])', 'const met = C'], levels: ['let level = 0; cuts.forEach((c, i) => { if (share >= c) level = i + 1; });', 'let level = 1;'], lowest: ['return f ? markGcd_(+f[1], +f[2]) === 1', 'return f ? true'], set: ['const ok = got.length === want.length &&', 'const ok ='],
    ordered: ['k.every((t, i) => t.join', 'k.some((t, i) => t.join'], standard: ['Math.abs(+s[1]) >= 10) return false;', '!s) return false;'], sumfrom: ['if (i < 0) ok = false; else { left.splice(i, 1); sum += v; }', 'sum += v;'],
    steps: ['const met = pts.filter(p => p.calcs.some(shows));\n  return { marks: met.length', 'const met = pts;\n  return { marks: met.length'], split: ["codes.some(c => !/^[MPA]/.test(c))", 'false'],
    chain: ['const MARK_STEP_CALC = /(?<![\\d.]|[+×÷*\\/-]\\s*)', 'const MARK_STEP_CALC = /(?<![\\d.])'],
    worked: ['met = W.filter(w => w.alg || w.exact != null ? alg(w) : w.calc ? form.indexOf(w.calc) >= 0 : has(w.r, used));', 'met = W;'], algrel: ['w.alg ? rels.some(', 'w.alg ? true || rels.some('], algkey: ['if (key.some(k => k.vars.length && markAlgSameRel_(r, k)) ||', 'if ('],
    exact: ['w.exact != null ? vals.some(', 'w.exact != null ? true || vals.some('], eqval: ['|| markEqualForm_(x, t, A);', ';'], eqform: ['if (!g || !x) return false;', 'if (!g || !x || /lowest terms/i.test(markPlain_(x.html))) return false;'], eqloose: ['return k != null && near(gv, k);', 'return k != null;'], eqorder: ['Object.keys(k).every(c => c in gl && near(gl[c], k[c]))', 'Object.keys(k).every(c => c in gl)'], algsides: ['(t.rel === s.rel && markAlgEq_(s.L.f, t.L.f, vars) && markAlgEq_(s.R.f, t.R.f, vars))', '(t.rel === s.rel && markAlgEq_(v => s.L.f(v) - s.R.f(v), v => (t.L.f(v) - t.R.f(v)) * 3, vars) || t.rel === s.rel)'], once: ['!(used && used.has(t.at)) && ', ''], calc: ['w.calc ? form.indexOf(w.calc) >= 0 :', 'w.calc ? true :'], given: ['|| given.some(g => near(Math.abs(r), g))', ''],
    full: ['marks: Math.min(met.length, Number(of) - 1)', 'marks: met.length'], unrounded: ['isKey(r) || given', 'given'] };
  if (plant === 'frasl') mk = mk.replace(" frasl plusmn", " plusmn");
  if (plant === 'unitother') mk = mk.replace('return G.length > 0 && K.length > 0 &&', 'return false &&');
  if (plant === 'unitmol') mk = mk.replace('|mph|mol|kj|kpa|hz|kw|kwh)', '|mph)');
  if (plant === 'greek') lv = lv.replace('(?:[a-zα-ω]\\s*)?=', '(?:[a-z]\\s*)?=');
  if (plant === 'countminus') lv = lv.replace('[-−–](?=\\s*[\\d(.])/g) || []).length', '-(?=\\s*[\\d(.])/g) || []).length');
  if (plant === 'firm') mk = mk.replace('const markKeyFirm_ = (key, accept, or) => {', 'const markKeyFirm_ = (key, accept, or) => { return true;');
  if (plant === 'head') mk = mk.replace('return [k, markKeyHead_(k)]', 'return [k]');
  if (plant === 'points0') lv = lv.replace(/\n\s*if \(b && !b\.marks && !asKey[^\n]*/, '');
  if (plant === 'zero') lv = lv.replace('return P && P.marks > 0 ? P : markWordsOr_(x, A, typed, D);', 'return P;');
  if (plant === 'gap') lv = lv.replace("if (rules.length && !sound.length && D) return markWordsOr_(x, A, typed, D);", '');
  if (P2[plant]) lv = lv.replace(P2[plant][0], P2[plant][1]);
  /* (the stored verdict is read again in the one entry, js/mark-levels.js markAnswer_) */
  /* (29 Dec) one line of equal sides read as working: the chain step gone, or every side taken whatever its value */
  if (plant === 'oneline') lv = lv.replace('  if (!line && markChainLast_(g, is)) return true;', '');
  if (plant === 'onelineany') lv = lv.replace('return u !== null && Math.abs(u - v)', 'return true || Math.abs(u - v)');
  /* (29 Dec) the same answer written another way, each way blind; and a wrong bracketed form taken */
  if (plant === 'siform') lv = lv.replace('if (si !== t) out.push(si);', '');
  if (plant === 'estimate') lv = lv.replace('if (ab !== t && ab) out.push(ab);', '');
  if (plant === 'eqvalue') lv = lv.replace('if (eq && /\\d/.test(eq[1])) out.push(eq[1].trim());', '');
  if (plant === 'brackets') lv = lv.replace('  if (!line && markBoth_(g, is)) return true;', '');
  if (plant === 'bracketany') lv = lv.replace('if (A && B) return true;', 'if (A || B) return true;');
  if (plant === 'orvalues') lv = lv.replace("out.push(ors.join(', '));", '');
  if (plant === 'cutshort') lv = lv.replace("if (cut !== t) out.push(cut);", '');
  if (plant === 'divbar') lv = lv.replace("if (dv !== t && /[a-z]/i.test(t)) out.push(dv);", '');
  if (plant === 'inverse') lv = lv.replace("if (inv !== t && inv) out.push(inv);", '');
  if (plant === 'approxchain') lv = lv.replace("const tol = /≈/.test(h) ? 0.5 * Math.pow(10, -d) + 1e-12 : ", 'const tol = ');
  if (plant === 'calcfirst') lv = lv.replace('if (v === null || !(is(last) || is(S[0]))) return false;', 'if (v === null || !is(last)) return false;');
  if (plant === 'partvalues') lv = lv.replace("if (P.length > 1 && pv.every(Boolean) && /[=≈]/.test(t)) out.push(pv.map(v => v.trim()).join(', '));", '');
  if (plant === 'unitleft') lv = lv.replace('if (markUnitLeft_(x, g, A) || markAcceptRange_(x, g, A)) return true;', 'if (markAcceptRange_(x, g, A)) return true;');
  if (plant === 'acceptrange') lv = lv.replace('if (markUnitLeft_(x, g, A) || markAcceptRange_(x, g, A)) return true;', 'if (markUnitLeft_(x, g, A)) return true;');
  if (plant === 'cutwhole') lv = lv.replace(/\n  if \(\/\^\\s\*\[-−\]\?\\d\+[^\n]*/, '');
  if (plant === 'stored') lv = lv.replace("verdict = 'sent'; }\n  /* A STORED", "verdict = 'sent'; }\n  if (verdict === 'wrong') return false;\n  /* A STORED");
  if (plant === 'bullets') lv = lv.replace(/\n\s*if \((?:!unequal && )?typed\.trim\(\) && markCheckAny_\(x, typed, A\)\) return [^\n]*/, '');
  const NU = JSON.parse(read('data/number-units.json')), box = { module: undefined, WORDS_FILE: {}, SHARED_SETTINGS: { numberUnits: { words: NU.words, units: NU.units, unitNames: NU.unitNames } } };
  /* THE ONE MARK AS THE SERVER RUNS IT (js/shared-mark-one.js markOne_; owner, 24 Dec): its verdict, its criteria, the scheme's forms */
  vm.runInNewContext(read('js/shared-lost.js') + '\n' + mk + '\n' + lv + '\n' + '\n' + read('js/shared-mark-one.js') + '\nconst A_ = ' + JSON.stringify(A) + ';\n' +
    /* (built once for the marker, not at every mark: 1 Jan, lang-read spent 53 s remaking the rows and the frequency map per answer) */
    'let LMD_ = null; const learnMarkData_ = () => LMD_ || (LMD_ = { rows: ' + JSON.stringify(require('../lib/marking-rows.js')(read)) + ', freq: new Map(' + JSON.stringify(JSON.parse(read('data/word-freq.json')).words) + '.map((w, i) => [w, i])) });\n' +
    'const learnCheck_ = (x, g) => markCheck_(x, g, A_); const learnMarkOf_ = (x, g, v) => markOne_(x, g, v, A_, learnMarkData_()).ok; const learnCriteria_ = (x, g) => markCriteria_(x, g, A_, learnMarkData_());\n' +
    '\nthis.method = (k, g, of) => markMethod_(k, g, of); this.steps = (k, g, of, q) => markSteps_(k, g, of, q); this.stepsOf = (k, of) => markStepsOf_(k, of); this.crit = (x, g) => learnCriteria_(x, g); this.rule = (r, g) => markRule_(r, g, { marks: 8 }, \'|\', learnMarkData_(), \'\'); this.markOf = (x, g, v) => learnMarkOf_(x, g, v || \'sent\'); this.mark = (x, g) => { const C = learnCriteria_(x, g), of = Number(x.marks) || 1; if (C === null) return null; if (C) return C.marks >= C.of; return learnCheck_(x, g); };', box);
  box.mark.rule = box.rule; box.mark.method = box.method; box.mark.steps = box.steps; box.mark.stepsOf = box.stepsOf; box.mark.crit = box.crit; box.mark.of = box.markOf; return box.mark;
}
/* the forms a key declares typed: its accepts, and each rule's expression (its words after the first comma dropped). */
const formsOf = x => String(x.accept == null ? '' : x.accept).split('|').map(s => s.trim()).filter(Boolean)
  .map(a => /^rule:/i.test(a) ? ((/^rule:\s*(?:expr|eqn)\s+([^,]*)/i.exec(a) || [])[1] || '').trim() : a).filter(Boolean);
function faults(read, plant, library) {
  let mark; try { mark = marker(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [];
  /* LEVELS BY TYPE (markRows p1q2, every series' Paper 1 Q2): a developed analysis is a high level, a line of opinion the lowest, and the
     result lists the criteria met. */
  /* METHOD MARKS from the scheme's own M1 notes: the working shown earns them, never the accuracy mark */
  [['28 + 10 = 38, 38 ÷ 2 = 18', 1], ['38 ÷ 2 = 19', 0], ['10 + 28 = 38 so 19', 1]].forEach(([g, want]) => { const r = mark.method('<b>19</b> &mdash; M1 for 28 + 10 (= 38), A1 for 19', g, 2);
    if (!r || r.marks !== want) out.push('method: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ', not ' + want); });
  /* EACH MARK ONE STEP (owner.json: "a 3-mark question has 3 steps"): a scheme of method and accuracy codes whose worked solution writes one
     calculation per method mark is split; a wrong answer earns the steps its working shows; a scheme with a B or C code, or a chained sum, is not split */
  const STEP = '<b>70</b> &mdash; P1 P1 P1 A1. The bag holds 24 &divide; 0.16 = 150, leaving 150 &minus; 24 = 126, so 126 &divide; 9 = 14 a part and 5 &times; 14 = <b>70</b>.';
  [['24 ÷ 0.16 = 150, 150 - 24 = 126, 126 ÷ 9 = 13, 13 × 5 = 65', 3], ['150 - 24 = 126 then 126/9 = 14 so 56', 2], ['65', 0], ['24/0.16=150', 1]].forEach(([g, want]) => {
    const r = mark.steps(STEP, g, 4); if (!r || r.marks !== want || r.of !== 4) out.push('steps: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ' of ' + (r && r.of) + ', not ' + want + ' of 4'); });
  { const r = mark.crit({ marks: 4, answer: STEP, lib_has: 'answer' }, '24 ÷ 0.16 = 150 and 150 - 24 = 126 so 60'); if (!r || r.marks !== 2) out.push('steps: the one marker does not give a wrong answer its shown steps (got ' + (r && r.marks) + ', not 2)'); }
  if (mark.stepsOf(STEP.replace('P1 P1 P1 A1', 'P1 P1 B1 A1'), 4)) out.push('steps: a scheme with a B mark split into steps');
  /* EVERY OTHER WORKED SCHEME (js/mark-levels.js markWorkedOf_): each value its worked line reaches is one step; a value the question gives, a
     value put in (at x = 0), a check line and the key's unrounded value are not; the steps never reach full marks. Calibrated on known working. */
  const WQ = 'In triangle BCD, angle 60&deg; and CD = 6 cm. CH = 5 cm. Work out the perimeter of BDH.', WK = '<b>30 cm</b> &mdash; cos 60&deg; = 6 &divide; <i>BD</i>, so <i>BD</i> = 6 &divide; 0.5 = 12, with <i>CD</i> = 6. <i>BH</i>&sup2; = 12&sup2; + 5&sup2; = 169, <i>BH</i> = 13. At x = 0 nothing. Check: 12 + 13 + 5 = 30.';
  [['BD = 12, BH = 13, so 12 + 13 + 5 = 31', 2], ['144 + 25 = 169 so BH = 13, 13 + 12 = 25', 3], ['12 then 169 and 13 then 30.5', 3], ['6 and 5 and 0 so 11', 0], ['31', 0]].forEach(([g, want]) => {
    const r = mark.steps(WK, g, 4, WQ); if (!r || r.marks !== want || r.of !== 4) out.push('worked steps: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ' of ' + (r && r.of) + ', not ' + want + ' of 4'); });
  { const r = mark.steps(WK, '12, 169, 13 then 29', 3, WQ); if (!r || r.marks !== 2) out.push('worked steps: three worked values on a 3-mark question got ' + (r && r.marks) + ', not 2 (full marks are the key\'s)'); }
  /* the calculation itself is the method step (13⁄25 × 350 written out, a slip in the last line): 1 of 2; another calculation earns nothing */
  [['13/25 x 350 = 180', 1], ['13 ÷ 25 × 350 = 180', 1], ['350 ÷ 25 = 14 so 180', 0]].forEach(([g, want]) => { const r = mark.steps('<b>182</b> &mdash; <sup>13</sup>&frasl;<sub>25</sub> &times; 350 = 182.', g, 2, '13 out of 25 of the 350 pupils'); if (!r || r.marks !== want) out.push('worked steps: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ' of 2, not ' + want); });
  { const r = mark.steps('<b>50</b> &mdash; 40.8 + 10.5 = 51.3; more exactly 40.85 + 10.5 = 51.35.', '51.3 so 50.5', 3, 'Estimate it.'); if (!r || r.marks !== 1) out.push('worked steps: one typed 51.3 met ' + (r && r.marks) + ' values, not 1'); }
  { const r = mark.steps('<b>2144.7</b> &mdash; 4&frasl;3 &times; &pi; &times; 8&sup3; = 2144.660&hellip;', '2144.66', 2, 'radius 8'); if (r) out.push('worked steps: the key unrounded taken as a step'); }
  { const r = mark.crit({ marks: 4, answer: WK, html: WQ, accept: '30 | 30 cm', lib_has: 'answer' }, 'BD = 12, BH = 13, perimeter 31'); if (!r || r.marks !== 2) out.push('worked steps: the one marker does not give a wrong answer its worked values (got ' + (r && r.marks) + ', not 2)'); }
  { const r = mark.crit({ marks: 4, answer: WK, html: WQ, accept: '30 | 30 cm', lib_has: 'answer' }, '30'); if (r && r.marks !== 4) out.push('worked steps: the key itself not full marks'); }
  /* ALGEBRA STEPS AND EXACT VALUES (js/mark-levels.js markAlgStepsOf_; owner, 25 Dec): a worked relation with a letter is a step, met by a typed
     relation whose sides are equal to its own in any order and form; the key's relation and the question's as written are not steps; an exact
     surd value is met by any equal expression or its value to three figures; never full marks from the steps. */
  const AK = '<b><i>x</i> = &minus;7</b> &mdash; M1 M1 A1. Expand: 3<i>x</i> + 6 = 2<i>x</i> &minus; 1, then take 2<i>x</i> and 6 from each side: <i>x</i> = &minus;7.', AQ = 'Solve 3(<i>x</i> + 2) = 2<i>x</i> &minus; 1';
  [['3x + 6 = 2x - 1\nx = -5', 1], ['2x − 1 = 6 + 3x so x = 5', 1], ['3(x+2) = 2x - 1\nx = -5', 0], ['x = -5', 0], ['3x + 6 = 2x + 1\nx = -5', 0], ['9x + 18 = 6x - 3', 0], ['x = -7', 0]].forEach(([g, want]) => {
    const r = mark.steps(AK, g, 3, AQ); if (!r || r.marks !== want) out.push('algebra steps: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ' of 3, not ' + want); });
  { const r = mark.crit({ marks: 3, answer: AK, html: AQ, accept: '-7 | x = -7', lib_has: 'answer' }, '3x + 6 = 2x - 1\nx = -5'); if (!r || r.marks !== 1) out.push('algebra steps: the one marker does not give a wrong answer its algebra step (got ' + (r && r.marks) + ', not 1)'); }
  { const r = mark.crit({ marks: 3, answer: AK, html: AQ, accept: '-7 | x = -7', lib_has: 'answer' }, 'x = -7'); if (r && r.marks !== 3) out.push('algebra steps: the key itself not full marks'); }
  const EK = '<b>4&pi;</b> &mdash; the radius is &radic;8 = 2&radic;2, so the area is &pi; &times; 8 &divide; 2 = 4&pi;.', EQ = 'A semicircle on a diagonal of a square of side 2.';
  [['2√2', 1], ['r = 2.83', 1], ['√8 so 4', 1], ['r = 3 so 4.5π', 0]].forEach(([g, want]) => { const r = mark.steps(EK, g, 2, EQ); if (!r || r.marks !== want) out.push('exact values: ' + JSON.stringify(g) + ' got ' + (r && r.marks) + ' of 2, not ' + want); });
  if (mark.stepsOf('<b>18</b> &mdash; P1 P1 A1. 4 + 4 + 1 = 9 and 4 + 4 + 4 = 12, so 60 &minus; 42 = <b>18</b>.', 3)) out.push('steps: a chained sum read as a two-number step');
  /* THE FORM A RULE ASKS (lowest terms, a mixed number) is still read by the rule itself; the answer counts by its value (owner, 25 Dec: any
     equal value always counts, even where a form is asked: js/mark-levels.js markEqualForm_) */
  [['lowest, sum 61/40', '122/80'], ['mixed, sum 7/3', '7/3']].forEach(([r, g]) => { const m = mark.rule('rule: ' + r, g); if (!m || m.marks) out.push(r + ': the form not read (' + g + ' got ' + (m && m.marks) + ')'); });
  [[{ marks: 1, answer: '<b>1/2</b>', accept: '1/2' }, ['0.5', '50%', '2/4', '.5'], ['0.6', '5%']], [{ marks: 1, answer: '<b>61/40</b>', accept: 'rule: lowest, sum 61/40', html: 'Give your answer in its lowest terms.' }, ['1.525', '1 21/40', '122/80'], ['122/81', '1.5']],
    [{ marks: 3, answer: '<b>x = 3, y = 5</b>', accept: 'x = 3, y = 5' }, ['y = 5, x = 3', 'y=5 and x=3'], ['x = 5, y = 3', 'y = 5']]].forEach(([x, yes, no]) => {
    yes.forEach(g => { if (mark(x, g) !== true) out.push('equal value: ' + JSON.stringify(g) + ' not full marks against ' + JSON.stringify(x.accept)); });
    no.forEach(g => { if (mark(x, g) === true) out.push('equal value: ' + JSON.stringify(g) + ' full marks against ' + JSON.stringify(x.accept)); }); });
  ENGLISH.forEach(([r, g, want]) => { const m = mark.rule(r, g); if (!m || m.marks !== want) out.push(r + ': ' + JSON.stringify(g.slice(0, 30)) + ' got ' + (m && m.marks) + ', not ' + want); });
  ESSAYS.forEach(([r, g, lo, hi]) => { const m = mark.rule(r, g); const L = m && m.level;
    if (!m || L < lo || L > hi) out.push('levels: ' + JSON.stringify(g.slice(0, 40)) + ' is level ' + L + ', not ' + lo + '-' + hi + ' under ' + JSON.stringify(r.slice(0, 30)));
    else if (!Array.isArray(m.met) || !Array.isArray(m.missed)) out.push('levels: the result does not say which criteria were met'); });
  PAGES.forEach(([id, g, v, want]) => { const r = mark.of({ marks: 5, answer: PAGE }, g, v); if (r !== want) out.push('AQA ' + id + ': ' + JSON.stringify(g.slice(0, 20)) + ' kept ' + v + ' is ' + r + ', not ' + want); });
  FIRM.forEach(([x, g, want]) => { const r = mark.of(Object.assign({ marks: 1 }, x), g); if (r !== want) out.push(JSON.stringify(g) + ' against ' + JSON.stringify(x.answer.slice(0, 40)) + ' is ' + r + ', not ' + want); });
  ROWS.forEach(([x, g, want]) => { if (mark(x, g) !== want) out.push(JSON.stringify(g) + (want ? ' is not full marks' : ' is full marks') + ' against ' + JSON.stringify(x.accept)); });
  if (library) Object.keys(library).forEach(id => { const x = Object.assign({ marks: 1 }, library[id]);
    if (x.answer == null || x.draw_answer) return;
    formsOf(x).forEach(g => { const r = mark(x, g); if (r === false) out.push(id + ': its own form ' + JSON.stringify(g) + ' does not score'); }); });
  return out;
}
const held = read => { try { return JSON.parse(read('data-private/questions.json')); } catch (e) { return null; } };
module.exports = {
  fail: 'a key does not score its own forms', pass: 'every key scores its own forms: equivalent expressions score, wrong ones do not',
  run: (read, tracked, plant) => faults(read, plant && plant.p, plant ? null : held(read)),
  breaks: [{ what: 'the expr rule blind', p: 'blind' }, { what: '&frasl; not read: a fraction key in its markup refused', p: 'frasl' }, { what: 'another unit taken (5 g for 5 kg)', p: 'unitother' }, { what: 'mol after standard form not read as a unit', p: 'unitmol' }, { what: 'a Greek letter on a value refused (μ = 8/19)', p: 'greek' }, { what: 'the printed minus not a number\'s sign in a count', p: 'countminus' }, { what: 'a whole number cut short (2...) taken as 2', p: 'cutwhole' }, { what: '≈ in working held to equality', p: 'approxchain' }, { what: 'the calculation as the answer refused', p: 'calcfirst' }, { what: 'values each named refused', p: 'partvalues' }, { what: 'a number without its unit word refused', p: 'unitleft' }, { what: 'a range as an accept refused', p: 'acceptrange' }, { what: 'two values joined by or refused', p: 'orvalues' }, { what: 'a decimal cut short (46.98...) refused', p: 'cutshort' }, { what: '÷ in algebra refused', p: 'divbar' }, { what: 'f^-1(x) = before an inverse refused', p: 'inverse' }, { what: 'a unit with a negative power (m s^-1) refused', p: 'siform' }, { what: 'a lead word of estimate (about) refused', p: 'estimate' }, { what: 'a letter set equal to a value (u = 7 1/2) refused', p: 'eqvalue' }, { what: 'an answer with its other form in brackets refused', p: 'brackets' }, { what: 'a wrong bracketed form beside a right one taken', p: 'bracketany' }, { what: 'working on one line (24/36 = 2/3) refused', p: 'oneline' }, { what: 'a side of another value (5 = 2/3) taken as working', p: 'onelineany' }, { what: 'an equal value refused where a form is asked (owner, 25 Dec)', p: 'eqform' }, { what: 'a worked answer\'s bullets overriding its accept', p: 'bullets' }, { what: 'n = 4n - 3 let through', p: 'loose' }, { what: 'a rule that fails its own key marking anyway', p: 'gap' }, { what: 'a scheme cell taken as firm: a right answer marked wrong', p: 'firm' }, { what: 'the words before a key\'s explanation not its answer', p: 'head' }, { what: 'a scheme\'s unmatched answer given a confident 0', p: 'zero' }, { what: 'a points rule\'s unmatched answer given a confident 0', p: 'points0' }, { what: 'a stored wrong standing where the marker is not sure', p: 'stored' }].concat(
    [['method', 'every method mark given'], ['quote', 'every quotation counted'], ['length', 'every length the top band'], ['accuracy', 'every criterion met'], ['levels', 'every answer the lowest level'], ['points', 'every point met'], ['count', 'any number of numbers counted'], ['at', 'a number at its place untested'], ['lowest', 'a fraction not in its lowest terms'],
      ['steps', 'every step given'], ['split', 'a B-mark scheme split'], ['chain', 'a chained sum taken as a step'], ['worked', 'every worked value given'], ['given', 'a value the question gives taken as a step'], ['full', 'worked values reaching full marks'], ['algrel', 'every algebra step taken as shown'], ['algkey', 'the key\'s own relation taken as a step'], ['exact', 'every exact value taken as shown'], ['algsides', 'a relation met by any multiple of it'], ['eqval', 'an equal value (0.5 for 1/2) not counted'], ['eqloose', 'any number counted as the key\'s value'], ['eqorder', 'labelled values counted whatever they are'], ['unrounded', 'the key unrounded taken as a step'], ['calc', 'every written-out calculation taken as shown'], ['once', 'one typed number meeting two values'], ['set', 'a set with a repeat'], ['ordered', 'an order ignored'], ['standard', 'standard form unchecked'], ['sumfrom', 'a coin not in the stock']].map(([p, w]) => ({ what: 'the ' + p + ' rule blind: ' + w, p })))
};
module.exports.marker = marker; /* the site's one marker, loaded alone (tools/checks/english-web.js) */
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(process.env.LIB_ROOT && /^data-private\//.test(f) ? process.env.LIB_ROOT : path.join(__dirname, '../..'), f), 'utf8');
  const lib = held(read), f = faults(read, null, lib); f.slice(0, 40).forEach(x => console.error('key-self: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  if (lib) console.log('key-self: ' + Object.keys(lib).length + ' held questions read; ' + f.length + ' fault(s)');
  console.log('key-self: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
