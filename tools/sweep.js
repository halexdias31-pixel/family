#!/usr/bin/env node
/* @family. — tools/sweep.js THE WHOLE-SITE SWEEP (owner, 22 Dec: "Correctness before scope": the owner never meets an error; a sweep walks every
   reachable Finder path and every card, on the built site and on the live site after each deploy). In a real headless chromium, at a phone
   width (390) and a desktop width (1280), as a guest and as the made-up child (tools/fixtures/made-up.js; never a real account), it starts at
   home and taps every choice of every step, "Does not matter" too, depth first: each tap is a real click, timed, then the screen it reaches is
   looked at, then history back. Every card reached is looked at, and its own open tap (a card's title link) is taken. Faults, by class:
     page-error, console-error, request-failed     a script error, an error said on the console, a file the page asked for and did not get
                                                   (a Finder path file, data/q/path/, is asked on the chance it exists: js/learn.js learnPathView_ falls back; not a fault)
     raw-markup, escape-code, marker, bad-value    tags, &amp;/\u escapes, LaTeX commands, ⟦…⟧ markers, undefined / NaN / [object Object] in the words seen
     empty-step, duplicate-choice, one-choice      a step with no choice, the same choice twice, a step whose only real choice is forced
     missing-image, missing-diagram                a picture that did not load; a card that names a diagram/figure and shows none
     broken-diagram                                a drawing with NaN, undefined or Infinity in its numbers
     overflow, overlap                             the page wider than the screen, a thing past its right edge; two tap targets on top of each other
     tag-order, tag-same                           a card's tags not in the Finder's step order; a tag every card in view shares (it tells none apart)
     choice-order, stray-tag                       a step not in natural order ("Does not matter" first, numbers by value, owner 24 Dec); a tag with no letter or digit (a lone "&")
     language                                      American spellings on a British site
     dead-tap, small-tap, slow-tap                 a tap that changes nothing, a target under 24 px, a tap whose first paint took over 300 ms
     raw-key, empty-card, english-shown            a code name (snake_case, camelCase) in the site's own words; a card with no words or picture;
                                                   under --lang pt-BR, the site's own words in English
     mark-still                                    --answers N: an answer typed and sent with Enter on a question card, and its tags did not change
   At width 390 the page is an iPhone 13 (Playwright's device: its screen, pixel ratio, touch and Safari's user agent); --lang sets the phone's language.
     no-op-choice, path-lost, choice-again         a choice that moves the address but not the screen; a path that shows fewer choices than
                                                   its address holds; an address holding one choice twice (the Finder looping)
   Usage:
   --any N: roads with more than N "Does not matter" answers are looked at, not walked further (default 1).
     node tools/sweep.js [--from addr|addr] [--live] [--as guest,child] [--width 390,1280] [--max N] [--sample K] [--seed S] [--budget SECONDS] [--json out.json]
   Local: needs `node tools/build.js --fast` first; the backend is answered by the checks' fixture (tools/lib/site-browser.js).
   --live: https://atfamily.co.uk, read only (no write; only Finder taps and history back); as a guest, and as each made-up test account
     whose "handle PIN" is in SWEEP_<WHO> (e.g. --as guest,adult,child with SWEEP_ADULT, SWEEP_CHILD made fresh by tools/sweep-accounts.js).
   --max: states per run (each person and width); --sample: at most K choices per step (spread by the seed), so a bounded run still reaches deep.
   Exit 1 when any fault is found, unless --report-only. The fault list is grouped by class, with counts and examples. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, has = k => args.includes(k);
const LIVE = has('--live'), BASE_LIVE = arg('--url', LIVE ? 'https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() : ''); /* the live site's name, from the Pages CNAME */
/* SIGNED IN ON THE LIVE SITE TOO (owner, 24 Dec: nothing is ready unless walked as he would on a phone): a made-up test account made by the
   site's own sign-up, signed up fresh each run (tools/sweep-accounts.js), its "handle PIN" in SWEEP_ADULT / SWEEP_CHILD, never in the repo; a who with none is skipped. */
