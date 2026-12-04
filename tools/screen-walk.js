#!/usr/bin/env node
/* @family. — tools/screen-walk.js EVERY SCREEN A FINGER REACHES, LOOKED AT (owner, 3 Dec: his iPhone showed raw ids as pills, five pills all
   "Lesson", a language picker on every screen, content that came and went; each broke a stated fact, and no check walked the screens).
   On an iPhone 13 in jsdom (tools/lib/site-browser.js, the fixture payload: no real people), as each role (keeper, teacher, carer, child,
   guest): Find walked breadth-first, every pill on every row tapped to DEPTH taps, the @handle (settings) among them. On every screen
   reached, what is VISIBLE is held to the facts, each failure printed with the taps that reached it:
     id      no pill or heading reads as an id or code                         because: should.word (each word in one sense only: a thing's own word)
     twin    no two pills in one row share a label                             because: should.word (each thing one name)
     fewest  no select, details, toggle, "More" or paging                      because: should.now (fewest things and steps)
     lang    the language picker only in a signed-in person's settings (a guest reads the device's)  because: site.form+should.now (only what they need now)
     price   a child sees no price                                             because: should.private+persons
     still   once every request and repaint has settled, nothing changes untapped  because: should.still (nothing moves unless they chose it)
     dead    every pill tapped leads somewhere or does something               because: should.now (fewest things)
     raw     no pill says "[object …", "undefined", "null" or JSON (a nested value is its own pills)  because: site.form+should.word
     form    (owner, 3 Dec) no heading or label over a pill or row (h1–h6, b, strong outside a reading's or question's words; any
             mark in a row that is not a pill); every pill one shape and one size of word; a pill filled exactly when chosen or said
             (aria-pressed), an undo (×) always filled; pill-only rows of one end run on as one; nothing hidden that holds a pill   because: site.form
     append  (owner, 3 Dec) a tap on a next choice adds its pill to the end of the path; every pill on the path before stays, in place  because: site.form
     narrow  (owner, 4 Dec) once a value of a facet is chosen, no other value of it is offered: only what narrows  because: site.form
     one     (owner, 4 Dec) one path, then one row: the first row starts at the "@f." mark, and only one row holds next choices (the
             handle, Guest and the name box, the digits among them: pills a person can choose)  because: site.form
     path    (owner, 3 Dec) what is chosen (a pill that takes a choice back) is first, in a row of its own, with only the waiting pill last;
             the next choices are below                                                      because: site.form
     wait    while a request a person asked for is pending: exactly one waiting pill, last in its path, and every other pill says what it
             says with nothing pending (the route `wait`: a PIN sent, a Docket task said)          because: site.form+world (every pill; each change takes time)
     box     every typing box says inside it what to type (a placeholder), with no label or words beside it   because: site.form
     again   no pill does what a typing box beside it does on Enter (no submit pill next to a box)          because: site.form+should.now (fewest)
     icon    no bullet, tick, cross, arrow, dingbat or emoji in any words seen (a pill says what it is in words)   because: site.form
     mark    the "@f." mark at the top is a pill like every other, never a picture                         because: site.form
   AND TWO DIRECT ROUTES (owner, 3 Dec: the Docket and an opened question were where the screens broke, and no walk reached them):
     docket  as keeper, a fixture Docket (a plain task, one in the old nested form whose steps and reading read as tasks of their own, a repeating one, a no-end one, a one-off; neutral names):
             no facet pill with the list (facet); every task one pill in the one row, nothing else in it, none opened as a card (mould); no
             answer area (ans); every label a task's own name, then when it can start (label); one tap fills it at once (fill) and it stays
             filled where it stood, nothing changing places (stay); a tap on a filled one empties it (back); nothing moves after settle
             (still)                                                                                 because: site.form+should.still+persons (every pill; nothing moves unless chosen)
     question  as a child, one question of every subject the library holds, opened by itself: its answer area, a typing box and a drawing
             surface (answer); no ids, no price, nothing moves after settle                         because: should.private+persons
     parts   as a child, one question of every kind (text, svg figure, image in its words and as its figure, shared words over parts, table,
             choices, mark scheme): each image, svg and block of words once (twice); the parts in the paper's order (order)   because: site.form
   set       as the child and as the carer, every record on the home is in their set (of a kind open to all, or about a person they are,
             look after or are taught by); the fixture is sent to each as the backend sends it              because: should.private
   place     on every screen, no action (a submit, a new record) or toggle (dk-did, lang) pill in the path or next-choice rows; every
             toggle tapped flips (flip)                                                             because: site.form
   `--prove` breaks the page each way and fails unless each break is caught. Run by checks.yml. */
'use strict';
const SB = require('./lib/site-browser.js');
const TAPS = Number(process.env.WALK_TAPS || 30), DEPTH = Number(process.env.WALK_DEPTH || 7), CAP = Number(process.env.WALK_CAP || 30), PER_ROW = Number(process.env.WALK_ROW || 3);
const ROLES = { keeper: 'admin', teacher: 'tutor', carer: 'family', child: 'child', guest: 'none' };
/* taps a walk does not make: they leave (sign out), type a PIN, answer, or post a choice for another person */
const SKIP = new Set(['signout', 'sign-digit', 'sign-undigit', 'answer', 'answer-clear', 'allow', 'lang']);

