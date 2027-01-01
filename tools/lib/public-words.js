/* @family. — tools/lib/public-words.js THE WORDS ANYONE MAY READ, BUILT WITH THE SITE (owner, 23 Dec "How the site moves": a tap never waits on
   the backend for words that are the same for everyone). Which rows qualify is read off the data, never a hand list: an info card by the
   schema's own rule (schema.json details.read: `lib_has` names one of `words`), a question by its shown parts (answer.form.parts), never a
   field that answers or marks (ANSWER_FIELDS, gathered from every place the schema names one: details.read.answers, and each kind's `answer`
   key, accept, unseen, mark-scheme side, drawn key and hidden). A mark-scheme row is never public. The served files are checked to hold none of them
   (tools/checks/public-words.js), and tools/public-words.js refuses to write a file that would. because: should.now+word:law */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SCHEMA = () => require('./schema-text.js').object();
function answerFields(S) {
  S = S || SCHEMA(); const out = new Set();
  const add = v => [].concat(v || []).forEach(f => { if (typeof f === 'string' && f) out.add(f); });
  add(((S.details || {}).read || {}).answers);
  const kinds = Object.assign({}, S.kinds || {}, S.activities || {});
  Object.keys(kinds).forEach(k => { const A = kinds[k] && kinds[k].answer; if (!A || typeof A !== 'object') return;
    add(A.key); add(A.accept); add(A.unseen); add(A.side && A.side.shows); add(A.form && A.form.drawn); add(A.hidden); });
  return out;
}
const hasList = r => String((r && r.lib_has) || '').split(/\s+/).filter(Boolean);
/* `scheme`: the words a mark-scheme item is known by (each kind's answer.side), so neither such a row nor one on such a paper is public. */
function schemeMarks(S) { S = S || SCHEMA(); const out = []; const kinds = Object.assign({}, S.kinds || {}, S.activities || {});
  Object.keys(kinds).forEach(k => { const s = kinds[k] && kinds[k].answer && kinds[k].answer.side; if (s && s.detail && s.scheme) out.push([s.detail, s.scheme]); }); return out; }
function rule(S) {
  S = S || SCHEMA(); const R = (S.details || {}).read || {}, words = new Set(R.words || []), ans = answerFields(S), marks = schemeMarks(S);
  const Q = (((S.activities || {}).question || {}).answer || {}).form || {}, qWords = new Set([].concat((Q.parts || {}).before || [], Q.figure || []));
  const isScheme = (...rs) => rs.some(r => r && marks.some(([d, v]) => String(r[d] || '') === v || String(r.document_type || '').toLowerCase() === v.toLowerCase()));
  /* A QUESTION'S WORDS ARE PUBLIC TOO (owner, 24 Dec: marking happens on the server, so every card's words load the same way): the guest door
     sends them with every answering field out (js/shared-mark-one.js markPublic_), so a question qualifies by its shown fields; what
     answers is never kept (`keep`), and a file holding any is refused. */
  const shows = r => hasList(r).filter(f => !ans.has(f));
  return { answers: ans, keep: r => shows(r).concat('asks'), qualifies: (r, paper) => shows(r).length > 0 && hasList(r).some(f => words.has(f) || qWords.has(f)) && !isScheme(r, paper) }; 
}
/* A ROW'S WIRE ID AND ITS FILE'S GROUP, as js/learn.js reckons them (learnWire_; learnPublic_): its paper, else its first key. */
const wire = (r, A) => A.prefix + ':' + (r.same_as || [].concat(A.key || []).map(c => String(r[c] == null ? '' : r[c])).join('#'));
const group = (r, A) => String(r.paper_id != null && r.paper_id !== '' ? r.paper_id : r[[].concat(A.key || [])[0]]);
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'any';
/* EVERY ANSWER FIELD A FILE HOLDS, at any depth: [path, field]. */
function answersIn(obj, ans, at) { const out = []; ans = ans || answerFields();
  (function walk(o, p) { if (!o || typeof o !== 'object') return; Object.keys(o).forEach(k => { if (ans.has(k) && o[k] != null && o[k] !== '') out.push(p + '.' + k); walk(o[k], p + '.' + k); }); })(obj, at || '$');
  return out; }
