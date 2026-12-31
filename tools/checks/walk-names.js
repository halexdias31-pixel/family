/* @family. — tools/checks/walk-names.js THE WALK NAMES A FAULTY CARD, NEVER A PERSON (coordinator, 31 Dec: walk-signed's faults say which card;
   CLAUDE.md: never a real person's name). tools/lib/card-tap.js cardControls, run on a person's card and a task's card in jsdom: the task's first
   words are given, the person's are withheld. Planted: the words given whatever the card. A rule of tools/ci.js. */
'use strict';
function run(read, tracked, plant) {
  let src = read('tools/lib/card-tap.js');
  if (plant && plant.p === 'names') src = src.replace("text: named ? '(a ' + (kind || 'named') + ' card: words withheld)' :", 'text:');
  const { JSDOM } = require('jsdom'), d = new JSDOM('<div id="s-stuff"><article class="card" data-kind="person"><b>Pat Example</b><button data-do="card-tool" data-t="send">↗</button></article><article class="card" data-kind="task"><b>Walk test task</b></article></div>', { runScripts: 'outside-only' });
  d.window.HTMLElement.prototype.__defineGetter__('innerText', function () { return this.textContent; });
  const m = { exports: {} }; d.window.eval('(function(module){' + src.replace("'use strict';", '') + '})')(m);
  const r = d.window.eval('(' + m.exports.cardControls.toString() + ')()'), out = [];
  if (!r || r.length !== 2) return ['cardControls did not read the two planted cards'];
  if (/Pat Example/.test(JSON.stringify(r[0]))) out.push("tools/lib/card-tap.js writes a person's card's words into the walk's faults: withhold them");
  if (!/Walk test task/.test(r[1].text || '')) out.push("tools/lib/card-tap.js gives no words for a task's card: a fault must say which card");
  if (r[1].send !== false || r[0].send !== true) out.push('cardControls misreads ↗ Send');
  return out;
}
module.exports = { run, breaks: [{ what: "a person's words written into the walk", p: 'names' }],
  fail: "the walk's fault names a person, or names no card", pass: "a faulty card is named by kind, shape and its words, never a person's" };
