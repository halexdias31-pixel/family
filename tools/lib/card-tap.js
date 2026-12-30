/* @family. — tools/lib/card-tap.js A CARD'S OWN TAP, AS A PERSON WOULD TAKE IT (walk-signed, 30 Dec: the walk clicked the card's <article> itself and
   read "dead tap" on every card; a card answers only its own controls, js/view.js: "nothing else on a card is a button"). Run in the page: the
   i-th card's first control that changes the page (not Share, Send or Sign out, which hand off or end the visit), or null. tools/checks/card-tap.js */
'use strict';
const SKIP = ['share', 'send', 'signout'];
function cardTap(i, skip) { const c = document.querySelectorAll('#s-stuff article.card')[i]; if (!c) return null;
  const t = [...c.querySelectorAll('[data-do]')].find(x => (skip || []).indexOf(x.dataset.t || '') < 0 && (skip || []).indexOf(x.dataset.do) < 0);
  if (!t) return null; t.setAttribute('data-walk-tap', String(i)); return (t.dataset.do + (t.dataset.t ? ':' + t.dataset.t : '')); }
module.exports = { SKIP, cardTap };
