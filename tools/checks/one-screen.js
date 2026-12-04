/* @family. — tools/checks/one-screen.js ONE SCREEN (owner, 4 Dec): every screen is the path, one row, and things as pills, drawn the same for every
   kind from its typed fields (kinds.json, the thing shape: words, goal, set, time, its fields); adding a kind needs no new screen code. Fails on a page of its own for a person's profile, settings or Docket, on the screen drawn by more than one assignment, and on
   any line of the screen's code (js/shell.js, view.js, sign.js, learn.js, cards-render.js) that branches on a kind's own name (`x.kind === 'post'`,
   `kind !== 'docket'`, `case 'tutor':`). Run in-process by tools/check.js, which proves each break is caught. because: site.form+should.once */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let KINDS = null;
const kinds = () => { if (KINDS) return KINDS; const c = {}; try { vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../js/kinds.js'), 'utf8') + ';this.K=ITEM_KINDS', c); } catch (e) { c.K = { kinds: {} }; }
  return (KINDS = Object.keys((c.K || {}).kinds || {})); };
/* a page of its own for a person's profile, settings or Docket */
const PAGE = /\b(?:function\s+|const\s+)\w*(?:Page|Screen|Pane|Profile|Settings)_\b/;
/* a kind's own draw hook (kinds.json `draw`): a kind is drawn from its typed fields, never by a function of its own */
const KIND = /^data\/settings\/kinds\/[^/]+\.json$/;
const SCREEN = /^js\/(shell|view|sign|learn|cards-render)\.js$/;
const code = l => l.replace(/\/\/.*|\/\*.*?\*\//g, '');
const hit = l => { const c = code(l), K = kinds().join('|'); return new RegExp("\\bkind\\s*[!=]==?\\s*['\"](" + K + ")['\"]|['\"](" + K + ")['\"]\\s*[!=]==?\\s*[\\w.]*\\bkind\\b|\\bcase\\s+['\"](" + K + ")['\"]\\s*:").test(c); };
module.exports = {
  files: f => SCREEN.test(f) || KIND.test(f),
  scan: (f, text) => KIND.test(f) ? text.split('\n').map((l, i) => (/"draw"\s*:/.test(l) ? f + ':' + (i + 1) + ' names a draw hook' : null)).filter(Boolean) : text.split('\n').map((l, i) => (hit(l) || PAGE.test(code(l)) ? f + ':' + (i + 1) : null)).filter(Boolean)
    /* ONE PERSON PAGE: the screen is drawn by one assignment (the door, a person's own settings and their Docket among its things) */
    .concat(f === 'js/shell.js' && (text.match(/\bs\.innerHTML\s*=/g) || []).length !== 1 ? [f + ': the screen is drawn by ' + (text.match(/\bs\.innerHTML\s*=/g) || []).length + ' assignments, not one'] : [])
    /* ONE LAYOUT (owner, 4 Dec): every screen is view.js screen_(path, row, parts), called once, by paint; no other code lays out rows. */
    .concat(f === 'js/shell.js' && (code(text).match(/\bscreen_\(/g) || []).length !== 1 ? [f + ': the screen is laid out by ' + (code(text).match(/\bscreen_\(/g) || []).length + ' calls to screen_, not one'] : [])
    .concat(f !== 'js/shell.js' && f !== 'js/view.js' && /\b(screen_|rows_)\(/.test(code(text)) ? [f + ': lays out a screen of its own'] : [])
    .concat(f === 'js/view.js' && !/const screen_ = \(path, row, parts\) =>/.test(text) ? [f + ': no one layout screen_(path, row, parts)'] : []),
  breaks: [['js/shell.js', "if (x.kind === 'post') return postCard_(x);"], ['js/view.js', "const t = 'docket' === x.kind ? 1 : 0;"], ['js/learn.js', "switch (k) { case 'tutor': return 1; }"], ['js/sign.js', "function settingsPage_() { return ''; }"], ['data/settings/kinds/x.json', '{\n  "draw": "xCard_"\n}'],
    ['js/shell.js', "function paint() { s.innerHTML = screen_(a); }\nfunction paintMe() { s.innerHTML = b; }"], ['js/shell.js', "const h = screen_(p, r, x);\nconst g = screen_(p, [], y);\ns.innerHTML = h;"],
    ['js/learn.js', "const page = rows_([a, b]);"], ['js/view.js', "const layout_ = (a, b) => a + b;"]],
  clean: [['data/settings/kinds/x.json', '{\n  "label": "X"\n}'], ['js/shell.js', "const html = screen_(p, r, x); if (x.kind === k) s.innerHTML = html;"], ['js/cards-render.js', "if (b.kind === 'image') return img;"]],
  fail: 'draw every kind the same, from its typed fields (no branch on a kind\'s name in the screen\'s code)',
  pass: 'one screen: no branch on a kind\'s name'
};
