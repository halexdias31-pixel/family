/* @family. — tools/lib/web-cards.js ONE INFO CARD PER LEARNING-WEB TOPIC, DERIVED (owner, 21 Dec: "info cards look arbitrary in the code;
   nothing hand-written that can be derived"). A web topic is a node the one generator (tools/lib/qgen.js) makes a question set for, in the
   maths web (the UK maths file, its concepts in data/concepts.json) or the English web (settings.json englishWeb). Its card is read
   off the node's own data, at build time, no AI, never edited by hand:
   - what it rests on: its concept's `needs` (maths) or its own `needs` and its heading's premise (English);
   - its statement: the curriculum's words for the node (a premise's own `statement` where the concept is one);
   - its worked example: a question the SAME bound template that makes its questions draws (the first in the web's order, seed 0, a draw no
     set uses), with that template's key, so the example and the questions can never disagree (tools/checks/web-cards.js marks it);
   - its curriculum views: the UK statements it stands for.
   Each card is an ordinary task of the content activity (an info card by the derived rule, schema.json details.read): it carries its set's
   subject, level, tier and topics (tools/split-library.js gives them from the set's own card), so the Finder reaches it beside the questions. */
'use strict';
const QG = require('./qgen.js'), PU = require('./premise-uses.js'), CU = () => require('./curriculum.js');
const esc = s => require('./gen.js').escText(String(s == null ? '' : s));
const html = s => QG.html(s); /* the generator's own: one way to raise a power */
/* THE WEBS: the maths web (the UK maths file the concepts stand for) and the English web. */
const WEBS = [{ country: 'uk', subject: 'maths', web: 'maths' }, { country: 'web', subject: 'english', web: 'english' }, { country: 'web', subject: 'maths', web: 'derived' }, { country: 'web', subject: 'science', web: 'derived' }].concat(Object.values(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/settings.json'), 'utf8')).readingLanguages.value).map(r => ({ country: 'web', subject: r.name.toLowerCase(), web: r.name.toLowerCase() })));
const PREFIX = 'WEB-';
function concepts() { try { return require('../../data/concepts.json').concepts || []; } catch (e) { return []; } }
/* THE TEMPLATE THAT BEST MATCHES ITS TOPIC (owner, 21 Dec: "Expanding Brackets" showed an HCF question): a node the web maps its templates to
   by hand (the English web's `templates`) is matched by that; else the bound template whose own id and words share the most words with the
   topic's name (its set's name; then its curriculum statement's words), the web's order between equals; none sharing a word: no example (never the simplest by default). */
const stems = s => new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(w => w.length >= 4).map(w => w.slice(0, 5)));
function best(t) {
  if (t.e.country === 'web') return t.list[0].b;
  const want = stems((QG.setName(t.node, t.n, t.e) || {}).name), says = stems(t.n.name);
  let top = null, score = 0;
  t.list.forEach(x => { const have = stems(String(x.b.id).replace(/[-_]/g, ' ') + ' ' + x.b.text); let k = 0;
    want.forEach(w => { if (have.has(w)) k += 10; }); says.forEach(w => { if (have.has(w)) k++; }); if (k > score) { score = k; top = x.b; } });
  return top;
}
/* EVERY WEB TOPIC: [{ e, node, n, b (its first bound template in the web's order), pid (its set's id) }] */
function topics(T) {
  T = T || QG.table();
  const PREM = (require('./one-settings.js').values().premises || { premises: [] }).premises;
  const E = CU().entries().filter(e => WEBS.some(w => w.country === e.country && w.subject === e.subject));
  const at = new Map(), out = [];
  QG.bindings(T, E).filter(x => x.b).forEach((x, i) => {
    const k = x.e.file + '|' + x.node;
    if (!at.has(k)) { const t = { e: x.e, node: x.node, n: (x.e.T.nodes || []).find(y => y.id === x.node) || { id: x.node, name: x.node }, list: [], pid: QG.setOf(x.node, x.e) }; at.set(k, t); out.push(t); }
    at.get(k).list.push({ b: x.b, d: PU.depth(x.t, PREM), i });
  });
  out.forEach(t => { t.list.sort((a, c) => a.d - c.d || a.i - c.i); t.b = best(t); delete t.list; });
  return out;
}
/* ONE TOPIC'S CARD: { row (the content row, less what its set's card gives), example ({ text, key, typed, marks }) } */
function card(t, C, UK) {
  const { e, node, n, b } = t, maths = e.subject === 'maths', CL = CU().cleanStatement;
  const name = id => { const c = C.byId.get(id); return c ? String(c.label || c.name) : id; };
  const nodeName = id => { const x = (e.T.nodes || []).find(y => y.id === id); return x ? x.name : id; };
  /* WHAT IT RESTS ON: each need by name, a premise with its own statement (maths: concepts.json; English: englishWeb `premises`) */
  let rests = [], statement = '', views = [];
  if (n.def) {
    /* A DERIVED IDEA (tools/lib/maths-derive.js): it rests on the idea it came from (back to the premise), its statement its definition in words */
    rests = (n.from || []).map(nodeName); if (n.premise) rests = [];
    statement = n.def;
  } else if (maths) {
    const c = (C.bySt.get('uk:' + node) || []).slice().sort((a, x) => a.statements.length - x.statements.length)[0];
    if (c) { rests = (c.needs || []).map(x => { const k = C.byId.get(x.concept); return name(x.concept) + (k && k.from === 'premise' && k.statement ? ' (' + k.statement.replace(/\.$/, '') + ')' : ''); });
      views = (c.statements || []).map(s => s.replace(/^uk:/, '')).map(id => UK.maths.get(id) || ''); }
    statement = c && c.from === 'premise' && c.statement ? c.statement : String(n.name || '');
  } else {
    const head = n.parent ? (e.T.nodes || []).find(y => y.id === n.parent) : null, P = e.T.premises || {};
    rests = (n.needs || []).map(nodeName);
    if (head && head.premise) rests.unshift(head.name + (P[head.premise] ? ' (' + P[head.premise].replace(/\.$/, '') + ')' : ''));
    views = (n.views || []).map(v => v.replace(/^uk:/, '')).map(id => UK.english.get(id) || '');
    statement = views.shift() || ''; /* its rule: the first UK statement it stands for, never its own name again */
  }
  /* CLEANED ONCE, SHOWN ONCE: a statement the PDF reading left unsure is left off; no text twice on a card */
  const seen = new Set(), once = s => { const c = CL(s); const k = c.text.toLowerCase(); if (!c.text || !c.sure || seen.has(k)) return ''; seen.add(k); return c.text; };
  statement = once(statement); views = views.map(once).filter(Boolean);
  const q = b ? QG.generate(b, 0, e.T) : null, key = q ? String(q.key).split('|')[0].trim() : '';
  const parts = [
    '<p><b>Rests on:</b> ' + (rests.length ? rests.map(esc).join('; ') : 'nothing before it: it is where the web starts') + '</p>',
    statement ? '<p><b>' + (n.def ? 'What it is' : maths ? 'Statement' : 'Rule') + ':</b> ' + (n.def ? html(statement) : esc(statement)) + '</p>' : '',   /* a derived idea's powers raised as its questions' are */
    q ? '<p><b>Worked example:</b></p>' + (q.diagram ? q.diagram.svg || '' : '') + (q.say ? '<p data-say="' + require('./gen.js').escAttr(q.say) + '">' : '<p>') + html(q.text) + '</p>' : '',
    q ? '<p><b>Answer:</b> ' + html(key) + '</p>' : '',
    views.length ? '<p><b>In the curriculum:</b></p><ul>' + views.map(v => '<li>' + esc(v) + '</li>').join('') + '</ul>' : ''];
  return { row: { book_id: PREFIX + t.pid, chapter: '1', web: e.subject + ':' + node, set: t.pid, active: 'True', lib_has: 'html', html: parts.join('') },
    example: q ? { text: q.text, key: q.key, typed: q.typed, wrong: q.wrong, marks: q.marks, answer_type: q.answer_type } : null };
}
/* EVERY WEB CARD, IN THE WEB'S ORDER. */
function cards(T) {
  const C = { byId: new Map(), bySt: new Map() };
  concepts().forEach(c => { C.byId.set(c.id, c); (c.statements || []).forEach(s => { if (!C.bySt.has(s)) C.bySt.set(s, []); C.bySt.get(s).push(c); }); });
  const tree = s => { const x = CU().entries().find(e => e.country === 'uk' && e.subject === s); return new Map(((x && x.T.nodes) || []).map(n => [n.id, n.name])); };
  const UK = { maths: tree('maths'), english: tree('english') };
  /* A PRACTICAL (owner, 22 Dec): an idea whose web gives it steps to follow (an observation: the way to see it yourself) has its own card of them */
  return [].concat(...topics(T).map(t => { const one = Object.assign({ topic: t }, card(t, C, UK)), P = t.n.practical;
    if (!P || !P.length) return [one];
    const html = '<p><b>What it shows:</b> ' + esc(t.n.def) + '</p><p><b>Steps to follow:</b></p><ol>' + P.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>';
    return [one, { topic: t, practical: true, example: null, row: { book_id: PREFIX + t.pid + '-PRACTICAL', title: 'Practical: ' + t.n.name, chapter: '1', web: t.e.subject + ':' + t.node + '#practical', set: t.pid, active: 'True', lib_has: 'html', html } }]; }));
}
module.exports = { cards, topics, WEBS, PREFIX };
