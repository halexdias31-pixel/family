/* @family. — tools/lib/public-words.js THE WORDS ANYONE MAY READ, BUILT WITH THE SITE (owner, 23 Dec "How the site moves": a tap never waits on
   the backend for words that are the same for everyone). Which rows qualify is read off the data, never a hand list: an info card by the
   schema's own rule (schema.json details.read: `lib_has` names one of `words`), a question by its shown parts (answer.form.parts), never a
   field that answers or marks (ANSWER_FIELDS, gathered from every place the schema names one: details.read.answers, and each kind's `answer`
   key, accept, unseen, mark-scheme side, drawn key and hidden). A mark-scheme row is never public. The served files are checked to hold none of them
   (tools/checks/public-words.js), and tools/public-words.js refuses to write a file that would. because: should.now+word:law */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SCHEMA = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'));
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
module.exports = { answerFields, rule, wire, group, slug, answersIn, DIR: 'data/q/w' };
