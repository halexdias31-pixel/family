/* @family. — tools/lib/web-cards.js ONE INFO CARD PER LEARNING-WEB TOPIC, DERIVED (owner, 21 Dec: "info cards look arbitrary in the code;
   nothing hand-written that can be derived"). A web topic is a node the one generator (tools/lib/qgen.js) makes a question set for, in the
   maths web (the UK maths file, its concepts in data/settings/concepts.json) or the English web (settings.json englishWeb). Its card is read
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
const html = s => esc(s).replace(/\^(-?\d+)/g, '<sup>$1</sup>');
/* THE WEBS: the maths web (the UK maths file the concepts stand for) and the English web. */
const WEBS = [{ country: 'uk', subject: 'maths', web: 'maths' }, { country: 'web', subject: 'english', web: 'english' }];
const PREFIX = 'WEB-';
function concepts() { try { return require('../../data/settings/concepts.json').concepts || []; } catch (e) { return []; } }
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
  out.forEach(t => { t.b = t.list.sort((a, c) => a.d - c.d || a.i - c.i)[0].b; delete t.list; });
  return out;
}
/* ONE TOPIC'S CARD: { row (the content row, less what its set's card gives), example ({ text, key, typed, marks }) } */
function card(t, C, UK) {
  const { e, node, n, b } = t, maths = e.subject === 'maths';
  const name = id => { const c = C.byId.get(id); return c ? String(c.label || c.name) : id; };
  const nodeName = id => { const x = (e.T.nodes || []).find(y => y.id === id); return x ? x.name : id; };
  let rests = [], statement = String(n.name || node), views = [];
  if (maths) {
    const cs = (C.bySt.get('uk:' + node) || []).slice().sort((a, c) => a.statements.length - c.statements.length);
    const c = cs[0];
    if (c) { rests = (c.needs || []).map(x => name(x.concept)); if (c.statement) statement = c.statement; views = (c.statements || []).map(s => s.replace(/^uk:/, '')).map(id => (UK.maths.get(id) || id)); }
    if (!views.length) views = [statement];
  } else {
    const head = n.parent ? (e.T.nodes || []).find(y => y.id === n.parent) : null;
    rests = (n.needs || []).map(nodeName);
    if (head) rests.unshift(head.name + ' (' + (head.premise || 'a premise') + ')');
    views = (n.views || []).map(v => v.replace(/^uk:/, '')).map(id => UK.english.get(id) || id);
  }
  const q = QG.generate(b, 0, e.T);
  const key = String(q.key).split('|')[0].trim();
  const parts = [
    '<p><b>Rests on:</b> ' + (rests.length ? rests.map(esc).join('; ') : 'nothing before it: it is where the web starts') + '</p>',
    '<p><b>' + (maths ? 'Statement' : 'Rule') + ':</b> ' + esc(statement) + '</p>',
    '<p><b>Worked example:</b></p>' + (q.diagram ? q.diagram.svg || '' : '') + (q.say ? '<p data-say="' + require('./gen.js').escAttr(q.say) + '">' : '<p>') + html(q.text) + '</p>',
    '<p><b>Answer:</b> ' + html(key) + '</p>',
    views.length ? '<p><b>In the curriculum:</b></p><ul>' + views.map(v => '<li>' + esc(v) + '</li>').join('') + '</ul>' : ''];
  return { row: { book_id: PREFIX + t.pid, chapter: '1', web: e.subject + ':' + node, set: t.pid, active: 'True', lib_has: 'html', html: parts.join('') },
    example: { text: q.text, key: q.key, typed: q.typed, marks: q.marks, answer_type: q.answer_type } };
}
/* EVERY WEB CARD, IN THE WEB'S ORDER. */
function cards(T) {
  const C = { byId: new Map(), bySt: new Map() };
  concepts().forEach(c => { C.byId.set(c.id, c); (c.statements || []).forEach(s => { if (!C.bySt.has(s)) C.bySt.set(s, []); C.bySt.get(s).push(c); }); });
  const tree = s => { const x = CU().entries().find(e => e.country === 'uk' && e.subject === s); return new Map(((x && x.T.nodes) || []).map(n => [n.id, n.name])); };
  const UK = { maths: tree('maths'), english: tree('english') };
  return topics(T).map(t => Object.assign({ topic: t }, card(t, C, UK)));
}
module.exports = { cards, topics, WEBS, PREFIX };