const LIVE_SIGN = w => process.env['SWEEP_' + w.toUpperCase()] || '';
const WHO = (arg('--as', LIVE ? 'guest' : 'guest,child')).split(',').filter(w => !LIVE || w === 'guest' || LIVE_SIGN(w));
const WIDTHS = arg('--width', '390,1280').split(',').map(Number);
const ANY = +arg('--any', 1), anyIn = at => (decodeURIComponent(at).match(/=∗/g) || []).length;
const WORKERS = +arg('--workers', 1), SPLIT = +arg('--split', 3); /* pages walking side by side; steps shallower than SPLIT are shared out */
const FROM = (arg('--from', '') || '').split('|').filter(Boolean).map(a => new URLSearchParams(a.replace(/^#/, '')).toString()); /* --from a|b: the walk starts at these addresses, spelt as the page spells an address (a typed ∗ read a fresh load's %E2%88%97 as back-lost) */
const MAX = +arg('--max', 1e9), SAMPLE = +arg('--sample', 0), BUDGET = +arg('--budget', 0) * 1000, DEPTH = +arg('--depth', 40);
/* --lang en-GB,pt-BR: each walk again with the phone set to that language (owner, 25 Dec: the phone's language alone picks the site's); under a
   language not English, the site's own words in English are a fault (english-shown). --answers N: on N question cards per walk an answer is
   typed and sent with Enter, as he would, and the card's tags must change (marked); none changing is mark-still. */
/* --skip-tool tool:pattern[,…]: that tool not tapped on cards whose key matches (e.g. scheme:^q:Q-GEN while generated schemes answer slowly) */
const SKIP_TOOL = (arg('--skip-tool', '') || '').split(',').filter(Boolean).map(x => [x.slice(0, x.indexOf(':')), new RegExp(x.slice(x.indexOf(':') + 1))]);
/* --touch: each tap a finger's (Playwright's tap on the iPhone's touch screen), as the owner taps, not a mouse click */
const TOUCH = has('--touch');
const LOAD_MS = 60000, SIGN_STEPS_MAX = 8; /* Person's steps passed on the way to Sign in, at most */ /* a fresh load's ceiling */
const SLOW_MS = +arg('--slow', 300), CARD_TOOLS = +arg('--card-tools', 25); const LANGS = arg('--lang', 'en-GB').split(','), ANSWERS = +arg('--answers', CARD_TOOLS); /* --answers: as many cards answered as have their tools tapped, unless said */ /* cards whose tools are tapped, per person and width */
/* --seed commit: the commit picks the sample (as tools/path-walk.js), the same each time that commit runs, another the next commit */
const SEED_ARG = arg('--seed', String(Date.now() % 1e6));
let seed = SEED_ARG === 'commit' ? parseInt(require('crypto').createHash('sha256').update(require('child_process').execSync('git rev-parse HEAD', { cwd: ROOT }).toString()).digest('hex').slice(0, 8), 16) % 1e6 + 1 : +SEED_ARG; const SEED0 = seed;
const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
const T0 = Date.now(); let RUN_T0 = T0; /* --budget is shared evenly by each person and width, so every one is walked */
const overBudget = () => BUDGET && Date.now() - RUN_T0 > BUDGET / Math.max(1, WHO.length * WIDTHS.length * LANGS.length);

/* KNOWN FAULTS (tools/sweep-known.json): each a class and a pattern over what is said, with the area that owns the fix; a known fault is said
   but fails nothing, so a gate run fails only on a fault nobody has written down. Each entry goes when its fix lands (an entry nothing
   matches in a full run is said, so it can be taken out). */
const KNOWN = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/sweep-known.json'), 'utf8')).known || []; } catch (e) { return []; } })()
  .map(k => Object.assign({}, k, { re: new RegExp(k.match), hits: 0 }));
const knownOf = (cls, what) => KNOWN.find(k => k.cls === cls && k.re.test(what));
/* THE FAULTS: class -> { n, examples: [ {where, what} ] } */
const FAULTS = {}, EX = 6;
const fault = (cls, where, what) => { const kn = knownOf(cls, what); if (kn) { kn.hits++; cls = cls + ' (known: ' + kn.route + ')'; } const f = FAULTS[cls] = FAULTS[cls] || { n: 0, ex: [], seen: new Set() }; const k = what.slice(0, 160);
  if (f.seen.has(k)) return; f.seen.add(k); f.n++; if (f.ex.length < EX) f.ex.push({ where, what: what.slice(0, 300) }); };

/* AMERICAN SPELLINGS (the site writes British English): whole words only, as seen. */
const US = ['color', 'colors', 'colored', 'favorite', 'favorites', 'center', 'centers', 'centered', 'organize', 'organized', 'realize', 'realized', 'recognize',
  'analyze', 'analyzed', 'behavior', 'behaviors', 'neighbor', 'neighbors', 'labeled', 'traveled', 'canceled', 'catalog', 'gray', 'meter', 'meters', 'liter', 'liters',
  'fiber', 'theater', 'defense', 'license', 'practicing', /* program(s): British English for a computer's (Oxford), so no fault */ 'judgment', 'aluminum', 'math', 'mom', 'fall term', 'zip code', 'apologize', 'summarize',
  'memorize', 'practiced', 'favor', 'honor', 'humor', 'labor', 'rumor', 'tumor', 'vapor', 'harbor', 'flavor', 'odor', 'savior', 'armor'];
const US_RE = new RegExp('\\b(' + US.map(w => w.replace(/ /g, '\\s')).join('|') + ')\\b', 'i');

/* IN THE PAGE: every fault of the screen as it stands. Returns [{cls, what}]. */
function look(o) {
  const out = [], say = (cls, what) => out.push({ cls, what: String(what) });
  const S = document.getElementById('s-stuff'); if (!S) { say('empty-screen', 'no #s-stuff'); return out; }
  const W = window.innerWidth;
  const txt = (S.innerText || '').replace(/\s+/g, ' ');
  const near = (t, i) => t.slice(Math.max(0, i - 40), i + 60);
  const test = (cls, re) => { const m = re.exec(txt); if (m) say(cls, JSON.stringify(m[0]) + ' in "' + near(txt, m.index) + '"'); };
  test('marker', /⟦[^⟧]*⟧?|⟧/);
  /* "undefined" as a word a writer chose ("altogether undefined and vague") is prose; a blank filled with it ("Measure the undefined.") is not */
  test('bad-value', /(?<!\b(?:too|altogether|so|very|quite|remains?|remained|was|were|left|still) )\bundefined\b(?! and\b)|\bNaN\b|\[object Object\]|\bnull\b(?= ?[·|,]| ?$)/);
  test('raw-markup', /<\/?(?:p|div|span|br|b|i|em|strong|sup|sub|img|table|td|tr|li|ul|ol|a|svg|math)\b[^>]*>/i);
  test('raw-markup', /\\(?:frac|sqrt|times|div|left|right|begin|end|text|mathrm|cdot|pi|theta|alpha|le|ge|neq)\b|\$\$|\\\(|\\\)/);
  test('escape-code', /&(?:amp|lt|gt|quot|nbsp|#\d+|#x[0-9a-f]+);|\\u[0-9a-f]{4}|\\n\b|%[0-9A-F]{2}%/i);
  const own = [...S.querySelectorAll('button, .pill, h1, h2, h3, label, [placeholder], [aria-label]')].filter(e => !e.matches('article.card span.pill')) /* a card's said tags are its record's own values (a hymn's title, its hymnal: "Alas! and did my Savior bleed?"), its source's words, never the site's; the site's own on a card are its buttons */.map(e => (e.innerText || '') + ' ' + (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' · ');
  const us = new RegExp(o.us, 'i').exec(own); /* the site's own words (steps, tags, buttons): a record's quoted text (a King James verse says judgment) is its source's */
  if (us) say('language', JSON.stringify(us[0]) + ' in "' + near(own, us.index) + '"'); if (0) if (us) say('language', JSON.stringify(us[0]) + ' in "' + near(txt, us.index) + '"');
  /* THE PATH SAYS EVERY CHOICE THE ADDRESS HOLDS (Practicals › Biology › KS3 drew a path of Task › Practicals alone: two choices gone from
     sight, the subject step asked again); and no step offers a choice the address already holds */
  const held = [...new URLSearchParams(String(location.hash || '').slice(1))], pills = S.querySelectorAll(':scope > p.chips:first-child [data-do="unfilter"]').length;
  /* ONE MEANING ONCE (owner, 21 Dec; js/shell.js pathOnce_): a choice whose words a later choice says again (Questions, then Question) is said
     by the later tag alone, so it is no choice lost */
  const said = v => (typeof meaning_ === 'function' ? meaning_(v) : String(v).toLowerCase()), folded = held.filter(([, v], i) => v !== '\u2217' && held.slice(i + 1).some(([, w]) => w !== '\u2217' && said(w) === said(v))).length;
  if (pills < held.length - folded) say('path-lost', 'the address holds ' + held.length + ' choices (' + held.map(([k, v]) => k + '=' + v).join(' › ') + '), the path shows ' + pills);
  const dup = held.map(([k, v]) => k + '=' + v).filter((x, i, a) => a.indexOf(x) !== i); if (dup.length) say('choice-again', 'the address holds ' + [...new Set(dup)].join(', ') + ' more than once');
  /* THE STEPS: every p.chips after the logo row that holds filter buttons */
  const steps = [...S.querySelectorAll(':scope > p.chips')].slice(1);
  steps.forEach(p => { const bs = [...p.querySelectorAll('button[data-do="filter"]')]; if (!bs.length && !p.querySelector('[aria-pressed="true"], .pill')) { say('empty-step', 'a step with no choice: ' + p.outerHTML.slice(0, 120)); return; }
    const pressed = bs.filter(b => b.getAttribute('aria-pressed') === 'true'); if (pressed.length) return; /* the path row */
    const real = bs.filter(b => !b.dataset.any), names = real.map(b => (b.innerText || b.textContent).trim());
    if (!bs.length) return;
    const dup = names.filter((n, i) => names.indexOf(n) !== i); if (dup.length) say('duplicate-choice', bs[0].dataset.f + ': ' + JSON.stringify([...new Set(dup)]));
    /* a detail only some hold (declared `some`: whose it is) is a choice with one value while it narrows (owner, 9 Dec; js/view.js nextStepsNow_) */
    /* and a value beside one every card holds (Brazil where every card is also the UK's: js/view.js nextStepsNow_ `aside`, js/shell.js ROW_ASIDE_) */
    const some = (() => { try { return (typeof detailDef_ === 'function' && (!!detailDef_(bs[0].dataset.f).some || !!detailDef_(bs[0].dataset.f).first)) || /* (and the country, asked first even alone: owner, 27 Dec) */ (typeof ROW_ASIDE_ === 'object' && ROW_ASIDE_.has(bs[0].dataset.f)); } catch (e) { return false; } })();
    if (real.length === 1 && !some) say('one-choice', bs[0].dataset.f + ' offers only ' + JSON.stringify(names[0]));
    if (names.some(n => !n)) say('empty-step', bs[0].dataset.f + ' has a choice with no words');
    /* NATURAL ORDER (owner, 24 Dec): "Does not matter" first, then the choices as js/shell.js byName_ sorts (numbers by value, else A to Z) */
    const anyAt = bs.findIndex(b => b.dataset.any); if (anyAt > 0) say('choice-order', bs[0].dataset.f + ': "Does not matter" is not first');
    /* numbers by value; words keep the site's own meaningful orders (a book's, a spec's, the calendar's: js/shell.js orderOf_) */
    const num = names.every(n => /^\d+(?:\.\d+)?$/.test(n)), nat = (a, b) => num ? Number(a) - Number(b) : 0;
    for (let k = 1; k < names.length; k++) if (nat(names[k - 1], names[k]) > 0) { say('choice-order', bs[0].dataset.f + ': ' + JSON.stringify(names[k - 1]) + ' before ' + JSON.stringify(names[k])); break; } });
  /* A STRAY TAG (a lone "&" beside "Bible & Theology"): a tag or choice whose words hold no letter or digit */
  [...S.querySelectorAll('.pill[data-f], button[data-do="filter"]')].forEach(b => { const t = (b.innerText || b.textContent || '').trim();
    if (t && typeof CARD_WORD_GAP_ !== 'undefined' && !t.replace(CARD_WORD_GAP_, '') && !b.dataset.any && !b.querySelector('svg, img')) say('stray-tag', JSON.stringify(t) + ' beside ' + JSON.stringify(((b.parentElement || {}).innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80))); });
  /* A DRAWING WITH A HOLE IN ITS NUMBERS (a line to y2="NaN" is drawn nowhere): any svg attribute that is NaN, undefined or Infinity */
  [...S.querySelectorAll('svg, svg *')].forEach(e => { for (const a of e.attributes) if (/\bNaN\b|\bundefined\b|Infinity/.test(a.value)) { say('broken-diagram', e.tagName + ' ' + a.name + '="' + a.value.slice(0, 40) + '" in ' + ((e.closest('article.card') || S).querySelector('[data-k]') || { dataset: {} }).dataset.k); break; } });
  /* PICTURES */
  [...S.querySelectorAll('img')].forEach(i => { if (i.complete && i.naturalWidth === 0 && i.getAttribute('src')) say('missing-image', i.getAttribute('src').slice(0, 120)); });
  const cards = [...S.querySelectorAll('article.card')];
  const cid = c => { const k = c.querySelector('[data-k]'); return k ? k.dataset.k : '"' + (c.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50) + '"'; };
  cards.forEach(c => { const t = (c.innerText || '');
    if (/\b(?:the )?(?:diagram|figure|graph|grid|picture|image)\b(?: (?:below|above|shown|opposite))|\bshown (?:below|opposite|above)\b|\bFigure \d/i.test(t) && !c.querySelector('img, svg, canvas, object, iframe, figure') && !(/\bFigure \d+:?\s/i.test(t) && c.querySelector('table')))  /* (a figure that is a table of data, read as its rows: AQA 7131 June 2023 Paper 2 Q2's "Figure 2: BB financial data", whole as a table) */
      say('missing-diagram', cid(c) + ' ' + t.replace(/\s+/g, ' ').slice(0, 140)); });
  /* TAGS: in the Finder's step order; none every card shares */
  /* the order the Finder itself asks in on this screen (js/shell.js stepOrder_, which a card's tags follow: cardSplit_ by pathSteps_), else the steps' list */
  /* the order the person was asked in: the path's own steps as the address holds them ("Does not matter" ones too), then the rest as the Finder
     asks (js/shell.js stepOrder_), else the steps' list */
  let order = o.order; try { if (typeof stepOrder_ === 'function') { order = {}; let i = 0;
    new URLSearchParams(String(location.hash || '').slice(1)).forEach((v, k) => { if (!(k in order)) order[k] = i++; });
    stepOrder_().forEach(f => { if (!(f.detail in order)) order[f.detail] = i++; }); } } catch (e) { order = o.order; }
  const tagsOf = c => [...c.querySelectorAll('.pill[data-f], [data-do="filter"][data-f]')].filter(b => !b.closest('.pair, .ans, [data-toggles]')) /* the score pair (got of out of) is the card's mark, not a tag */.map(b => ({ f: b.dataset.f, v: b.dataset.v != null ? b.dataset.v : (b.innerText || '').trim() }));
  /* within the card's one order (js/shell.js cardRank_: pictures first, when, length, … kinds.json cardOrder), its places come first, the path's order within a place */
  const place = f => { try { return typeof cardRank_ === 'function' ? Math.round(cardRank_(f) * 1000) : 0; } catch (e) { return 0; } };
  cards.forEach(c => { const fs = tagsOf(c).map(t => t.f).filter(f => f in order), ix = fs.map(f => place(f) * 1e6 + order[f]);
    for (let k = 1; k < ix.length; k++) if (ix[k] < ix[k - 1]) { say('tag-order', cid(c) + ': ' + fs.join(' > ')); break; } });
  if (cards.length > 1) { const all = cards.map(c => { const nth = {}; return new Set(tagsOf(c).map(t => { nth[t.f] = (nth[t.f] || 0) + 1; return t.f + (nth[t.f] > 1 ? '#' + nth[t.f] : '') + '=' + t.v; })); }) /* a number's parts by their place (1(8) and 2(1) share no part: live, 23 Dec) */, first = [...all[0]];
    first.filter(k => all.every(s => s.has(k))).forEach(k => say('tag-same', 'every one of ' + cards.length + ' cards says ' + k)); }
  /* LAYOUT */
  const de = document.documentElement; if (de.scrollWidth > W + 1) say('overflow', 'the page is ' + de.scrollWidth + ' px wide at ' + W);
  const scrollsX = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(s.overflowX)) return true; } return false; };
  [...S.querySelectorAll('button, a, .pill, img, svg, article.card, p')].forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return;
    if ((r.right > W + 1 || r.left < -1) && !scrollsX(e)) say('overflow', e.tagName.toLowerCase() + ' "' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40) + '" spans ' + Math.round(r.left) + '..' + Math.round(r.right) + ' at ' + W); });
  const taps = [...S.querySelectorAll('button, a[href], [data-do]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; });
  const stuck = e => { for (let a = e; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === 'sticky' || p === 'fixed') return true; } return false; };
  taps.sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top); const R = taps.map(e => e.getBoundingClientRect());
  for (let a = 0; a < taps.length; a++) { const r = R[a];
    /* UNDER 24 PX, AND CROWDED (WCAG 2.2 target size, with its spacing exception): a 24 px circle on its centre meets another target, or another small one's circle */
    const small = x => x.width < 24 || x.height < 24, cx = x => [(x.left + x.right) / 2, (x.top + x.bottom) / 2];
    if (small(r)) { const [x, y] = cx(r); const hit = R.findIndex((q, b) => { if (b === a || q.top > r.bottom + 24 || q.bottom < r.top - 24 || taps[a].contains(taps[b]) || taps[b].contains(taps[a])) return false;
        if (stuck(taps[a]) !== stuck(taps[b])) return false; if (small(q)) { const [u, v] = cx(q); return Math.hypot(u - x, v - y) < 24; } const dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom); return Math.hypot(dx, dy) < 12; });
      if (hit !== -1) say('small-tap', '"' + (taps[a].innerText || '').trim().slice(0, 30) + '" is ' + Math.round(r.width) + 'x' + Math.round(r.height) + ', crowded by "' + (taps[hit].innerText || '').trim().slice(0, 30) + '"'); }
    for (let b = a + 1; b < taps.length && R[b].top < r.bottom; b++) { const q = R[b]; if (taps[a].contains(taps[b]) || taps[b].contains(taps[a]) || stuck(taps[a]) !== stuck(taps[b])) continue; /* the sticky path row over what scrolls under it is by design */
      const ix = Math.min(r.right, q.right) - Math.max(r.left, q.left), iy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      if (ix > 2 && iy > 2) say('overlap', '"' + (taps[a].innerText || '').trim().slice(0, 30) + '" and "' + (taps[b].innerText || '').trim().slice(0, 30) + '" overlap ' + Math.round(ix) + 'x' + Math.round(iy)); } }
  /* THE SITE'S OWN WORDS, NOT ITS CODE: a step, tag or button saying a key (snake_case, camelCase) a person never wrote */
  { const m = /(?:^|[\s·(])((?:[a-z]+_[a-z0-9_]+)|(?:[a-z]{2,}[A-Z][a-z]+[A-Za-z]*))(?=$|[\s·),.:])/.exec(own); if (m) say('raw-key', JSON.stringify(m[1]) + ' in "' + near(own, m.index) + '"'); }
  /* ENGLISH UNDER ANOTHER LANGUAGE (the phone set to pt-BR): the site's own words (steps, tags, buttons) in English. Words no language
     changes (a record's own title, quoted under a card) are not in `own` */
  if (!/^en/i.test(document.documentElement.lang || 'en')) {
    const steps = [...S.querySelectorAll('[data-do="card-tool"], [data-any], [placeholder]')] /* the site's own words only: a step's choices are records' names ("Paper 1: Marketing, People and …"), said as their source wrote them */.map(e => ((e.innerText || '') + ' ' + (e.getAttribute('placeholder') || '')).trim()).join(' · ');
    const m = /(?:^|[^-])\b(does not matter|answer|answers|questions?|choose|sign in|mark scheme|show|hide|read aloud|draw|tasks?|people|places|lessons?|subject|level|any)\b/i.exec(steps);
    if (m) say('english-shown', JSON.stringify(m[1]) + ' under ' + document.documentElement.lang + ' in "' + near(steps, m.index) + '"'); }
  /* A CARD WITH NOTHING IN IT: not even a name or title (a person who made only their name public shows a name and Share: by design) */
  S.querySelectorAll('article.card').forEach(c => { const tools = [...c.querySelectorAll('[data-do="card-tool"]')].map(b => (b.innerText || '').replace(/\s+/g, ''));
    const t = tools.reduce((a, w) => a.replace(w, ''), (c.innerText || '').replace(/\s+/g, ''));
    if (!t && !c.querySelector('img, svg, canvas, input, textarea, iframe, video')) say('empty-card', 'a card with no name or title: ' + (c.innerText || '').replace(/\s+/g, ' ')); });
  return out;
}