/* IN THE PAGE: what is visible now. */
function look() {
  /* a row's children walked by sibling (jsdom reads a spread HTMLCollection one named item at a time: a row of three thousand pills) */
  const kids_ = e => { const o = []; for (let c = e.firstElementChild; c; c = c.nextElementSibling) o.push(c); return o; }, nodes_ = e => { const o = []; for (let c = e.firstChild; c; c = c.nextSibling) o.push(c); return o; };
  const memo = new Map();
  const shown = e => { if (!e || e.nodeType !== 1) return true; if (memo.has(e)) return memo.get(e);
    let v = !(e.hidden || e.classList.contains('hidden'));
    if (v) try { v = getComputedStyle(e).display !== 'none'; } catch (x) {}
    v = v && shown(e.parentElement); memo.set(e, v); return v; };
  const scr = document.getElementById('screen') || document.body;
  const label = e => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim();
  /* ONE KIND OF CHOICE: the pills of one row that do the same thing to the same field (one row runs on, form, so a row holds several kinds) */
  const groups = new Map(), group = e => { const k = (e.dataset.do || '') + '\u0000' + (e.dataset.f || ''); if (!groups.has(e.parentElement)) groups.set(e.parentElement, new Map()); const g = groups.get(e.parentElement); if (!g.has(k)) g.set(k, {}); return g.get(k); };
  const rows = new Map();
  const PARS = new Map();
  const pills = [...scr.querySelectorAll('button,[data-do],a[href]')].filter(shown).map((e, i) => { e.dataset.walk = i;
    return { i, label: label(e), row: (k => rows.has(k) ? rows.get(k) : (rows.set(k, rows.size), rows.size - 1))(group(e)), do: e.dataset.do || '', f: e.dataset.f || '', v: e.dataset.v || '', par: (m => m.has(e.parentElement) ? m.get(e.parentElement) : (m.set(e.parentElement, m.size), m.size - 1))(PARS), pressed: e.getAttribute('aria-pressed') === 'true' }; });
  const said = [...scr.querySelectorAll('button,[data-do],a[href],.pill')].filter(shown).map(label);
  const heads = [...scr.querySelectorAll('b,h1,h2,h3,strong')].filter(shown).map(label);
  const text = [...scr.querySelectorAll('*')].filter(e => shown(e) && !e.children.length).map(e => e.textContent.trim()).filter(Boolean).join(' | ');
  const fewest = [...scr.querySelectorAll('select,details,input[type=checkbox],input[type=radio],[role=switch]')].filter(shown).map(e => e.tagName.toLowerCase());
  const lang = [...scr.querySelectorAll('.lang-pick')].filter(shown).length;
  /* ENDS: the end a pill is made for, by what it does */
  const endOf = e => { const d = e.dataset.do || ''; return /^sign|^signout$/.test(d) ? 'who' : d === 'lang' ? 'read' : d === 'allow' ? 'care' : 'find'; };
  const ends = [], PATH = /^(unfilter|unpick|sign-restart|sign-undigit|sign-unme|signout)$/, isPath = e => e.matches('.logo') || (PATH.test(e.dataset.do || '') && e.getAttribute('aria-pressed') === 'true');
  [...scr.querySelectorAll('p.chips, p.sign-row')].filter(shown).forEach(r => { const k = kids_(r).filter(e => shown(e) && e.matches('button,[data-do],.pill'));
    if (k.some(isPath) && k.some(e => !isPath(e) && !e.matches('.wait'))) ends.push('path: a row mixes what is chosen with what is not: "' + label(r) + '"');
    k.forEach((e, i) => { if (e.matches('.wait') && i !== k.length - 1) ends.push('path: the waiting pill is not last'); }); });
  /* ONE PATH, THEN ONE ROW (owner, 4 Dec, form): the first row starts at the mark, and only one row holds next choices. */
  const S = document.getElementById('s-stuff'), R = S && shown(S) ? [...S.querySelectorAll('p.chips, p.sign-row')].filter(shown) : [];
  if (R.length && !(R[0].firstElementChild && R[0].firstElementChild.matches('.logo'))) ends.push('one: the path does not start at the mark');
  const NEXT = 'button[data-do="filter"]:not([aria-pressed="true"]), [data-do="sign-me"], [data-do="sign-guest"], [data-do="sign-digit"], .sign-box';
  const nextRows = R.filter(r => [...r.querySelectorAll(NEXT)].some(shown)); if (nextRows.length > 1) ends.push('one: ' + nextRows.length + ' rows of next choices: "' + nextRows.map(label).join('" / "') + '"');
  /* BOX: a typing box says inside it what to type; nothing beside it says so, and no pill beside it does what its Enter does */
  const box = [], again = [];
  [...scr.querySelectorAll('input:not([type]), input[type=text], input[type=search], input[type=email], input[type=number], textarea')].filter(shown).forEach(e => {
    const name = e.id || e.className || e.tagName.toLowerCase();
    if (!(e.getAttribute('placeholder') || '').trim()) box.push('"' + name + '" says nothing inside it');
    if ((e.id && scr.querySelector('label[for="' + e.id + '"]')) || e.closest('label')) box.push('"' + name + '" has a label');
    [e.previousSibling, e.nextSibling].forEach(n => { if (n && n.nodeType === 3 && n.textContent.trim()) box.push('"' + name + '" has words beside it: "' + n.textContent.trim() + '"'); });
    if (e.matches('.sign-box, [enterkeyhint="go"], [enterkeyhint="send"], [enterkeyhint="search"], [enterkeyhint="done"]')) {
      const host = e.closest('p, div, form') || e.parentElement, next = host && host.nextElementSibling;
      [...(host ? host.querySelectorAll('button,[data-do]') : []), ...(next && next.matches('p') ? next.querySelectorAll('button,[data-do]') : [])].filter(b => shown(b) && b.dataset.do !== 'sign-guest' && (endOf(b) === 'who' || b.type === 'submit' || /^(go|ok|see|enter|send|submit|sign in)$/i.test(label(b))))
        .forEach(b => again.push('"' + label(b) + '" beside "' + name + '", whose Enter does it'));
    } });
  /* FORM: what is not a reading's or a question's words, nor a place a person makes marks in */
  const own = e => !e.closest('.words, figure, form, [class^="ans"], .fig');
  const form = [];
  [...scr.querySelectorAll('h1,h2,h3,h4,h5,h6,b,strong,legend,caption,th')].filter(e => shown(e) && own(e)).forEach(e => form.push('a heading or label "' + label(e) + '"'));
  [...scr.querySelectorAll('p.chips')].filter(shown).forEach(r => nodes_(r).forEach(n => { const t = n.nodeType === 3 ? n.textContent.trim() : '';
    if (t || (n.nodeType === 1 && !n.matches('button, a[href], .pill, input, textarea'))) form.push('a mark in a row that is not a pill "' + (t || label(n)) + '"'); }));
  /* ONE OF EACH SORT (its tag, class and pressed state): a row of three thousand papers has one look, read once (CI time does not grow) */
  const sorts = new Set(), pl = [...scr.querySelectorAll('button, a[href], .pill')].filter(e => shown(e) && own(e) && !e.closest('svg')).filter(e => {
    const k = e.tagName + '.' + e.className + '/' + e.getAttribute('aria-pressed') + '/' + /(^|\s)[×✕✖]$/.test(label(e)); if (sorts.has(k)) return false; sorts.add(k); return true; });
  const look1 = e => { const c = getComputedStyle(e); return [c.borderRadius, c.fontSize, c.fontWeight, c.borderStyle].join('/'); };
  const shapes = new Set(pl.map(look1)); if (shapes.size > 1) form.push('pills of ' + shapes.size + ' looks: ' + [...shapes].join(' | '));
  pl.forEach(e => { const bg = getComputedStyle(e).background || getComputedStyle(e).backgroundColor || '', filled = !!bg && !/^(none|transparent|rgba\(0, 0, 0, 0\))/.test(bg),
    on = e.getAttribute('aria-pressed') === 'true', l = label(e);
    if (filled !== on) form.push('"' + l + '" is ' + (filled ? 'filled, not chosen' : 'chosen, not filled'));
    if (/(^|\s)[×✕✖]$/.test(l)) form.push('"' + l + '" carries a × (a filled pill is tapped again to take it back)'); });
  [scr, ...scr.querySelectorAll('*')].filter(shown).forEach(p => { const k = kids_(p).filter(shown);
    k.forEach((e, i) => { if (k[i + 1] && e.matches('p.chips:not([data-toggles]):not([data-acts])') && k[i + 1].matches('p.chips:not([data-toggles]):not([data-acts])')) { const kk = b => (b.dataset.do === 'pick' ? 'thing' : endOf(b)) + (isPath(b) ? '/path' : ''), a = new Set([...e.querySelectorAll('button,[data-do]')].map(kk));
      if ([...k[i + 1].querySelectorAll('button,[data-do]')].some(b => a.has(kk(b)))) form.push('two rows of pills for one end where one runs on'); } }); });
  [...scr.querySelectorAll('*')].filter(e => !shown(e) && e.querySelector('button, a[href], .pill') && shown(e.parentElement)).forEach(e => form.push('a hidden part holds pills'));
  /* PLACE (form, owner 3 Dec): the path and its next-choice rows hold only choices that narrow what is shown; a toggle (a lasting choice on a
     record) and an action (Book, Cancel, Save, Did, a new record) stand in their own row beside what they set or change. */
  const ACT = '[type=submit],[data-do="make"],[data-do="unmake"]', TOG = '[data-do="dk-did"],[data-do="lang"]';
  const place = [...scr.querySelectorAll('p.chips:not([data-toggles]):not([data-acts]), p.sign-row')].filter(shown).flatMap(r => [...r.querySelectorAll(ACT + ',' + TOG)].filter(shown)
    .map(e => (e.matches(ACT) ? 'an action' : 'a toggle') + ' "' + label(e) + '" in the path rows'));
  /* ICON: no bullet, tick, cross, arrow, dingbat or emoji anywhere seen; MARK: the "@f." mark a pill like every other, never a picture */
  const ICON = /[\u2022\u2190-\u21FF\u2600-\u27BF\u25A0-\u25FF\u2B00-\u2BFF\uFE0F]|[\u{1F000}-\u{1FAFF}]/u;
  const icons = [...document.body.querySelectorAll('*')].filter(e => shown(e) && !e.closest('svg, code, pre, .words, figure, .fig, [class^="ans"]')).flatMap(e => nodes_(e).filter(n => n.nodeType === 3 && ICON.test(n.textContent)).map(n => n.textContent.trim()));
  const top = document.getElementById('s-stuff'), mark = [];
  if (top && shown(top)) { [...top.querySelectorAll('img.logo, svg.logo')].filter(shown).forEach(() => mark.push('the mark is a picture'));
    const lg = top.querySelector('.logo'); if (lg && shown(lg) && !(lg.matches('.pill') && lg.textContent.trim() === '@f.')) mark.push('the mark is not the "@f." pill'); 
    /* ONE ROOT (owner, 4 Dec phone: "@f." alone on a line, then again first on the path): exactly one "@f." seen on the whole page. */
    const roots = [...document.body.querySelectorAll('.logo, button, .pill')].filter(e => shown(e) && label(e) === '@f.'); if (roots.length > 1) mark.push(roots.length + ' "@f." roots');
    /* OWN WORDS (owner, 4 Dec phone: every topic "@family GCSE Foundation, …"): no pill begins with a path pill's words or a name that sits over it. */
    const said2 = [...top.querySelectorAll('[aria-pressed="true"], .logo')].filter(shown).map(label).filter(l => l && l !== '@f.').concat('@family', '@f.');
    [...top.querySelectorAll('[data-do="filter"]')].filter(shown).forEach(e => { const l = label(e), w = said2.find(p => l !== p && l.startsWith(p) && /^[\s,:›|—-]/.test(l.slice(p.length)));
      if (w) mark.push('"' + l.slice(0, 60) + '" repeats "' + w + '"'); }); }
  const walkEls = new Map([...scr.querySelectorAll('[data-walk]')].map(e => [e.dataset.walk, e])), pills2 = pills.map(p => Object.assign(p, { toggle: !!(walkEls.get(String(p.i)) || scr).closest('[data-toggles]') }));
  /* TEXT (owner, 4 Dec phone): every text seen, as each text node holds it (svg, code and a record's own markup aside: those are its words as made) */
  const said3 = [...document.body.querySelectorAll('*')].filter(e => shown(e) && !e.closest('svg, code, pre, math, [data-own]')).flatMap(e => nodes_(e).filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()));
  return { said3, icons, mark, pills: pills2, place, said, heads, text, fewest, lang, form, ends, box, again, me: typeof SIGN === 'object' && !!SIGN.me, user: typeof USER !== 'undefined' && !!USER };
}
const key = s => JSON.stringify([s.text, s.pills.map(p => p.label + (p.pressed ? '*' : ''))]);

