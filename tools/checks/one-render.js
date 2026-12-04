/* @family. — tools/checks/one-render.js ONE RENDER (site.form, owner 4 Dec), each part proved by a plant:
     one redraw    paint writes the screen once, from one screen_(path, row, parts), and nothing else writes it (tools/checks/one-pill.js)
     pure          the address holds every choice the screen follows from (filters, the record, a new record made, a person's own settings)
     load first    while a thing asked for is on its way (or a signed-in payload has not come), the row and the parts are empty: the path and "…"
     one version   a new version switches in on the next tap, once nothing is on its way or unsent (index.html versionCheck_)
     one order     a thing is one pill of its words and its fields, then its own parts, then its last part (the answer, or that it is done)
     one separator a new line between kinds of detail inside a thing's pill, " · " between details of one kind
     done fills    a thing done (a task said, a question answered) is its whole pill filled
     one reply     the reply is the one pill at the path's end (STORE.said), cleared on each tap; no form has a reply place of its own
   Run in-process by tools/check.js; every pill drawn once. because: site.form */
'use strict';
const F = ['js/shell.js', 'js/view.js', 'js/store.js', 'index.html'];
const RULES = [
  ['one redraw', 'js/shell.js', /const html = screen_\(path, row, parts\);[^\n]*\n\s*if \(s\.innerHTML !== html\) s\.innerHTML = html;/],
  ['one redraw', 'js/view.js', /const screen_ = \(path, row, parts\) => rows_\(/],
  ['pure', 'js/shell.js', /if \(STUFF\.make\) p\.set\('_make', STUFF\.make\); if \(USER && SIGN\.me\) p\.set\('_me', '1'\);/],
  ['pure', 'js/shell.js', /else if \(k === '_make'\) STUFF\.make = v; else if \(k === '_me'\) SIGN\.me = !!USER;/],
  ['load first', 'js/shell.js', /const busy = WAIT\.n > 0 \|\| \(!!USER && !window\.PAYLOAD_IN\);/],
  ['load first', 'js/shell.js', /const row = busy \? \[\] :/], ['load first', 'js/shell.js', /const parts = busy \? \[\] :/],
  ['one version', 'index.html', /document\.addEventListener\('click', function \(\) \{ setTimeout\(function \(\) \{ if \(waiting && !going && !unsent\(\) && !\(typeof WAIT === 'object' && WAIT\.n\)\) swap\(/],
  ['one order', 'js/shell.js', /pill_\('reading', \{[^\n]*html: P\.words\.concat\(whole && !bare \? detailLines_\(rest\)[^\n]*\n\s*P\.parts, acts, playPart_\(x\), P\.last, whole \? dkDidPill_\(x\) : ''(, whole \|\| one \? dkItemPill_\(x\) : '')?(, whole \? itemPills_\(x\) : '')?\]/],
  ['one separator', 'js/shell.js', /const detailLines_ = [^\n]*\.join\(' \\u00b7 '\)\);/],
  ['done fills', 'js/shell.js', /pill_\('reading', \{ on: LEARN\.tried\[learnKeyOf_\(x\)\] \? true : null,/],
  ['one reply', 'js/shell.js', /STORE\.said = null;[^\n]*asked_\(\(\) => DO_\[el\.dataset\.do\]\(el\)\)/],
  ['one reply', 'js/store.js', /const waitPill_ = [^\n]*STORE\.said \? pill_\('wait', \{ text: STORE\.said \}\)/]];
/* ONE FIRST ROW, GUESTS THE SAME SCREENS: the screen's code asks no role of its own; each row is what the person's set may see (access.js). */
const ROLE = /\b(isAdmin|roleFor_|isTutor|isGuest)\(/;
const judge = T => (['js/shell.js', 'js/view.js'].some(f => ROLE.test((T[f] || '').replace(/\/\*[\s\S]*?\*\//g, ''))) ? ['one first row: the screen asks a role'] : []).concat(RULES.filter(([, f, re]) => !re.test(T[f] || '')).map(([w, f]) => w + ': ' + f)
  ).concat(/\breply: \[|pill_\('reply'|querySelector\('output'\)/.test(T['js/view.js'] || '') ? ['one reply: a reply place of its own (js/view.js)'] : []);
const put = (f, a, b) => T => Object.assign({}, T, { [f]: T[f].replace(a, b) });
module.exports = {
  run: (text, tracked, plant) => { const T = {}; F.forEach(f => { try { T[f] = text(f); } catch (e) { T[f] = ''; } }); return judge(plant ? plant.plant(T) : T); },
  breaks: [
    { what: 'a second write', plant: put('js/shell.js', 'if (s.innerHTML !== html) s.innerHTML = html;', 's.innerHTML = html; s.innerHTML += html;') },
    { what: 'make not in the address', plant: put('js/shell.js', "if (STUFF.make) p.set('_make', STUFF.make); ", '') },
    { what: 'shown half-filled', plant: put('js/shell.js', 'const parts = busy ? [] :', 'const parts =') },
    { what: 'a swap mid-act', plant: put('index.html', "!unsent() && !(typeof WAIT === 'object' && WAIT.n)) swap(", '!unsent()) swap(') },
    { what: 'fields before words', plant: put('js/shell.js', 'html: P.words.concat(whole', 'html: P.parts.concat(whole') },
    { what: 'a second separator', plant: put('js/shell.js', ".join(' \\u00b7 '));", ".join(', '));") },
    { what: 'done not filled', plant: put('js/shell.js', "pill_('reading', { on: LEARN.tried[learnKeyOf_(x)] ? true : null,", "pill_('reading', {") },
    { what: 'a reply kept across taps', plant: put('js/shell.js', 'STORE.said = null; /*', '/*') },
    { what: 'a role asked', plant: put('js/shell.js', 'function paint() {', 'function paint() { if (isAdmin()) return;') },
    { what: 'a reply place of its own', plant: put('js/view.js', "send: ['button', { type: 'submit' }],", "send: ['button', { type: 'submit' }], reply: ['output'],") }],
  fail: 'one redraw from the path and data, loaded before shown, one version, one order of parts, one reply',
  pass: 'one render'
};
