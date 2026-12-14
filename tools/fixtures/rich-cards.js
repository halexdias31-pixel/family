/* @family. — tools/fixtures/rich-cards.js RICH MADE-UP CARDS, SHARED BY THE CARD CHECKS (14 Dec: the checks demanded lines of js/shell.js by their
   text because no page held a card with pictures, a length, people, a place and a subject). Made-up records only (no real name, address or id),
   drawn by the site's own card_ in a page: `draw(pg)` answers each card's tags in order (detail and words), whether its picture leads it, and
   its words. tools/checks/card-order.js reads them. */
'use strict';
const RECORDS = [
  { kind: 'task', id: 'rc-lesson', title: 'Piano lesson', photo: 'https://example.invalid/piano.jpg', when: '2027-01-08T16:00', length: 90, people: ['PKID'], place: 'out', subject: 'Music', join: 'https://example.invalid/meet', made_by: 'PFAM' },
  { kind: 'task', id: 'rc-chore', title: 'Water the plants', when: '2027-01-09T09:00', length: 15, subject: 'Home', made_by: 'PFAM' }];
async function draw(pg) {
  return pg.evaluate(R => R.map(x => { const d = document.createElement('div'); d.innerHTML = card_(x, null, false, R, [x]); const row = d.querySelector('.card p.item') || d;
    const first = row.querySelector('.pill');
    return { id: x.id, tags: [...d.querySelectorAll('[data-f]')].map(e => ({ f: e.dataset.f, say: e.textContent.trim() })), picFirst: !!first && /photo|picture/.test(first.className), text: d.textContent }; }), RECORDS);
}
module.exports = { RECORDS, draw };
