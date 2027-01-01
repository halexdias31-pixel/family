/* @family. — tools/checks/mark-steps.js EACH MARK ITS OWN STEP, ESSAYS BY LEVEL, EXTRA WORDS AND TWO ANSWERS (owner.json "Questions, answers
   and marking": one mechanical marker; essays against the scheme's levels and indicative content; multi-mark maths and science each mark its
   own checkable step, follow-through and independent marks; extra words cost nothing unless they contradict; two answers where one is asked
   score nothing; equal values count; never above what the scheme supports). Through the one mark (js/shared-mark-one.js markOne_, as the
   server runs it), fails when:
   - "the answer is 12", "12 because 3 × 4 = 12", "12.0" or "12, not 15" do not score a 12; "not 12" does;
   - "12 or 15", "12, 15", "12 maybe 15" score anything, or say "Can not be marked yet" instead of 0;
   - a 3-mark part set out M1 / M1 / A1 does not give 1, 2 and 3 of 3 for one step, two steps and the whole working; "63 or 68" scores;
     working on the student's own slipped figure loses its later method mark, or an A mark stands with its method missing; an A1 ft line
     does not follow their figures; an independent B mark is not given alone;
   - a levelled English scheme ("Level 4 — Perceptive, detailed (7–8 marks)" and what to look for) does not place a detailed analysis in its
     top half and a thin one in Level 1, a blank or off-topic answer scores, or two objectives (AO5 content, AO6 accuracy) are not summed
     within the question's marks; a 6-mark science answer "Level-marked out of 6" is not levelled.
   A solve's working earns a step for each new equation true at the answer, nothing for a false line or the question copied out.
   Planted: hedges let through, a solve's working unread, denials ignored, reasons refused, the step reader unwired, an A mark without its method, no follow-through,
   the level headings unread, the level above the points met. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const A = { key: 'answer', accept: 'accept', or: '|', form: {} };
const MATHS = { marks: 3, html: '<p>A coat costs £80. It is reduced by 15%, then a further £5. Work out the final price.</p>', answer: '<b>63</b> &mdash; M1 for 80 × 0.15 = 12, M1 for 80 − 12 = 68, A1 63', accept: '63 | £63' };
const FT = Object.assign({}, MATHS, { answer: '<b>63</b> &mdash; M1 for 80 × 0.15 = 12, M1 for 80 − 12 = 68, A1 ft 68 − 5 = 63' });
const SOLVE = { marks: 3, html: '<p>Solve 2(4<i>x</i> &minus; 5) = 18</p>', answer: '<i>x</i> = <b>3.5</b> &mdash; M1 for expanding the bracket or dividing by 2 first; M1 for isolating the x term; A1 for 3.5', accept: '3.5 | x = 3.5' };
const B2 = { marks: 2, html: '<p>Complete the tree diagram.</p>', answer: '<b>0.4</b> and <b>0.45</b> &mdash; B1 0.4, B1 0.45', accept: '0.4 and 0.45' };
const ESSAY = { marks: 8, html: '<p>How does the writer use language to describe the storm?</p>', answer: 'Analysis of the language of the storm &mdash; <p><b>AO2 — language (8 marks)</b></p><ol class="levels" reversed>'
  + '<li><b>Level 4 — Perceptive, detailed</b> (7–8 marks)</li><li><b>Level 3 — Clear, relevant</b> (5–6 marks)</li><li><b>Level 2 — Some understanding and comment</b> (3–4 marks)</li><li><b>Level 1 — Simple, limited</b> (1–2 marks)</li></ol>'
  + '<p><b>What to look for</b>: the personification of the wind that "howled like a wolf", making the storm a hunting animal; the verbs "smashed" and "tore" that show its violence; '
  + 'the short sentences that speed up the pace as the boat breaks; the contrast between the dark sea and the single flickering lighthouse that gives hope; the ending, where the calm sea seems almost innocent.</p>' };
const E4 = 'The writer personifies the wind, which "howled like a wolf", so the storm becomes a hunting animal and the reader feels the sailors are its prey.\n\n'
  + 'The violent verbs "smashed" and "tore" emphasise the destructive power of the waves; this suggests nothing on the boat can resist.\n\n'
  + 'However, the short sentences as the boat breaks speed up the pace, which creates panic. The contrast between the dark sea and the single flickering lighthouse conveys a small hope, and the ending, where the calm sea seems almost innocent, shows how indifferent nature is.';
const GENERIC = 'The writer uses many techniques in this extract, which suggests that the storm is important. However, the language is very effective because it creates a strong image for the reader.\n\n'
  + 'Furthermore, the writer uses words such as "the sea" and "the night", which shows that the setting matters. Therefore the reader feels involved; this means the description works well.\n\n'
  + 'In addition, the structure is interesting and the reader wants to keep reading. In conclusion, the writer conveys the storm effectively, for example through the description and the imagery overall.';
const E1 = 'The storm is very bad and the wind is loud. The sea is dark.';
const WRITE = { marks: 40, html: '<p>Write a speech to your council arguing for or against closing the town library.</p>', answer: 'A compelling speech &mdash; <p><b>AO5 — content and organisation (24 marks)</b></p><ol class="levels" reversed>'
  + '<li><b>Level 4 — Compelling, convincing</b> (19–24 marks)</li><li><b>Level 3 — Consistent, clear</b> (13–18 marks)</li><li><b>Level 2 — Some successful</b> (7–12 marks)</li><li><b>Level 1 — Simple, limited</b> (1–6 marks)</li></ol>'
  + '<p><b>AO6 — technical accuracy (16 marks)</b></p><ol class="levels" reversed><li><b>Level 4 — Consistently accurate</b> (13–16 marks)</li><li><b>Level 3 — Generally accurate</b> (9–12 marks)</li><li><b>Level 2 — Some accuracy</b> (5–8 marks)</li><li><b>Level 1 — Occasional accuracy</b> (1–4 marks)</li></ol>' };
const SPEECH = 'Dear councillors,\n\nI am writing to argue that closing the town library would be a serious mistake. The library is used by hundreds of people every week, including children who have no quiet place to study at home.\n\n'
  + 'Firstly, closing it would save very little money. However, the cost to the community would be enormous, because people would lose access to books, computers and advice.\n\nFurthermore, the building is part of our history. In conclusion, I urge you to keep the library open for everyone.';
const SCI = { marks: 6, html: '<p>Explain why a person with fewer digestive enzymes finds it hard to gain body mass.</p>', answer: 'Less food digested, so less absorbed &mdash; Level-marked out of 6. Less lipase, so less fat broken down into fatty acids and glycerol; '
  + 'less amylase, so less starch broken down into glucose; less protease, so less protein broken down into amino acids; fewer small soluble molecules absorbed; fewer amino acids for building protein and muscle; less glucose for respiration, so less energy for new cells.' };
const SCI3 = 'With less lipase, less fat is broken down into fatty acids and glycerol; with less amylase, less starch is broken down into glucose; with less protease, less protein is broken down into amino acids. '
  + 'So fewer small soluble molecules are absorbed. Therefore there are fewer amino acids for building protein and muscle, and less glucose for respiration, so less energy for making new cells.';
function faults(read, plant) {
  const out = [], R = f => { let t = read(f); (plant && plant.edit || []).forEach(([g, a, b]) => { if (g === f) { if (t.indexOf(a) === -1) out.push('plant does not apply: ' + a.slice(0, 50)); t = t.replace(a, b); } }); return t; };
  const box = { module: undefined, WORDS_FILE: {} };
  try { vm.runInNewContext(['js/shared-lost.js', 'js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(R).join('\n') + '\nthis.one = markOne_; this.Q = mwQuoted_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const D = { rows: require('../lib/marking-rows.js')(read) }, one = (x, g) => box.one(x, g, 'sent', A, D) || {};
  const want = (x, g, got, say) => { const m = one(x, g); if (m.got !== got || m.of !== (Number(x.marks) || 1)) out.push(say + ': "' + g.replace(/\n/g, ' / ').slice(0, 50) + '" got ' + JSON.stringify(m) + ', not ' + got + ' of ' + x.marks); return m; };
  const Q = { marks: 1, answer: '12' };
  [['12', 1], ['the answer is 12', 1], ['12 because 3 × 4 = 12', 1], ['12.0', 1], ['12 because it is 3 lots of 4', 1], ['12, not 15', 1], ['not 12', 0], ['12 or 15', 0], ['12, 15', 0], ['it is 12 or maybe 15', 0]].forEach(([g, n]) => want(Q, g, n, n ? 'extra words cost a mark' : 'two answers or a denial scored'));
  const NEG = { marks: 1, answer: '-5' }, FR = { marks: 1, answer: '-1/4' }, TWO_N = { marks: 1, answer: '<i>m</i> = −5 (the gradient of y = −5x + 3)' };
  want(NEG, 'the answer is -5', 1, 'extra words before a negative'); want(NEG, '-5 because the line falls', 1, 'a reason after a negative'); want(NEG, '-5 or 7', 0, 'two answers, a negative');
  want(FR, 'the answer is -1/4', 1, 'extra words before a negative fraction'); want(FR, '-1/4 or 7', 0, 'two answers, a fraction'); want(TWO_N, '-5 or 7', 0, 'two answers against a key naming more numbers');
  /* TYPED FORMS (owner.json): ticks any order, pairs any order, labels by letter, an order as a sequence, cells in reading order; a read-off within the scheme's range; any listed entry */
  const TICK = { marks: 2, html: '<p>Tick two boxes.</p>', answer: 'B and D' }, PAIR = { marks: 3, html: '<p>Draw a line from each word to its meaning.</p>', answer: 'A-3, B-1, C-2' };
  const ORD = { marks: 2, html: '<p>Put these in order, smallest first.</p>', answer: '0.3, 1/3, 0.35' }, LAB = { marks: 2, html: '<p>Label the diagram.</p>', answer: 'A nucleus, B cell membrane' };
  const TAB = { marks: 3, html: '<p>Complete the table.</p>', answer: '12, 15, 18' }, READ = { marks: 1, html: '<p>Use the graph to find y when x = 2.</p>', answer: '<b>4.2</b> &mdash; accept 4.1 to 4.3' };
  const FACT = { marks: 1, html: '<p>Describe the trend.</p>', answer: 'Glucose stays steady &mdash; homeostasis keeps it in the range 4.0 to 7.8' };
  const OPEN = { marks: 1, html: '<p>Give one example of a renewable energy resource.</p>', answer: 'Any one from &mdash; <ul><li>wind</li><li>solar</li><li>tidal</li></ul>' };
  [[TICK, 'D, B', 2], [TICK, 'B, C', 0], [PAIR, 'B-1, C-2, A-3', 3], [PAIR, 'A3, B1, C2', 3], [PAIR, 'A-1, B-3, C-2', 0], [ORD, '0.3, 1/3, 0.35', 2], [ORD, '1/3, 0.3, 0.35', 0],
    [LAB, 'B cell membrane, A nucleus', 2], [LAB, 'A cell membrane, B nucleus', 0], [TAB, '12, 15, 18', 3], [TAB, '15, 12, 18', 0], [READ, '4.15', 1], [READ, '4.3', 1], [READ, '4.4', 0],
    [FACT, '5', 0], [OPEN, 'the sun (solar power)', 1], [OPEN, 'coal', 0]].forEach(([x, g, n]) => want(x, g, n, 'a typed form'));
  want(MATHS, '80 × 0.15 = 12', 1, 'one step of three'); want(MATHS, '80 × 0.15 = 12\n80 − 12 = 68', 2, 'two steps of three'); want(MATHS, '80 × 0.15 = 12\n80 − 12 = 68\n68 − 5 = 63', 3, 'the whole working');
  want(MATHS, '80 × 0.15 = 12\n80 − 12 = 68\n63 or 64', 2, 'method shown, two final answers'); want(MATHS, '63 or 68', 0, 'two answers where one is asked');
  want(MATHS, '80 × 0.15 = 13\n80 − 13 = 67\n67 − 5 = 62', 2, 'a slip followed by method on their own figure'); want(MATHS, '68 − 5 = 63\n63.5', 1, 'an A mark without its method'); want(MATHS, '80 × 0.15 = 12\n80 − 12 = 68\n68 − 5 = 63 or 64', 2, 'a hedged final line in working');
  want(SOLVE, '8x − 10 = 18', 1, 'a solve: one correct line'); want(SOLVE, '8x − 10 = 18\n8x = 28', 2, 'a solve: two correct lines'); want(SOLVE, '8x − 10 = 18\n8x = 28\nx = 3.5', 3, 'a solve: to the answer');
  want(SOLVE, '8x − 5 = 18\n8x = 23\nx = 2.875', 0, 'a solve: a wrong first line and the lines on it'); want(SOLVE, '2(4x − 5) = 18', 0, 'a solve: the question copied out');
  want(FT, '80 × 0.15 = 13\n80 − 13 = 67\n67 − 5 = 62', 3, 'A1 ft on their own figures'); want(B2, '0.45', 1, 'an independent B mark alone'); want(B2, '0.4 and 0.45', 2, 'both B marks');
  const e4 = one(ESSAY, E4), e1 = one(ESSAY, E1);
  if (!(e4.got >= 5 && e4.of === 8)) out.push('a detailed essay analysis is not in the top half of its levels: ' + JSON.stringify(e4));
  if (!(e1.got >= 1 && e1.got <= 2)) out.push('a thin essay answer is not Level 1 (1–2): ' + JSON.stringify(e1));
  if (!(e4.got > e1.got)) out.push('the essay levels do not order a detailed answer above a thin one');
  const gen = one(ESSAY, GENERIC); if (!(gen.got <= 4)) out.push('a fluent answer meeting few of the scheme\'s points is placed above Level 2: ' + JSON.stringify(gen));
  want(ESSAY, '', 0, 'a blank essay'); want(ESSAY, 'I like football and pizza very much on Saturdays with my friends.', 0, 'an off-topic essay');
  const w = one(WRITE, SPEECH); if (!(w.got >= 13 && w.got <= 40 && w.of === 40)) out.push('a clear speech is not marked by both objectives summed (AO5 + AO6): ' + JSON.stringify(w));
  /* QUOTATIONS FROM A HELD EXTRACT: near matches count, an unquoted run the extract holds counts, one it does not hold does not */
  const EX = 'It is ugly, beyond\nredemption. Like a bear with a receding\nhairline, and ridiculously mouse-\nlike ears.';
  [['He calls it "Beyond redemption!"', 1], ['the "ridiculously mouse...like" ears', 1], ['it looks like a bear with a receding hairline to me', 1], ['it is "a lovely graceful creature"', 0]].forEach(([a, n]) => {
    const q = box.Q(a, EX); if (q !== n) out.push('a quotation against the extract: "' + a + '" counted ' + q + ', not ' + n); });
  /* EACH PART IN ITS ROLE: an essay rule's own rows and extra fields never set the bar; the levelled key does */
  const RULED = Object.assign({}, ESSAY, { accept: 'rule: levels p1q2; personification wind howled wolf; violent verbs smashed tore', mark_words: 'Credit analysis of words and phrases; language features and techniques; sentence forms; subject terminology; judicious references; effects on the reader; connotations.', source_text: 'The wind howled like a wolf. Waves smashed and tore at the boat.' });
  const r4 = one(RULED, E4), r1 = one(RULED, E1); if (!(r4.got >= 5 && r1.got >= 1 && r1.got <= 2)) out.push('a levelled key with an essay rule and extras does not mark from its levels: detailed ' + JSON.stringify(r4) + ', thin ' + JSON.stringify(r1));
  const TWO = Object.assign({}, ESSAY, { answer: ESSAY.answer.replace(/<p><b>What to look for[\s\S]*$/, '<p><b>What to look for</b>: the personification of the wind that "howled like a wolf"; the verbs "smashed" and "tore" that show its violence.</p>'),
    mark_words: '• accurate subject terminology throughout\n• exploration of connotations\n• judicious embedded references\n• perceptive overview of the whole extract\n• comment on sentence forms' });
  const t4 = one(TWO, E4); if (!(t4.got >= 8)) out.push('extra mark words raised the bar: a detailed answer meeting the scheme\'s own points got ' + JSON.stringify(t4));
  const s3 = one(SCI, SCI3); if (!(s3.got >= 5 && s3.of === 6)) out.push('a full 6-mark science answer "Level-marked out of 6" is not Level 3: ' + JSON.stringify(s3));
  return out;
}
const L = 'js/mark-levels.js', W = 'js/mark-words.js';
module.exports = { fail: 'a step, an essay level, extra words or two answers are not marked as the scheme says', pass: 'each mark its own step, essays by level, extra words free, two answers nothing',
  run: (read, tracked, plant) => faults(read, plant),
  breaks: [{ what: 'two answers let through', edit: [[L, "some(t => markHedge_(t, markOneAsked_(x[A.key])))) return false;", "some(t => markHedge_(t, markOneAsked_(x[A.key])))) return null;"]] },
    { what: 'a solve\'s working unread', edit: [[L, ', markSolveSteps_(x, typed, of)].filter(Boolean)', '].filter(Boolean)']] },
    { what: 'an essay rule\'s rows over a levelled key', edit: [[L, '&& markLevelled_(x, A)) return markWordsOr_(x, A, typed, D);', '&& false) return null;']] },
    { what: 'extras raising the bar', edit: [[L, "markWordsMark_(x[A.key], typed,", "markWordsMark_(x[A.key] + '\\n' + markExtras_(x, A), typed,"]] },
    { what: 'quotations matched word for word', edit: [[W, 'mwPairs_(w).filter(p => sp.has(p)).length >= Math.ceil((w.length - 1) * MW_.quoteShare)', 'mwPairs_(w).every(p => sp.has(p)) && false']] },
    { what: 'an unquoted run from the extract not counted', edit: [[W, '{ loose++; i += run;', '{ i += run;']] },
    { what: 'words introducing an answer refused', edit: [[L, "if (said !== g && said.trim() && [said.trim(), markArticleless_(said)].some(is)) return true;", '']] },
    { what: 'an "or" against a many-number key let through', edit: [[L, '.some(t => markHedge_(t, markOneAsked_(x[A.key])))) return false;', '.some(t => markOneAsked_(x[A.key]) && markHedge_(t, true))) return null;']] },
    { what: 'ticks and pairs not read in any order', edit: [[L, "return kp.slice().sort().join('\\u0002') === gp.slice().sort().join('\\u0002');", "return kp.join('\\u0002') === gp.join('\\u0002');"], [L, "return k.slice().sort().join('\\u0002') === v.slice().sort().join('\\u0002'); /* ticks", "return k.join('\\u0002') === v.join('\\u0002'); /* ticks"]] },
    { what: 'an order taken in any order', edit: [[L, "table)\\b/i.test(markPlain_(x.html || ''))) return k.join", "table)\\b/i.test(markPlain_(x.html || '')) && false) return k.join"], [L, "if (k.some(i => /^n/.test(i))) return k.join", "if (false) return k.join"]] },
    { what: 'the scheme\'s range unread', edit: [[L, '|| markInRange_(x, g, A)) return true;', ') return true;']] },
    { what: 'a range of facts taken as tolerance', edit: [[L, 'if (!r || k.length !== 1 || k[0] < lo || k[0] > hi) return false;', 'if (!r) return false;']] },
    { what: 'a denial ignored', edit: [[L, 'if (markDenies_(g, is)) return false;', '']] },
    { what: 'a reason after the answer refused', edit: [[L, 'const h = markReasonHead_(g); if (h && [h, markArticleless_(h)].some(is)) return true;', '']] },
    { what: 'the step reader unwired', edit: [[L, '? markCodes_(key, typed, of) : null', '? null : null']] },
    { what: 'an A mark without its method', edit: [[L, "if (ok && s.code === 'A' && !mOk && !s.ft) ok = false;", '']] },
    { what: 'no follow-through on their own figures', edit: [[L, 'return j >= 0 && own[j] != null ? own[j] : n;', 'return n;']] },
    { what: 'the level headings unread', edit: [[W, '[^\\n\\d]{0,80}?', '[^\\n\\d]{0,3}?'], [W, 'if (far.length > levels.length)', 'if (false)']] },
    { what: 'a level above the points met', edit: [[W, 'if (at > reach) at = reach;', '']] }] };
if (require.main === module) { const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8'), f = faults(read, null);
  const missed = module.exports.breaks.filter(b => !faults(read, b).length).map(b => 'planted break not caught: ' + b.what);
  f.concat(missed).forEach(x => console.error('mark-steps: ' + x)); console.log('mark-steps: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