/* A ROW WHOSE WORDS ARE MADE INTO ITS OWN STATIC FILE (a generated set, tools/gen-questions.js: data/gen/<set>.json, read by js/learn.js through
   index.gen): never asked of the backend, which holds none of them (live, 25 Dec: 15,723 of the 17,214 rows the backend "did not hold"). */
const ownFile = r => String((r && r.paper_id) || '').startsWith(require('./qgen.js').SET_PREFIX) || inRow(r);
/* A ROW THAT CARRIES ITS OWN WORDS (a learning-web info card, made by the build, tools/lib/web-cards.js: live, 30 Dec, 672 such rows called
   "words from no source" and the deploy red): a shown field it names (`lib_has`) is filled in the row itself; the backend is never asked. */
const inRow = r => !!r && String(r.lib_has || '').split(/\s+/).filter(Boolean).some(f => typeof r[f] === 'string' && /\S/.test(r[f]) && f !== 'answer');
/* WHAT THE BACKEND SAID IT HOLDS NO WORDS FOR: every wire id a served file keeps as {} (tools/public-words.js keeps the backend's own answer).
   Such a row has words from no source, so the build does not list it (tools/split-library.js; tools/checks/listed-words.js). `files`: the
   folder's files read whole, { name: text } (heldFiles), so the build can put them back after it clears data/q. */
function heldFiles(root) { const d = path.join(root || ROOT, 'data/q/w'), o = {}; if (fs.existsSync(d)) fs.readdirSync(d).filter(n => n.endsWith('.json')).forEach(n => { o[n] = fs.readFileSync(path.join(d, n), 'utf8'); }); return o; }
function unheld(files) { const out = new Set(); Object.keys(files || {}).forEach(n => { if (n === 'index.json' || n === 'state.json') return; let o = {}; try { o = JSON.parse(files[n]); } catch (e) { return; }
  Object.keys(o || {}).forEach(t => { if (!o[t] || typeof o[t] !== 'object' || !Object.keys(o[t]).length) out.add(t); }); }); return out; }
/* WHAT THE SERVED FILES HOLD WORDS FOR: every wire id kept with words. A row in none of them (minted since the last fetch, 30 Dec:
   P-AQA-8300-1911-3F listed in the Finder, every tap dead) is not listed until its words are (tools/split-library.js unlisted). */
function served(files) { const out = new Set(); Object.keys(files || {}).forEach(n => { if (n === 'index.json' || n === 'state.json') return; let o = {}; try { o = JSON.parse(files[n]); } catch (e) { return; }
  Object.keys(o || {}).forEach(t => { if (o[t] && typeof o[t] === 'object' && Object.keys(o[t]).length) out.add(t); }); }); return out; }
/* WHAT THE SERVER'S OWN MARKER SAID IN asks: `flag` selfWrong (its key scores nothing on its own answer, js/shared-mark-one.js markSelf_) or
   unmarked (the server can not mark it, markNone_ / markKeyLost_): every wire id it said so of */
/* the two things the server's marker says of a key, each the cause a question is withheld for (tools/split-library.js) and read again for (tools/gen/paper-pdfs.js askedPapers) */
const ASKED = [['selfWrong', 'key does not mark its own answer'], ['unmarked', 'server can not mark it']];
function asked(files, flag, why) { const out = why ? new Map() : new Set(); Object.keys(files || {}).forEach(n => { if (n === 'index.json' || n === 'state.json') return; let o = {}; try { o = JSON.parse(files[n]); } catch (e) { return; }
  Object.keys(o || {}).forEach(t => { if (o[t] && o[t].asks && o[t].asks[flag]) { if (why) out.set(t, typeof o[t].asks[flag] === 'string' ? o[t].asks[flag] : ''); else out.add(t); } }); }); return out; }
module.exports = { answerFields, rule, wire, group, slug, answersIn, ownFile, inRow, heldFiles, unheld, served, asked, ASKED, DIR: 'data/q/w' };
