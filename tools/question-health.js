#!/usr/bin/env node
/* @family. — tools/question-health.js ONE AUDIT OVER EVERY QUESTION THE SITE SHOWS (owner, 14 Dec: he keeps finding broken questions). Each
   active question row of data/questions.json with its words (the held words, data-private/questions.json, and the generated sets, data/gen),
   its question stem lent as the site lends it (js/learn.js learnStems_), sorted into classes; a row can be in several. `node
   tools/question-health.js` prints each class's count; `--list <class>` its rows. tools/checks/question-health.js holds the counts to a ratchet. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.env.LIB_ROOT || path.join(__dirname, '..');
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fnSrc = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i === -1) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); };
const lineSrc = (src, name) => { const m = new RegExp('const ' + name + ' = [^\\n]*\\n').exec(src); return m ? m[0] : ''; };
function learnBox(read) { const ln = read('js/learn.js') + '\n' + read('js/shared-lost.js'), box = {}, wl = read('js/shared-lost.js').replace(/^const learnFigNeed_ = [^\n]*\n/m, '').replace(/^if \(typeof module[^\n]*$/m, '') /* the whole shared rule, as the site and the deploy read it */;
  vm.runInNewContext('var LEARN_STEM_FIG_ = new Set();\n' + lineSrc(ln, 'learnFigNeed_') + lineSrc(ln, 'learnFigLost_') + wl + fnSrc(ln, 'learnStems_') + '\nthis.lost = learnFigLost_; this.stems = learnStems_; this.wordsLost = learnWordsLost_; this.PIC = LEARN_PIC_;', box); return box; }
/* THE CLASSES: each a test of one question with its words merged in (x), true when it is broken that way. */
const NUM = /-?\d+(?:[.,]\d+)?/g;
/* ONE DECODE OF THE ENTITIES A BROWSER WOULD TURN INTO TEXT (the entities package jsdom uses): what is left after it is what a reader sees literally */
const decode = t => require('entities').decodeHTML(String(t));
const CLASSES = {
  'no-words': x => !x._words,
  'entities-left': x => x._words && /&(?:#\d+|#x[0-9a-f]+|[a-z]{2,8});|<\/?[a-z]+[ >\/]/i.test(decode(strip(x.html))), /* what a reader sees still holds an entity or a tag: escaped twice */
  'garbled-text': x => x._words && /�|Ã.|â€|\?\?\?/.test(String(x.html || '')),
  'missing-content': x => x._words && /\b(circle|tick|underline|shade|cross out|ring)\b[^.?]{0,40}\b(numbers|fractions|words|shapes|decimals|values|ones)\b/i.test(strip(x.html)) && !(x.choices && String(x.choices).trim()) && !/<(?:svg|img|table|ul|ol)\b/i.test(String(x.html || '') + String(x.stem || '') + String(x.diagram || '')) && (strip(x.html).match(NUM) || []).length < 3,
  'figure-lost': (x, L) => x._words && L.lost(x, 'diagram'),
  'duplicate-list': x => { if (!x._words) return false; const lists = [];
    String(x.html || '').replace(/<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, b) => { lists.push((b.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || []).map(strip)); return m; });
    return lists.some(l => l.length > 1 && new Set(l.map(s => s.toLowerCase())).size < l.length); }, /* the choices are drawn once each (js/shell.js cardParts_), so only a list in the words counts */
  /* A KEY HOLDING A FONT'S PRIVATE GLYPH (30 Dec: 211 live of 31,083 keyed questions served, walked through the guest words door by tools/live-unmarked.js, its `key lost`, "Can not be marked yet", js/shared-mark-one.js markKeyLost_): read by its font at extraction (tools/lib/paper-maths.js, tools/checks/glyph-maps.js) */
  'key-lost-glyph': x => x._words && [x.answer, x.accept, x.choice_right].some(v => v != null && require('./lib/site-re.js')('js/shared-lost.js', 'LOST_GLYPH_').test(String(v))),
  'no-key': x => x._words && require('./lib/patterns.js').KEYED_TYPE.test(String(x.answer_type || '')) && !/\b(show that|prove|explain|sketch|draw|construct|describe|justify)\b/i.test(strip(x.html)) /* a proof or a drawing has no one key */ && ![x.answer, x.accept, x.choice_right, x.draw_answer, x.cells].some(v => v != null && String(v).trim() !== ''),
  'choices-not-drawn': x => x._words && ((x.choices != null && typeof x.choices !== 'string') || (/multiple.?choice/i.test(String(x.answer_type || '')) && !(typeof x.choices === 'string' && x.choices.trim()))) };
function audit(read) {
  read = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const all = J('data/questions.json'), R = Array.isArray(all) ? all : all.rows || [];
  let held = {}; try { held = J('data-private/questions.json'); } catch (e) { held = null; }
  let gen = {}; try { gen = require('./lib/site-data.js').genWords(); } catch (e) { gen = {}; } /* each set's words with its key (data/gen, data/gen/keys) */
  const on = R.filter(r => r && String(r.active) !== 'False'), words = id => (held && held[id]) || gen[id] || null;
  const qs = on.filter(r => r.kind === 'question').map(r => { const w = words(r.row_id); return Object.assign({}, r, w || {}, { _words: !!w }); });
  const L = learnBox(read); L.stems(qs, on.filter(r => r.kind === 'preamble'), s => words(s.row_id), 'diagram');
  /* WHAT THE SITE WITHHOLDS (js/learn.js learnFigLost_, learnWordsLost_: the one rule, a question that cannot be shown whole waits unseen) is
     counted apart; every class is over the questions the site shows. */
  const hid = x => x._words && (L.lost(x, 'diagram') || L.wordsLost(x)), shown = qs.filter(x => !hid(x));
  const by = {}; Object.keys(CLASSES).forEach(c => { by[c] = shown.filter(x => CLASSES[c](x, L)).map(x => x.row_id); });
  return { total: qs.length, held: !!held, wordless: qs.filter(x => !x._words).length, /* questions whose words this machine lacks: a count is held only at none (coverage) */ withheld: qs.filter(hid).map(x => x.row_id), by };
}
module.exports = { audit, CLASSES, learnBox };
if (require.main === module) { const r = audit(), li = process.argv.indexOf('--list');
  if (li > 0) { (process.argv[li + 1] === 'withheld' ? r.withheld : r.by[process.argv[li + 1]] || []).forEach(id => console.log(id)); process.exit(0); }
  /* --status: EACH WITHHELD QUESTION SET broken IN data/question-status.json (sent with its slice; js/learn.js learnRowsNow_ then never offers it), only
     where the held words are (a machine without them can not tell); never one set back: a fixed question is set ok again by the importer. */
  if (process.argv.includes('--status')) { if (!r.held) { console.log('question-health: no held words here, data/question-status.json left as it is'); process.exit(0); }
    const sf = path.join(ROOT, 'data/question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8')); let n = 0;
    const of = {}; Object.keys(r.by).forEach(c => r.by[c].forEach(id => { of[id] = of[id] || c; }));
    r.withheld.forEach(id => { if (require('./lib/status-why.js').broken(st, id, 'health: ' + (of[id] || 'withheld'))) n++; });
    if (n) fs.writeFileSync(sf, JSON.stringify(st)); console.log('question-health: ' + n + ' withheld question(s) set broken in data/question-status.json'); process.exit(0); }
  console.log(r.total + ' questions' + (r.held ? '' : ' (no held words here)') + ', ' + r.withheld.length + ' withheld (a figure or words that cannot be shown)'); Object.keys(r.by).forEach(c => console.log(String(r.by[c].length).padStart(7) + '  ' + c)); }
