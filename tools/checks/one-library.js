/* @family. — tools/checks/one-library.js ONE KIND OF LIBRARY ITEM (owner, 4 Dec): books, chapters, films, readings and articles (and saved
   media) are one kind of thing with parts, found under the one Library and shown in the one reading view (the `lib-c` card look; js/shell.js
   card_ draws a record's own words, its parts, as words). Fails when a kind that holds a reading thing is found under a name of its own or
   drawn outside the reading view. Run in-process by tools/check.js, which first plants each break and fails unless caught. because: should.oneway+persons */
'use strict';
const READING = /^(?:library|films?|media|books?|chapters?|readings?|articles?|texts?|writings?)$/i;
module.exports = {
  files: f => /^data\/settings\/kinds\/[\w-]+\.json$/.test(f),
  scan: (f, text) => { let K = {}; try { K = JSON.parse(text); } catch (e) { return []; }
    const label = String((K.find || {}).label || ''), look = String((K.card || {}).look || '');
    if (!READING.test(label)) return [];
    const out = [];
    if (label.toLowerCase() !== 'library') out.push(f + ': a library item found under "' + label + '", not the one Library');
    if (K.card && !/\blib-c\b/.test(look) && /^(?:Card)$/.test(K.shape || '') && K.bodyAs === 'item') out.push(f + ': a library item drawn outside the one reading view (card.look lib-c)');
    return out; },
  breaks: [['data/settings/kinds/x.json', '{"find":{"label":"films"},"shape":"Card","bodyAs":"item","card":{"look":"lib-c"}}'],
    ['data/settings/kinds/x.json', '{"find":{"label":"Library"},"shape":"Card","bodyAs":"item","card":{"look":"kc-facts"}}']],
  clean: [['data/settings/kinds/x.json', '{"find":{"label":"Library"},"shape":"Card","bodyAs":"item","card":{"look":"lib-c kc-facts"}}'],
    ['data/settings/kinds/x.json', '{"find":{"label":"Tasks"},"shape":"Card","bodyAs":"item","card":{"look":"kc-facts"}}']],
  fail: 'keep every reading thing (book, chapter, film, reading, article) as one Library item in the one reading view',
  pass: 'one kind of library item'
};