/* ids as the data spells them: P-1MA1-1705-1H, PL-…, L…-S…, person ids P001 / P-E1, long hex */
const ID = /^(P|PL|Q)-[A-Z0-9]+(-[A-Z0-9]+)+$|^L[A-Z0-9-]*-S\d+$|^P-?E?\d{1,4}$|^[0-9a-f]{12,}$|^[A-Z]{1,3}\d*-\d{3,}/;
const RAW = /\[object |undefined|null|^\{|^\[/;
/* A UNIT SAID AS A KEY'S WORD ("Size gb: 1.90"): a field ending in a settings.json `units` word is said through its unit, never named by it. */
const UNIT_KEY = new RegExp('\\w\\s+(' + Object.keys(require('../data/settings/settings.json').units.value).join('|') + ')\\s*:', 'i');
const MORE = /^(more|show more|see more|next page|previous page|page \d+|load more)$/i;
/* ONE FORMAT (owner, 3 Dec): a date or time on screen is written only by the shared Intl writers (js/shared-country.js fmtWhen_, fmtTime_,
   fmtDmy_), never as stored (2026-12-03), a four-digit-year slash date or a 12-hour clock. because: persons+world:cldr */
const FORMAT = /\b\d{4}-\d\d-\d\d\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{1,2}(?::\d\d)?\s?[ap]\.?m\.?(?![a-z])/i;
/* ONE FORMAT OF SHOWN WORDS (owner, 4 Dec phone: "everything|A ∩ B — …", "P6 Sets", "&"; axioms.json site): no list separator, long dash,
   "&" or leading code in any text seen. because: site.form+should.word */
const TEXT = [['a list separator', /\|/], ['a long dash', /\u2014/], ['an "&"', /&/], ['a code prefix', /^[A-Z]{1,2}\d+\s/]];
const PRICE = /£\s?\d|\b\d+(\.\d\d)?\s?(GBP|per hour|\/hr)\b/i;

function judge(role, s, path, out) {
  const at = ' — ' + role + ': ' + (path.length ? path.join(' › ') : 'home');
  const bad = (k, m) => out.push(k + ': ' + m + at);
  s.pills.concat(s.heads.map(label => ({ label }))).forEach(p => { if (ID.test(p.label)) bad('id', '"' + p.label + '"'); });
  const rows = {}; s.pills.forEach(p => (rows[p.row] = rows[p.row] || []).push(p.label));
  Object.values(rows).forEach(ls => { const seen = new Set(); ls.forEach(l => { if (l && seen.has(l)) bad('twin', '"' + l + '" twice in one row'); seen.add(l); }); });
  (s.said || []).forEach(l => { if ([l, l.replace(/^[^:]*:\s*/, '')].some(t => RAW.test(t)) || UNIT_KEY.test(l)) bad('raw', '"' + l + '"'); });
  s.fewest.forEach(t => bad('fewest', t));
  [...new Set(s.form)].forEach(m => bad('form', m));
  [...new Set(s.icons || [])].forEach(m => bad('icon', '"' + m + '"'));
  [...new Set(s.said3 || [])].forEach(t => { const m = TEXT.find(([, re]) => re.test(t)); if (m) bad('text', m[0] + ' in "' + t.slice(0, 60) + '"'); }); (s.mark || []).forEach(m => bad('mark', m));
  s.pills.forEach(p => { if (MORE.test(p.label)) bad('fewest', '"' + p.label + '"'); });
  (s.place || []).forEach(m => bad('place', m));
  if (s.lang && !s.me) bad('lang', 'language picker outside settings');
  (s.ends || []).forEach(m => bad(m.split(':')[0], m.slice(m.indexOf(':') + 2))); (s.box || []).forEach(m => bad('box', m)); (s.again || []).forEach(m => bad('again', m));
  if (FORMAT.test(s.text)) bad('format', '"' + (s.text.match(FORMAT) || [])[0] + '"');
  if (role === 'child' && PRICE.test(s.text)) bad('price', '"' + (s.text.match(PRICE) || [])[0] + '"');
}

/* the site's own loads still in hand (the library's queue and slice loads, questions in flight): not yet settled */
/* THE PAGE'S OWN WORK IN HAND: every short timer and every fetch it started, counted until it ends, so a walk waits for the work that
   repaints (a row of three thousand pills repaints once for each answer that lands) and never reads the screen half way. */
const WORK = () => { if (window.__walkWork) return; const W = window.__walkWork = { n: 0, t: new Set() }, st = window.setTimeout, ct = window.clearTimeout, f = window.fetch;
  window.setTimeout = (fn, ms, ...a) => { if ((ms || 0) > 5000) return st(fn, ms, ...a); const id = st((...b) => { W.t.delete(id); return typeof fn === 'function' ? fn(...b) : undefined; }, ms, ...a); W.t.add(id); return id; };
  window.clearTimeout = id => { W.t.delete(id); return ct(id); };
  if (f) window.fetch = (...a) => { W.n++; return f(...a).finally(() => { st(() => { W.n--; }, 0); }); }; };
const busy = () => !!((window.__walkWork && (window.__walkWork.n || window.__walkWork.t.size)) || (typeof LIB === 'object' && LIB && ((LIB.pending && LIB.pending.size) || LIB.timer)) || (typeof LEARN === 'object' && LEARN && ((LEARN.flying && LEARN.flying.size) || Object.values(LEARN.slices || {}).some(x => x && x.coming))) || (typeof LIBQ === 'object' && LIBQ && LIBQ.flying && LIBQ.flying.size));
async function settle(pg, posts, quick) {
  /* every request answered and every repaint done (no DOM change for a breath), then a longer breath: a change after that moved untapped */
  const muts = () => pg.evaluate(() => window.__walkMuts || 0);
  if (!quick) { const t0 = Date.now(); let last = -1;
    let quiet = 0; /* two quiet breaths with no work in hand */
    while (Date.now() - t0 < 40000) { await pg.waitForTimeout(120); const m = await muts(); if (m === last && !pg.pending() && !(await pg.evaluate(busy))) { if (++quiet >= 2) break; } else quiet = 0; last = m; }
    const m0 = await muts(); await pg.waitForTimeout(500); const s = await pg.evaluate(look); return { s, moved: (await muts()) !== m0 }; }
  return { s: await pg.evaluate(look), moved: false };
}

/* IN THEIR SET (should: what is known about a person, and what they make, is shown only to them, those who look after them, those who teach
   them, and the keeper): as the child and as the carer, every record the home holds is of a kind open to anyone or to the signed in, or is
   about a person in the viewer's set by a relation its kind names (tools/lib/site-browser.js REACH, backend items.gs itemMaySee_). */
function inSet(role, recs) {
  const s = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/kinds.js'), 'utf8'), a = s.indexOf('{');
  const K = JSON.parse(s.slice(a, s.indexOf('\n', a)).replace(/;\s*$/, '')).kinds, me = SB.USERS[ROLES[role]].personId, reach = SB.REACH[me] || {};
  return recs.filter(({ kind, row }) => { const k = K[kind] || {}, who = String((k.see || {}).who || 'admin').split(',').map(w => w.trim().toLowerCase());
    if (who.indexOf('anyone') !== -1 || who.indexOf('signedin') !== -1) return false;
    const ids = [].concat(...[].concat((k.sheet || {}).owner || [], 'person_id', 'learner_id').map(c => String(row[c] == null ? '' : row[c]).split(',').map(x => x.trim()))).filter(Boolean);
    return !ids.some(id => (reach[id] || []).some(h => who.indexOf(h) !== -1)); })
    .map(({ kind, row }) => 'set: a ' + kind + ' record (' + (row.id || row.person_id || '?') + ') outside the ' + role + '\'s set — ' + role + ': home');
}
async function walkRole(role, brk) {
  const out = [], posts = { n: 0 };
  const pg = await SB.open({ as: ROLES[role], ready: role === 'guest' ? () => typeof paint === 'function' && !!document.getElementById('s-stuff') && typeof DATA !== 'undefined' : undefined,
    answer: q => { if (q && q.action && !/^(load|getData|get)/.test(q.action)) posts.n++; return null; } });
  let screens = 0, taps = 0;
  try {
    await pg.evaluate(WORK); await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== 'data-walk').length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    if (role === 'child' || role === 'carer') out.push(...inSet(role, await pg.evaluate(() => stuffItemsBuild_().map(x => ({ kind: x.kind, row: x })))));
    await pg.evaluate(() => { const b = document.getElementById('banner'); if (b) b.classList.add('hidden'); });
    const restore = st => pg.evaluate(st => { STUFF.filters.splice(0, STUFF.filters.length, ...st.f); STUFF.pick = st.p; STUFF.say = st.say; STUFF.make = st.m; SIGN.me = st.me; SIGN.step = st.step; paint(); }, st);
    const state = () => pg.evaluate(() => ({ f: STUFF.filters.map(x => Object.assign({}, x)), p: STUFF.pick, say: STUFF.say || '', m: STUFF.make, me: !!SIGN.me, step: SIGN.step || '' }));
    const seen = new Set(), reached = new Set(), q = [{ st: await state(), path: [] }];
    while (q.length && screens < Number(process.env.WALK_CAP || CAP)) {
      const { st, path } = q.shift();
      await restore(st); const { s, moved } = await settle(pg, posts, path.length > 0);
      const k = key(s); if (seen.has(k)) continue; seen.add(k); screens++;
      if (moved) out.push('still: the screen changed with no tap — ' + role + ': ' + (path.join(' › ') || 'home'));
      judge(role, s, path, out); if (process.env.WALK_LOG) console.error(role, screens, s.pills.length, path.join(' › '));
      if (path.length >= DEPTH) continue;
      const tried = {};
      for (const p of s.pills) {
        if (SKIP.has(p.do) || !p.label || (p.do === 'sign-me' && path.length)) continue;
        /* a row's pills are one kind of choice: the first few stand for the rest (their labels are all judged above) */
        /* ONE ROW HOLDS EVERY KIND OF CHOICE: the first of each kind is tapped at the top, and PER_ROW of the row below it (CI time does not grow) */
        tried[p.row] = (tried[p.row] || 0) + 1; if (tried[p.row] > (path.length ? 1 : PER_ROW)) continue;
        tried['r' + p.par] = (tried['r' + p.par] || 0) + 1; if (path.length && tried['r' + p.par] > (path.length < 2 ? PER_ROW : 1)) continue;
        /* REUSE SETTLED SCREENS (many rows, one per end, reach one set of choices in many orders): a next choice that leads to a set of
           choices already reached is not tapped again; its label was judged above. because: should.now (least work) */
        if (p.do === 'filter') { const to = JSON.stringify([st.f.map(x => x.field + '=' + x.value).concat(p.f + '=' + p.v).sort(), st.p, st.m, st.me, st.step]);
          if (reached.has(to)) continue; reached.add(to); }
        /* A BUDGET OF TAPS per person (CI time does not grow: one row now holds every choice, so a screen offers many) */
        if (++taps > TAPS) break;
        await restore(st); const before = await settle(pg, posts, true); const n0 = posts.n, u0 = await pg.evaluate(() => location.href);
        const tgt = before.s.pills.find(x => x.label === p.label && x.row === p.row); if (!tgt) continue;
        await pg.evaluate(i => { const e = document.querySelector('[data-walk="' + i + '"]'); if (e) e.click(); }, tgt.i);
        const after = await settle(pg, posts);
        const pathOf = s => s.pills.filter(x => x.pressed && /^(unfilter|unpick|sign-unme|sign-restart|sign-undigit|unmake|signout)$/.test(x.do)).map(x => x.label);
        if (/^(filter|pick)$/.test(p.do)) { const was = pathOf(before.s), now = pathOf(after.s);
          if (JSON.stringify(now) !== JSON.stringify(was.concat(p.label))) out.push('append: path [' + was.join(' › ') + '] + "' + p.label + '" became [' + now.join(' › ') + '] — ' + role + ': ' + (path.join(' › ') || 'home')); }
        /* ONLY WHAT NARROWS (owner, 4 Dec, superseding 3 Dec's more values of a kind): once a value of a facet is chosen, no other value of it is offered. because: site.form */
        if (p.do === 'filter' && p.f && p.f !== 'kindLabel' && after.s.pills.some(x => x.do === 'filter' && x.f === p.f && !x.pressed))
          out.push('narrow: after "' + p.label + '" another value of its kind is offered — ' + role + ': ' + (path.join(' › ') || 'home'));
        /* FLIP (form): a toggle tapped is the other, in its place. */
        if (p.toggle) { const t = after.s.pills.find(x => x.toggle && x.do === p.do && x.label === p.label); if (!t || t.pressed === p.pressed) out.push('flip: "' + p.label + '" did not flip on tap — ' + role + ': ' + (path.join(' › ') || 'home')); }
        const went = key(after.s) !== key(before.s) || posts.n !== n0 || (await pg.evaluate(() => location.href)) !== u0;
        const np = path.concat(p.label);
        if (after.moved) out.push('still: the screen changed after the tap settled — ' + role + ': ' + np.join(' › '));
        if (!went) { out.push('dead: "' + p.label + '" does nothing — ' + role + ': ' + (path.join(' › ') || 'home')); continue; }
        /* settings is a screen of its own: Find under it is Find again */
        if (!/^(un|sign-un)/.test(p.do) && !st.me) q.push({ st: await state(), path: np });   /* an undo leads back: tapped, not walked */
      }
    }
  } catch (e) { out.push('walk: ' + role + ' stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role, screens, out: [...new Set(out)] };
}

/* THE DOCKET ROUTE: a fixture cell answered to the keeper's docketImport; the Docket opened by tapping the first row's pills until its list shows. */
const day0 = () => new Date().toISOString().slice(0, 10);
const DK = { simple: 'Water plants', steps: 'Morning block', rep: 'Tidy desk', again: 'Drink water', once: 'Post letter', lesson: 'Pat · Maths' };
/* A LESSON THE KEEPER NEITHER LEARNS NOR TEACHES (owner, 3 Dec: every lesson is a task at its time on the Docket of each person it is for, the
   keeper by answering for the site): the `lessons` answer as postLessons_ sends it to him, made of neutral fixture names. because: site.holds+should.private */
const dkLesson = () => ({ success: true, lessons: [{ id: 'L-w1', title: DK.lesson, start: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10) + 'T18:00', minutes: 60, subject: 'Maths', learnerId: 'P-w1', tutorId: 'P-w2', as: 'admin' }] });
const dkCell = () => ({ cycle: ['06:00', '12:00', '18:00'], plans: [{ id: 'pa', name: 'Plan A', files: [] }], lists: [{ name: 'Docket', items: [
  { id: 'd1', title: DK.simple }, { id: 'd2', title: DK.steps, steps: ['Stretch', 'Read'], tracks: ['2@06:00=pa', '2@12:00=pa', '2@18:00=pa'] },
  { id: 'd3', title: DK.rep, repeat: '8h' }, { id: 'd4', title: DK.again, again: true }, { id: 'd5', title: DK.once, date: day0() + 'T23:59' }] }] });
function dkLook() {
  const s = document.getElementById('s-stuff'), D = [...s.querySelectorAll('[data-do="dk-did"]')], L = D.length ? D[0].parentElement : null;
  const lab = b => (b ? b.textContent : '').replace(/\s+/g, ' ').trim();
  return { list: !!L, facet: !!L && !!s.querySelector('[data-do="filter"]'),
    rows: L ? D.map(b => ({ label: lab(b), pressed: b.getAttribute('aria-pressed') === 'true' })) : [],
    /* ONE MOULD (owner, 3 Dec): each pill's markup with its own text and key taken out, and whether all stand side by side in the one row. */
    moulds: [...new Set(D.map(b => { const c = b.cloneNode(true); c.removeAttribute('data-k'); c.removeAttribute('data-walk'); c.setAttribute('aria-pressed', ''); c.textContent = ''; return c.outerHTML + '|' + b.children.length; }))],
    apart: D.filter(b => b.parentElement !== L).length,
    other: L ? [...L.children].slice([...L.children].indexOf(D[0]), [...L.children].indexOf(D[D.length - 1]) + 1).filter(e => !e.matches('[data-do="dk-did"]')).map(e => lab(e) || e.tagName.toLowerCase()) : [],
    ans: !!s.querySelector('.ans,.ans-box,.ans-pad'), card: !!s.querySelector('article.card') };
}
async function docketRoute(brk) {
  const out = [], posts = { n: 0 }, at = ' — keeper: Docket';
  const bad = (k, m) => out.push(k + ': ' + m + at); let pg = null;
  try {
    pg = await SB.open({ as: 'admin', ready: () => typeof stuffItemsBuild_ === 'function' && !!window.PAYLOAD_IN,
      answer: q => { if (q && q.action === 'docketImport') return { success: true, todo: dkCell() }; if (q && q.action === 'lessons') return dkLesson(); if (q && q.action && !/^(load|getData|get)/.test(q.action)) posts.n++; return null; } });
    await pg.waitForFunction(() => stuffItemsBuild_().some(x => x.kind === 'docket'), null, { timeout: 15000, polling: 200 });
    await pg.evaluate(WORK); await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== 'data-walk').length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    const notice = await pg.evaluate(() => SHARED_SETTINGS.noticeMs); /* the site's own fact (settings.json sources world:attention), read before any break */
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    const dk = () => pg.evaluate(dkLook);
    for (let i = 0; i < 6 && !(await dk()).list; i++) await pg.evaluate(i => { STUFF.filters.length = 0; STUFF.pick = ''; paint();
      const b = document.querySelectorAll('#s-stuff p.chips button[data-do="filter"]')[i]; if (b) b.click(); }, i);
    let { s, moved } = await settle(pg, posts); let d = await dk();
    if (!d.list) { bad('docket', 'no pill opens the Docket'); return { role: 'docket', screens: 0, out }; }
    /* FORM (owner, 3 Dec: a task has no parts): every task one pill of one mould (the same markup, nothing inside), all side by side in the one
       row, no nesting, no facet, no heading; a nested item's steps and reading read as tasks of their own; each pill's label is
       its full text and nothing else (no words that change with the clock); one behaviour for all: a tap fills it where it stands and nothing
       moves after; a tap on a filled one empties it. */
    const T = Object.values(DK).filter(t => t !== DK.steps).concat(dkCell().lists[0].items[1].steps[0], await pg.evaluate(() => text_('dk-plan-read', { what: 'Plan A' }))), name = l => T.find(t => l === t || [' · ', ' ', '\n'].some(j => l.indexOf(t + j) === 0)) || ''; /* its words, then a new line of its fields (owner, 4 Dec) */ /* the pill's words, then each filled field (owner, 3 Dec: js/shared-time.js dkPillText_) */
    const rules = (s, d, path) => { judge('keeper', s, ['Docket'].concat(path), out);
      if (d.facet) bad('facet', 'a facet pill stands with the list');
      if (d.ans) bad('ans', 'a task shows the learning answer area' + (path.length ? ' (' + path.join(' › ') + ')' : ''));
      d.other.forEach(o => bad('mould', '"' + o + '" in the Docket row is not a task pill'));
      if (d.moulds.length > 1) bad('mould', 'the Docket pills are not one mould: ' + d.moulds.join(' / '));
      if (d.apart) bad('mould', d.apart + ' Docket pill(s) nested or grouped apart from the one row');
      if (d.card) bad('mould', 'a task opened as a card');
      d.rows.forEach(r => { if (!name(r.label)) bad('label', '"' + r.label + '" is not the full text of a task, step or reading');
        /* no words that change with the clock: a field's value is itself, never "from 18:00" or "in 2 hours" */
        else if (r.label.split(/ · |\n/).slice(1).some(p => /^(from|until|since|in|at|by|due|starts?)\s/i.test(p))) bad('label', '"' + r.label + '" says when, in words that change with the clock'); }); };
    rules(s, d, []); if (moved) bad('still', 'the Docket changed with no tap');
    if (d.rows.length !== T.length) bad('mould', d.rows.length + ' pills in the row, not ' + T.length + ' (each task its own)');
    const tap = l => pg.evaluate(l => { const b = [...document.querySelectorAll('#s-stuff [data-do="dk-did"]')].find(b => { const t = b.textContent.trim(); return t === l || [' · ', ' ', '\n'].some(j => t.indexOf(l + j) === 0); }); if (b) b.click(); return !!b; }, l);
    const row = (d, l) => d.rows.findIndex(r => name(r.label) === l);
    const order = d => d.rows.map(r => name(r.label)).join('|'), o0 = order(d);
    for (const l of T) {
      const i0 = row(d, l); await tap(l); await pg.waitForTimeout(60); d = await dk();
      if (!(d.rows[row(d, l)] || {}).pressed) bad('fill', '"' + l + '" is not filled at once');
      ({ s, moved } = await settle(pg, posts)); await pg.waitForTimeout(notice + 400); d = await dk();
      if (row(d, l) !== i0 || !(d.rows[i0] || {}).pressed) bad('stay', '"' + l + '" did not stay filled where it stood');
      if (moved) bad('still', 'the Docket changed after the tap on "' + l + '" settled'); rules(s, d, [l]);
    }
    /* FLIP: every toggle row's pill, tapped twice, is the other and then itself again. */
    const flips = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-toggles] button')].map(b => b.textContent.trim()));
    const pressedOf = l => pg.evaluate(l => { const b = [...document.querySelectorAll('#s-stuff [data-toggles] button')].find(b => b.textContent.trim() === l); return b ? b.getAttribute('aria-pressed') === 'true' : null; }, l);
    for (const l of flips) { const p0 = await pressedOf(l); await tap(l); await pg.waitForTimeout(60); const p1 = await pressedOf(l); await tap(l); await pg.waitForTimeout(60); const p2 = await pressedOf(l);
      if (p1 === p0 || p2 !== p0) bad('flip', '"' + l + '" did not flip on tap'); }
    if (order(d) !== o0) bad('stay', 'the tasks changed places');
    for (const l of [DK.simple, DK.again, DK.rep, 'Stretch', T[T.length - 1]]) { await tap(l); await pg.waitForTimeout(60); d = await dk();
      if ((d.rows[row(d, l)] || {}).pressed) bad('back', 'a tap on the filled "' + l + '" does not empty it'); }
    return { role: 'docket', screens: 4, out: [...new Set(out)] };
  } catch (e) { out.push('walk: docket stopped: ' + String(e.message || e).split('\n')[0]); return { role: 'docket', screens: 0, out }; }
  finally { await pg.close(); }
}

/* THE PARTS ROUTE (owner, 3 Dec: one form for every kind of thing; a figure in the stem drawn again as a diagram): as a child, one question of
   every kind the library holds (text only, an svg figure, an image in its words and again as its figure, shared words over parts a/b/c, a
   table (as markup and as its blanks), choices, a mark scheme), its words given by the walk (neutral, no real text), opened by itself. Each must show every image, svg
   and block of words once (twice), and its parts in the paper's order: shared words, its words, its figure, its table, the answer place,
   then the scheme, each after the one before it (order).  because: site.form */
const KINDS_SAMPLE = {
  text: { html: '<p>Say a word.</p>' },
  svg: { html: '<p>Say a word.</p>', diagram: '<svg viewBox="0 0 10 10"><line x1="1" y1="1" x2="9" y2="9"/></svg>' },
  image: { html: '<p>Say a word.</p><p><img src="icon.png" alt="figure"></p>', diagram: '<img src="icon.png" alt="figure">' },
  parts: { lead: '<p>Read this first.</p>', html: '<p>Say a word.</p>' },
  table: { html: '<p>Say a word.</p>', cells: '<table><tr><td>one</td><td>two</td></tr></table>' },
  blanks: { html: '<p>Say a word.</p>', cells: 'one=1;two=2' },
  choices: { html: '<p>Say a word.</p>', choices: 'one|two', choice_right: 'one' },
  scheme: { html: '<p>Say a word.</p>', mark_words: '<p>One mark for a word.</p>' },
};
const PART_ORDER = ['Read this first.', 'Say a word.', 'figure', 'one', 'answer'];
async function partsRoute(brk) {
  const out = [], posts = { n: 0 };
  let n = 0, pg = null;
  try {
    pg = await SB.open({ as: 'child', answer: () => null });
    await pg.waitForFunction(() => LEARN.index && Array.isArray(LEARN.index.slices), null, { timeout: 20000, polling: 200 });
    await pg.evaluate(() => { window.__slice = ''; const i = 0; learnSlice_(i).then(() => { window.__slice = 'got'; }); });
    await pg.waitForFunction(() => window.__slice === 'got', null, { timeout: 20000, polling: 50 });
    if (brk) await (typeof brk === 'string' ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    for (const kind of Object.keys(KINDS_SAMPLE)) {
      const at = ' — child: a question (' + kind + ')';
      const ok = await pg.evaluate(({ F, i }) => { const rows = (LEARN.slices[0].rows || []).filter(r => r.kind === 'question' && String(r.active) !== 'False'), r = rows[i]; if (!r) return false;
        r.lib_has = Object.keys(F).concat('answer').join(' '); const q = stuffItemsBuild_().find(x => x.row_id === r.row_id); if (!q) return false;
        LEARN.words[learnWire_(q)] = Object.assign({ answer: 'one' }, F); STUFF.filters.length = 0; STUFF.pick = pickKey_(q); paint(); return true; }, { F: KINDS_SAMPLE[kind], i: n });
      if (!ok) { out.push('answer: no question of kind ' + kind + ' opens' + at); continue; }
      const { s, moved } = await settle(pg, posts); n++;
      const r = await pg.evaluate(() => { const c = document.querySelector('#s-stuff article.card'); if (!c) return null;
        const seen = new Map(), twice = [], add = k => { if (seen.has(k)) twice.push(k); seen.set(k, 1); };
        c.querySelectorAll('img').forEach(e => add('image ' + e.getAttribute('src')));
        c.querySelectorAll('svg:not(.ans-pad)').forEach(e => add('svg ' + e.outerHTML.replace(/\s+/g, ' ')));
        c.querySelectorAll('p, td, li').forEach(e => { if (!e.querySelector('p, td, li, input, textarea, button, svg, img') && e.textContent.trim()) add('words "' + e.textContent.trim() + '"'); });
        const all = [...c.querySelectorAll('*')], at = el => (el ? all.indexOf(el) : -1);
        const has = t => at([...c.querySelectorAll('p, td')].find(e => e.textContent.trim() === t));
        const fig = at(c.querySelector('img, svg:not(.ans-pad)')), box = at(c.querySelector('.ans-box'));
        return { twice, pos: [has('Read this first.'), has('Say a word.'), fig, has('one'), box, has('One mark for a word.')] }; });
      if (!r) { out.push('answer: kind ' + kind + ' shows no card' + at); continue; }
      if (KINDS_SAMPLE[kind].cells && r.pos[3] === -1) out.push('table: the table (its cells) not shown' + at);
      r.twice.forEach(k => out.push('twice: ' + k + ' shown twice' + at));
      const seq = r.pos.filter(i => i !== -1); if (seq.some((v, i) => i && v < seq[i - 1])) out.push('order: the parts out of the paper\'s order (' + r.pos.join(',') + ')' + at);
      if (r.pos[5] !== -1 && (r.pos[4] === -1 || r.pos[5] < r.pos[4])) out.push('order: the mark scheme before the answer' + at);
      if (moved) out.push('still: the question changed with no tap' + at);
      judge('child', s, ['a question', kind], out);
    }
  } catch (e) { out.push('walk: parts stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role: 'parts', screens: n, out: [...new Set(out)] };
}
/* THE QUESTION ROUTE: as a child, each subject's first slice fetched and a plain question in it chosen (a typed answer, the words the fixture answers: no real text). */
async function questionRoute(brk) {
  const out = [], posts = { n: 0 };
  let n = 0, pg = null;
  try {
    pg = await SB.open({ as: 'child', answer: q => { if (q && q.action === 'item' && q.door === 'get') { const items = {};
    (q.ids || []).forEach(t => { items[t] = { html: '<p>What is two and two?</p>', lead: '<p>Count.</p>', answer: '4', accept: '4|four', choices: '3|4', choice_right: '4' }; }); return { success: true, items }; } return null; } });
    await pg.waitForFunction(() => LEARN.index && Array.isArray(LEARN.index.slices), null, { timeout: 20000, polling: 200 });
    await pg.evaluate(WORK); await pg.evaluate(() => { window.__walkMuts = 0; new MutationObserver(l => { window.__walkMuts += l.filter(m => m.attributeName !== "data-walk").length; }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true }); });
    if (brk) await (typeof brk === "string" ? pg.evaluate(s => (0, eval)(s), brk) : pg.evaluate(brk));
    const subs = await pg.evaluate(() => [...new Set(LEARN.index.slices.map(x => x.subject))]);
    for (const sub of subs) {
      const at = ' — child: ' + sub + ' › a question';
      await pg.evaluate(sub => { const i = LEARN.index.slices.findIndex(x => x.subject === sub); window.__slice = '';
        if (LEARN.slices[i] && !LEARN.slices[i].coming) { window.__slice = sub; return; }
        LEARN.slices[i] = { rows: [], coming: true }; learnSlice_(i).then(() => { window.__slice = sub; }); }, sub);
      await pg.waitForFunction(sub => window.__slice === sub, sub, { timeout: 40000, polling: 50 });
      const ok = await pg.evaluate(sub => { const qs = stuffItemsBuild_().filter(x => learnAsk_(x) && x.subject === sub), q = qs.find(x => /^html( lead)?( answer)?( accept)?$/.test(x.lib_has)) || qs[0]; if (!q) return false;
        STUFF.filters.length = 0; STUFF.pick = pickKey_(q); paint(); return true; }, sub);
      const why = ok ? '' : await pg.evaluate(sub => { const i = LEARN.index.slices.findIndex(x => x.subject === sub), rows = (LEARN.slices[i] || {}).rows || [];
        const all = learnRows_(), mine = all.filter(x => x.subject === sub); return sub + ' slice ' + i + ' rows ' + rows.length + ' kinds ' + [...new Set(rows.map(r => r.kind))] + ' learnRows ' + mine.length + ' asks ' + mine.filter(learnAsk_).length + ' rowSubj ' + [...new Set(rows.slice(0, 50).map(r => r.subject + '/' + r.paper_id))].slice(0, 3) + ' with words ' + rows.filter(r => LEARN.words[learnWire_(r)]).length; }, sub);
      if (!ok) { out.push('answer: no question of ' + sub + ' opens (' + why + ')' + at); continue; }
      await pg.waitForFunction(() => !!document.querySelector('#s-stuff .ans-box') || !LEARN.flying.size, null, { timeout: 15000, polling: 50 }).catch(() => {});
      const { s, moved } = await settle(pg, posts); n++;
      const a = await pg.evaluate(() => ({ box: !!document.querySelector('#s-stuff article.card .ans-box'), pad: !!document.querySelector('#s-stuff article.card svg.ans-pad') }));
      if (!a.box || !a.pad) out.push('answer: the question has no ' + (!a.box ? 'typing box' : 'drawing surface') + at);
      if (moved) out.push('still: the question changed with no tap' + at);
      judge('child', s, [sub, 'a question'], out);
    }
  } catch (e) { out.push('walk: questions stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role: 'questions', screens: n, out: [...new Set(out)] };
}

/* THE WAIT ROUTE (form, load before showing): every request a person asks for hangs; while it does, the path alone, as it is with nothing
   pending (the first pills of the same screen painted with WAIT.n = 0), and one waiting pill last in it. Sign-in (a PIN's last digit) as a guest; a Docket task said, as keeper. */
async function waitRoute(brk) {
  const out = [], pgs = [];
  const check = async (pg, who) => {
    await pg.waitForTimeout(150);
    const a = await pg.evaluate(() => { const scr = document.getElementById('screen') || document.body, L = e => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim();
      const all = () => [...scr.querySelectorAll('button,[data-do],.pill')].filter(e => !e.closest('[hidden]'));
      const w = scr.querySelectorAll('.wait'), last = w.length === 1 && !w[0].nextElementSibling;
      const busy = scr.querySelectorAll('[aria-busy]').length, n = WAIT.n, now = all().filter(e => !e.matches('.wait')).map(L);
      const was = WAIT.n; WAIT.n = 0; paint(); const calm = all().map(L); WAIT.n = was; paint();
      return { n, waits: w.length, last, busy, same: JSON.stringify(now) === JSON.stringify(calm.slice(0, now.length)) && now.length < calm.length, now, calm }; });
    if (!a.n) out.push('wait: no request was pending — ' + who);
    else { if (a.waits !== 1) out.push('wait: ' + a.waits + ' waiting pills — ' + who); else if (!a.last) out.push('path: the waiting pill is not last — ' + who);
      if (a.busy || !a.same) out.push('wait: a pill changed while waiting — ' + who); }
  };
  const hang = () => { const was = window.fetch; window.fetch = (u, o) => o && o.method === 'POST' && WAIT.asked ? new Promise(() => {}) : was(u, o); };
  try {
    let pg = await SB.open({ as: 'none', ready: () => typeof paint === 'function' && !!document.getElementById('in-name') }); pgs.push(pg);
    if (brk) await pg.evaluate(s => (0, eval)(s), brk);
    await pg.evaluate(() => { SIGN.who = 'Someone'; SIGN.step = 'pin'; SIGN.pin = ['1', '2', '3']; paint(); });
    await pg.evaluate(hang);
    await pg.evaluate(() => document.querySelector('[data-do="sign-digit"]').click());
    await check(pg, 'guest: sign-in');
    pg = await SB.open({ as: 'admin', ready: () => typeof stuffItemsBuild_ === 'function' && !!window.PAYLOAD_IN,
      answer: q => (q && q.action === 'docketImport' ? { success: true, todo: dkCell() } : null) }); pgs.push(pg);
    await pg.waitForFunction(() => stuffItemsBuild_().some(x => x.kind === 'docket'), null, { timeout: 15000, polling: 200 });
    if (brk) await pg.evaluate(s => (0, eval)(s), brk);
    for (let i = 0; i < 6 && !(await pg.evaluate(() => !!document.querySelector('[data-do="dk-did"]'))); i++) await pg.evaluate(i => { STUFF.filters.length = 0; STUFF.pick = ''; paint();
      const b = document.querySelectorAll('#s-stuff p.chips button[data-do="filter"]')[i]; if (b) b.click(); }, i);
    await pg.waitForTimeout(300); await pg.evaluate(hang);
    await pg.evaluate(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.click(); });
    await check(pg, 'keeper: Docket task said');
  } catch (e) { out.push('walk: wait stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { for (const p of pgs) await p.close(); }
  return { role: 'wait', screens: 2, out: [...new Set(out)] };
}

/* THE SIGN-IN PATH (owner, 3 Dec: signed out, the front page is all pills): as a guest, the name typed, then each of the four PIN digits,
   is one more filled pill on the path at the top, every pill before it kept in place (grow); the path is the page's first row (top). The
   last digit's request hangs, so the four dots stay on the path. because: site.form (every thing the site shows is a pill) */
/* FUNNEL (owner, 4 Dec: a topic tapped loaded nothing): as keeper, Questions, then always the first next choice, until one question is left (what the site then opens), within twelve taps.   because: site.form+should.now */
async function funnelRoute(brk) {
  const out = [], pg = await SB.open({ as: 'admin', ready: () => typeof stuffItemsBuild_ === 'function' && !!window.PAYLOAD_IN, answer: () => null });
  try {
    if (brk) await pg.evaluate(brk);
    const tap = () => pg.evaluate(() => { const bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')], b = bs.find(b => b.textContent.trim() === 'Questions') || bs.find(b => b.textContent.trim() === 'Maths') || bs.find(b => b.dataset.f !== 'kindLabel'); if (b) b.click(); return !!b; });
    const look = () => pg.evaluate(() => ({ cards: joinedOf_(kept_(stuffItemsBuild_())).filter(x => x.kind === 'question').length, check: true })); /* the things left, words or none (CI holds no library words) */
    let n = 0, l = await look();
    for (; n < 12 && !(l.cards === 1 && l.check); n++) { if (!(await tap())) break; await new Promise(r => setTimeout(r, 300)); /* what a tap asked for is in hand before the count (CI: a slice still coming read as 0 questions) */
      await pg.waitForFunction(() => !!LEARN.index && Object.values(LEARN.slices).every(s => !s.coming) && !LEARN.flying.size, null, { timeout: 20000, polling: 200 }).catch(() => {}); await new Promise(r => setTimeout(r, 300)); l = await look(); if (process.env.WALK_LOG) console.error(await pg.evaluate(() => document.getElementById('s-stuff').textContent.slice(0, 300))); }
    if (!(l.cards === 1 && l.check)) out.push('funnel: ' + n + ' taps from Questions end at ' + l.cards + ' things, not one question opened (' + (await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [aria-pressed="true"]')].map(b => b.textContent.trim().slice(0, 30)).join(' › ') + ' | slices ' + Object.keys(LEARN.slices).length + ' ix ' + !!LEARN.index)) + ')');
  } finally { await pg.evaluate(() => { paint = () => {}; }).catch(() => {}); await new Promise(r => setTimeout(r, 1500)); await pg.close(); }
  return { role: 'funnel', screens: 1, out };
}
async function signRoute(brk) {
  const out = [];
  const pg = await SB.open({ as: 'none', ready: () => typeof paint === 'function' && !!document.getElementById('in-name'),
    answer: q => (q && q.action === 'verifyLogin' && q.probe ? { success: false, probe: true, known: true } : null) });
  const path = () => pg.evaluate(() => { const s = document.getElementById('s-stuff'), first = s && [...s.children].find(e => !e.hidden && /\S/.test(e.textContent));
    const on = s ? [...s.querySelectorAll('[aria-pressed="true"]')].filter(e => !e.closest('[hidden]') && !e.classList.contains('logo')) : []; /* the site's mark is always filled (owner, 4 Dec) */
    return { on: on.map(e => e.textContent.trim()), top: on.every(e => first && first.contains(e)) }; });
  try {
    if (brk) await pg.evaluate(s => (0, eval)(s), brk);
    await pg.evaluate(() => { const b = document.getElementById('banner'); if (b) b.classList.add('hidden'); });
    let was = (await path()).on;
    if (was.length) out.push('grow: the signed-out page starts with ' + was.length + ' chosen pills');
    const step = async (name, act, arg) => { await pg.evaluate(act, arg); await pg.waitForTimeout(250); const p = await path();
      if (p.on.length !== was.length + 1 || JSON.stringify(p.on.slice(0, was.length)) !== JSON.stringify(was)) out.push('grow: after ' + name + ' the path [' + was.join(' › ') + '] became [' + p.on.join(' › ') + ']');
      if (!p.top) out.push('top: after ' + name + ' the path is not the first row'); was = p.on; };
    await step('the name', () => { const b = document.getElementById('in-name'); b.value = 'zz-walk-nobody'; signWho_(b); });
    await pg.evaluate(() => { const was = window.fetch; window.fetch = (u, o) => o && o.method === 'POST' && /verifyLogin/.test(String(o.body)) && !/probe/.test(String(o.body)) ? new Promise(() => {}) : was(u, o); });
    for (const d of ['1', '2', '3', '4']) await step('digit ' + d, d => { const k = document.querySelector('[data-do="sign-digit"][data-d="' + d + '"]'); if (k) k.click(); }, d);
  } catch (e) { out.push('walk: sign stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return { role: 'sign', screens: 6, out: [...new Set(out)] };
}

/* A BREAK AFTER EVERY PAINT (the routes' faults). */
const after = f => 'const was = paint; paint = (...a) => { was(...a); (' + f + ')(); };';
const ROUTE_BREAKS = [
  { route: 'funnel', name: 'a question\'s number not a choice', kind: 'funnel', js: () => { ITEM_KINDS.facets = ITEM_KINDS.facets.filter(f => f.field !== 'qNumber'); } },
  { route: 'docket', kind: 'facet', name: 'a facet pill with the Docket', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.insertAdjacentHTML('beforebegin', '<button type="button" data-do="filter">Maths</button> '); }) },
  { route: 'docket', kind: 'mould', name: 'a task out of the mould', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.insertAdjacentHTML('afterend', ' <a href="#x">more</a>'); }) },
  { route: 'docket', kind: 'ans', name: 'an answer area on a task', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.parentElement.insertAdjacentHTML('afterend', '<div class="ans"><input class="ans-box"></div>'); }) },
  { route: 'docket', kind: 'label', name: 'a broken label', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.textContent = 'dk-did-pill'; }) },
  { route: 'docket', kind: 'fill', name: 'a said task not filled', js: after(() => document.querySelectorAll('[data-do="dk-did"]').forEach(b => b.setAttribute('aria-pressed', 'false'))) },
  { route: 'docket', kind: 'stay', name: 'a said task moved first', js: after(() => { const D = [...document.querySelectorAll('[data-do="dk-did"]')]; if (D.length) [...D].filter(r => r.getAttribute('aria-pressed') === 'true').reverse().forEach(r => D[0].before(r)); }) },
  { route: 'docket', kind: 'mould', name: 'steps folded into their task', js: after(() => [...document.querySelectorAll('[data-do="dk-did"]')].filter(b => b.textContent.trim() === 'Stretch').forEach(b => b.remove())) },
  { route: 'docket', kind: 'mould', name: 'a step nested under its task', js: after(() => [...document.querySelectorAll('[data-do="dk-did"]')].filter(b => b.textContent.trim() === 'Stretch').forEach(b => { const g = document.createElement('span'); b.before(g); g.append(b); })) },
  { route: 'docket', kind: 'mould', name: 'one pill drawn differently', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.classList.add('is-parent'); }) },
  { route: 'docket', kind: 'label', name: 'a when on a pill', js: after(() => { const b = document.querySelector('[data-do="dk-did"]'); if (b) b.textContent += ' · from 18:00'; }) },
  { route: 'docket', kind: 'label', name: 'a reading cut short', js: after(() => [...document.querySelectorAll('[data-do="dk-did"]')].filter(b => b.textContent.trim() === text_('dk-plan-read', { what: 'Plan A' })).forEach(b => { b.textContent = b.textContent.slice(0, 6); })) },
  { route: 'docket', kind: 'fill', name: 'a step tap that does nothing', js: 'const wasS = dkDid_; dkDid_ = t => { if (/-s1@/.test(t)) return; wasS(t); };' },
  { route: 'docket', kind: 'back', name: 'no taking back', js: 'const wasDid = dkDid_; dkDid_ = t => { if (LEARN.tried[t]) return; wasDid(t); };' },
  { route: 'docket', kind: 'flip', name: 'a toggle that does not flip', js: 'const wasF = dkDid_; dkDid_ = t => { if (LEARN.tried[t]) return; wasF(t); };' },
  { route: 'docket', kind: 'place', name: 'the Docket in the next-choice row', js: after(() => { const r = document.querySelector('#s-stuff [data-toggles]'); if (r) r.removeAttribute('data-toggles'); }) },
  { route: 'docket', kind: 'still', name: 'the Docket moving by itself', js: after(() => setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400)) },
  { route: 'wait', kind: 'wait', name: 'a spinner of its own', js: after(() => { if (WAIT.n) { const b = document.querySelector('#s-stuff p.chips'); if (b) b.insertAdjacentHTML('beforeend', ' <span class="pill spin">…</span>'); } }) },
  { route: 'wait', kind: 'wait', name: 'a pill that changes while waiting', js: after(() => { if (WAIT.n) { const b = document.querySelector('#s-stuff [aria-pressed="true"]'); if (b) b.textContent = 'checking…'; } }) },
  { route: 'wait', kind: 'path', name: 'the waiting pill not last', js: after(() => { const w = document.querySelector('.wait'); if (w && w.parentElement) w.parentElement.prepend(w); }) },
  { route: 'sign', kind: 'grow', name: 'a digit not on the path', js: 'const wasP = signPath_; signPath_ = () => { const r = wasP(); return r && r.filter(x => !/sign-undigit" data-i="2"/.test(x)); };' },
  { route: 'sign', kind: 'grow', name: 'the name off the path', js: 'const wasP = signPath_; signPath_ = () => { const r = wasP(); return r && r.slice(1); };' },
  { route: 'sign', kind: 'top', name: 'the path below the keys', js: after(() => { const k = document.querySelector('#s-stuff [data-do="sign-digit"]'), s = document.getElementById('s-stuff'); if (k && s) s.prepend(k.parentElement); }) },
  { route: 'parts', kind: 'twice', name: 'a figure in the stem drawn again', js: after(() => { const c = document.querySelector('#s-stuff article.card'), i = c && c.querySelector('img'); if (i) c.insertAdjacentHTML('beforeend', '<figure class="fig"><img src="' + i.getAttribute('src') + '"></figure>'); }) },
  { route: 'parts', kind: 'twice', name: 'the words drawn again', js: after(() => { const c = document.querySelector('#s-stuff article.card .words'); if (c) c.insertAdjacentHTML('afterend', c.outerHTML); }) },
  { route: 'parts', kind: 'table', name: 'a table not shown', js: after(() => document.querySelectorAll('#s-stuff article.card table').forEach(e => e.remove())) },
  { route: 'parts', kind: 'order', name: 'the answer place before the words', js: after(() => { const c = document.querySelector('#s-stuff article.card'), a = c && c.querySelector('.ans'), w = c && c.querySelector('.words'); if (a && w) w.before(a); }) },
  { route: 'questions', kind: 'answer', name: 'no drawing surface', js: after(() => document.querySelectorAll('svg.ans-pad').forEach(e => e.remove())) },
  { route: 'questions', kind: 'id', name: 'an id on a question', js: after(() => { const c = document.querySelector('article.card'); if (c) c.insertAdjacentHTML('afterbegin', '<b>Q-AQA-7402-1806-2-011</b>'); }) },
  { route: 'questions', kind: 'price', name: 'a price to a child', js: after(() => { const c = document.querySelector('article.card'); if (c) c.insertAdjacentHTML('beforeend', '<p>£30 a lesson</p>'); }) },
  { route: 'questions', kind: 'still', name: 'a question moving by itself', js: after(() => setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400)) },
];

