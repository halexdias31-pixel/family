/* @family. — tools/lib/card-tap.js A CARD'S OWN TAP, AS A PERSON WOULD TAKE IT (walk-signed, 30 Dec: the walk clicked the card's <article> itself and
   read "dead tap" on every card; a card answers only its own controls, js/view.js: "nothing else on a card is a button"). Run in the page: the
   i-th card's first control that changes the page (not Share, Send, Sign out or a link, which hand off, end the visit or open another tab), or null. tools/checks/card-tap.js */
'use strict';
const SKIP = ['share', 'send', 'signout', 'link']; /* a link opens its own tab (target _blank): this page never changes for it (live walk, 31 Dec: a place's link called a dead tap) */
function cardTap(i, skip) { const c = document.querySelectorAll('#s-stuff article.card')[i]; if (!c) return null;
  const t = [...c.querySelectorAll('[data-do]')].find(x => (skip || []).indexOf(x.dataset.t || '') < 0 && (skip || []).indexOf(x.dataset.do) < 0);
  if (!t) return null; t.setAttribute('data-walk-tap', String(i)); return (t.dataset.do + (t.dataset.t ? ':' + t.dataset.t : '')); }
/* each card's controls, no words: its tags' tap names, whether it wears ↗ Send and a Write box (owner.json: ↗ Send on every card; one Write box on every card) */
function cardControls() { return [...document.querySelectorAll('#s-stuff article.card')].filter(c => !c.querySelector('[data-sign]') /* the blank New task and Sign in cards: no record yet, nothing to send */ && !(c.dataset && c.dataset.part) /* a detail being changed or added: part of its record's card (js/view.js changePills_) */).map(c => { const t = [...c.querySelectorAll('[data-do]')].map(x => x.dataset.do + (x.dataset.t ? ':' + x.dataset.t : ''));
  /* WHAT THE CARD IS, for a fault to name (coordinator, 31 Dec: "card #2: no Send" said nothing of which card): its kind, its parts' shape, and
     its words only where it is no person's or place's card (never a real name in the artifact) */
  const kind = c.getAttribute('data-kind') || (c.dataset && c.dataset.k) || '', named = /person|place|people/i.test(kind) || !!c.querySelector('[data-f="first_name"], [data-f="firstName"]');
  const shape = [...new Set([...c.querySelectorAll('*')].filter(x => x.children.length === 0 || x.dataset.do).map(x => x.tagName.toLowerCase() + (x.className && typeof x.className === 'string' ? '.' + x.className.split(/\s+/)[0] : '') + (x.dataset.do ? '[' + x.dataset.do + ']' : '')))];
  return { kind, cls: String(c.className || ''), shape, text: named ? '(a ' + (kind || 'named') + ' card: words withheld)' : (c.innerText || '').replace(/\s+/g, ' ').trim(),
    tags: t, send: t.indexOf('card-tool:send') >= 0, box: !!c.querySelector('input[type="text"], input:not([type]), textarea') }; }); }
/* an empty screen's shape, no words: each child of the screen by tag, class and data keys, and how many characters of words it holds */
function screenShape() { const s = document.getElementById('s-stuff'); if (!s) return null;
  return { chars: (s.innerText || '').trim().length, kids: [...s.children].slice(0, 12).map(k => k.tagName.toLowerCase() + (k.className ? '.' + String(k.className).split(/\s+/).join('.') : '') + Object.keys(k.dataset || {}).map(d => '[' + d + ']').join('')), hash: decodeURIComponent(location.hash).replace(/=[^&]*/g, '=…') }; }
module.exports = { SKIP, cardTap, cardControls, screenShape };
