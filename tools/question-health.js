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
function learnBox(read) { const ln = read('js/learn.js'), box = {}; vm.runInNewContext(lineSrc(ln, 'learnFigNeed_') + lineSrc(ln, 'learnFigLost_') + fnSrc(ln, 'learnStems_') + '\nthis.lost = learnFigLost_; this.stems = learnStems_;', box); return box; }
/* THE CLASSES: each a test of one question with its words merged in (x), true when it is broken that way. */
const NUM = /-?\d+(?:[.,]\d+)?/g, PIC = /<(?:svg|img|table)\b/i; /* a picture or a table the words hold */
/* ONE DECODE OF THE ENTITIES A BROWSER WOULD TURN INTO TEXT (the entities package jsdom uses): what is left after it is what a reader sees literally */
const decode = t => require('entities').decodeHTML(String(t));
const CLASSES = {
  'no-words': x => !x._words,
  'empty-text': x => x._words && !/\p{L}|\p{N}/u.test(decode(strip(x.html))) && !PIC.test(String(x.html || '') + String(x.stem || '') + String(x.diagram || '')),
  'entities-left': x => x._words && /&(?:#\d+|#x[0-9a-f]+|[a-z]{2,8});|<\/?[a-z]+[ >\/]/i.test(decode(strip(x.html))), /* what a reader sees still holds an entity or a tag: escaped twice */
  'garbled-text': x => x._words && /�|Ã.|â€|\?\?\?/.test(String(x.html || '')),
  'placeholder-text': x => x._words && /\[[^\]]*\b(NOT EXTRACTED|MISSING|TODO|PLACEHOLDER)\b[^\]]*\]/i.test(String(x.html || '') + ' ' + String(x.stem || '')),
  'missing-content': x => x._words && /\b(circle|tick|underline|shade|cross out|ring)\b[^.?]{0,40}\b(numbers|fractions|words|shapes|decimals|values|ones)\b/i.test(strip(x.html)) && !(x.choices && String(x.choices).trim()) && !/<(?:svg|img|table|ul|ol)\b/i.test(String(x.html || '') + String(x.stem || '') + String(x.diagram || '')) && (strip(x.html).match(NUM) || []).length < 3,
  'figure-lost': (x, L) => x._words && L.lost(x, 'diagram'),
  'duplicate-list': x => { if (!x._words) return false; const lists = []; if (typeof x.choices === 'string' && x.choices.trim()) lists.push(x.choices.split(/\s*\|\s*/).filter(Boolean));
    String(x.html || '').replace(/<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/gi, (m, t, b) => { lists.push((b.match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || []).map(strip)); return m; });
    return lists.some(l => l.length > 1 && new Set(l.map(s => s.toLowerCase())).size < l.length); },
  'no-key': x => x._words && /^(calculation|number|numeric|short|multiple.?choice|one word|fill)/i.test(String(x.answer_type || '')) && ![x.answer, x.accept, x.choice_right, x.draw_answer, x.cells].some(v => v != null && String(v).trim() !== ''),
  'choices-not-drawn': x => x._words && ((x.choices != null && typeof x.choices !== 'string') || (/multiple.?choice/i.test(String(x.answer_type || '')) && !(typeof x.choices === 'string' && x.choices.trim()))) };
function audit(read) {
  read = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const all = J('data/questions.json'), R = Array.isArray(all) ? all : all.rows || [];
  let held = {}; try { held = J('data-private/questions.json'); } catch (e) { held = null; }
  const gen = {}; const gd = path.join(ROOT, 'data/gen'); if (fs.existsSync(gd)) fs.readdirSync(gd).filter(f => /\.json$/.test(f)).forEach(f => { try { Object.assign(gen, JSON.parse(fs.readFileSync(path.join(gd, f), 'utf8'))); } catch (e) { /* not a words file */ } });
  const on = R.filter(r => r && String(r.active) !== 'False'), words = id => (held && held[id]) || gen[id] || null;
  const qs = on.filter(r => r.kind === 'question').map(r => { const w = words(r.row_id); return Object.assign({}, r, w || {}, { _words: !!w }); });
  const L = learnBox(read); L.stems(qs, on.filter(r => r.kind === 'preamble'), s => words(s.row_id), 'diagram');
  const by = {}; Object.keys(CLASSES).forEach(c => { by[c] = qs.filter(x => CLASSES[c](x, L)).map(x => x.row_id); });
  return { total: qs.length, held: !!held, by };
}
module.exports = { audit, CLASSES };
if (require.main === module) { const r = audit(), li = process.argv.indexOf('--list');
  if (li > 0) { (r.by[process.argv[li + 1]] || []).forEach(id => console.log(id)); process.exit(0); }
  console.log(r.total + ' questions' + (r.held ? '' : ' (no held words here)')); Object.keys(r.by).forEach(c => console.log(String(r.by[c].length).padStart(7) + '  ' + c)); }