async function run() {
  const { chromium } = require('playwright');
  let base, SB = null;
  if (LIVE) base = BASE_LIVE.replace(/\/$/, '');
  else { SB = require('./lib/site-browser.js'); base = await SB.serve(); }
  const br = await chromium.launch();
  /* a file asked on the chance it exists (a Finder path file, data/q/path/: js/learn.js learnPathView_ falls back), or the browser's own icon ask */
  const NOT_A_FAULT_URL = /favicon|\/data\/q\/path\/|google-analytics|googletagmanager/;
  const stats = []; let refused = 0; const NOSEND = new WeakSet(); /* the requests the sweep itself refused (live, read only) */
  const PHONE = (() => { const d = Object.assign({}, require('playwright').devices['iPhone 13']); delete d.defaultBrowserType; return d; })(); /* the owner's phone */
  for (const who of WHO) for (const width of WIDTHS) for (const lang of LANGS) {
    RUN_T0 = Date.now();
    const user = who === 'guest' || LIVE ? null : require('./fixtures/made-up.js').USERS[who];
    const ctx = await br.newContext(Object.assign(width === PHONE.viewport.width ? Object.assign({}, PHONE) : { viewport: { width, height: width < 600 ? 844 : 900 } }, { locale: lang, reducedMotion: 'reduce', serviceWorkers: 'block' }));
    let answered = 0;
    const seenAddr = new Set(), seenFp = new Set(), seenCard = new Set(); let states = 0, cards = 0, taps = 0, looked = 0; const slow = [];
    /* THE WORK: addresses still to walk, shared by the pages (--workers); a page walks from one depth first, and hands each choice of a step
       shallower than SPLIT to the queue (tapped, timed and looked at first), so the pages share the tree */
    const queue = FROM.length ? FROM.map(at => ({ at: at.startsWith('#') ? at : '#' + at, depth: 0 })) : [{ at: '#', depth: 0 }]; /* --from: start at these addresses (a road a fault was seen on), else home */ let busy = 0, order = null;
    const worker = async () => {
    const pg = await ctx.newPage();
    let where = '(home)'; const inflight = new Set();
    pg.on('request', r => inflight.add(r)); pg.on('requestfinished', r => inflight.delete(r));
    pg.on('requestfailed', r => { inflight.delete(r); if (NOSEND.has(r)) return; const u = r.url(); if (!NOT_A_FAULT_URL.test(u)) fault('request-failed', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + where, u.replace(base, '') + ' ' + (r.failure() || {}).errorText); });
    pg.on('response', r => { if (r.status() >= 400 && !NOT_A_FAULT_URL.test(r.url())) fault('request-failed', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + where, r.status() + ' ' + r.url().replace(base, '')); });
    pg.on('pageerror', e => /^bundle \w+ under page \w+/.test(e.message) ? null /* the build-stamp guard, thrown on purpose mid-deploy (an old page meeting a new bundle) */ : fault('page-error', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + where, e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fault('console-error', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + where, m.text()); });
    if (!LIVE) {
      const body = SB.shaped(SB.PAYLOAD(), user);
      await pg.addInitScript(u => { try { localStorage.clear(); if (u) localStorage.setItem('familyUser', JSON.stringify(u)); } catch (e) { /* storage blocked */ } }, user);
      /* EVERY CARD MEASURED AS IT IS DRAWN (css/030-card.css draws a card off screen only as it nears: unmeasured, it reads as empty and
         its tags as overlapping at no size): the sweep looks at each card as a reader scrolled to it would see it */
      await pg.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'article.card { content-visibility: visible !important; }'; document.head.appendChild(st); }); });
      await pg.addInitScript(n => { const R = Date; class H extends R { constructor(...a) { if (a.length) super(...a); else super(n); } static now() { return n; } } window.Date = H; }, SB.NOW);
      await pg.route('**://script.google.com/**', async r => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* a GET */ }
        const a = SB.fixtureAnswer ? SB.fixtureAnswer(q, user) : null; r.fulfill({ status: 200, contentType: 'application/json', body: a ? JSON.stringify(a) : body }); });
    } else {
      /* READ ONLY: any write the page tries is refused here, never sent */
      /* READ ONLY: a GET, or a task `get`/`fetch` (the library's words), goes; anything else (a save, sign-in, the page's own clientError report) is
         refused here, never sent, so the sweep writes nothing to the owner's Ledger or logs */
      await pg.route('**://script.google.com/**', r => { const q = r.request(); if (q.method() === 'GET') return r.continue(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) { b = {}; }
        if (b.action === 'task' && (b.door === 'get' || b.door === 'fetch') && !b.what) return r.continue();
        if (b.action === 'task' && b.door === 'mark') return r.continue(); /* marking reads the scheme and writes nothing (backend post-marks.gs) */
        if (who !== 'guest' && (b.action === 'verifyLogin' || /^get/i.test(String(b.action || '')))) return r.continue(); /* signed in: the sign-in and its reads go; still no write */ refused++; NOSEND.add(q); return r.abort(); });
    }
    /* settled: nothing in flight and the screen unchanged for 250 ms */
    const settle = async (ms) => { const t = Date.now(); let last = null, still = Date.now();
      for (;;) { const h = await pg.evaluate(() => { const s = document.getElementById('s-stuff'); return s ? s.innerHTML.length + ':' + s.getAttribute('data-addr') + ':' + s.childElementCount : ''; }).catch(() => '');
        if (h !== last || inflight.size) { last = h; still = Date.now(); } else if (Date.now() - still >= 250) return true;
        if (Date.now() - t > (ms || 20000)) return false; await pg.waitForTimeout(50); } };
    await pg.addInitScript(() => { document.addEventListener('pointerdown', () => { window.__t0 = performance.now(); window.__t1 = 0;
      const s = document.getElementById('s-stuff'); if (!s) return; const mo = new MutationObserver(() => { if (!window.__t1) requestAnimationFrame(() => { window.__t1 = window.__t1 || performance.now(); }); mo.disconnect(); }); mo.observe(s, { childList: true, subtree: true, attributes: true, characterData: true }); }, true); });
    /* a fresh load of an address (the first page loads home; each queued address is opened as a person opening that link would) */
    const open = async (at) => { where = at; await pg.goto(base + '/' + (at === '#' ? '' : at), { waitUntil: 'domcontentloaded', timeout: LOAD_MS });
      await pg.waitForFunction(() => document.querySelector('#s-stuff [data-do]'), null, { timeout: LOAD_MS }).catch(() => fault('empty-screen', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(at), 'a fresh load never drew a choice'));
      if (!(await settle(30000))) fault('never-settled', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(at), 'a fresh load never settled');
      if (!order) console.log('sweep: ' + who + '@' + width + ' the page reads ' + (await pg.evaluate(() => JSON.stringify(navigator.languages) + ', site language ' + (typeof lang_ === 'function' ? lang_() : '?')))); /* the phone's language as the page sees it: a walk's faults read with it */
      if (!order) order = await pg.evaluate(() => { const o = {}; try { (TASK_KINDS.steps || []).forEach((s, i) => { if (!(s.detail in o)) o[s.detail] = i; }); } catch (e) { /* no steps */ } return o; }); };
    const addr = () => pg.evaluate(() => location.hash || '#');
    const inspect = async (here) => { where = here; const fs_ = await pg.evaluate(look, { us: US_RE.source, order }).catch(e => [{ cls: 'page-error', what: 'look failed: ' + e.message }]);
      fs_.forEach(f => fault(f.cls, who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(here), f.what)); };
    /* one tap: the element by its attributes, clicked, timed; returns the address reached and whether the screen changed */
    const tap = async (sel, label) => { const before = await pg.evaluate(() => (document.getElementById('s-stuff') || {}).innerHTML || ''); const a0 = await addr();
      const loc = pg.locator(sel).first(); if (!(await loc.count())) return null;
      try { await (TOUCH ? loc.tap({ timeout: 5000 }) : loc.click({ timeout: 5000 })); } catch (e) { fault('dead-tap', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(a0), label + ': not clickable (' + String(e.message).split('\n')[0].slice(0, 120) + ')'); return null; }
      taps++; const ok = await settle(); if (!ok) fault('never-settled', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(a0), 'after ' + label);
      const t = await pg.evaluate(() => window.__t1 && window.__t0 ? window.__t1 - window.__t0 : -1);
      if (t > SLOW_MS) { fault(t > SLOW_MS * 10 ? 'slow-tap-3s' : 'slow-tap', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(a0), label + ' took ' + Math.round(t) + ' ms'); slow.push(t); }
      const a1 = await addr(), after = await pg.evaluate(() => (document.getElementById('s-stuff') || {}).innerHTML || '');
      if (a1 === a0 && after === before) fault('dead-tap', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(a0), label + ' changed nothing');
      /* A CHOICE THAT MOVES THE ADDRESS AND NOTHING ELSE (Inserts › English › GCSE › KS1 drew the same screen, KS1 offered again, without end) */
      else if (a1 !== a0 && after === before && /^[a-zA-Z]+=/.test(label)) fault('no-op-choice', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(a0), label + ' moved the address but drew the same screen');
      return a1; };
    const back = async (to) => { await pg.evaluate(() => history.back()); await settle();
      if ((await addr()) !== to) { await pg.goto(base + '/' + (to === '#' ? '' : to), { waitUntil: 'domcontentloaded' }); await pg.reload({ waitUntil: 'domcontentloaded' }); /* a FRESH load: a goto that changes only the hash keeps the page's memory (an empty door remembered), so it is no fresh load (30 Dec) */ await settle(30000);
        if ((await addr()) !== to) fault('back-lost', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(to), 'back and a fresh load did not return here, at ' + (await addr())); } };
    const walk = async (depth) => {
      const here = await addr(); if (seenAddr.has(here)) return; seenAddr.add(here);
      /* THE SAME SCREEN BY ANOTHER ROAD (a "Does not matter" chain reaches what a named choice reached): the screen is a pure function of what is in
         view, so a screen whose next choices and cards were already walked is looked at, never walked again */
      /* the key: what the address fixes (its named choices, in any order; "Does not matter" fixes nothing), the next choices and the cards. Two
         screens with the same next choices under different sets (question 1 to 12 under each paper) hold different things, so what is fixed is in it */
      const fp = await pg.evaluate(() => { const S = document.getElementById('s-stuff'); if (!S) return '';
        const fixed = [...new URLSearchParams(String(location.hash || '').slice(1))].filter(([, v]) => v !== '∗').map(([k, v]) => k + '=' + v).filter((x, i, a) => a.indexOf(x) === i).sort().join('&'); const rows = [...S.querySelectorAll(':scope > p.chips')].slice(1).filter(p => ![...p.querySelectorAll('button')].some(b => b.getAttribute('aria-pressed') === 'true'));
        return fixed + '#' + rows.map(p => [...p.querySelectorAll('button')].map(b => (b.dataset.f || '') + '=' + (b.dataset.v || b.innerText)).join(',')).join('|') + '#' + [...S.querySelectorAll('article.card')].map(c => (c.innerText || '').replace(/\s+/g, ' ').slice(0, 80)).join('|'); });
      if (seenFp.has(fp)) { await inspect(here); return; } seenFp.add(fp); states++;
      if (states % 100 === 0) console.log('sweep: ' + who + ' @' + width + ' ' + states + ' screens, ' + cards + ' cards, ' + Math.round((Date.now() - T0) / 1000) + ' s'); if (process.env.SWEEP_TRACE) console.log('  ' + depth + ' ' + decodeURIComponent(here).slice(0, 200));
      await inspect(here);
      /* EVERY CARD IN VIEW: looked at above (its words, picture, tags); once per card (by its key) its tools are each tapped on and off again
         (Readable, Drawable, Speakable; Shareable too on the local build), so a tool that throws or does nothing is found */
      const cs = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map((c, i) => ({ i, id: (c.querySelector('[data-k]') || {}).dataset ? c.querySelector('[data-k]').dataset.k : (c.innerText || '').replace(/\s+/g, ' ').slice(0, 80) })));
      for (const c of cs) { if (seenCard.has(c.id)) continue; seenCard.add(c.id); cards++;
        /* AN ANSWER TYPED AND SENT (--answers): the card's own answer box filled, Enter pressed, as he would; its tags must then change (the mark
           shown). A box that takes nothing, an Enter that does nothing, a mark that never comes: mark-still */
        if (answered < ANSWERS && /^q:/.test(String(c.id)) && !overBudget()) { /* a question card (a tool's box, a calculator, is no answer) */ const card = pg.locator('#s-stuff article.card').nth(c.i), box = card.locator('form input[type="text"], form input:not([type]), form textarea').first();
          if (await box.count().catch(() => 0)) { answered++; const W = who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(here);
            const tagsOf = () => pg.evaluate(k => { const b = document.querySelector('#s-stuff [data-k="' + k + '"]'), c = b && b.closest('article.card'); return c ? [...c.querySelectorAll('.chips')].map(x => x.innerText).join('|') : null; }, String(c.id).replace(/"/g, '\\"'));
            const t0 = await tagsOf();
            try { await box.fill('1'); await box.press('Enter'); await settle();
              let t1 = await tagsOf(); if (t1 === t0) { await settle(); t1 = await tagsOf(); } /* the server's mark comes back once its call settles */
              if (t1 === t0) fault('mark-still', W, 'answered "1" + Enter on ' + c.id + ': its tags did not change (' + String(t0).replace(/\s+/g, ' ') + ')');
              await inspect(here); } catch (e) { fault('dead-tap', W, 'answer box on ' + c.id + ': ' + String(e.message).split('\n')[0]); } } }
        if (cards > CARD_TOOLS || overBudget()) continue;
        const tools = await pg.evaluate(i => { const c = document.querySelectorAll('#s-stuff article.card')[i]; return c ? [...c.querySelectorAll('[data-do="card-tool"]')].map(b => b.dataset.t) : []; }, c.i);
        for (const t of tools) { if ((LIVE && t === 'share') || t === 'signout' || t === 'send' /* Send hands the phone's own share sheet the card (js/learn.js sendTap_): nothing on the page is meant to change */) continue; if (SKIP_TOOL.some(([st, re]) => st === t && re.test(String(c.id)))) continue; /* --skip-tool: a tool whose fault is already with its owner, so the budget covers every screen */ /* Sign out is no toggle: tapped, the account (and its card's tags) are gone, so the walk cannot tap it off */
          const sel = '#s-stuff article.card [data-do="card-tool"][data-t="' + t + '"][data-k="' + String(c.id).replace(/"/g, '\\"').replace(/^q:/, 'task:q:') + '"]';
          if (!(await pg.locator(sel).count())) continue;
          const st = () => pg.locator(sel).first().getAttribute('aria-pressed');
          const was = await st(); await tap(sel, 'card tool ' + t + ' on ' + c.id); const now = await st();
          if (now === was) fault('dead-tap', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(here), 'card tool ' + t + ' on ' + c.id + ' did not toggle');
          if (now !== was && (await pg.locator(sel).count())) await tap(sel, 'card tool ' + t + ' off on ' + c.id); } }
      if (depth >= DEPTH || states >= MAX || overBudget()) return;
      /* THE NEXT STEP'S CHOICES: the last chips row that holds unpressed filter buttons */
      let ch = await pg.evaluate(() => { const rows = [...document.querySelectorAll('#s-stuff > p.chips')].filter(p => [...p.querySelectorAll('button[data-do="filter"]')].some(b => b.getAttribute('aria-pressed') !== 'true'));
        const p = rows[rows.length - 1]; return p ? [...p.querySelectorAll('button[data-do="filter"]')].filter(b => b.getAttribute('aria-pressed') !== 'true').map(b => ({ f: b.dataset.f, v: b.dataset.v, t: (b.innerText || '').trim() })) : []; });
      ch = ch.filter(c => c.v !== '∗').concat(ch.filter(c => c.v === '∗')); /* named choices first, "Does not matter" (the widest screen) last */
      if (SAMPLE && ch.length > SAMPLE) { const any = ch.filter(c => c.v === '∗'), rest = ch.filter(c => c.v !== '∗'), pick = []; while (pick.length < SAMPLE - any.length && rest.length) pick.push(rest.splice(rnd(rest.length), 1)[0]); ch = any.concat(pick); }
      for (const c of ch) { if (states >= MAX || overBudget()) return;
        const sel = '#s-stuff > p.chips button[data-do="filter"][data-f="' + c.f.replace(/"/g, '\\"') + '"][data-v="' + String(c.v).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]:not([aria-pressed="true"])';
        const a1 = await tap(sel, c.f + '=' + c.t); if (a1 === null) continue;
        if (a1 === here) continue;
        { const ps = [...new URLSearchParams(decodeURIComponent(a1).slice(1))].map(([k, v]) => k + '=' + v); if (new Set(ps).size < ps.length) { await inspect(a1); await back(here); continue; } } /* a choice again: said (choice-again), never walked (it would loop) */
        /* "DOES NOT MATTER" TWICE OVER IS LOOKED AT, NOT WALKED (--any, default 1): each such answer multiplies every road below it, and what it
           shows is what the named roads show together; a road with more than ANY of them has its screen looked at, and is not walked further */
        if (anyIn(a1) > ANY) { if (!seenAddr.has(a1)) { seenAddr.add(a1); looked++; await inspect(a1); } await back(here); continue; }
        if (depth < SPLIT && WORKERS > 1) { if (!seenAddr.has(a1)) queue.push({ at: a1, depth: depth + 1 }); await back(here); }
        else { await walk(depth + 1); await back(here); } } };
    for (;;) { if (overBudget() || states >= MAX) break; /* the budget spent: the queue is left, said by "(budget reached)" */
      if (!queue.length) { if (!busy) break; await pg.waitForTimeout(200); continue; }
      const j = queue.shift(); if (seenAddr.has(j.at)) continue; busy++;
      try { await open(j.at); if ((await addr()) !== j.at) fault('back-lost', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(j.at), 'a fresh load of the address came to ' + decodeURIComponent(await addr()));
        await walk(j.depth); } catch (e) { fault('page-error', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang) + ' ' + decodeURIComponent(j.at), 'the walk failed here: ' + String(e.message).split('\n')[0]); }
      busy--; }
    await pg.close(); };
    if (LIVE && who !== 'guest') { /* SIGN IN ONCE, as a person does: the Sign in card under Person, "handle PIN", Enter; the context keeps it */
      const pg = await ctx.newPage(); await pg.route('**://script.google.com/**', r => { let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) { b = {}; }
        return r.request().method() === 'GET' || b.action === 'verifyLogin' || (b.action === 'task' && !b.what && /^(get|fetch)$/.test(b.door)) || /^get/i.test(String(b.action || '')) ? r.continue() : r.abort(); });
      /* PERSON IN THE PHONE'S WORDS (live walk, 25 Dec: under pt-BR #type=Person opened the home, the address holding "Pessoa", so no Sign in card was there) */
      await pg.goto(base + '/', { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => typeof kindSay_ === 'function').catch(() => {});
      await pg.evaluate(() => { location.hash = '#' + new URLSearchParams({ type: kindSay_({ kind: 'person' }) }).toString(); });
      await pg.waitForFunction(() => typeof SIGN === 'object' && document.querySelector('#s-stuff input, #s-stuff textarea'), null, { timeout: LOAD_MS }).catch(() => {});
      /* THE SIGN IN CARD UNDER PERSON'S STEPS (live 26 Dec: a capacity step came first): "Does not matter" tapped, as a person would, until the card is there */
      for (let k = 0; k < SIGN_STEPS_MAX && !(await pg.locator('#s-stuff .card', { hasText: /PIN/ }).count()); k++) { const any = pg.locator('#s-stuff > p.chips button[data-any]:not([aria-pressed="true"])').first(); if (!(await any.count())) break; await any.click(); await pg.waitForFunction(() => !document.getElementById('s-stuff').hasAttribute('data-waiting')).catch(() => {}); }
      const sb = pg.locator('#s-stuff .card', { hasText: /PIN/ }).locator('input, textarea').first(), ok = await sb.count().then(n => n > 0, () => false); /* the card whose words say how: a handle and a PIN */
      if (ok) { await sb.fill(LIVE_SIGN(who)); await sb.press('Enter'); }
      const inn = ok && await pg.waitForFunction(() => typeof USER === 'object' && USER && USER.handle, null, { timeout: 45000 }).then(() => true, () => false);
      if (!inn) fault('sign-in-failed', who + '@' + width + (lang === 'en-GB' ? '' : '/' + lang), 'the live Sign in card did not sign the test account in'); await pg.close(); }
    await Promise.all(Array.from({ length: WORKERS }, worker));
    stats.push({ who, width, states, looked, cards, taps, left: queue.length, full: !overBudget() && states < MAX, slowest: slow.length ? Math.round(Math.max(...slow)) : 0 });
    console.log('sweep: ' + who + ' @' + width + ': ' + states + ' screens walked, ' + looked + ' more looked at, ' + cards + ' cards, ' + taps + ' taps' + (overBudget() ? ' (budget reached, ' + queue.length + ' addresses left unwalked)' : '') + (states >= MAX ? ' (max reached)' : ''));
    await ctx.close();
  }
  await br.close(); if (SB && SB.closeAll) SB.closeAll();
  const classes = Object.keys(FAULTS).sort((a, b) => FAULTS[b].n - FAULTS[a].n);
  console.log('sweep: seed ' + SEED0 + (LIVE ? ', live ' + base + ' (' + refused + ' write(s) refused, never sent)' : ', local build') + ', ' + ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  if (!classes.length) console.log('sweep: no faults');
  classes.forEach(c => { console.log('sweep: FAULT ' + c + ' x' + FAULTS[c].n); FAULTS[c].ex.forEach(e => console.log('    ' + e.where + ' :: ' + e.what)); });
  const J = arg('--json'); if (J) fs.writeFileSync(J, JSON.stringify({ seed: SEED0, live: LIVE, stats, faults: Object.fromEntries(classes.map(c => [c, { n: FAULTS[c].n, ex: FAULTS[c].ex }])) }, null, 1));
  const fresh = classes.filter(c => !/\(known: /.test(c));
  if (has('--full')) KNOWN.filter(k => !k.hits && k.cls !== 'built-words' && k.cls !== 'slow-tap') /* built-words is the build check's; a slow tap depends on the machine */.forEach(k => console.log('sweep: known fault no longer seen (take it out of tools/sweep-known.json): ' + k.cls + ' /' + k.match + '/'));
  if (fresh.length) console.log('sweep: ' + fresh.length + ' fault class(es) nobody has written down: ' + fresh.join(', '));
  process.exit(fresh.length && !has('--report-only') ? 1 : 0);
}
if (require.main === module) run().catch(e => { console.error('sweep: ' + (e && e.stack || e)); process.exit(2); });
module.exports = { look, US_RE };