const BREAKS = [
  { name: 'a raw id as a pill', kind: 'id', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="unpick">P-1MA1-1705-1H</button>'); }; } },
  { name: 'two pills one name', kind: 'twin', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="unpick">Lesson</button> <button type="button" data-do="unpick">Lesson</button>'); }; } },
  { name: 'the language picker everywhere', kind: 'lang', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s && USER) s.insertAdjacentHTML('beforeend', '<p class="chips lang-pick"><button type="button" data-do="lang" data-l="fr">français</button></p>'); }; } },
  { name: 'content that comes and goes', kind: 'still', js: () => { const was = paint; paint = (...a) => { was(...a); setTimeout(() => { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>late</p>'); }, 400); }; } },
  { name: 'a select', kind: 'fewest', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<select><option>x</option></select>'); }; } },
  { name: 'a label over a row', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('afterbegin', '<b>What kind</b> '); }; } },
  { name: 'a heading', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<h3>Paper</h3>'); }; } },
  { name: 'a second pill look', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff button'); if (b) b.style.borderRadius = '0'; }; } },
  { name: 'a second word size', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff button'); if (b) b.style.fontSize = '80%'; }; } },
  { name: 'an unchosen pill filled', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff button:not([aria-pressed="true"])'); if (b) b.style.background = 'red'; }; } },
  { name: 'a chosen pill not filled', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="unpick" style="background:none">Chosen ×</button>'); }; } },
  { name: 'a second row of pills', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff > .chips'); if (r) r.insertAdjacentHTML('afterend', '<p class="chips"><button type="button" data-do="unpick">Other</button></p>'); }; } },
  { name: 'pills folded away', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<div hidden><button type="button">Folded</button></div>'); }; } },
  { name: 'a second row of next choices', kind: 'one', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelectorAll('#s-stuff p.chips')[1]; if (r) r.insertAdjacentHTML('afterend', '<p class="chips">' + r.innerHTML + '</p>'); }; } },
  { name: 'the path not at the mark', kind: 'one', js: () => { const was = paint; paint = (...a) => { was(...a); const l = document.querySelector('#s-stuff .logo'); if (l) l.remove(); }; } },
  { name: 'the handle its own row', kind: 'one', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff [data-do="signout"][aria-pressed="true"]'); if (b) { const r = document.querySelectorAll('#s-stuff p.chips')[1]; if (r) { b.removeAttribute('aria-pressed'); r.prepend(b); } } }; } },
  { name: 'a box with a label', kind: 'box', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.getElementById('in-name'); if (b) { b.insertAdjacentHTML('beforebegin', '<label for="in-name">name</label> '); } }; } },
  { name: 'a box saying nothing inside', kind: 'box', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.getElementById('in-name'); if (b) b.removeAttribute('placeholder'); }; } },
  { name: 'a submit pill beside a box', kind: 'again', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.getElementById('in-name'); if (b) b.parentElement.insertAdjacentHTML('afterend', '<p class="sign-row"><button type="button" data-do="sign-go">see</button></p>'); }; } },
  { name: 'the language picker for a guest', kind: 'lang', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p class="chips lang-pick"><button type="button" class="lang-pick" data-do="lang" data-l="fr">français</button></p>'); }; } },
  { name: 'a chosen pill among the next', kind: 'path', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff [data-do="filter"]'); if (b) b.insertAdjacentHTML('beforebegin', '<button type="button" data-do="unfilter" data-i="0" aria-pressed="true">Chosen ×</button> '); }; } },
  { name: 'a × on a pill', kind: 'form', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff [aria-pressed="true"]') || document.querySelector('#s-stuff button'); if (b) b.textContent += ' ×'; }; } },
  { name: 'a tap that replaces the path', kind: 'append', js: () => { const was = DO_.filter; DO_.filter = el => { STUFF.filters.length = 0; was(el); }; } },
  { name: 'another value of a chosen kind offered', kind: 'narrow', js: () => { const was = paint; paint = (...a) => { was(...a); const f = STUFF.filters.filter(x => x.field !== 'kindLabel').slice(-1)[0], r = document.querySelector('#s-stuff [data-do="filter"]'); if (f && r) r.insertAdjacentHTML('afterend', '<button type="button" data-do="filter" data-f="' + f.field + '" data-v="zz-other">zz-other</button>'); }; } },
  { name: 'a nested value said raw', kind: 'raw', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <span class="pill">Steps: [object Object]</span>'); }; } },
  { name: 'an action in the path rows', kind: 'place', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff p.chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="submit">Book</button>'); }; } },
  { name: 'a toggle in the path rows', kind: 'place', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff p.chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button" data-do="dk-did" aria-pressed="false">Water plants</button>'); }; } },
  { name: 'an icon', kind: 'icon', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>\u2713 done</p>'); }; } },
  { name: 'the mark a picture', kind: 'mark', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const t = document.querySelector('#s-stuff .logo'); if (t) t.outerHTML = '<img class="logo" src="icon.png" alt="@family.">'; }; } },
  { name: 'the keeper\'s profile to a child', kind: 'set', role: 'child', js: () => { DATA.people = (DATA.people || []).concat({ person_id: 'P001', role: 'admin', full_name: 'Test Admin' }); paint(); } },
  { name: 'the keeper\'s profile to a carer', kind: 'set', role: 'carer', js: () => { DATA.people = (DATA.people || []).concat({ person_id: 'P001', role: 'admin', full_name: 'Test Admin' }); paint(); } },
  { name: 'a unit said as a key', kind: 'raw', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <span class="pill">Size gb: 1.90</span>'); }; } },
  { name: 'a second "@f." root', kind: 'mark', role: 'guest', js: () => { const was = paint; paint = (...a) => { was(...a); const t = document.querySelector('#topbar .logo'); if (t) t.hidden = false, t.classList.remove('hidden'); }; } },
  { name: 'a pill that repeats the site\'s name', kind: 'mark', js: () => { const was = paint; paint = (...a) => { was(...a); const b = document.querySelector('#s-stuff [data-do="filter"]'); if (b) b.textContent = '@family GCSE Foundation, ' + b.textContent; }; } },
  { name: 'a raw list in a thing', kind: 'text', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<div class="words"><p>everything|A and B</p></div>'); }; } },
  { name: 'a long dash in a thing', kind: 'text', js: () => { const was = paint; paint = (...a) => { was(...a); const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<div class="words"><p>A \u2014 both</p></div>'); }; } },
  { name: 'an "&" in a pill', kind: 'text', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <span class="pill">Venn diagrams &amp; sets</span>'); }; } },
  { name: 'a code prefix on a pill', kind: 'text', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <span class="pill">P6 Sets</span>'); }; } },
  { name: 'a raw list said through pill_', kind: 'text', js: () => { const was = paint; paint = (...a) => { was(...a); try { pill_('line', { text: 'a|b' }); } catch (e) { const s = document.getElementById('s-stuff'); if (s) s.insertAdjacentHTML('beforeend', '<p>refused|' + 'list</p>'); return; } }; } },
  { name: 'a dead pill', kind: 'dead', js: () => { const was = paint; paint = (...a) => { was(...a); const r = document.querySelector('#s-stuff .chips'); if (r) r.insertAdjacentHTML('beforeend', ' <button type="button">Nothing</button>'); }; } },
];

(async () => {
  const prove = process.argv.includes('--prove'), only = (process.argv.find(a => a.startsWith('--role=')) || '').slice(7);
  const t0 = Date.now(); let fail = 0;
  if (prove) {
    process.env.WALK_CAP = process.env.WALK_CAP || '3';
    const pick = process.env.WALK_BREAK || '';
    for (const b of BREAKS.filter(b => !pick || b.name.includes(pick))) {
      const r = await walkRole(b.role || only || 'teacher', b.js);
      const hit = r.out.some(l => l.startsWith(b.kind + ':'));
      console.log((hit ? 'caught   ' : 'MISSED   ') + b.name); if (!hit) fail = 1;
    }
    for (const b of ROUTE_BREAKS.filter(b => !pick || (b.route + ': ' + b.name).includes(pick))) {
      const r = await (b.route === 'funnel' ? funnelRoute : b.route === 'docket' ? docketRoute : b.route === 'wait' ? waitRoute : b.route === 'sign' ? signRoute : b.route === 'parts' ? partsRoute : questionRoute)(b.js);
      const hit = r.out.some(l => l.startsWith(b.kind + ':'));
      console.log((hit ? 'caught   ' : 'MISSED   ') + b.route + ': ' + b.name + (hit ? '' : ' (' + r.out.join('; ') + ')')); if (!hit) fail = 1;
    }
  } else {
    const jobs = Object.keys(ROLES).concat('funnel', 'docket', 'questions', 'parts', 'wait', 'sign').filter(r => !only || r === only);
    const rs = await SB.pool(jobs, jobs.length, r => (r === 'funnel' ? funnelRoute() : r === 'docket' ? docketRoute() : r === 'questions' ? questionRoute() : r === 'parts' ? partsRoute() : r === 'wait' ? waitRoute() : r === 'sign' ? signRoute() : walkRole(r)));
    for (const r of rs) { console.log(r.role + ': ' + r.screens + ' screens, ' + r.out.length + ' broken'); r.out.forEach(l => console.log('  ' + l)); if (r.out.length) fail = 1; }
  }
  console.log('screen-walk: ' + Math.round((Date.now() - t0) / 1000) + 's');
  await SB.done(); process.exit(fail);
})();
// @check (tools/check.js runs it in CI)
