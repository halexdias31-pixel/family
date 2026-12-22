/* @family. — tools/checks/web-cards.js EVERY WEB TOPIC HAS EXACTLY ONE DERIVED INFO CARD, AND ITS EXAMPLE MARKS RIGHT (owner, 21 Dec: info
   cards derived, never arbitrary). Over every learning-web topic (tools/lib/web-cards.js topics: each node the one generator makes a set for in
   the maths web and the English web): the built info cards (data/q/textbooks.json, tools/split-library.js) hold exactly one card for it, read by
   the derived rule (schema.json details.read), under its set's subject and level; and its worked example's own key, through the site's one
   marker (tools/checks/key-self.js marker, js/mark-levels.js markAnswer_), scores full marks, and neither an answer unlike it nor the template's planted wrong answer does.
   Planted: a topic's card made twice; a topic with none; the marker taking any answer. because: owner */
'use strict';
function faults(read, plant) {
  const out = [], W = require('../lib/web-cards.js'), SD = require('../lib/site-data.js');
  let built; try { built = JSON.parse(read('data/q/textbooks.json')); } catch (e) { return ['data/q/textbooks.json is not built (run node tools/build.js --fast)']; }
  let rows = built.filter(r => r && String(r.book_id || '').indexOf(W.PREFIX) === 0);
  if (plant === 'twice' && rows.length) rows = rows.concat([rows[0]]);
  if (plant === 'none' && rows.length) rows = rows.slice(1);
  const R = (JSON.parse(read('data/settings/schema.json')).details || {}).read;
  const by = new Map(); rows.forEach(r => by.set(r.web, (by.get(r.web) || []).concat([r])));
  const cards = W.cards();
  cards.forEach(({ topic: t, example: ex, practical }) => { const k = t.e.subject + ':' + t.node + (practical ? '#practical' : ''), got = by.get(k) || [];
    if (got.length !== 1) { out.push(k + ': ' + got.length + ' info cards, not exactly one'); return; }
    const r = got[0];
    if (!R || !SD.isRead(r, R)) out.push(k + ': its card is not read by the derived rule (details.read)');
    if (!r.subject || !r.level) out.push(k + ': its card has no subject or level (the Finder would not reach it beside its questions)');
    if (/Worked example/.test(String(r.html || '')) !== !!ex) out.push(k + ': its card\'s worked example is not the one its matching template draws'); });
  if (rows.length !== cards.length) out.push(rows.length + ' web cards built for ' + cards.length + ' web topics');
  if (out.length) return out;
  let mark; try { mark = require('./key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  cards.forEach(({ topic: t, example: q }) => { if (!q) return; const k = t.e.subject + ':' + t.node, key = String(q.key).split('|')[0].trim();
    const x = { marks: +q.marks || 1, answer: '<b>' + key + '</b>', accept: q.key, html: '<p>' + q.text + '</p>' };
    if (q.answer_type === 'draw' || /^rule: (points|levels|quote|length|accuracy)/.test(key)) return; /* a drawn or scheme-marked task: its key is a scheme, marked by its own rule */
    if (mark(x, key) !== true) out.push(k + ': its worked example\'s answer "' + key + '" does not mark right');
    if (mark(x, 'zzqx') === true) out.push(k + ': its example takes any answer');
    if (q.wrong != null && String(q.wrong).trim() && String(q.wrong).trim() !== key && mark(x, String(q.wrong)) === true) out.push(k + ': its example takes the planted wrong answer "' + q.wrong + '"');
  });
  faults.count = { cards: cards.length };
  return out;
}
module.exports = { fail: 'a web topic has no derived info card, or more than one, or its worked example does not mark right',
  pass: 'every web topic has exactly one derived info card, and its worked example marks right',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a topic\'s card made twice', p: 'twice' }, { what: 'a topic with no card', p: 'none' }, { what: 'the marker taking any answer', p: 'any' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = faults(read); o.forEach(x => console.error('web-cards: ' + x)); const caught = module.exports.breaks.every(b => faults(read, b.p).length);
  console.log('web-cards: ' + (o.length || !caught ? 'FAIL' : module.exports.pass + ' (' + (faults.count || {}).cards + ')')); process.exit(o.length || !caught ? 1 : 0); }
