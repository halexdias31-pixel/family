/* @family. — js/view.js THE ONE VIEW RULE (root plan, 1 Dec): every menu is Find's one question, asked by `nextSteps` — every detail that
   splits what is left, one row per end — and every record's card part not drawn by its kind is its detail, shown as `sees_` allows
   (access.js). Names come from the schema and words. because: word:derive (least work: a copy is work that helps nobody) */

/* ONE MAKER OF WORDS (site.form, owner 4 Dec): every word, name, time, number, mark and label the site shows passes through say_ and nothing
   else: a string is itself, made safe; { w, vars } is that word of words.json (text_); { fact } a fact's own word (W_); { status } a mark's
   word; { when, opts } a time (fmtWhen_); { money } a sum (fmtMoney_); a number in the reader's own digits. tools/checks/one-text.js proves no
   other code calls these. because: site.form+should.word */
/* TEXT: begin */
/* ONE FORMATTER PER PLACE (a paint said "of 3" for every record, building a number formatter each time: 2.5 s a page): Intl's formatters are
   kept by their locale (and unit), made once. because: world:standards */
const SAY_FMT_ = new Map();
const sayFmt_ = (loc, unit) => { const k = loc + '|' + (unit || ''); let f = SAY_FMT_.get(k);
  if (!f) { f = unit ? new Intl.NumberFormat(loc, { style: 'unit', unit, maximumFractionDigits: 2 }) : new Intl.NumberFormat(loc); SAY_FMT_.set(k, f); } return f; };
const sayRaw_ = v => v == null ? '' : typeof v === 'number' ? sayFmt_(locale_()).format(v) : typeof v !== 'object' ? sayTidy_(v)
  : Array.isArray(v) ? v.map(sayRaw_).join('') : v.w ? text_(v.w, v.vars && Object.fromEntries(Object.entries(v.vars).map(([k, x]) => [k, sayRaw_(x)])))
  : v.fact ? W_(v.fact) : v.status ? statusWord_(v.status) : v.when != null ? fmtWhen_(v.when, v.opts) : v.money != null ? fmtMoney_(v.money) : v.unit ? sayUnit_(v.num, v.unit) : '';
/* A NUMBER IN ITS UNIT ({ num, unit }: a CLDR simple unit, settings.json `units`), in the place's words; a unit Intl lacks, the number alone. because: world:standards */
const sayUnit_ = (n, u) => { try { return sayFmt_(locale_(), u).format(n); } catch (e) { return sayFmt_(locale_()).format(n); } };
/* ONE FORMAT OF SHOWN WORDS (owner, 4 Dec phone: "everything|A ∩ B — …", "P6 Sets, …", "Venn Diagrams & Set Notation"; axioms.json site): every
   stored string said is formatted here, once: no long dash (a term and its meaning are said "term: meaning"), no "&" (its word, "and"), no
   leading code ("P6 ", "Q3 "), and a name written in title case said in sentence case (a word the curriculum writes in small letters is small;
   a proper name, which it never writes so, keeps its capital: js/shared.js PLAIN, tools/plain-words.js). A list detail ("a|b|c") is never one
   string: a work's title (WORK_TITLES_, every `w_work` the library holds: The Sign of Four) keeps its published case. sayLines_ makes it a line per task, and pill_ splits a raw string that holds the separator. because: site.form+should.word */
const SAY_SEP_ = '|';
/* A NAME IS SAID AS ITS SOURCE WROTE IT (owner, 13 Dec: "investigating small Business", "health and Performance"): never recased at display. tools/checks/no-recase.js */
/* A SOURCE'S PUBLISHED NAME (js/shared.js SOURCE_NAMES, tools/source-names.js) is said exactly as it publishes it: never recased, its "&" kept. because: should.word */
const sayPublished_ = s => typeof SOURCE_NAMES === 'object' && Object.values(SOURCE_NAMES).indexOf(String(s)) !== -1;
const sayTidy_ = s => sayPublished_(s) ? String(s) : (String(s).replace(/^[A-Z]{1,2}\d+[a-z]?\s+(?=[A-Za-z])/, m => (typeof SCHOOL_STAGES !== 'undefined' && SCHOOL_STAGES.indexOf(m.trim()) !== -1 ? m : '')) /* a key stage is a word, never a code (build sweep, 23 Dec: KS1 Maths and KS2 Maths both said Maths) */.replace(/\s+\u2014\s+/g, ': ').replace(/\s*\u2014\s*/g, ', ') /* every name: because: site.form */
  .replace(/\s*&\s*(?!#?\w+;)/g, ' and ') /* an entity (&#x27;) is never a word */.replace(/\s{2,}/g, ' ')); /* every name: because: site.form */
/* A LIST DETAIL AS ITS LINES: each task one formatted line (newlines and the separator both end a task). */
const sayLines_ = v => String(v == null ? '' : v).split(/\n+|\|/).map(t => t.trim()).filter(Boolean).map(sayTidy_);
const say_ = v => esc(sayRaw_(v));
/* TEXT: end */

/* ONE MAKER OF PILLS (site.form, owner 4 Dec: "every part the site shows is made by one maker of pills, in one layout, with one set of looks"):
   pill_(is, o) is the one place visible markup is made. `is` names the part (a choice, a said pill, a typed place, a reading, a figure, a
   table, a entry, a row, a card ...) and that alone sets its element and its look; o.text goes through say_, o.html is parts this maker already
   made (or a record's own markup made safe by safeHtml_), o.do/o.data/o.on/o.attrs its data. tools/checks/one-pill.js proves no other code makes
   an element or sets a class or a style. (pills) because: site.form */
/* PILL: begin */
const PILL_IS_ = { pending: ['span', { class: ['pill', 'pending'], 'aria-hidden': 'true' }], choice: ['button'], send: ['button', { type: 'submit' }], said: ['span', { class: 'pill' }], mark: ['button', { class: ['pill', 'logo'] }] /* the brand pill: tapped, home (shell.js `home`) */,
  name: ['input', { class: 'sign-box', type: 'text', autocomplete: 'username', enterkeyhint: 'go' }], lang: ['button', { class: 'lang-pick' }],
  box: ['input', { class: 'ans-box', type: 'text' }], 'long-box': ['textarea', { class: 'ans-box', rows: '1' }], answer: ['div', { class: 'ans' }], key: ['div', { class: 'ans-key' }], under: ['div', { class: 'ans-fig' }], go: ['a'], /* the pills. because: site.form */
  typed: ['input', { type: 'text' }], hidden: ['input', { type: 'hidden' }], /* the pills. because: site.form */
  reading: ['div', { class: 'words' }], figure: ['figure', { class: 'words' }], table: ['table'], tr: ['tr'], td: ['td'], line: ['p'], head: ['h3', { class: 'head' }], list: ['ul'], item: ['li'], time: ['time'], /* the pills. because: site.form */
  row: ['p', { class: 'chips' }], pair: ['span', { class: 'pair' }], /* tags that read as one (a mark and its "of N"): never apart, css .pair */ card: ['article', { class: 'card' }], form: ['form', { class: 'act' }], /* the pills. because: site.form */
  body: ['div'], photo: ['span', { class: 'face-photo', 'aria-hidden': 'true' }], picture: ['a', { class: ['pill', 'face-photo'], target: '_blank', rel: 'noopener' }], /* a picture tag: tapped, full size (shell.js cardPicTag_) */ title: ['p', { class: 'item' }], 'name-tag': ['span', { class: ['pill', 'name'] }], ring: ['span', { class: ['pill', 'ring'], 'aria-hidden': 'true' }], 'ring-do': ['button', { class: 'ring' }], day: ['p', { class: 'day' }], 'day-name': ['span'], 'day-side': ['span'], /* the one card's parts (taskCardOf_). because: site.form */
  play: ['a', { class: 'play', target: '_blank', rel: 'noopener' }], /* a file's picture; a tap plays it in its own player (kinds.json card `play`: a video task; shell.js playPill_). because: site.form */
  draw: ['div', { class: 'ans-draw' }], 'draw-on': ['div', { class: ['ans-draw', 'on-fig'] }], pad: ['svg', { class: 'ans-pad', viewBox: '0 0 1000 1000', preserveAspectRatio: 'none', role: 'img' }], stroke: ['polyline'],
  fig: ['svg', { class: 'room-fig', role: 'img', fill: 'none', stroke: 'currentColor' }], rect: ['rect', { 'vector-effect': 'non-scaling-stroke' }], poly: ['polygon', { style: 'fill:var(--bg)', 'vector-effect': 'non-scaling-stroke' }] /* a face hides what is behind it, in the page's own colour */, obj: ['g', { class: 'room-obj', role: 'img', tabindex: '0' }], 'svg-text': ['text'] }; /* a room's isometric view (roomIso_): every object a picture, never words */ /* the pills. because: site.form */
/* WHAT IS NOT READY YET (owner, 13 Dec: every tap answers in the same frame): `n` blank tag outlines, gently pulsing (css .pill.pending), in a
   row of their own, until the real values come; the one placeholder for any value of any kind. tools/checks/pending-one.js. because: should.now */
const pending_ = (n = 8) => pill_('row', { html: Array.from({ length: Math.max(1, n) }, (_, i) => pill_('pending', { text: '\u00a0'.repeat(6 + (i * 7) % 9) /* a tag's own line and a plausible width, each its own */ })) });
function pill_(is, o) {
  o = o || {}; const d = PILL_IS_[is]; if (!d) throw new Error(is);
  const a = Object.assign({}, d[0] === 'button' ? { type: 'button' } : {}, d[1] || {}, o.attrs || {});
  if (o.do) a['data-do'] = o.do;
  Object.keys(o.data || {}).forEach(k => { a['data-' + k] = o.data[k]; });
  if (o.on != null) a['aria-pressed'] = o.on === 'mixed' ? 'mixed' : String(!!o.on); /* part done is half (ARIA mixed). because: owner */
  if (o.label != null) a['aria-label'] = sayRaw_(o.label);
  if (o.hint != null) a.placeholder = sayRaw_(o.hint);
  const at = Object.keys(a).filter(k => a[k] != null && a[k] !== false).map(k => ' ' + k + (a[k] === true ? '' : '="' + esc([].concat(a[k]).join(' ')) + '"')).join('');
  /* a raw list given as one string is never shown as one: its tasks, " · " between. because: site.form */
  const inner = o.html != null ? [].concat(o.html).filter(Boolean).join(o.join == null ? ' ' : o.join)
    : typeof o.text === 'string' && o.text.indexOf(SAY_SEP_) !== -1 ? esc(sayLines_(o.text).join(' \u00b7 ')) : say_(o.text);
  /* THE UNDO BAR (mock-up, 5 Dec): what was done on the left, the bold "Undo" on the right; one pill, two words. because: should.once */
  const bar = a['data-do'] === 'undo' && inner.indexOf(' \u00b7 ') !== -1 ? inner.split(' \u00b7 ').map(t => '<span>' + t + '</span>').join('') : inner;

  /* NO EMPTY PILL, EVER (owner, point 42): a button with no words and no label is not drawn. because: persons (see clearly only what stands out) */
  if (d[0] === 'button' && !String(inner).replace(/<[^>]*>|&nbsp;/g, '').trim() && !a['aria-label']) return '';
  /* A FILE IS PICKED FROM A TAG, NEVER THE BROWSER'S BARE CONTROL (live walk, iPhone 13, 26 Dec: "Choose Files · No file chosen" on the Room
     organiser): an input of type file is a tag saying its own label, the input inside it, hidden (a tap on a label opens its input). tools/checks/file-tag.js */
  if (d[0] === 'input' && a.type === 'file') return '<label class="pill file-pick">' + esc(String(a['aria-label'] || sayRaw_({ w: 'upload' }))) + '<input' + at + ' hidden></label>';
  return '<' + d[0] + at + (bar !== inner ? ' aria-label="' + inner + '"' : '') + (d[0] === 'input' ? '>' : d[0] === 'polyline' ? '/>' : '>' + bar + '</' + d[0] + '>');
}
/* THE ONE CARD (owner, point 20, 5 Dec; 6 Dec: no left slot): one row of pills (its time, its open details), the body
   (its title, then its parts, whole: nothing folds), and a right circle filled as far as it is done (doneShare_: none, half or full). On a
   task, as on a question, the answer is the one way to complete it (Submit "done", learn.js learnSubmit_); the circle only shows. A done card greys; a lesson is
   the site's one colour turned green. No screen has a card of its own. because: should.once+site.form+persons (see clearly only what stands out) */
/* THE ONE BODY (owner, 6 Dec: prayers, readings and question words alike, in full, its structure kept): lines as the source gives them become
   blocks: a line the next goes on from (it starts lower case) is one paragraph with it; a short line with no closing mark, followed by a new
   sentence, is a heading; a numbered text (a Bible) keeps each verse its own numbered line. Pure. tools/checks/one-body.js. because: persons */
const TEXT_END_ = /[.!?:;,)\]"\u201d\u2019]$/;
const textBlocks_ = (lines, numbered) => { const out = []; let cur = null; const a = [].concat(lines || []).map(l => String(l == null ? '' : l).trim());
  a.forEach((l, i) => { const next = a[i + 1] || '';
    if (!l) { cur = null; return; }
    if (numbered) { out.push({ p: (i + 1) + ' ' + l }); return; }
    if (cur) cur.p += ' ' + l;
    else if (!TEXT_END_.test(l) && l.length <= 60 && /^[A-Z]/.test(l) && /^[A-Z]/.test(next)) { out.push({ h: l }); return; }
    else { cur = { p: l }; out.push(cur); }
    if (!/^[a-z]/.test(next)) cur = null; });
  return out; };
/* A TEXT ENDS AT A SENTENCE END (owner, 13 Dec: notes cut mid-word, "cleans", "slee"): a text that stops mid-sentence after a sentence that
   ended is shown to that end; one with no sentence end is shown whole. One rule for every text tag (textBody_, a card's body). tools/checks/card-text.js */
const sentenceEnd_ = t => { const s = String(t == null ? '' : t), m = /[\s\S]*[.!?\u2026]["'\u201d\u2019)\]]*(?=\s|$)/.exec(s); return m && /[^.!?\u2026"'\u201d\u2019)\]\s]\s*$/.test(s) ? m[0] : s; };
const textBody_ = blocks => pill_('reading', { join: '', html: blocks.map((b, i) => (b.h ? pill_('head', { text: b.h }) : pill_('line', { text: i === blocks.length - 1 ? sentenceEnd_(b.p) : b.p }))) });
/* ITS TAGS (owner, 6 Dec: derived from the path): o.tags, small pills on the title line, each a fact said once (shell.js cardTags_). */
const taskCardOf_ = o => { if (o && o.crossed && o.title) o = Object.assign({}, o, { title: '<s>' + o.title + '</s>' }); /* A TICKED ONE-OFF, CROSSED OUT UNTIL MIDNIGHT (owner, 24 Dec; learn.js listRows_): the page's own strike, no look of its own */ const head = [].concat(o.badge ? [o.badge] : [], o.slot ? [o.slot] : [], o.tags || []) /* no code or id on a card (owner, 13 Dec card spec) */.filter(Boolean).map(t => (String(t).charAt(0) === '<' ? t : pill_('said', { text: t }))).filter(t => !o.title || t.replace(/<[^>]*>/g, '').trim() !== String(o.title).replace(/<[^>]*>/g, '').trim()).join(' '), s = /* a fact once: no pill says the title again */ o.done == null ? null : Math.max(0, Math.min(1, Number(o.done) || 0));
  /* ONE RULE FOR EVERY CARD (owner, 13 Dec card spec, owner.json decisions): one row of tags: its picture tag (o.photo, or the icon given, o.pic; none for none), its name tag (bold), then its tags. tools/checks/card-spec.js */
  const plain = o.title ? String(o.title).replace(/<[^>]*>/g, '').trim() : '', pic = o.photo || (o.pic ? pill_('photo', { text: o.pic }) : '') /* NO INVENTED INITIAL (owner, 13 Dec card v4): no picture detail, no picture tag */, name = o.title ? pill_('name-tag', { html: o.title }) : '';
  const ring = ''; /* NO TICK RING, NO DONE LOOK (owner, 7 Dec): the score pills say it (shell.js cardScore_); the answer pill does it */
  /* THE LEFT SLOT (mock-up, 5 Dec): a time, a paper's code, or a question's number said "Q1"; the number's levels and its marks are also pills in the head (owner, 5 Dec). */
  /* NO LEFT SLOT (owner, 6 Dec): a time, a paper's code, a question's place are pills in the one row above the body (o.slot, o.code, o.tags). */
  /* A CARD THAT IS A CHOICE (o.do: a paper in Learn, the demo's screen 3): the whole card is tapped, as a pill is. because: should.once */
  /* A FACE (o.look, o.photo: a kind whose card names a photo, shell.js card_): its photo first, then the one card as every card. */
  return pill_('card', { do: o.do, data: o.data, attrs: { ...(o.look ? { class: ['card', o.look] } : {}), role: o.do ? 'button' : null, tabindex: o.do ? '0' : null }, join: '',
    html: [pill_('body', { join: '', html: [].concat(o.lead || [] /* ITS PICTURES FIRST (owner, 13 Dec card v4: picture, name, … one order) */, [pic || name || head ? pill_('title', { html: [pic, name, head].filter(Boolean).join(' ') }) : '']) /* NO HEADING (owner, 6 Dec): its pill row, then its body, its name (o.title) the body's first line */.concat(o.html || []) }), ring] }); };
/* A FIGURE WHOLE, AND ITS OWN (owner, 20 Dec: a reflection's squared grid not drawn, so it could not be answered): a figure read from a paper
   often draws its grid by a class its own <style> says (stroke, fill), or by a pattern or clip it names by id. The <style> is taken out as unsafe,
   so each of its plain rules is first written onto the parts it names (selectors of tag, .class, #id), as their own style; and every id is made
   the figure's own (a suffix from its content, the references to it too), so two figures on one screen never draw each other's grid, clip or pattern. */
function svgOwn_(svg) {
  const got = new Map(); /* each part's rules in the sheet's order, then its own style last: the later wins, as CSS has it */
  svg.querySelectorAll('style').forEach(st => String(st.textContent || '').replace(/([^{}@]+)\{([^{}]*)\}/g, (m, sel, body) => {
    const decl = body.trim().replace(/;?\s*$/, ''); if (!decl || /url\(\s*['"]?(?!#)|expression|javascript:/i.test(decl)) return m;
    sel.split(',').map(x => x.trim()).filter(x => /^[\w.#\s>-]+$/.test(x)).forEach(x => { try { svg.querySelectorAll(x).forEach(n => got.set(n, (got.get(n) || '') + decl + ';')); } catch (e) { /* a selector this browser does not read is left */ } });
    return m; }));
  got.forEach((d, n) => n.setAttribute('style', d + (n.getAttribute('style') || '')));
  /* A LINE WITH NO STROKE OF ITS OWN IS DRAWN (owner, 21 Dec: a reflection's grid drawn as <line class="grid"> with no stroke showed nothing):
     an SVG line or polyline strokes nothing by default, so one whose own attributes and style name no stroke takes the text's colour; a
     grid's lines lighter, as a paper prints its squares */
  svg.querySelectorAll('line, polyline').forEach(n => { if (n.closest('[stroke]') || /(^|;)\s*stroke\s*:/.test(n.getAttribute('style') || '')) return;
    n.setAttribute('stroke', 'currentColor'); if (n.classList.contains('grid')) n.setAttribute('stroke-opacity', '.35'); });
  const ids = [...svg.querySelectorAll('[id]')].map(n => n.id); if (!ids.length) return;
  const sfx = '-f' + svg.outerHTML.length + '-' + svg.querySelectorAll('*').length /* by its own content: the same figure the same ids each paint, another figure others */, own = new Set(ids), re = /url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g;
  svg.querySelectorAll('[id]').forEach(n => { n.id = n.id + sfx; });
  svg.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => {
    if ((a.name === 'href' || a.name === 'xlink:href') && /^#/.test(a.value) && own.has(a.value.slice(1))) n.setAttribute(a.name, a.value + sfx);
    else if (/url\(/.test(a.value)) n.setAttribute(a.name, a.value.replace(re, (m, q, id) => (own.has(id) ? 'url(#' + id + sfx + ')' : m))); }));
}
/* A FIGURE'S WORDS STAY INSIDE IT (audit walk, 29 Dec: Read › Biology › Bioenergetics, the photosynthesis practical's "bubbles coun" and
   "he lamp; the beaker of water keeps the he", 13 Read leaves in all): a label set in the site's one font runs wider than its figure's author
   measured, past the viewBox, and was cut. Once drawn, a figure whose words reach past its box is given a box that holds them (the figure a
   little smaller, every word whole). A card with a drawing pad open is left as it is: its strokes are in the figure's own box. Words under a
   transform are not measured. tools/checks/svg-fit.js */
function svgFit_(root) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('svg[viewBox]').forEach(s => { const card = s.closest('article') || s.parentElement; if (s.closest('.ans-pad') || (card && card.querySelector('.ans-pad'))) return;
    const v = String(s.getAttribute('viewBox')).trim().split(/[\s,]+/).map(Number); if (v.length !== 4 || v.some(n => !isFinite(n)) || v[2] <= 0 || v[3] <= 0) return;
    const x0 = v[0], y0 = v[1], x1 = v[0] + v[2], y1 = v[1] + v[3]; let a = x0, b = y0, c = x1, d = y1;
    s.querySelectorAll('text').forEach(t => { if (t.closest('[transform]') && s.contains(t.closest('[transform]'))) return; let r = null; try { r = t.getBBox(); } catch (e) { return; }
      if (!r || !(r.width > 0)) return; a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.width); d = Math.max(d, r.y + r.height); });
    if (a < x0 - 0.5 || b < y0 - 0.5 || c > x1 + 0.5 || d > y1 + 0.5) s.setAttribute('viewBox', [a - 2, b, c - a + 4, d - b].map(n => +n.toFixed(1)).join(' ')); });
  if (!svgFit_.font && typeof document === 'object' && document.fonts && document.fonts.status !== 'loaded') { svgFit_.font = true; document.fonts.ready.then(() => svgFit_(root)); } /* once its font is in, measured again */
}
/* A RECORD'S OWN MARKUP, made safe (no script, frame or handler) and its maths set as MathML, to stand inside a pill. because: word:law */
function safeHtml_(h) {
  const t = document.createElement('template');
  t.innerHTML = String(h || '');
  t.content.querySelectorAll('svg').forEach(svgOwn_);
  t.content.querySelectorAll('script,iframe,object,embed,style,link,meta').forEach(n => n.remove());
  t.content.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
  return mathml_(typeof vecHtml_ === 'function' && t.innerHTML.indexOf('\u27ee') !== -1 ? vecHtml_(t.innerHTML) : t.innerHTML); /* its maths drawn as maths (js/shared-typeset.js mathml_), a column vector ⟮a, b⟯ set as one (vecHtml_) */
}
/* A PEN STROKE, drawn while the pen moves (the one part made between screens: the person's own mark as they make it). because: should.grow */
const pillStroke_ = pad => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pad.appendChild(l); return l; };
/* A TYPED PLACE GROWS WITH ITS TEXT where the browser has no field-sizing. because: site.form */
const pillGrow_ = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
/* PILL: end */

/* ONE LAYOUT (site.form, owner 4 Dec): every screen is screen_(path, row, parts): the path's pills, then the one row of next choices (a next
   row only when it has no more area), then the task's parts. A part that is pills only joins the row; ROW_END_ ends one. No other code lays
   out a screen. tools/checks/one-screen.js. (pills) because: site.form */
const ROW_END_ = '\u0000';
const PILLS_ONLY_ = /^(?:\s|<p class="chips">(?:(?!<\/?p\b|<input|<label)[\s\S])*<\/p>|<article class="card"><p class="chips">(?:(?!<\/?p\b)[\s\S])*<\/p><\/article>|<button\b(?:(?!<\/?button\b)[\s\S])*<\/button>|<span class="pill(?: [a-z-]+)*"[^>]*>[^<]*<\/span>)*$/;
const rows_ = parts => { let out = '', row = [];
  const flush = () => { if (row.length) out += pill_('row', { html: row }); row = []; };
  parts.filter(Boolean).flatMap(h => h.split(/(\u0000)/)).filter(Boolean).flatMap(h => h === ROW_END_ ? [h] : /^(?:\s*<p\b[^>]*>(?:(?!<\/?p\b)[\s\S])*<\/p>)+\s*$/.test(h) ? h.match(/<p\b[^>]*>(?:(?!<\/?p\b)[\s\S])*<\/p>/g) : [h])
    .forEach(h => { if (h === ROW_END_) flush(); else if (PILLS_ONLY_.test(h)) row.push(h.replace(/<\/?(?:p|article)\b[^>]*>/g, ' ').trim()); else { flush(); out += h; } });
  flush(); return out; };
const screen_ = (path, row, parts) => rows_([].concat(path, [ROW_END_], row, [ROW_END_], parts));

/* A CARD'S END as a place in should's order (TASK_KINDS.ends); a card of no end comes after every end. because: site.form */
const endAt_ = x => { const ends = TASK_KINDS.ends || [], E = TASK_KINDS.endOf || {}, D = typeof detailRule_ === 'function' && detailRule_(x), e = ends.indexOf(D && D.end != null ? D.end /* a detail's own end (access.js detailRule_) */ : E[libAct_(x)] || E[x.kind]); return e === -1 ? ends.length : e; };
/* EACH ANSWER'S END: the first in should's order of the cards it keeps (at: spelt answer -> end), and how many cards answer at all. because: site.form */
function answerEnds_(tasks, step, endAt) {
  if (ENDS_NOW_ && ENDS_NOW_.has(step)) return ENDS_NOW_.get(step);
  const at = new Map(), held = new Map(); let covered = 0;
  const A = detailAnswers_(tasks, step);
  tasks.forEach((x, i) => { const l = A[i]; if (!l.length) return; covered++; const e = endAt ? endAt[i] : endAt_(x);
    new Set(l.map(spellKey_)).forEach(k => { held.set(k, (held.get(k) || 0) + 1); if (!at.has(k) || e < at.get(k)) at.set(k, e); }); });
  /* AN ANSWER EVERY CARD IN VIEW HOLDS NARROWS NOTHING (sweep, 23 Dec: Info cards › any › KS5 offered GCSE, which every card there also holds;
     choosing it drew the same screen and fell off the path): such an answer is no choice. because: site.form (only what narrows) */
  const every = new Set([...held].filter(([, n]) => n === tasks.length).map(([k]) => k));
  if (ENDS_NOW_) ENDS_NOW_.set(step, { at, covered, every });
  return { at, covered, every };
}
/* EACH DETAIL'S ENDS, KEPT BY PATH under the same key as the next choices (nextStepsLib_), so the warm-up (shell.js nextWarm_) can work them
   out one detail a turn, never holding the page for the whole count; ENDS_NOW_ is the path's while its choices are worked out. */
const NEXT_ENDS_ = new Map(); let ENDS_NOW_ = null;
function nextEndsOf_(path, lib) {
  let e = NEXT_ENDS_.get(path);
  if (!e || !e.key.every((v, i) => v === lib.key[i]) || !sameSrc_(e.src, lib.src)) e = { key: lib.key, src: lib.src, ends: new Map() };
  NEXT_ENDS_.delete(path); NEXT_ENDS_.set(path, e); if (NEXT_ENDS_.size > 12) NEXT_ENDS_.delete(NEXT_ENDS_.keys().next().value);
  return e.ends;
}
/* EVERY NEXT CHOICE AT ONCE (site.form: "after them are all the next tasks they can choose, at once, those for one end in one row ... a row for
   an end that should names before another end is before the row for that other end"; "only choices that make the site show not all"):
   each detail not yet chosen whose answers split what is in view; EACH PILL in the row of its own end (the first, in should's order, of the
   ends of the cards it keeps: TASK_KINDS.ends, tools/kinds.js), the rows in that order, within a row the details in the fixed door order
   (stepOrder_). Returns, for each end, its details with the values they offer. No detail is picked for the person by any score: the site never chooses
   for them, it shows every choice. because: site.form+should.still */
/* WHAT YOU NEED is said on the paper (its name says Calculator) and its questions carry none: as a row it dropped every question (owner, 4 Dec). */
/* A STEP IS A DETAIL'S OWN MEANING, DECLARED ONCE (owner, 8 Dec: "derived, not arbitrary"; no list of detail names here): a detail is never a step
   when its declaration says so (`step: false`: a date, a calculator note), or when its detail names an id the detail does not say in words (a name ending Id/_id, read as it is). because: should.now */
/* A TOPIC OF THE WEB IS A STEP (owner, 22 Dec: topic › subtopic › sub-subtopic, as the web nests), general to specific by the nesting rule. */
const stepNot_ = f => !!f && (f.step === false || (/(^id|Id|_id)$/.test(f.detail) && !(f.read && f.read.by === 'fn')));
/* WHAT IS GOT COMES AFTER WHAT THE TASK IS (owner, 7 Dec): a detail about the viewer's attempt (`attempt`, declared) is asked and said last. */
const attemptLast_ = f => (f && f.attempt ? 1 : 0);
/* A STEP YOUR OWN ANSWERS MAKE IS NEVER PUT BETWEEN YOU AND THE CARDS YOU ARE ANSWERING (owner, 22 Dec: Your mark has Unanswered; a filter
   applies at once): an `attempt` step is asked at a path only if it split the view when the path was reached; an answer there moves the cards'
   marks (a chosen mark keeps or drops them at once) but puts no new step over them. Forgotten once a paint arrives at another path (shell.js
   paint). tools/checks/finder-mark.js */
const ATTEMPT_SEEN_ = new Map(); let ATTEMPT_AT_ = '';
const attemptArrive_ = () => { const b = JSON.stringify(STUFF.base); if (b !== ATTEMPT_AT_) { ATTEMPT_AT_ = b; [...ATTEMPT_SEEN_.keys()].forEach(k => { if (k.slice(k.indexOf('\u0000') + 1) !== b) ATTEMPT_SEEN_.delete(k); }); } }; /* the path arrived at keeps what was seen of it ahead (warmed), every other is forgotten */
const attemptAsked_ = (f, n) => { const k = f.detail + '\u0000' + JSON.stringify(STUFF.filters); if (!ATTEMPT_SEEN_.has(k)) ATTEMPT_SEEN_.set(k, n >= 2); return ATTEMPT_SEEN_.get(k); };
/* A PART UNDER ITS PARENT (`under`, declared): asked once its parent is chosen (a part named on its own, `alone`, once its parent is
   answered "Does not matter" too: any work's books; a question number means nothing without its paper), or once its parent no longer splits what is in view (one paper in view: its questions are the next split). because: site.form (every task has one parent only; its address is
   its parents). Path-walk seed 313289 (14 Dec): Set texts › writing "Does not matter" left book unasked, so the leaf drew every chapter of
   every work (9.8 MB of cards, 38 s of jsdom) and a loaded CI runner never settled. */
const underOpen_ = (f, tasks) => !f.under || STUFF.filters.some(c => c.detail === f.under && (c.value !== ANY_ || f.alone))
  || detailValues(tasks, detailDef_(f.under)).length < 2;
const ROW_NOT_ = /^(true|false|yes|no)$|^https?:|\.pdf$|^\d{4}-\d\d-\d\d|^\d{1,2}\/\d{1,2}\/\d{4}/i;
/* ONCE A PAINT FOR ONE LIST (the row, its one real choice and its rows each asked it again, every detail over every task): the answer for the
   same list on the same path in the same paint is the one already worked out (shell.js DETAIL_PAINT_ counts paints). */
/* A CHOICE WITH NOTHING BEHIND IT IS NO CHOICE (live, 25 Dec, #2997: Bengali › June and Sociology AQA › A-Level offered a value whose rows were
   only papers with no questions; chosen, the screen was empty, the Finder stepped back and offered it again, for ever): a path the empty door
   took back (shell.js paintPath_) is remembered for the visit, and its value is never offered from the path before it. tools/checks/empty-choice.js */
const EMPTY_DOOR_ = new Set();
const doorKey_ = F => (typeof USER === 'object' && USER ? USER.personId || '_me' : '') + JSON.stringify( /* per person: what is behind a door differs once signed in */F.map(c => [c.detail, String(c.value)]));
const doorEmpty_ = F => { const k = doorKey_(F); if (EMPTY_DOOR_.has(k)) return; EMPTY_DOOR_.add(k); const at = JSON.stringify(F.slice(0, -1)); NEXT_STEPS_.at = -1;
  [NEXT_STEPS_LIB_, NEXT_STEPS_BY_N_].forEach(M => [...M.keys()].forEach(k => { if (k === at || k.indexOf(at + '#') === 0) M.delete(k); })); };
const doorOpen_ = (step, v) => !EMPTY_DOOR_.size || !EMPTY_DOOR_.has(doorKey_(STUFF.filters.concat([{ detail: step.detail, value: v }])));
let NEXT_STEPS_ = { at: -1, items: null, out: null };
function nextSteps(items) {
  if (typeof DETAIL_PAINT_ !== 'number') return nextStepsNow_(items); /* no paints to count (a check's own sandbox): asked afresh */
  const path = JSON.stringify(STUFF.filters);
  const n = typeof DETAIL_N_ === 'object' ? DETAIL_N_ : null; /* the counts that order the details are asked too */
  if (NEXT_STEPS_.items === items && NEXT_STEPS_.at === DETAIL_PAINT_ && NEXT_STEPS_.path === path && NEXT_STEPS_.n === n) return NEXT_STEPS_.out;
  const lib = nextStepsLib_(items, path, n);
  const fits = w => !!w && w.key.every((v, i) => v === lib.key[i]) && sameSrc_(w.src, lib.src);
  /* A PATH ASKED OF TWO LISTS (the screen's records, and its real ones without the sign-in card: rowReal_): each kept by its length too, so one
     never throws the other's away (a paused owner's tap found its warmed choices replaced and worked them out again, ~0.5 s) */
  const alt = lib && NEXT_STEPS_BY_N_.get(path + '#' + lib.src.length), was = lib && (fits(NEXT_STEPS_LIB_.get(path)) ? NEXT_STEPS_LIB_.get(path) : fits(alt) ? alt : null);
  if (was) {
    NEXT_STEPS_ = { at: DETAIL_PAINT_, items, path, n, out: was.out }; return was.out; }
  ENDS_NOW_ = lib ? nextEndsOf_(path, lib) : null;
  let out; try { out = nextStepsNow_(items); } finally { ENDS_NOW_ = null; }
  NEXT_STEPS_ = { at: DETAIL_PAINT_, items, path, n, out };
  if (lib) { const e = { key: lib.key, src: lib.src, out }; NEXT_STEPS_LIB_.delete(path); NEXT_STEPS_LIB_.set(path, e);
    if (NEXT_STEPS_LIB_.size > 12) NEXT_STEPS_LIB_.delete(NEXT_STEPS_LIB_.keys().next().value);
    const kn = path + '#' + lib.src.length; NEXT_STEPS_BY_N_.delete(kn); NEXT_STEPS_BY_N_.set(kn, e); if (NEXT_STEPS_BY_N_.size > 24) NEXT_STEPS_BY_N_.delete(NEXT_STEPS_BY_N_.keys().next().value); }
  return out;
}
/* ACROSS PAINTS, FOR THE LIBRARY (live, 9 Dec: a tap on Learn worked the next choices out over ~16,000 questions and 88 details afresh, 1.2-1.5 s
   of a phone's main thread): kept by path (the last 12; shell.js nextWarm_ fills the next taps' while the person reads); while every record in view is a library row (learn.js learnRows_, the same row objects) or a payload row (known by what it says), none a
   Docket task, the path, the viewer,
   the payload rows' words, the counts, the viewer's answers (LEARN.tried) and the minute are all the same, the choices are the ones worked out last time.
   Anything else in view (a Docket, a person, a lesson) is asked afresh each paint, as before. tools/checks/finder-keep.js. because: should.now */
const PAYLOAD_ROW_ = {}; /* a payload row's place in the list; its words are in the key */
const NEXT_STEPS_LIB_ = new Map(), NEXT_STEPS_BY_N_ = new Map(); /* by path, the last 12; and by path and list length, the last 24 */
const sameSrc_ = (a, b) => { if (!a || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const LISTED_SRC_ = new WeakMap(); let STEPS_SAID_ = {};
function nextStepsLib_(items, path, n) {
  if (typeof learnRows_ !== 'function' || typeof recSrc_ !== 'function') return null;
  const rows = learnRows_(); if (!items.length) return null; /* no library in view (the owner's own tasks alone) is kept too: its rows are known by what they say */
  const mine = nextStepsLib_.rows === rows ? nextStepsLib_.set : (nextStepsLib_.set = new Set(rows));
  nextStepsLib_.rows = rows;
  const src = new Array(items.length), other = [];
  const now = typeof tickNow_ === 'function' ? tickNow_() : '', L = typeof tickListed_ === 'function'; /* whether a library row is a listed task, kept with the row for the minute and viewer (a tap asked it of every record) */
  for (let i = 0; i < items.length; i++) { const x = items[i], r = recSrc_(x); if (!r) { src[i] = PAYLOAD_ROW_; other.push(x); continue; } /* a record built from no row (the sign-in card) is known by what it says, as a payload row */
    if (L) { let t = r && typeof r === 'object' ? LISTED_SRC_.get(r) : null; if (!t || t.now !== now || t.u !== USER || t.x !== x) { t = { now, u: USER, x, v: tickListed_(x) }; if (r && typeof r === 'object') LISTED_SRC_.set(r, t); } if (t.v) { src[i] = PAYLOAD_ROW_; other.push(r); continue; } } /* A LISTED TASK (the person's own Docket) IS KNOWN BY WHAT IT SAYS too, with its ticks, held entries and the minute in the key below */
    if (mine.has(r)) src[i] = r; else { src[i] = PAYLOAD_ROW_; other.push(r); } }
  /* A PAYLOAD ROW (an icon, a film) IS KNOWN BY WHAT IT SAYS, never by which copy holds it (live, 9 Dec: a return visit's fresh payload, the same
     rows in new objects, threw the head start away mid-read and the next tap took 1-1.9 s): the same words keep it; a row changed, added or gone
     is a new key. So are the counts and the viewer, by what they say. */
  const decl = STEPS_SAID_.steps === TASK_KINDS.steps && STEPS_SAID_.ends === TASK_KINDS.ends && STEPS_SAID_.n === (TASK_KINDS.steps || []).length + ':' + (TASK_KINDS.ends || []).length ? STEPS_SAID_.s : (STEPS_SAID_ = { steps: TASK_KINDS.steps, ends: TASK_KINDS.ends, n: (TASK_KINDS.steps || []).length + ':' + (TASK_KINDS.ends || []).length, s: JSON.stringify([TASK_KINDS.steps || [], TASK_KINDS.ends || []]) }).s; /* the details as declared, said once while they are the same objects */
  let said = ''; try { said = JSON.stringify([LEARN.tried || {}, other, n || null, typeof USER === 'undefined' ? null : USER, typeof TICK_HOLD === 'object' ? TICK_HOLD : null, typeof ENTRY_HOLD === 'object' ? ENTRY_HOLD : null, now, typeof STUFF_V_ === 'number' ? STUFF_V_ : '', typeof ANS_V_ === 'number' ? ANS_V_ : '']) + decl; /* a tick held, an entry held, the minute (a due time said as how soon), any data written and any answer move it */ /* and the details as declared */ } catch (e) { return null; }
  if (other.length > MEASURE_.keepMax) return null;
  return { src, key: [path, rows, said, Math.floor(Date.now() / MEASURE_.keepMs)] };
}
/* WHAT THE PATH KEEPS, KEPT TOO (live, 9 Dec: after the next choices were kept, a tap's 0.2-0.4 s was mostly kept_ asking each of ~16,000
   records its details again, the Answer pill's words read afresh per record): under the same key as the next choices (nextStepsLib_: the
   library rows themselves, any other row by its words, the answers, the viewer, the minute), by path, the places in the list that the path
   keeps are the ones it kept last time. tools/checks/finder-keep.js. because: should.now */
const KEPT_LIB_ = new Map();
function keptKept_(all) {
  const path = JSON.stringify(STUFF.filters), lib = typeof nextStepsLib_ === 'function' ? nextStepsLib_(all, path, null) : null;
  if (!lib) return kept_(all);
  const was = KEPT_LIB_.get(path);
  if (was && was.key.every((v, i) => v === lib.key[i]) && sameSrc_(was.src, lib.src)) return was.ix.map(i => all[i]);
  const out = kept_(all), at = new Map(all.map((x, i) => [x, i]));
  KEPT_LIB_.delete(path); KEPT_LIB_.set(path, { key: lib.key, src: lib.src, ix: out.map(x => at.get(x)) });
  if (KEPT_LIB_.size > 12) KEPT_LIB_.delete(KEPT_LIB_.keys().next().value);
  return out;
}
function nextStepsNow_(tasks) {
  const asked = STUFF.filters.map(f => f.detail), ends = TASK_KINDS.ends || [], rows = new Map(), aside = new Set(); /* steps with a held-by-all value set aside: one value left is a choice (country-some) */
  /* A PART IS ASKED ONCE ITS PARENT IS CHOSEN (a book once its work, a chapter once its book: details `under`); a parent that some tasks in view
     answer and some do not is a choice too, since choosing it shows not all. because: site.form (every task has one parent only; its address is its parents) */
  const heads = new Set(stepOrder_().map(f => f.under).filter(Boolean));
  /* A DETAIL EVERY CARD ANSWERS is a choice about all that is shown; it is tried on the first, middle and last card before the long count
     (a phone's main thread). Only when none answers all are the others counted. because: site.form */
  /* AN OWN LIST ASKS ONLY ITS OWN (owner, 5 Dec: no subject row on the Docket): while every card is of a kind with `list.order`, only the details its
     own declared steps (and its kind) are asked, derived from the declarations, never listed. because: should.now+persons (a task belongs with the end it was made for) */
  const lk = tasks.length && tasks.every(x => libAct_(x) === (x && x.kind) && ((defOf_(x) || {}).list || {}).order) ? [...new Set(tasks.map(x => x.kind))] : null; /* a folded library row (a task with a library activity) is no list's own */
  /* and a detail the list itself declares (its `list.details`) said through its own reader (a part named as its detail: a task's place, said from its place card; schema.json parts, every record's) */
  const lf = lk && new Set([].concat(...lk.map(k => (((KINDS_()[k] || {}).list || {}).details || []).map(f => f.f))));
  const own = lk && new Set(['type'].concat(...(TASK_KINDS.steps || []).filter(f => (f.kinds || []).some(k => lk.indexOf(k) !== -1) || (f.of === f.detail && lf.has(f.of))).map(f => f.detail)));
  const probe = [0, tasks.length >> 1, tasks.length - 1].map(i => tasks[i]).filter(Boolean), endAt = tasks.map(endAt_);
  /* A DETAIL NO KIND IN VIEW CAN CARRY (its `kinds`, kinds.json; tools/checks/finder-values.js proves no other record answers it) is no choice here, asked of no card */
  const kindsIn = new Set(tasks.map(detailKind_)), none = f => !!f.kinds && !f.kinds.some(k => kindsIn.has(k));
  /* A STEP ONLY FOR THOSE SIGNED IN (live, 26 Dec: a guest on Person was asked "min capacity" before any card, the Sign in card among them): signed out, a detail of kinds that open to no guest (their `audience`), declaring none of its own, is asked of nobody. tools/checks/finder-person.js */
  const guestIn = new Set(USER ? [] : tasks.filter(guestShared_).map(detailKind_)); /* a kind the guest holds a card of here, shared with the guest account (a post, owner 26 Dec), opens to them. tools/checks/posts.js */
  const shut = f => !USER && !f.audience && !!f.kinds && f.kinds.every(k => !guestIn.has(k) && [].concat((KINDS_()[k] || {}).audience || []).indexOf('anyone') === -1);
  /* THE COUNTRY BEFORE ANY STAGE (owner, 26 Dec: key stage is a UK term): while cards in view differ by country and none is chosen, no school
     step (a key stage, an exam, a level) is asked; each country's own are asked once it is (shell.js schoolOwn_). tools/checks/country-stage.js */
  let differ = null; const countryFirst = () => { if (differ === null) { const ks = new Set(); tasks.forEach(x => { const c = curriculumOf_(x).country; if (c && c.length) ks.add(c.join('|')); }); differ = asked.indexOf('country') === -1 && ks.size > 0 && !(ks.size === 1 && STUFF.filters.some(c => !!((SHARED_SETTINGS.curricula || {}).boards || {})[c.value])); /* any country known: it is asked first (schema `first`, owner 27 Dec); (unless a board the path chose already says it, curricula.boards: under AQA every card is the UK's, so its stages come; learn-tap, 27 Dec) */ } return differ; };
  const scan = full => stepOrder_().forEach(step => { if (none(step) || shut(step)) return;
    if (step.school && countryFirst()) return;
    if (step.before && STUFF.filters.some(c => c.detail === step.before && c.value !== ANY_)) return; /* ASKED ONLY BEFORE (`before`, schema.json: a country's view is no choice once a paper is chosen, owner 25 Dec: Brazil under an Edexcel paper). tools/checks/card-no-topic.js */
    if (step.heading /* a detail that orders a list (no heading row, owner 13 Dec) is never a step */ || (own && !own.has(step.detail)) || asked.indexOf(step.detail) !== -1 || (full && stepNot_(step)) || !underOpen_(step, tasks)) return; /* a part only under a REAL parent: "Does not matter" for subject left the options of every subject (Fashion and Textiles, Product Design, Synergy) as Learn's whole row (point 20). because: site.form */
    if (!full && !step.first && probe.some(x => !detailOwn_(step, x).length)) return;
    /* each answer's end: the first in should's order of the cards it keeps; a card of no end puts its answers after every end. because: site.form */
    const { at: at0, covered, every } = answerEnds_(tasks, step, endAt), at = every && every.size ? new Map([...at0].filter(([k]) => !every.has(k))) : at0;
    /* A CHOICE ONLY WHERE IT NARROWS: two answers or more, over more than one card. because: site.form */
    /* A DETAIL ONLY SOME TASKS HOLD (declared `some`: whose it is, owner 9 Dec) is a choice even with one value, while it narrows. */
    const some = step.some && covered && covered < tasks.length;
    const alone = !!(every && every.size) && covered === tasks.length; /* a value held by EVERY card in view, not only by those answering */
    /* A VALUE BESIDE ONE EVERY CARD HOLDS NARROWS ALONE (live walk, 26 Dec: under Maths › @family › KS3 every card is the UK's, so only Brazil was
       left and the country step was dropped as one value: Brazil offered nowhere): with a held-by-all value set aside (`every`), one left is a choice. tools/checks/country-some.js */
    if ((at.size < (alone || step.first ? 1 : 2) && !some && !(heads.has(step.detail) && covered < tasks.length)) || (covered < 2 && !some && !step.first) || (!full && covered < tasks.length && !step.first) || stepWhy_(tasks, step)) return;
    const vals = detailValues(tasks, step).filter(v => !(every && every.has(spellKey_(v)) && !step.first) && doorOpen_(step, v)); if (!vals.length) return;
    if (alone) aside.add(step);
    vals.forEach(v => { const e = at.has(spellKey_(v)) ? at.get(spellKey_(v)) : ends.length, row = rows.get(e) || rows.set(e, []).get(e);
      const last = row[row.length - 1]; if (last && last.step === step) last.values.push(v); else row.push({ step, values: [v] }); });
  });
  scan(!!asked.length); /* nothing chosen: only what every card answers, as before. because: site.form */
  if (!rows.size) scan(true);
  const groups = [...rows.keys()].sort((a, b) => a - b).map(k => Object.assign(rows.get(k), { end: k })); /* ends in should's order. because: site.form */
  /* ONE ROW (owner, 4 Dec; proven on /next/): one detail, the first in the door order (stepOrder_) then the fewest distinct values (2 or more, fewer than the tasks);
     never an id, yes/no, link, date, topic, spec statement or paper title. because: persons (find one by choosing, in turn, what it shares) */
  const by = new Map(); groups.forEach(g => g.forEach(c => (by.get(c.step) || by.set(c.step, []).get(c.step)).push(...c.values)));
  const order = stepOrder_(), rank = f => order.indexOf(f);
  order.forEach(f => { if (f.attempt) attemptAsked_(f, (by.get(f) || []).length); }); /* what each attempt step was at its first look, held */
  const ok = [...by].filter(([f, v]) => !stepNot_(f) && (v.length >= 2 || heads.has(f.detail) || f.some || f.first || aside.has(f)) && (v.length < tasks.length || f.first || f.under || f.attempt || heads.has(f.detail)) && (!f.attempt || attemptAsked_(f, v.length)) /* a value per card is a name, never a step, unless it is a parent of parts or a part itself (declared `under`) */ && !v.some(x => ROW_NOT_.test(x)));
  /* GENERAL BEFORE SPECIFIC, BY NESTING (owner, 7 Dec: subject ⊃ board ⊃ tier ⊃ paper ⊃ question): detail A comes before B when every value of
     B falls inside one value of A among the cards in view (and not the other way round); the first asked is one no other detail holds inside
     one of its values; details that do not nest go by the build order. because: persons (find one by choosing, in turn, what it shares) */
  /* A STEP THAT SPLITS THE CARDS EXACTLY AS ONE ALREADY ON THE PATH ASKS NOTHING NEW (audit, 26 Dec: under Answer › Edexcel, Any exam then
     Any key stage, GCSE being KS4 and A-Level KS5): its groups are that step's groups, renamed, so it is never offered. tools/checks/same-split.js */
  const splitOf_ = f => detailAnswers_(tasks, f).map(l => l.map(spellKey_).sort().join('|'));
  const sameSplit_ = (a, b) => { const ab = new Map(), ba = new Map(); for (let i = 0; i < a.length; i++) { if ((ab.has(a[i]) && ab.get(a[i]) !== b[i]) || (ba.has(b[i]) && ba.get(b[i]) !== a[i])) return false; ab.set(a[i], b[i]); ba.set(b[i], a[i]); } return true; };
  const pathSplits_ = [...new Set(STUFF.filters.map(c => c.detail))].map(d => detailDef_(d)).filter(Boolean).map(splitOf_);
  const holds_ = new Set((TASK_KINDS.steps || []).map(f => f.under).filter(Boolean)); /* a step others are asked under (a set, its questions) is how they are reached: never dropped (path-walk: KS2 Science sets named by their topic) */
  for (let i = ok.length - 1; i >= 0; i--) { if (holds_.has(ok[i][0].detail)) continue; const s = splitOf_(ok[i][0]); if (pathSplits_.some(p => sameSplit_(p, s))) ok.splice(i, 1); }
  const vals = new Map(ok.map(([f]) => [f, detailAnswers_(tasks, f).map(l => new Set(l.map(spellKey_)))]));
  const nests = (A, B) => { const a = vals.get(A), b = vals.get(B), inside = new Map(); let any = false;
    for (let i = 0; i < tasks.length; i++) { if (!b[i].size) continue; if (a[i].size !== 1) return false; const av = [...a[i]][0];
      for (const v of b[i]) { if (inside.has(v) && inside.get(v) !== av) return false; inside.set(v, av); any = true; } }
    return any && new Set(inside.values()).size < inside.size; };
  /* a declared part (`under`) lies inside its parent's values whatever the cards in view show. */
  /* A DETAIL OF EACH PART COMES AFTER ITS WHOLE (owner, 22 Dec: "out of" was asked before the set): a detail that is not itself a whole
     (a parent of parts, declared `under`) and takes more than one value inside most values of an outermost whole (marks inside a set) says a part,
     so it is asked once its whole is chosen. */
  const cov = f => vals.get(f).reduce((n, s) => n + (s.size ? 1 : 0), 0);
  const within = (g, f) => { if (cov(f) === tasks.length && cov(g) < tasks.length) return false; /* a detail every card answers is never a part of a whole some cards lack (task-first) */ const a = vals.get(g), b = vals.get(f), by = new Map();
    for (let i = 0; i < tasks.length; i++) { if (a[i].size !== 1 || !b[i].size) continue; const k = [...a[i]][0], s = by.get(k) || by.set(k, new Set()).get(k); b[i].forEach(v => s.add(v)); }
    const G = [...by.values()], many = G.filter(s => s.size > 1).length, same = G.every(s => s.size === G[0].size && [...s].every(v => G[0].has(v)));
    return many * 2 > by.size && !same; }; /* most of its wholes hold several (two sets of one name in two topics make no topic a part), and not the same ones in every whole (question or mark scheme: a side of every item, a view across them, not a part) */
  /* A PART IS NEVER WIDER THAN ITS WHOLE (live, 25 Dec: under Task the full library put Subject before Read/Answer/Use, since Read and Answer both sit inside most subjects; but tools have no subject, so the category covers more): a detail every card answers is never held behind a whole some cards lack. tools/checks/task-first.js */
  const held = f => ok.some(([g]) => g !== f && (f.under === g.detail || (nests(g, f) && !nests(f, g) && g.under !== f.detail) || (heads.has(g.detail) && !g.under && !heads.has(f.detail) && !f.under && within(g, f))));
  /* THE ONE GENERALITY RULE (owner, 11 Dec: general to specific, one detail per step, no hand-pinned order): of the details that do not nest
     inside another, the first asked is the one that splits the cards in view into the fewest, most even groups covering the most cards:
     first the detail most cards answer, then the fewest groups (owner, 14 Dec: Info cards ask subject before book), then the evenest split (its groups' entropy over the most it could be); a kind, an activity or whose come first only when the cards say so. tools/checks/finder-steps.js. because: persons */
  const split = new Map(ok.map(([f]) => { const n = new Map(); let got = 0; vals.get(f).forEach(s => { if (s.size) got++; s.forEach(v => n.set(v, (n.get(v) || 0) + 1 / s.size)); });
    const p = [...n.values()].map(c => c / (got || 1)), h = -p.reduce((a, q) => a + (q > 0 ? q * Math.log2(q) : 0), 0);
    return [f, { cover: f.some ? 1 : got / (tasks.length || 1) /* A DETAIL ONLY SOME HOLD (`some`: whose it is) SPLITS EVERY CARD, holding it or not (owner, 26 Dec: find your own tasks by Made by: Me, early): it covers all. tools/checks/made-me-first.js */, even: n.size > 1 ? h / Math.log2(n.size) : 0, groups: n.size }]; }));
  const lone = f => (split.get(f).groups === 1 && !f.some && !f.first ? 0 : 1); /* (a `first` step, the country, is shown even alone: owner, 27 Dec) */ /* a step of one option asks nothing: it is passed first (shell.js rowReal_), whoever holds it */
  const gen = (a, b) => { const x = split.get(a), y = split.get(b); return lone(a) - lone(b) || y.cover - x.cover || x.groups - y.groups || y.even - x.even; };
  const best = ok.sort((a, b) => attemptLast_(a[0]) - attemptLast_(b[0]) || held(a[0]) - held(b[0]) || gen(a[0], b[0]) || rank(a[0]) - rank(b[0]))[0];
  return best ? [Object.assign([{ step: best[0], values: [...new Set(best[1])], aside: aside.has(best[0]) }], { end: (groups.find(g => g.some(c => c.step === best[0])) || { end: 0 }).end })] : [];
}
/* The first of them: what the rest of the view asks ("is a choice still open?"). */
const nextStep = tasks => ((nextSteps(tasks)[0] || [])[0] || {}).step || null;

/* ANY OTHER PART IS A DETAIL (the one card rule, docs/root-plan.md): its value as a line, in plain words, if the viewer may see it (`sees_`, access.js).
   THE SCHEMA SAYS HOW (task, 1 Dec): a yes/no, an id or an internal key (a name ending Id/Ids, or a leading _) is the machine's, never a line;
   A DETAIL'S NAME IS ITS OWN NAME, SAID BY ONE RULE, label_ (owner, 9 Dec: no hand-written step or detail label; docs/schema-plan.md step 4; owner 21 Dec: no
   exceptions, no words.json key saying a label the rule gives, tools/checks/schema.js): its words split at each capital, a
   trailing Id or unit dropped; a name that reads badly is renamed, never labelled (tools/checks/step-names.js); a sum in pence (its schema `unit`, else a name ending Pence) is
   money in the settings' currency (fmtMoney_); a date or moment is said in the place's locale (Intl, locale_). because: world:standards */
const listDetailOf_ = (k, p) => ((((KINDS_()[k] || {}).list || {}).details) || []).find(d => d.f === p) || {};
const detailInner_ = p => /^_|(^id|Ids?)$/.test(p);
/* A MACHINE'S VALUE IS NEVER A LINE (least-noticing): an id-like name (…_id, kind), a yes/no spelled as words, a hash, a width×height, a dotted
   code (dfe.ma.g…), a hyphen slug (phys-forces), a code:ref (aqa-8700:P1Q1), or a list of detail names (the record's or any schema's) — known by the name's and the value's shape, never a detail list. because: word:notice (a person can notice only so much at once) */
const detailMachine_ = (p, v, r) => { const s = String(v).trim();
  return /(^|_)ids?$|^kind$/i.test(p) || /[a-z]Ids?$/.test(p) || BOOL_WORD_RE.test(s) || /^[0-9a-f]{8,}$/i.test(s) || /^\d+x\d+$/.test(s)
    || /^[a-z]+(\.[a-z0-9-]+){2,}(\s+[a-z]+(\.[a-z0-9-]+){2,})*$/.test(s) || (!!r && s.split(/\s+/).every(w => w in r))
    || /^[a-z0-9]+(-[a-z0-9]+)+([,\s]+[a-z0-9]+(-[a-z0-9]+)+)*$/.test(s) || /^[a-z0-9-]+:[^\s:]+([,\s]+[a-z0-9-]+:[^\s:]+)*$/i.test(s)
    || (/^[a-z_]+([,\s]+[a-z_]+)*$/.test(s) && s.split(/[,\s]+/).some(w => detailNames_().has(w) || (!!r && w in r && w !== p))); };
/* Every detail name any kind's schema declares: a value that is only these names ("html lead answer") lists details, a machine's note. */
let detailNames__ = null;
const detailNames_ = () => detailNames__ || (detailNames__ = new Set(Object.values(KINDS_()).flatMap(d => (((d || {}).list || {}).details || []).map(f => f.f)).filter(Boolean)));
/* A NUMBER WITH A UNIT IS ONE DETAIL (settings.json `units`): a name ending in a unit's word (sizeGb) is that unit, its name said without it and
   its number in the unit's own words (Intl), never the key. because: world:standards */
const detailSuffix_ = p => Object.keys(SHARED_SETTINGS.units || {}).find(u => new RegExp('[a-z0-9]' + u + '$').test(p)) || '';
const detailUnit_ = (k, p) => listDetailOf_(k, p).unit || (/Pence$/.test(p) ? 'pence' : (SHARED_SETTINGS.units || {})[detailSuffix_(p)] || '');
const label_ = (k, p) => { /* no exceptions (owner, 21 Dec): every label is the detail's own name in words; a name that reads badly is renamed */
  /* worked out once a kind, detail and language, kept on the function (a paint said a kind's label for every record: kindSay_) */
  const M = label_.once || (label_.once = new Map()), key = (typeof lang_ === 'function' ? lang_() : '') + '\u0000' + k + '\u0000' + p, had = M.get(key); if (had !== undefined) return had;
  const u = detailUnit_(k, p), s = String(p).replace(/([a-z0-9])Id$/, '$1').replace(u === 'pence' ? /Pence$/ : u && detailSuffix_(p) ? new RegExp(detailSuffix_(p) + '$') : /$^/, '').replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().trim();
  const v = (() => { return capFirst_(sayWords_(s)); })(); M.set(key, v); return v; }; /* in the person's language (sayWords_). because: persons */
const detailWords_ = (k, p, v) => {
  if (detailUnit_(k, p) === 'pence' && v !== '' && !isNaN(v)) return sayRaw_({ money: Number(v) / Math.pow(10, minorUnit_()) }); /* because: world:standards */
  if (detailUnit_(k, p) === SHARED_SETTINGS.currency && v !== '' && !isNaN(v)) return sayRaw_({ money: Number(v) }); /* a price in pounds (owner, 11 Dec: one task standard) */
  const u = detailUnit_(k, p); if (u && u !== 'pence' && v !== '' && !isNaN(v)) return sayRaw_({ num: Number(v), unit: u }); /* because: world:standards */
  /* a date the records hold day-first (dd/mm/yyyy, the sheets' own) is the same date, written the one way. because: persons+world:cldr (a person reads best in their own language) */
  if (v && typeof v === 'object' && !Array.isArray(v)) return Object.keys(v).map(q => q + ' ' + [].concat(v[q]).join(', ')).join(' \u00b7 '); /* a repeat { every, unit, on } said as its parts */
  const dm = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  const m = dm ? [, dm[3], ('0' + dm[2]).slice(-2), ('0' + dm[1]).slice(-2)] : /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(v));
  if (!m) return String(v);
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
  return sayRaw_({ when: d, opts: Object.assign({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }, m[4] ? { hour: '2-digit', minute: '2-digit' } : {}) }); }; /* because: world:standards */
const detailPart_ = p => (r, live, k) => { const v = r && r[p]; return v == null || v === '' || typeof v === 'boolean' || detailInner_(p) || detailMachine_(p, v, r) || listDetailOf_(k, p).type === 'flag'
  || (Array.isArray(v) && !v.length) || detailNested_(v) || !sees_(Object.assign({}, r, { kind: k }), p) ? null
  : { type: 'text', f: p, text: label_(k, p) + ': ' + (Array.isArray(v) ? v.map(x => detailWords_(k, p, x)).join(', ') : detailWords_(k, p, v)) }; };

/* A NESTED VALUE IS ITS OWN PILLS (form: each named value a pill saying itself): an object's details, and each object in a list, drawn by the
   same rule as the record's own (ids, machines and, to a child, prices never), so no pill says "[object Object]", "null" or JSON. because: site.form+should.word */
const detailNested_ = v => v != null && typeof v === 'object' && (!Array.isArray(v) || v.some(x => x != null && typeof x === 'object'));
const detailParts_ = (p, r, k) => { const v = r && r[p];
  if (!detailNested_(v) || detailInner_(p) || !sees_(Object.assign({}, r, { kind: k }), p)) { const b = detailPart_(p)(r, null, k); return b ? [b] : []; }
  return [].concat(v).filter(x => x != null && x !== '').flatMap(x => typeof x === 'object' && !Array.isArray(x)
    ? Object.keys(x).flatMap(q => detailParts_(q, Object.assign({}, x, { kind: k }), k))
    : detailParts_(p, Object.assign({}, r, { [p]: x }), k)); };

/* A KIND'S OWN ROWS, ASKED (kinds.json `ask.from`): each ask's answer followed down its `path` (a string on the way is read as JSON, a list is
   opened), else — refused — the same `mine` path on the viewer's own record; the rows land as DATA[<kind>s], drawn like any kind's. Signed in only. because: persons (what is known about a person is shown only to them and those who look after them) */
const askPath_ = (v, path) => (path || []).reduce((vs, p) => [].concat(...vs.map(x => { if (typeof x === 'string') { x = cellOf_(x); if (x === null) return []; }
  const y = x && typeof x === 'object' ? x[p] : null; return y == null ? [] : Array.isArray(y) ? y : [y]; })), [v]);
/* `also` (kinds.json): more paths read from the same answer, after `path` (the Docket's birthdays). `flat` (kinds.json): the rows read as tasks with no parts (js/shared-time.js tickFlat_). EACH ASK'S WHOLE ANSWER, by its action (the Docket's readings read the plans and cycle of the cell it sent). because: word:derive (least work: a copy is work that helps nobody) */
const KIND_ANSWER_ = {};
/* AN ASK IS ONE TASK DOOR (kinds.json `item`: kind:verb, backend taskDoor_), keyed by it; an old `action` is read as it was. */
const askKey_ = a => a.item || a.action, askBody_ = a => (a.item ? { action: 'task', what: a.item.split(':')[0], door: a.item.split(':')[1] } : { action: a.action });
/* WHERE A KIND'S ASKED ROWS ARE HELD (kinds.json `ask.keep`, beside the rows of its own tab; else <kind>s), each wearing the ask's `stamp`
   (a task read from one's own list keeps its old key and its save: `keyKind`). because: should.once */
const askKeep_ = k => ((KINDS_()[k] || {}).ask || {}).keep || k + 's';
/* A ROW BEING ADDED, DRAWN AT ONCE among its kind's asked rows until they hold it, or its save fails (live walk, 27 Dec). tools/checks/new-task-own-card.js */
const ASK_PENDING_ = {};
const askTitles_ = (rows, t) => rows.filter(r => r && r.title === t).length;
const askPendingWith_ = (k, rows) => rows.concat((ASK_PENDING_[k] = (ASK_PENDING_[k] || []).filter(p => askTitles_(rows, p.title) <= p.had)).map(p => p.row));
const askOwn_ = k => (DATA[askKeep_(k)] || []).filter(r => r && !r._pending);
const askPendingAdd_ = (k, title) => { const p = { title, had: askTitles_(askOwn_(k), title), row: Object.assign({ id: 'pending-' + Date.now() + title, title, _pending: true }, ((KINDS_()[k] || {}).ask || {}).stamp) };
  (ASK_PENDING_[k] = ASK_PENDING_[k] || []).push(p); keep_(askKeep_(k), askPendingWith_(k, askOwn_(k))); return p; };
const askPendingDrop_ = (k, p) => { ASK_PENDING_[k] = (ASK_PENDING_[k] || []).filter(q => q !== p); keep_(askKeep_(k), askPendingWith_(k, askOwn_(k))); };
function kindAsks_(tag) {
  if (!USER) return Promise.resolve();
  const fresh = () => !tag || tag >= LOADS.applied; /* a newer load's rows win (store.js LOADS). because: should.now */
  const K = KINDS_(), mine = a => (a.mine ? askPath_(USER, a.mine) : []);
  /* A LOAD'S ASKS CAME WITH ITS PAYLOAD (doget.gs getAsks_: one round trip, not three); one not in is asked for here. because: should.now */
  const sent = (tag && DATA && DATA.asks) || {};
  return Promise.all(Object.keys(K).filter(k => K[k].ask).map(k => Promise.all([].concat(K[k].ask.from || []).map(a =>
    (sent[askKey_(a)] ? Promise.resolve(sent[askKey_(a)]) : api(Object.assign(askBody_(a), { personId: USER.personId || '' }, a.body || {}))).then(d => (d && (d.success || d.ok) ? (KIND_ANSWER_[askKey_(a)] = d, [].concat(askPath_(d, a.path), ...(a.also || []).map(p => askPath_(d, p)))) : mine(a))).catch(() => mine(a)).then(r => (a.flat ? taskRead_(r) : r))))
    
    .then(ls => { if (fresh()) ASKS_.rows[k] = keep_(askKeep_(k), askPendingWith_(k, [].concat(...ls).filter(r => r && typeof r === 'object').map(r => Object.assign({}, r, K[k].ask.stamp || {})))); }))).then(() => { kindMake_(); sharedSeed_(); paint(); }); /* a shared task's one done, as it now stands */
}
/* A KIND'S ROWS READ FROM THE PAYLOAD (kinds.json `rows`): the map at `from` opened level by level, each level's key kept as the named detail of
   `open`; each row wears the details `take` of the record whose wire id (learn.js learnWire_) is its `of.detail`, while that record is in hand —
   worked out on each draw, never stored. because: word:derive (least work: a copy is work that helps nobody) */
/* A RECORD'S TIME (kinds.json `order`: its first detail that holds one); a list of times gives its next from now, else its last. because: word:time (everything is in a place at a time, and change takes time) */
/* NOW TO THE MINUTE (ISO, UTC), made once a minute: a sort asks timeOf_ twice a comparison. because: word:time */
let NOW_MIN_ = [NaN, ''];
const nowMinute_ = () => { const m = Math.floor(Date.now() / 6e4); if (m !== NOW_MIN_[0]) NOW_MIN_ = [m, new Date(m * 6e4).toISOString().slice(0, ISO_MIN_LEN)]; return NOW_MIN_[1]; };
function timeOf_(x) {
  const now = nowMinute_(), K = defOf_(x) || {};
  for (const f of [].concat(K.order || [])) { const v = f === 'when' ? (w => (w.dates.length ? w.dates : w.start != null ? w.start : w.day))(whenRead_(x)) : x[f];
    if (Array.isArray(v) && v.length) { const s = v.map(String).sort(); return s.find(t => t >= now) || s[s.length - 1]; }
    if (v != null && v !== '' && typeof v !== 'object') return String(v); }
  return '';
}
/* IN TIME: a timed record before an untimed one, the timed by their time. because: word:time (everything is in a place at a time, and change takes time) */
const byTime_ = (a, b) => { const x = timeOf_(a), y = timeOf_(b); return x && y ? (x < y ? -1 : x > y ? 1 : 0) : x ? -1 : y ? 1 : 0; };
/* A KIND'S ACTS (kinds.json `do`): on a record that has its `when` detail and not its `unless`, for a viewer who `may_` its `who`, a form whose
   inputs are its `ask`, shown on the record once it is chosen (shell.js card_), (a `from` kind's records as choices), sent as its `action` with the record's `send` details and its fixed `set`; the kind's rows asked again. because: persons */
const ACT_ROWS_ = {}, ACT_CHOSEN_ = {};
/* A RECORD'S PROPER NAME (its name, title or handle), never its id: one word, one sense. because: word:name */
/* WHAT ONE ROOT DETAIL GIVES (kinds.json `derive`, owner 6 Dec): a task holding a rule's detail (a LEGO set's `set_number`) is named by the
   world file's row and opens the rule's link with the value filled in; nothing but the root is kept on the task. because: word:derive */
const taskDerived_ = r => { const D = (typeof TASK_KINDS === 'object' && TASK_KINDS.derive) || [];
  const d = r ? D.find(x => r[x.detail] != null && String(r[x.detail]).trim() !== '') : null; if (!d) return null;
  const v = String(r[d.detail]).trim(), n = (d.names || {})[v] || {};
  return { name: n.name || '', theme: n.theme || '', word: d.word, link: String(d.link).replace('{' + d.detail + '}', encodeURIComponent(v)) }; };
const nameOf_ = r => ((taskDerived_(r) || {}).name) || r.name || r.title || r.handle || '';
document.addEventListener('click', e => {
  const t = e.target && e.target.closest && e.target.closest('[data-choose]'), row = t && t.closest('[data-chips]'), x = t && ACT_ROWS_[t.dataset.actKey];
  if (!row || !x) return;
  const a = kindActs_(x)[Number(row.closest('form').dataset.i)], q = (a.ask || []).find(q => q.f === t.dataset.f);
  const form = row.closest('form');
  /* the choice kept by its form's key and the screen drawn again whole (one redraw); chosen, the form sends itself. because: site.form */
  if (q) { ACT_CHOSEN_[t.dataset.actKey + ':' + q.f] = t.dataset.v; paint(); if (t.dataset.v) actGo_(document.querySelector('form[data-act="' + CSS.escape(t.dataset.actKey) + '"]')); }
});
const actFull_ = form => [].slice.call(form.querySelectorAll('input[name]')).every(i => String(i.value).trim());
const actGo_ = form => { if (form && form.dataset && (form.dataset.act || form.dataset.new) && !form.querySelector('[type=submit]') && actFull_(form)) form.requestSubmit(); };
document.addEventListener('change', e => actGo_(e.target && e.target.form));
/* ONE LIST OF ACTIONS (owner, 6 Dec): a kind's `actions` in kinds.json, in their order (the first the main one), each a route of posts.actions;
   who may take it is that route's roles (TASK_KINDS.routes), never a second list, so an action a viewer may not take is simply absent. */
const kindActs_ = x => [].concat((defOf_(x) || {}).actions || [], (typeof TASK_KINDS === 'object' && TASK_KINDS.every) || []);
/* AN ACTION THAT IS A TOGGLE (`tap`): the one row draws its pill by the function named here, never a screen by hand (learn.js). */
/* THE ONE BOTTOM ROW (owner, 7 Dec): after its answer, every card the same pills from kinds.json's one list (TASK_KINDS.every): Read aloud,
   Share, Draw; nothing else on a card is a button but its own aid tags (shell.js aidTags_: a ruler, a protractor). A tap opens its tool under the card, again closes it. tools/checks/docket.js. because: should.once+site.form */
const CARD_TOOL_ = {};
let CARD_ADDRESS_ = '';
/* A TASK ONE MADE (owner, 10 Dec: Whose › Made by me): a row of the kind's store (sharedId) whose made_by is this account is one's own too. */
const madeMine_ = x => !!(USER && x && x.sharedId && myIds_(USER).indexOf(makerId_(x)) !== -1);
/* ONE'S OWN TASK: a Docket task held in the viewer's own cell, or a task one made (an `own` tool's condition). because: should.private+persons */
const ownTask_ = x => !!(USER && x && ((!x.sharedId && listOwnCell_(x)) || madeMine_(x)) );
/* DELETE: the task taken out of the viewer's own Docket cell, saved as every Docket save is (todo:save, its base); a stale base is answered with
   the stored cell, and the task is taken out of that one. The screen changes at once; a failed save puts it back. because: persons */
const taskCellKey_ = x => String(x.line != null ? x.line : x.id != null ? x.id : String(x.title || '').split('\n')[0]);
const taskCellSame_ = key => it => it && String(it.id != null ? it.id : String(it.title || '').split('\n')[0]) === key;
/* ONE CHANGE TO ONE'S OWN DOCKET TASK (Delete): `items` changes the cell's list, `rows` the rows on screen; the screen changes at once,
   the one save sends it, a failed save puts it back. because: should.once */
const taskCellChange_ = (x, tasks, rows, again) => {
  const had = DATA[askKeep_(x.kind)];
  docketCellSave_(c => { (c.lists || []).forEach(l => { l.tasks = tasks(l.tasks || []); }); return c; }, () => { if (Array.isArray(had)) keep_(askKeep_(x.kind), rows(had)); paint(); }, () => { if (Array.isArray(had)) keep_(askKeep_(x.kind), had); paint(); }, again); };
/* ONE DOCKET CELL SAVE: `change` makes the cell from the stored one; shown at once (`show`), sent, a stale base answered with the stored cell
   and changed again; a failed save puts the cell back (`back`). The Delete above and the LEGO verifier's counts both come through here. */
const docketCellSave_ = (change, show, back, again) => {
  const cut = raw => change(cellOf_(raw || {}) || {});
  const D = KIND_ANSWER_['docket:fetch'] = KIND_ANSWER_['docket:fetch'] || {}, was = D.todo, send = (base, raw) => api({ action: 'task', door: 'save', what: 'todo', personId: USER.personId || '', base, todo: JSON.stringify(cut(raw)) });
  D.todo = JSON.stringify(cut(was)); if (show) show();
  saved_(asked_(() => send(D.base || '', was)).then(r => (r && r.stale ? send(r.base, r.todo) : r)).then(r => { if (r && r.base) D.base = r.base; return r; }), { undo: () => { D.todo = was; if (back) back(); }, again }); };
/* DELETE (owner, 13 Dec: never shown again, no restore on the site): sets the task's `deleted` detail (when); the task stays in its cell,
   kept by no path (shell.js kept_), until backend/items.gs deletedPurge_ cuts it, a backup first. The one save, no new action. tools/checks/deleted.js. */
const taskDelete_ = x => { if (madeMine_(x)) { const K = defOf_(x) || KINDS_()[x.kind] || {}; /* a stored row: its `deleted` detail by the one write (tasks.gs taskWrite_) */
    writeTask_(x.kind, { [[].concat((K.sheet || {}).id)[0]]: x.sharedId, [DELETED_F_]: new Date().toISOString() }); return; }
  const same = taskCellSame_(taskCellKey_(x)), mine = r => same({ id: r.line != null ? r.line : r.id, title: r.title });
  const mark = it => Object.assign({}, it, { [DELETED_F_]: new Date().toISOString() });
  taskCellChange_(x, its => its.map(it => (same(it) ? mark(it) : it)), rows => rows.map(r => (mine(r) ? mark(r) : r)), () => taskDelete_(x)); };
/* THE ONE PILL'S ENTRIES UNDER A TASK (owner, 9 Dec: a private log; no Entry button, no entry store, no messaging between people): what
   this person typed into this occurrence's pill, each an attempt in the one store, read only through js/learn.js entriesOf_, newest last. */
const entriesPart_ = x => { const R = entriesOf_(x); return R.length ? pill_('reading', { join: '', html: R.map(r => { const at = r.at ? String(localMinIso_(+r.at)).replace(' ', 'T') : '';
  return pill_('line', { html: [at ? pill_('time', { attrs: { datetime: at }, text: at.replace('T', ' ') }) : '', esc(r.words)] }); }) }) : ''; };
function actsPart_(x) {
  const k = pickKey_(x), on = CARD_TOOL_[k] || '', T = (typeof TASK_KINDS === 'object' && TASK_KINDS.every) || [];
  /* SHARE AND THE MORE TAG AT THE END OF THE ROW (owner, 13 Dec card spec): Submit (where an answer is asked) and Share always; the rest of the
     tools behind the more tag (⋯), shown once it or one of them is on. The row is drawn into the card's one row of tags (css/030-card.css). tools/checks/card-spec.js */
  /* EVERY TOOL AN ORDINARY TAG (owner, 13 Dec card v4): no more tag, no row of its own; Share last, in the one order (kinds.json actions). */
  const may = t => (!t.ask || taskAct_(x) === 'answer') /* a question's tools only where a question is asked (kinds.json `ask`) */ && (!t.self || ownCardOf_(x)) /* Sign out, Change PIN: only on one's own card */ && (!t.own || ownTask_(x)) && (!t.listen || !!(window.SpeechRecognition || window.webkitSpeechRecognition)) /* Speakable: only where the browser can listen */ && switchOn_(t.switch) /* Uploadable: one's own, and only while adding is on (settings.json taskCreate) */ && (!t.when || !!(typeof globalThis[t.when] === 'function' && globalThis[t.when](x))) /* an action's own test (schema.json actions `when`: Print, E-ink) */;
  const sh = T.filter(may).findIndex(t => t.tap === 'send'), sch = schemeTag_(x, k, on);
  const row = pill_('row', { data: { toggles: true }, html: [].concat(...T.filter(may).map((t, i) => [i === sh ? sch : '', pill_('choice', { do: 'card-tool', data: Object.assign({ k, t: t.tap }, x.language ? { lang: x.language } : {}) /* the words' own language for Read aloud and Speakable */, on: on === t.tap || (t.tap === 'ruler' && on === 'protractor') || (t.tap === 'pin' && SIGN.step === 'change'), text: { w: t.word } })]), sh < 0 ? [sch] : []) }); /* the Mark scheme tag before Send, Send last */
  /* A QUESTION'S MARK SCHEME IS READ ON ITS OWN CARD (owner, 24 Dec): one Mark scheme tag where the question has one (learn.js learnSchemeOf_),
     tapped to open its scheme under the card as every tool opens, tapped again closed (schemeTag_, in the row above). tools/checks/scheme-card.js */
  return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');
}
const schemeTag_ = (x, k, on) => { const m = typeof learnSchemeOf_ === 'function' ? learnSchemeOf_(x) : null, S = m && ((defOf_(x) || {}).answer || {}).side;
  return S ? pill_('choice', { do: 'card-tool', data: { k, t: 'scheme' }, on: on === 'scheme', text: sayWords_(S.scheme) }) : ''; }; /* said in the person's language (pt-BR walk, 25 Dec) */
/* ITS MARK SCHEME OPENED: the scheme's own parts (its key, its accepts, its points), read, never asked: no answer place. */
/* WAITING SHOWS AT ONCE (26 Dec: a generated question's scheme took 25-44 s with nothing on screen): while its words are asked, the tool's
   place holds the one waiting atom (cards-render `wait`), never nothing. tools/checks/scheme-waits.js */
const schemePart_ = x => { const m = learnSchemeOf_(x); if (!m) return ''; learnSchemeAsk_(m); const w = cardParts_(m, cardPics_(m)).words;
  return w.length ? pill_('reading', { join: '', html: w }) : asking_('words:' + learnWire_(m)) ? pill_('pending', { text: '\u00a0'.repeat(9), data: { scheme: 'waiting' } }) /* the one waiting atom (pending_): no `wait` pill kind exists, so it threw and the screen did not load (live walk, 26 Dec) */ : ''; };
const cardToolPart_ = (x, k, on) => on === 'scheme' ? schemePart_(x) : /^says:/.test(on) ? (m => pill_('said', { text: cardSays_(m[1], m[2]) }))(/^says:([^:]+):(.*)$/.exec(on)) /* a tag's own longer words (shell.js cardSays_) */ : /^rec:/.test(on) ? (m => (w => w.length ? pill_('said', { text: w.join(' \u00b7 ') }) : '')(cardRecMore_(((x || {})[m[1]] || [])[+m[2]])))(/^rec:([^:]+):(\d+)$/.exec(on)) /* a record's board and year, on tap (owner, 24 Dec; shell.js cardRecMore_) */ : on === 'address' ? pill_('form', { html: [pill_('typed', { attrs: { readonly: true, 'aria-label': sayRaw_({ w: 'siri-address' }), value: CARD_ADDRESS_ } }), pill_('said', { text: { w: 'dk-addr-keep' } }), pill_('choice', { do: 'card-tool', data: { k, t: 'address-new' }, text: { w: 'dk-addr-new' } })] })
  : on === 'upload' ? uploadPart_(x) : on === 'share' ? taskPills_(x) : on === 'draw' ? learnPad_(x, LEARN_SCRATCH_ + (learnPadIs_(x) ? learnWire_(x) : k)) /* on a drawn answer the pad is the answer's own (its key the answer's, js/learn.js learnGiven_) */ : on === 'ruler' || on === 'protractor' ? pill_('figure', { html: cardMeasure_(on) }) : actDraw_(x, on);
/* AN ACTION THAT DRAWS ITS OWN PART (schema.json actions `draw`: Print, E-ink; owner, 25 Dec): opened, its function of the card. */
const actDraw_ = (x, on) => { const d = ((((typeof TASK_KINDS === 'object' && TASK_KINDS.every) || []).find(t => t.tap === on)) || {}).draw; return d && typeof globalThis[d] === 'function' ? globalThis[d](x) : ''; };
/* A SWITCH OF settings.json (its value's `on`: SHARED_SETTINGS holds each entry's value, tools/checks/settings-flat.js); none named, on. Switched off is the default: a missing switch is off. */
const switchOn_ = name => !name || !!((typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS[name]) || {}).on;
/* UPLOADABLE (owner, 13 Dec: built, not offered while adding is off): a file chosen under one's own task goes to the file door
   (kinds.json posts file:save, backend postTaskFile_), which keeps it in Drive and answers its id; the one entry pill says how it went.
   tools/checks/task-files.js */
const uploadPart_ = x => pill_('form', { html: [pill_('typed', { attrs: { type: 'file', class: 'task-upload', 'data-k': pickKey_(x), 'aria-label': sayRaw_({ w: 'upload' }) } })] });
document.addEventListener('change', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('task-upload') || !b.files || !b.files[0] || !switchOn_('taskCreate')) return;
  const f = b.files[0], k = b.getAttribute('data-k'), x = (typeof stuffTasksBuild_ === 'function' ? stuffTasksBuild_() : []).find(y => pickKey_(y) === k), rd = new FileReader();
  rd.onload = () => entry_(() => api({ action: 'task', door: 'save', what: 'file', personId: (USER && USER.personId) || '', task: (x && x.id) || '', name: f.name, mime: f.type, data: String(rd.result).split(',')[1] || '' }));
  rd.readAsDataURL(f); });
/* A RULER IN CENTIMETRES, THEN A PROTRACTOR IN DEGREES: drawn, never stored. */
/* THEIR SIZES, ONE TABLE (owner, 14 Dec: a module's numbers named once): a ruler `cm` long, its box `w` by `h`, its zero `at` in, its mm
   ticks `tickMm`, `tickHalf` and `tickCm` tall, its labels at `labelY`; a protractor's box `w` by `h`, its centre `c`, its arc of radius `r`,
   its ticks from `tick` and its labels at `label`, every `stepDeg` degrees of its `spanDeg`. */
const MEASURE_ = { legoSaveMs: 800, ruler: { w: 160, h: 20, at: 5, cm: 15, tickMm: 4, tickHalf: 7, tickCm: 10, labelY: 17 }, protractor: { w: 120, h: 64, c: 60, r: 50, tick: 45, label: 40, stepDeg: 10, spanDeg: 180 }, keepMax: 2000, keepMs: 60000, enterKey: 13, speedMs: 240, roomShelvesMax: 20, roomDragPx: 8, roomSelStroke: 3, roomStep: 1.25, roomStepSrc: 'the room organiser\'s own step in cm (room-fit, 26 Dec)' };
const cardMeasure_ = on => { const R = MEASURE_.ruler, P = MEASURE_.protractor, mm = R.cm * 10, n = P.spanDeg / P.stepDeg;
  return on === 'ruler'
  ? '<svg viewBox="0 0 ' + R.w + ' ' + R.h + '" role="img" aria-label="ruler">' + Array.from({ length: mm + 1 }, (_, i) => '<line x1="' + (R.at + i) + '" y1="0" x2="' + (R.at + i) + '" y2="' + (i % 10 ? (i % 5 ? R.tickMm : R.tickHalf) : R.tickCm) + '" stroke="currentColor" stroke-width=".2"/>' + (i % 10 ? '' : '<text x="' + (R.at + i) + '" y="' + R.labelY + '" font-size="5" text-anchor="middle" fill="currentColor">' + i / 10 + '</text>')).join('') + '</svg>'
  : '<svg viewBox="0 0 ' + P.w + ' ' + P.h + '" role="img" aria-label="protractor"><path d="M' + (P.c - P.r) + ' ' + P.c + ' A' + P.r + ' ' + P.r + ' 0 0 1 ' + (P.c + P.r) + ' ' + P.c + ' Z" fill="none" stroke="currentColor" stroke-width=".4"/>' + Array.from({ length: n + 1 }, (_, i) => { const r = Math.PI * i / n, c = Math.cos(r), sn = Math.sin(r);
    return '<line x1="' + (P.c + P.r * c).toFixed(2) + '" y1="' + (P.c - P.r * sn).toFixed(2) + '" x2="' + (P.c + P.tick * c).toFixed(2) + '" y2="' + (P.c - P.tick * sn).toFixed(2) + '" stroke="currentColor" stroke-width=".3"/><text x="' + (P.c + P.label * c).toFixed(2) + '" y="' + (P.c + 1 - P.label * sn).toFixed(2) + '" font-size="4" text-anchor="middle" fill="currentColor">' + i * P.stepDeg + '</text>'; }).join('') + '</svg>'; };
/* THE CALCULATOR IS ITS OWN TASK (owner, 13 Dec card v4: never a card button; Task › Tool): the task `calculator` (kinds.json tasks,
   its activity's `draw`) drawn as its typed sum and its answer under it. + - * / ^ and brackets, read by a small parser (never eval).
   tools/checks/calc-task.js */
function calcPad_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  /* ITS KEYS (owner, 21 Dec: "the calculator looks awful"): the typed sum and its answer as a display, then a grid of key tags (css .calc), each a
     fingertip tall; a key types into the one box, so typing and tapping are one sum. The look is the one pill's, in one css block. */
  const keys = [['C', 'C'], ['(', '('], [')', ')'], ['\u00f7', '/'], ['7'], ['8'], ['9'], ['\u00d7', '*'], ['4'], ['5'], ['6'], ['\u2212', '-'], ['1'], ['2'], ['3'], ['+'], ['0'], ['.'], ['\u232b', 'back'], ['=']];
  return pill_('form', { attrs: { class: ['act', 'calc'] }, html: [pill_('typed', { attrs: { class: 'calc-box', inputmode: 'decimal', 'aria-label': String((x && x.title) || '') /* the task's own name: no word of its own (owner, 13 Dec: the calculator is a task, not a card tool) */ } }), pill_('said', { attrs: { class: ['pill', 'calc-out'] }, text: '=' }),
    pill_('body', { attrs: { class: 'calc-keys' }, join: '', html: keys.map(k => pill_('choice', { html: esc(k[0]), data: { calc: k[1] || k[0] }, on: k[0] === '=' ? true : null })) })] });
}
const calcOf_ = s => { const t = String(s).replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '').match(/\d+\.?\d*|\.\d+|[-+*/^()]/g) || []; let i = 0;
  const P = () => { let v = T(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + T() : v - T(); return v; };
  const T = () => { let v = E(); while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * E() : v / E(); return v; };
  const E = () => { const b = U(); return t[i] === '^' ? (i++, Math.pow(b, E())) : b; };
  const U = () => (t[i] === '-' ? (i++, -U()) : t[i] === '(' ? (i++, ((v) => (i++, v))(P())) : +t[i++]);
  const v = t.length ? P() : NaN; return i === t.length && isFinite(v) ? +v.toPrecision(12) : ''; };
document.addEventListener('input', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('calc-box')) return; const o = b.parentNode.querySelector('.calc-out'); if (o) o.textContent = '= ' + calcOf_(b.value); });
document.addEventListener('click', e => { const k = e.target && e.target.closest && e.target.closest('[data-calc]'); if (!k) return; const b = k.closest('form').querySelector('.calc-box'); if (!b) return; const c = k.dataset.calc;
  b.value = c === 'C' ? '' : c === 'back' ? b.value.slice(0, -1) : c === '=' ? String(calcOf_(b.value)) : b.value + c; b.dispatchEvent(new Event('input', { bubbles: true })); });
/* THE SPEED READER IS A TOOL (owner, 13 Dec; Task › Tool, kinds.json tasks): any text typed or pasted into its one typed pill is shown
   one word at a time in the pill under it, a word every SPEED_MS_; typed again, it starts again. tools/checks/tool-tasks.js */
const SPEED_MS_ = MEASURE_.speedMs;
function speedPad_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  return pill_('form', { html: [pill_('long-box', { attrs: { class: 'speed-box', 'aria-label': String((x && x.title) || '') } }), pill_('said', { attrs: { class: ['pill', 'speed-out'] }, text: ' ' })] });
}
const speedWords_ = s => String(s || '').split(/\s+/).filter(Boolean);
let SPEED_RUN_ = 0;
document.addEventListener('input', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('speed-box')) return; const o = b.parentNode.querySelector('.speed-out'); if (!o) return;
  const run = ++SPEED_RUN_, w = speedWords_(b.value); let i = 0;
  const step = () => { if (run !== SPEED_RUN_ || !o.isConnected) return; o.textContent = w.length ? w[i % w.length] : ' '; if (++i < w.length) setTimeout(step, SPEED_MS_); };
  setTimeout(step, SPEED_MS_); });
/* PHOTOS ON A TASK (owner, 25 Dec: the LEGO check and the room organiser are tasks, not tool screens): a task's photo tag takes photos (the
   phone's own picker or camera); each photo is a tag on the card, read one after another with a progress tag "Photo n of m"; signed in with
   adding on, each goes to the one file door (kinds.json posts file:save, backend postTaskFile_, Drive), its answer said by the one entry. Nothing
   is recognised yet: the card says so and shows no result (never a made-up one). tools/checks/tool-tasks.js */
const photoRow_ = x => pill_('row', { html: [pill_('typed', { attrs: { type: 'file', accept: 'image/*', multiple: 'multiple', class: 'task-photos', 'data-k': pickKey_(x), 'aria-label': sayRaw_({ w: 'task-photos' }) } }),
  pill_('said', { attrs: { class: ['pill', 'photo-at'], hidden: true }, text: '' }) /* hidden until a photo is taken: never an empty pill */] }) + pill_('row', { attrs: { class: 'photo-tags' }, html: '' });
const PHOTOS_ = new WeakMap(); /* a card's photos this visit, by its form: { batch, from, names } */
const photosOf_ = f => PHOTOS_.get(f) || (PHOTOS_.set(f, { batch: 1, from: 0, names: [] }), PHOTOS_.get(f));
document.addEventListener('change', e => { const b = e.target; if (b && b.classList && b.classList.contains('task-photos') && b.files && b.files.length) { photosTaken_(b, [...b.files]); b.value = ''; } });
function photosTaken_(b, fs) {
  const f = b.closest('form'), P = photosOf_(f), k = b.getAttribute('data-k'), x = (typeof stuffTasksBuild_ === 'function' ? stuffTasksBuild_() : []).find(y => pickKey_(y) === k);
  const tags = f.querySelector('.photo-tags'), at = f.querySelector('.photo-at'), m = P.names.length - P.from + fs.length; let n = P.names.length - P.from;
  fs.forEach((file, i) => { P.names.push(file.name); if (tags) tags.insertAdjacentHTML('beforeend', pill_('said', { text: sayRaw_({ w: 'photo-n-of', vars: { n: n + i + 1, m } }) })); }); /* a phone names every photo image.jpg: a chip says which photo it is, never the file's name */
  if (f.querySelector('.room-out')) { lazyJs_().then(() => roomPhotosTaken_(f, fs)); return; } /* the room organiser's own photos: made small, kept, their ids remembered (js/room-photos.js) */
  const lego = !!f.querySelector('.lego-set'), said = k => { if (at) { at.hidden = false; at.textContent = sayRaw_({ w: 'photo-n-of', vars: { n: k, m } }); } };
  /* the LEGO check's own photos: its pieces found (js/lego-check.js). "Photo N of M" says the photo being WORKED THROUGH, not one merely read
     (owner, 25 Dec: the progress tag while photos are worked through); one photo that fails never stops the next (each caught on its own) */
  if (lego) lazyJs_().then(() => fs.reduce((p, file, i) => p.then(() => { said(n + i + 1); return legoPhoto_(f, file); }).catch(() => null), Promise.resolve()));
  const keep = (i, data, mime) => { if (!(USER && switchOn_('taskCreate') && data)) return; const send = () => api({ action: 'task', door: 'save', what: 'file', personId: USER.personId || '', task: (x && x.id) || '', name: fs[i].name, mime, data });
    /* the LEGO check's photos are kept quietly: a save that repaints the screen draws the card again and loses the photos being worked through
       (live walk, 27 Dec: the signed-in card redrawn mid-check, its progress, tags and result gone) */
    if (lego) Promise.resolve().then(send).catch(() => null); else entry_(send); };
  /* THE LEGO CHECK'S PHOTOS KEPT SO THEY CAN BE CHECKED AGAIN (27 Dec: none of the owner's phone photos reached the task files folder; a phone
     photo is 3-10 MB, sent whole): each made a JPEG no longer than the recogniser reads (K.maxSide), as the room organiser's are */
  if (lego) { lazyJs_().then(() => fs.reduce((p, file, i) => p.then(() => roomShrink_(file, LegoCheck.K.maxSide)).then(d => keep(i, d, 'image/jpeg')).catch(() => null), Promise.resolve())); return; }
  const next = i => { if (i >= fs.length) return; const rd = new FileReader(); rd.onload = () => { said(i + 1 + n);
      keep(i, String(rd.result).split(',')[1] || '', fs[i].type); next(i + 1); }; rd.onerror = () => next(i + 1); rd.readAsDataURL(fs[i]); };
  next(0); }
/* THE LEGO CHECK IS A TASK (owner, 25 Dec): an optional set number (named from data/rebrickable/sets.json), photos in batches, and each batch closed
   by its typed weight; the scale's resolution is read from how the weight is typed (184 g: 1 g; 0.18 kg: 0.01 kg; 184.32 g: 0.01 g). */
function legoTask_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  lazyJs_(); /* the recogniser (js/lego-*.js, @lazy) asked for now, while photos are chosen: never in the first screen's bytes */
  return pill_('form', { html: [pill_('row', { html: [pill_('typed', { attrs: { class: 'lego-set', inputmode: 'numeric', 'aria-label': sayRaw_({ w: 'lego-set-hint' }) }, hint: { w: 'lego-set-hint' } }), pill_('said', { attrs: { class: ['pill', 'lego-name'] }, text: '\u00a0' })] }),
    photoRow_(x), pill_('row', { html: pill_('typed', { attrs: { class: 'lego-weight', inputmode: 'decimal', 'aria-label': sayRaw_({ w: 'lego-weight-hint' }) }, hint: { w: 'lego-weight-hint' } }) }),
    pill_('row', { attrs: { class: 'lego-batches' }, html: '' }), pill_('row', { attrs: { class: 'task-result' }, html: pill_('said', { text: { w: 'lego-more-photos' } }) })] });
}
/* a typed weight: its grams and its resolution (one unit of its last typed digit), in the unit it was typed in; null when not a weight */
const legoWeight_ = s => { const m = /^\s*(\d+(?:[.,](\d+))?)\s*(kg|g)?\s*$/i.exec(String(s || '')); if (!m) return null;
  const u = (m[3] || 'g').toLowerCase(), v = Number(m[1].replace(',', '.')), r = Math.pow(10, -((m[2] || '').length));
  return { grams: u === 'kg' ? v * 1000 : v, value: v, res: r, cldr: u === 'kg' ? 'kilogram' : 'gram' }; };
let LEGO_SETS_ = null;
/* every set's name from the whole public database (data/rebrickable/sets.json rows [set, name, year, pieces], tools/lego-data.js), never a short
   hand list; a typed "42218" is the box's number, Rebrickable's "42218-1" (js/lego-data.js setKey) */
const legoSets_ = () => LEGO_SETS_ || (LEGO_SETS_ = Promise.all([get_('data/rebrickable/sets.json'), get_('data/lego-sets.json')]).then(([R, L]) => { if (!R && !L) LEGO_SETS_ = null;
  return (L || []).map(r => Object.assign({}, r, { set_number: /-/.test(r.set_number) ? r.set_number : r.set_number + '-1' })).concat((R || []).map(r => ({ set_number: r[0], name: r[1] }))); }));
document.addEventListener('input', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('lego-set')) return; const f = b.closest('form'), t = String(b.value || '').trim();
  legoSets_().then(L => { const k = t && t.indexOf('-') < 0 ? t + '-1' : t, s = [].concat(L || []).find(r => String(r.set_number || '') === k), nm = f && f.querySelector('.lego-name');
    if (nm) nm.textContent = !t ? '\u00a0' : s ? s.name : sayRaw_({ w: 'lego-no-set', vars: { s: t } }); }); });
document.addEventListener('change', e => { const b = e.target; if (!b || !b.classList || !b.classList.contains('lego-weight')) return; const W = legoWeight_(b.value); if (!W) return;
  const f = b.closest('form'), P = photosOf_(f), at = f.querySelector('.lego-batches'), tags = f.querySelector('.photo-tags'), pr = f.querySelector('.photo-at');
  if (at) at.insertAdjacentHTML('beforeend', pill_('said', { text: { w: 'lego-batch', vars: { b: P.batch, w: { num: W.value, unit: W.cldr }, r: { num: W.res, unit: W.cldr } } } }));
  if (typeof legoWeighed_ === 'function') legoWeighed_(f, W.cldr === 'kilogram' ? W.grams.toFixed(Math.max(0, String(W.value).split('.').concat('')[1].length - 3)) : String(W.value)); /* grams, at the resolution typed */
  P.batch += 1; P.from = P.names.length; if (tags) tags.innerHTML = ''; if (pr) { pr.textContent = ''; pr.hidden = true; } b.value = ''; });
/* THE ROOM ORGANISER IS A TOOL (owner, 21 Dec; Task › Tool, no AI when it runs): one room in plain numbers (data/room.json: stacks of
   shelves, surfaces, objects), every arrangement scored by ROOM_RULES_ (each one small pure function of a laid-out room, a penalty, times its
   weight in the json), the best found by greedy placing then moves and swaps, and drawn as each stack's shelves top down with what is on them
   and the suggested height of each adjustable shelf. A new principle is one more line in ROOM_RULES_. tools/checks/tool-tasks.js */
const roomPlaces_ = R => [].concat(...(R.units || []).map((u, ui) => (u.shelves || []).map((s, si) => Object.assign({ ui, si, stack: u.name }, s))),
  (R.surfaces || []).map((s, fi) => Object.assign({ stack: s.name, fixedTop: true, fi }, s)));
/* a room laid out: each place's objects, its gap (an adjustable shelf: its tallest object plus the headroom) and the height of its floor */
function roomLay_(R, P, at) {
  const kg = it => (R.kg || {})[it.weight] || 0, L = P.map(p => ({ p, objs: [], gap: p.gap, top: p.top || 0 }));
  (R.objects || []).forEach((it, i) => { if (at[i] != null) L[at[i]].objs.push(it); });
  /* A SLOT TALL ENOUGH TO BE SEEN (owner, 27 Dec: the dumbbells stood under the shelf above so close that none of them showed): seen from the
     front and above (roomIso_), the shelf above hides its own board and, of an object shallower than the shelf, as much height as the object
     stands back from the shelf's front; an adjustable shelf's gap adds that to the headroom. tools/checks/room-seen.js */
  L.forEach(l => { l.tall = Math.max(0, ...l.objs.map(it => it.h)); l.kg = l.objs.reduce((n, it) => n + kg(it), 0); l.wide = l.objs.reduce((n, it) => n + it.w, 0);
    l.hidden = l.objs.length ? ROOM_ISO_.slab + Math.max(...l.objs.map(it => Math.max(0, (l.p.d || ROOM_ISO_.depth) - it.d))) * ROOM_ISO_.s : 0;
    if (l.p.adjustable) l.gap = Math.max(R.minGap || 0, l.tall + (R.headroom || 0) + l.hidden); });
  (R.units || []).forEach((u, ui) => { let y = u.base || 0; L.filter(l => l.p.ui === ui).forEach(l => { l.top = y; y += l.gap; }); u.over = Math.max(0, y - (u.height || y)); });
  return { R, L, kg };
}
const ROOM_RULES_ = [
  { id: 'fits', f: ({ R, L }) => L.reduce((n, l) => n + Math.max(0, l.wide - l.p.w) + Math.max(0, l.tall - l.gap) + Math.max(0, l.kg - (l.p.maxKg || Infinity)) + l.objs.filter(it => it.d > l.p.d).length * 10, 0) + (R.units || []).reduce((n, u) => n + (u.over || 0), 0) },
  { id: 'heavyLow', f: ({ L }) => L.reduce((n, l) => n + l.kg * l.top / 100, 0) },
  { id: 'together', f: ({ L }) => { const g = {}; L.forEach(l => l.objs.forEach(it => { const x = g[it.group] || (g[it.group] = { at: new Set(), stack: new Set() }); x.at.add(l); x.stack.add(l.p.stack); }));
    return Object.values(g).reduce((n, x) => n + (x.at.size - 1) + 3 * (x.stack.size - 1), 0); } },
  { id: 'reach', f: ({ R, L }) => L.reduce((n, l) => n + l.objs.reduce((m, it) => { const y = l.top + it.h / 2, r = R.reach || {};
    return m + ((R.uses || {})[it.use] || 0) * Math.max(0, (r.low || 0) - y, y - (r.high || Infinity)) / 10; }, 0), 0) },
  { id: 'headroom', f: ({ R, L }) => L.reduce((n, l) => n + (l.objs.length && !l.p.adjustable ? Math.max(0, (R.headroom || 0) - (l.gap - l.tall)) : 0), 0) },
  /* FEWEST OBJECTS LEFT OUT (owner, 25 Dec: the last principle): each object not fixed there that stands on a surface (a desk, the floor) costs
     one, on a walkway (a floor patch to keep clear) R.walkway times as much */
  { id: 'clear', f: ({ R, L }) => L.reduce((n, l) => n + (l.p.fixedTop ? l.objs.filter(it => !it.on).length * (l.p.walkway ? (R.walkway || 1) : 1) : 0), 0) },
];
const roomScore_ = (R, P, at) => { const lay = roomLay_(R, P, at); return ROOM_RULES_.reduce((n, r) => n + ((R.weights || {})[r.id] || 0) * r.f(lay), 0); };
/* the best arrangement found: the heaviest first, each where it costs least, then every move and swap that lowers the score, till none */
function roomBest_(R) {
  const P = roomPlaces_(R), its = R.objects || [], pin = its.map(it => (it.on >= 1 && it.on <= P.length ? it.on - 1 : null)), at = pin.slice(), kg = it => (R.kg || {})[it.weight] || 0;
  its.map((it, i) => i).filter(i => pin[i] == null).sort((a, b) => kg(its[b]) - kg(its[a]) || its[b].w * its[b].h - its[a].w * its[a].h).forEach(i => {
    let best = Infinity, bp = 0; P.forEach((p, k) => { at[i] = k; const s = roomScore_(R, P, at); if (s < best) { best = s; bp = k; } }); at[i] = bp; });
  let now = roomScore_(R, P, at), better = true;
  for (let pass = 0; better && pass < (R.passes || 0); pass++) { better = false;
    its.forEach((it, i) => { if (pin[i] != null) return; P.forEach((p, k) => { const was = at[i]; if (was === k) return; at[i] = k; const s = roomScore_(R, P, at); if (s < now) { now = s; better = true; } else at[i] = was; });
      its.forEach((jt, j) => { if (j <= i || at[i] === at[j] || pin[i] != null || pin[j] != null) return; [at[i], at[j]] = [at[j], at[i]]; const s = roomScore_(R, P, at); if (s < now) { now = s; better = true; } else [at[i], at[j]] = [at[j], at[i]]; }); }); }
  return { at, score: now, lay: roomLay_(R, P, at) };
}
/* THE ROOM AS LINES (owner, 21 Dec: photos/measurements in, no AI): a person writes their own room, one object a line, in cm; data/room.json is
   the example it starts from (its rules, weights and words kept). "shelves NAME: N x W x D, H tall[, from B][, holds K kg]" is a stack of N
   adjustable shelves; "surface NAME: W x D at TOP[, C clear][, holds K kg]" a desk, a floor patch; "NAME: W x D x H WEIGHT USE [GROUP]" an object
   (WEIGHT one of R.kg, USE one of R.uses). A line not understood is said by its number, never guessed. Pure. tools/checks/room-organiser.js */
const ROOM_N_ = '(\\d+(?:\\.\\d+)?)', ROOM_X_ = '\\s*[x\u00d7*]\\s*', ROOM_HOLDS_ = '(?:\\s*,\\s*holds\\s*' + ROOM_N_ + '\\s*kg)?';
const ROOM_SHELVES_ = new RegExp('^shelves\\s+(.+?)\\s*:\\s*(\\d+)' + ROOM_X_ + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s*,\\s*' + ROOM_N_ + '\\s*tall(?:\\s*,\\s*from\\s*' + ROOM_N_ + ')?' + ROOM_HOLDS_ + '$', 'i');
const ROOM_SURFACE_ = new RegExp('^surface\\s+(.+?)\\s*:\\s*' + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s+at\\s+' + ROOM_N_ + '(?:\\s*,\\s*' + ROOM_N_ + '\\s*clear)?' + ROOM_HOLDS_ + '(\\s*,\\s*walkway)?$', 'i');
const ROOM_OBJECT_ = new RegExp('^(.+?)\\s*:\\s*' + ROOM_N_ + ROOM_X_ + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s+(\\w+)\\s+(\\w+)(?:\\s+(.+))?$', 'i');
function roomParse_(text, R) {
  const out = Object.assign({}, R, { units: [], surfaces: [], objects: [], placeholder: false }), bad = [], D = R.defaults || {};
  String(text || '').split('\n').forEach((raw, i) => { let l = raw.trim(), m, q; if (!l || l[0] === '#') return;
    const at = {}; while ((q = /\s*,\s*(on|now)\s+(\d+)\s*$/i.exec(l))) { at[q[1].toLowerCase()] = +q[2]; l = l.slice(0, q.index); } /* ", on N" fixed there; ", now N" where it is now (moved freely) */
    if ((m = ROOM_SHELVES_.exec(l))) { const n = Math.min(Number(m[2]), MEASURE_.roomShelvesMax), base = m[6] != null ? +m[6] : (D.base || 0), h = +m[5];
      if (n < 1 || h <= base) { bad.push(i + 1); return; }
      out.units.push({ name: m[1], base, height: h, shelves: Array.from({ length: n }, () => ({ w: +m[3], d: +m[4], gap: (h - base) / n, adjustable: true, maxKg: m[7] != null ? +m[7] : D.shelfKg })) }); return; }
    if ((m = ROOM_SURFACE_.exec(l))) { out.surfaces.push({ name: m[1], w: +m[2], d: +m[3], top: +m[4], gap: m[5] != null ? +m[5] : D.clear, maxKg: m[6] != null ? +m[6] : D.surfaceKg, walkway: !!m[7] }); return; }
    if ((m = ROOM_OBJECT_.exec(l)) && (R.kg || {})[m[5].toLowerCase()] != null && (R.uses || {})[m[6].toLowerCase()] != null) {
      out.objects.push({ name: m[1], w: +m[2], d: +m[3], h: +m[4], weight: m[5].toLowerCase(), use: m[6].toLowerCase(), group: (m[7] || m[1]).trim().toLowerCase(), on: at.on || null, now: at.now || null }); return; }
    bad.push(i + 1); });
  return { R: out, bad };
}
/* the example room as those lines (the box's first words): roomParse_(roomText_(R)) arranges as R does */
const roomText_ = R => { const D = R.defaults || {}, kg = (k, d) => (k != null && k !== d ? ', holds ' + k + ' kg' : '');
  return [].concat((R.units || []).map(u => { const s = (u.shelves || [])[0] || {}; return 'shelves ' + u.name + ': ' + (u.shelves || []).length + ' x ' + s.w + ' x ' + s.d + ', ' + u.height + ' tall' + ((u.base || 0) !== (D.base || 0) ? ', from ' + u.base : '') + kg(s.maxKg, D.shelfKg); }),
    (R.surfaces || []).map(s => 'surface ' + s.name + ': ' + s.w + ' x ' + s.d + ' at ' + s.top + (s.gap !== D.clear ? ', ' + s.gap + ' clear' : '') + kg(s.maxKg, D.surfaceKg) + (s.walkway ? ', walkway' : '')),
    (R.objects || []).map(o => o.name + ': ' + o.w + ' x ' + o.d + ' x ' + o.h + ' ' + o.weight + ' ' + o.use + (o.group && o.group !== o.name.toLowerCase() ? ' ' + o.group : '') + (o.on ? ', on ' + o.on : '') + (o.now ? ', now ' + o.now : ''))).join('\n'); };
/* THE ROOM, ONE PLACEMENT (owner, 25 Dec: the result is a 3D view of the room, isometric, black and white): the arrangement laid out as places
   along the back wall (each stack's shelves, then each surface), every place's box and the holds on it, in cm. Pure; recognised photos will
   fill the same structure. */
const roomPlacement_ = (R, lay) => { const gapX = ROOM_ISO_.gapX; let x = 0; const stacks = [...new Set(lay.L.map(l => l.p.stack))], places = [];
  stacks.forEach(st => { const ls = lay.L.filter(l => l.p.stack === st), w = Math.max(...ls.map(l => Math.max(l.p.w, l.wide)));
    ls.forEach((l, i) => places.push({ name: ls.length > 1 ? st + ' ' + (ls.length - i) : st, k: lay.L.indexOf(l), ui: l.p.ui, fi: l.p.fi, x, z: l.top, w, d: l.p.d || ROOM_ISO_.depth, holds: l.objs.map(o => ({ name: o.name, group: o.group, i: (lay.R.objects || []).indexOf(o), w: o.w, d: o.d, h: o.h })) })); x += w + gapX; });
  const d = Math.max(0, ...places.map(p => Math.max(p.d, ...p.holds.map(t => t.d)))), h = Math.max(0, ...lay.L.map(l => l.top + l.gap));
  return { room: { w: Math.max(gapX, x - gapX), d, h }, places }; }; /* the floor as deep as the deepest place or object on it, no more (owner, 26 Dec: empty floor drew the objects too small to tap) */
/* ITS ISOMETRIC VIEW (owner, 25 Dec: a 3D view of the room, black and white; 26 Dec: every object in it drawn the same 3D way as the room,
   never a flat picture on top): x along the back wall, y out from it, z up; the room, every place and every object solid faces (top, front,
   side) in the page's own colour, drawn back to front. An object is its kind's shape (data/room.json `shapes`: its name's, else its group's,
   else `box`): a few primitives, each a box `b` or an upright cylinder `c` at [x, y, z, w, d, h] as parts of the object's own width x depth x
   height, so a printer is a printer's few boxes at the printer's own size. Of two objects whose outlines would fall on each other the larger
   (both, when alike) is made smaller about its foot till they fall on none. Each object says its name to a screen reader and, tapped, under
   the view. Pure. tools/checks/room-organiser.js */
const ROOM_ISO_ = { c: Math.cos(Math.PI / 6), s: 0.5, width: 360, slab: 2, margin: 6, tap: 26, tapSrc: 'a fingertip at iPhone 13 card width (tools/checks/room-organiser.js MIN_TAP, owner 26 Dec)', gapX: 20, depth: 30, tries: 60, shrink: 0.85, sides: 12 };
const roomShape_ = (R, t) => { const S = (R && R.shapes) || {}; return S[String(t.name || '').toLowerCase()] || S[String(t.group || '').toLowerCase()] || S.box || [['b', 0, 0, 0, 1, 1, 1]]; };
const roomIso_ = (Pl, R, bare) => { const I = ROOM_ISO_, k = I.width / Math.max(1, (Pl.room.w + Pl.room.d) * I.c), pt = (x, y, z) => [(x - y) * I.c * k, ((x + y) * I.s - z) * k];
  const n1 = v => v.toFixed(1), poly = f => pill_('poly', { attrs: { points: f.map(p => pt(...p).map(n1).join(',')).join(' ') } });
  const faces = (x0, y0, z0, w, d, h) => { const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h; return [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]]; };
  const cyl = (x0, y0, z0, w, d, h) => { const cx = x0 + w / 2, cy = y0 + d / 2, ring = z => Array.from({ length: I.sides }, (_, i) => { const a = 2 * Math.PI * i / I.sides; return [cx + Math.cos(a) * w / 2, cy + Math.sin(a) * d / 2, z]; });
    const lo = ring(z0), hi = ring(z0 + h), side = lo.map((p, i) => { const j = (i + 1) % I.sides; return { f: [p, lo[j], hi[j], hi[i]], v: Math.cos(2 * Math.PI * (i + 0.5) / I.sides) + Math.sin(2 * Math.PI * (i + 0.5) / I.sides) }; });
    return side.filter(q => q.v > 0).map(q => q.f).concat([hi]); };
  const solid = (box, parts) => { const [x0, y0, z0, w, d, h] = box; return parts.map(p => ({ p, at: [x0 + p[1] * w, y0 + p[2] * d, z0 + p[3] * h, p[4] * w, p[5] * d, p[6] * h] }))
    .sort((a, b) => (a.at[0] + a.at[1] + a.at[2]) - (b.at[0] + b.at[1] + b.at[2])).map(q => (q.p[0] === 'c' ? cyl : faces)(...q.at).map(poly).join('')).join(''); };
  const { w: W, d: D, h: H } = Pl.room, objs = [], keyed = [], over = [], taps = [];
  const parts = bare ? [] : [[[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], [[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]], [[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]]].map(poly);
  Pl.places.forEach(p => { if (!(bare && p.holds.length)) keyed.push({ key: [p.x, p.z, 0], html: pill_('obj', { attrs: { class: 'room-place', role: null, tabindex: null, 'data-room-place': p.k, 'data-room-u': p.ui, 'data-room-f': p.fi }, html: faces(p.x, 0, p.z - I.slab, p.w, p.d, I.slab).map(poly).join('') }) });
    const fit = Math.min(1, p.w / Math.max(1, p.holds.reduce((n, t) => n + t.w, 0))); let tx = p.x;
    p.holds.forEach(t => { const w = t.w * fit; objs.push({ t, key: [p.x, p.z, 1 + tx], x: tx, w, d: Math.min(t.d, p.d), z: p.z, g: 1 }); tx += w; }); });
  const boxOf = o => { const w = o.w * o.g, d = o.d * o.g; return [o.x + (o.w - w) / 2, (o.d - d) / 2, o.z, w, d, o.t.h * o.g]; };
  const rectOf = o => { const [x0, y0, z0, w, d, h] = boxOf(o), q = [].concat(...[z0, z0 + h].map(z => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]].map(([x, y]) => pt(x, y, z))));
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  objs.forEach((o, i) => { o.r = rectOf(o); for (let n = 0, hit; n < I.tries && (hit = objs.slice(0, i).filter(p => hits(o.r, p.r))).length; n++) hit.forEach(p => [p, o].filter(q => q.r.w >= Math.max(p.r.w, o.r.w) * I.shrink).forEach(q => { q.g *= I.shrink; q.r = rectOf(q); })); });
  const xs = [], ys = []; (bare ? [].concat(...Pl.places.filter(p => !p.holds.length).map(p => [].concat(...faces(p.x, 0, p.z - I.slab, p.w, p.d, I.slab)))) : [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0], [0, 0, H], [W, 0, H], [0, D, H]]).forEach(p => { const q = pt(...p); xs.push(q[0]); ys.push(q[1]); });
  objs.forEach(o => { xs.push(o.r.x, o.r.x + o.r.w); ys.push(o.r.y, o.r.y + o.r.h); });
  const l = Math.min(...xs) - I.margin, r = Math.max(...xs) + I.margin, top = Math.min(...ys) - I.margin, bot = Math.max(...ys) + I.margin;
  /* a finger's worth round every object (owner, 26 Dec: small objects hard to tap on an iPhone): an unseen tap area at least I.tap of the drawing's I.width */
  const u = I.tap * (r - l) / I.width;
  objs.forEach(o => { const r = o.r, name = String(o.t.name), shape = roomShape_(R, o.t), hw = Math.max(r.w, u), hh = Math.max(r.h, u), hit = [r.x + (r.w - hw) / 2, r.y + (r.h - hh) / 2, hw, hh];
    over.push({ key: o.key, html: pill_('obj', { attrs: { 'aria-label': name, 'data-room-name': name, 'data-room-i': o.t.i, style: 'touch-action:none;cursor:grab', 'data-room-box': [r.x, r.y, r.w, r.h].map(n1).join(' '), 'data-room-size': boxOf(o).slice(3).map(n1).join(' '), 'data-room-shape': JSON.stringify(shape), 'data-room-hit': bare ? null : hit.map(n1).join(' ') },
      html: '' + solid(boxOf(o), shape) }) });
    if (!bare) taps.push({ key: o.key, html: '<rect class="room-hit" data-room-for="' + o.t.i + '" x="' + n1(hit[0]) + '" y="' + n1(hit[1]) + '" width="' + n1(hw) + '" height="' + n1(hh) + '" fill="transparent" stroke="none"></rect>' }); });
  /* TAP AREAS BENEATH EVERY DRAWING (owner, 27 Dec: the stationery pot's tap selected the desk lamp, the dumbbells' a shelf): an object's
     finger-sized area is drawn under the whole picture, so wherever a drawing shows, the tap is what is drawn (the drawing's own order
     decides), and an area only catches the empty margin round its object. roomTapOf_ reads it. tools/checks/room-tap-order.js */
  taps.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2]).forEach(o => parts.push(o.html));
  /* painter's order from the geometry (owner, 26 Dec: the shelf above covers what stands below it): each stack, low to high, a board then what stands on it */
  keyed.concat(over).sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2]).forEach(o => parts.push(o.html));
  return pill_('fig', { attrs: { viewBox: [l, top, r - l, bot - top].map(n1).join(' '), 'aria-label': Pl.places.filter(p => p.holds.length).map(p => p.name + ': ' + p.holds.map(t => t.name).join(', ')).join('; ') }, html: parts.join('') }); };
/* one object alone, as its own picture for the add tags: an object on nothing, a set of shelves, a surface; only the object itself, never the
   room's floor and walls round it nor a shelf under an object (owner, 26 Dec) */
const roomOne_ = (R, t) => roomIso_({ room: { w: t.w, d: t.d, h: t.h }, places: t.shelves ? Array.from({ length: t.shelves }, (_, i) => ({ name: '', k: null, x: 0, z: i * t.h / t.shelves + ROOM_ISO_.slab, w: t.w, d: t.d, holds: [] }))
  : [{ name: '', k: null, x: 0, z: t.at || 0, w: t.w, d: t.d, holds: t.name ? [Object.assign({ i: -1 }, t)] : [] }] }, R, true);
const roomHtml_ = (R, bad) => { const said = t => pill_('row', { html: pill_('said', { attrs: { class: ['pill', 'room-say'] }, text: t }) });
  const P = roomPlaces_(R), its = R.objects || [], to = n => (n >= 1 && n <= P.length ? n - 1 : null);
  /* AS IT IS, THEN THE BEST (owner, 28 Dec: his room as it is and a better arrangement): a room whose objects say where they stand
     now (", now N") is drawn as it is first, then as arranged; fixed objects stay put in both */
  const now = P.length && its.some(o => o.now) ? roomIso_(roomPlacement_(R, roomLay_(R, P, its.map(o => (to(o.on) != null ? to(o.on) : to(o.now))))), R) + said('\u2193') : ''; /* an arrow, no words: as it is, then as it could be */
  return (bad.length ? said({ w: 'room-bad', vars: { n: bad.join(', ') } }) : '') + now + (P.length ? roomIso_(roomPlacement_(R, roomBest_(R).lay), R) : ''); };
/* every kind one can add: the example's objects, then the kinds kept only to be added (data/room.json `kinds`) */
const roomKinds_ = R => (R.objects || []).concat(R.kinds || []);
let ROOM_ = null;
const roomRoom_ = () => ROOM_ || (ROOM_ = get_('data/room.json').then(R => { if (!R) ROOM_ = null; return R; }));
/* ONE'S OWN ROOM, BY PICTURES (owner, 26 Dec: done visually, no lines typed): the room stays plain numbers (roomText_, kept in one's own
   Docket cell `room` when signed in; a guest's stay on this page) and every tap changes those numbers: an add tag adds a set of shelves, a
   surface or one of the example's kinds of object; an object dragged onto a place stays there (", on N"); the one tapped is said, and its - and +
   tags make it smaller or bigger (a set of shelves: one shelf fewer or more), its remove tag takes it away. tools/checks/room-organiser.js */
let ROOM_TEXT_ = null, ROOM_SEL_ = null, ROOM_DRAG_ = null, ROOM_SAVE_T_ = 0;
const roomOwn_ = () => { if (ROOM_TEXT_ == null) { const D = KIND_ANSWER_['docket:fetch'] || {}, c = (USER && D.todo && cellOf_(D.todo)) || {}; if (typeof c.room === 'string' && c.room.trim()) ROOM_TEXT_ = c.room; } return ROOM_TEXT_; };
const roomNow_ = R => roomParse_(roomOwn_() != null ? roomOwn_() : roomText_(R), R);
const roomName_ = (R, s) => !s ? '' : s.k === 'o' ? ((R.objects || [])[s.i] || {}).name : s.k === 'u' ? ((R.units || [])[s.i] || {}).name : ((R.surfaces || [])[s.i] || {}).name;
const roomDraw_ = (f, R) => { const o = f.querySelector('.room-out'); if (!o) return; const p = roomNow_(R), name = roomName_(p.R, ROOM_SEL_);
  if (!name) ROOM_SEL_ = null;
  o.innerHTML = roomHtml_(p.R, p.bad).replace(/<svg /g, '<svg style="display:block;width:100%;height:auto;touch-action:none" '); /* the drawing fills its pill, the card's width; a finger on it drags, never scrolls the page */
  if (ROOM_SEL_) o.querySelectorAll(ROOM_SEL_.k === 'o' ? '[data-room-i="' + ROOM_SEL_.i + '"]' : '[data-room-' + ROOM_SEL_.k + '="' + ROOM_SEL_.i + '"]').forEach(g => { g.classList.add('room-sel'); g.setAttribute('stroke-width', MEASURE_.roomSelStroke); });
  const tools = f.querySelector('.room-tools'), at = f.querySelector('.room-tapped'); if (tools) tools.hidden = !ROOM_SEL_; if (at) at.textContent = name || '\u00a0';
  const adds = f.querySelector('.room-adds'); if (adds && !adds.firstChild) { const E = (R.units || [])[0], S = (R.surfaces || [])[0], add = (a, label, html) => pill_('choice', { attrs: { class: ['pill', 'room-add'], type: 'button', 'data-room-add': a, 'aria-label': label }, html: html.replace('<svg ', '<svg style="height:var(--target);width:auto" ') });
    adds.innerHTML = [E ? add('u', E.name, roomOne_(R, { w: E.shelves[0].w, d: E.shelves[0].d, h: E.height - (E.base || 0), shelves: E.shelves.length })) : '', S ? add('s', S.name, roomOne_(R, { w: S.w, d: S.d, h: S.top || S.gap, at: S.top })) : '']
      .concat(roomKinds_(R).map((t, i) => add('o' + i, t.name, roomOne_(R, t)))).join(''); } };
const roomSet_ = (f, text) => { ROOM_TEXT_ = text; roomRoom_().then(R => { if (R && f && f.isConnected) roomDraw_(f, R); });
  if (!USER) return; clearTimeout(ROOM_SAVE_T_); ROOM_SAVE_T_ = setTimeout(() => docketCellSave_(c => { c.room = text; return c; }), MEASURE_.legoSaveMs); };
const roomEdit_ = (f, change) => roomRoom_().then(R => { if (!R) return; const p = roomNow_(R); change(p.R, R); roomSet_(f, roomText_(p.R)); });
const roomCm_ = v => Math.max(1, Math.round(v));
const roomSize_ = (r, s, up) => { const x = s.k === 'o' ? r.objects[s.i] : s.k === 'u' ? r.units[s.i] : r.surfaces[s.i]; if (!x) return;
  if (s.k === 'o') Object.keys(x).filter(a => a !== 'on' && typeof x[a] === 'number').forEach(a => { x[a] = roomCm_(up ? x[a] * MEASURE_.roomStep : x[a] / MEASURE_.roomStep); });
  else if (s.k === 'u') { const n = x.shelves.length, g = (x.height - (x.base || 0)) / n; if (up ? n >= MEASURE_.roomShelvesMax : n <= 1) return; if (up) x.shelves.push(Object.assign({}, x.shelves[0])); else x.shelves.pop(); x.height = roomCm_((x.base || 0) + g * x.shelves.length); }
  else x.w = roomCm_(up ? x.w * MEASURE_.roomStep : x.w / MEASURE_.roomStep); };
document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target; if (!t) return; const f = t.closest('form'); if (!f || !f.querySelector('.room-out')) return;
  const add = t.closest('[data-room-add]'), act = t.closest('[data-room-act]'), g = roomTapOf_(t);
  if (add) { e.preventDefault(); const a = add.getAttribute('data-room-add'); roomEdit_(f, (r, R) => { const n = k => (r[k] || []).length + 1;
      if (a === 'u') { r.units.push(JSON.parse(JSON.stringify(Object.assign({}, R.units[0], { name: R.units[0].name + ' ' + n('units') })))); ROOM_SEL_ = { k: 'u', i: r.units.length - 1 }; }
      else if (a === 's') { r.surfaces.push(Object.assign({}, R.surfaces[0], { name: R.surfaces[0].name + ' ' + n('surfaces') })); ROOM_SEL_ = { k: 'f', i: r.surfaces.length - 1 }; }
      else { r.objects.push(Object.assign({}, roomKinds_(R)[+a.slice(1)], { on: null, now: null })); ROOM_SEL_ = { k: 'o', i: r.objects.length - 1 }; } }); return; }
  if (act && ROOM_SEL_) { e.preventDefault(); const s = ROOM_SEL_, a = act.getAttribute('data-room-act');
    roomEdit_(f, r => { if (a === 'remove') { (s.k === 'o' ? r.objects : s.k === 'u' ? r.units : r.surfaces).splice(s.i, 1); ROOM_SEL_ = null; if (s.k === 'o') return;
      const P = roomPlaces_(r); r.objects.forEach(o => { if (o.on > P.length) o.on = null; }); } else roomSize_(r, s, a === 'bigger'); }); return; }
  if (!g || ROOM_DRAG_ && ROOM_DRAG_.moved) { ROOM_DRAG_ = null; return; }
  ROOM_SEL_ = g.hasAttribute('data-room-i') ? { k: 'o', i: +g.getAttribute('data-room-i') } : g.getAttribute('data-room-u') ? { k: 'u', i: +g.getAttribute('data-room-u') } : { k: 'f', i: +g.getAttribute('data-room-f') };
  roomRoom_().then(R => { if (R) roomDraw_(f, R); }); });
/* an object dragged by finger or mouse: dropped on a place (or the nearest one), it stays there */
/* WHAT A TAP IS ON: the drawn object or place under the finger, else the object whose tap area (beneath every drawing) it fell in */
const roomTapOf_ = t => { if (!t || !t.closest) return null; const g = t.closest('.room-out [data-room-name], .room-out [data-room-place]'); if (g) return g;
  const h = t.closest('.room-out .room-hit'), o = h && h.closest('.room-out'); return o ? o.querySelector('[data-room-name][data-room-i="' + h.getAttribute('data-room-for') + '"]') : null; };
document.addEventListener('pointerdown', e => { const g0 = roomTapOf_(e.target), g = g0 && g0.hasAttribute('data-room-i') ? g0 : null; ROOM_DRAG_ = g ? { i: +g.getAttribute('data-room-i'), x: e.clientX, y: e.clientY, g, moved: false } : null;
  if (g && e.pointerId != null && g.setPointerCapture) try { g.setPointerCapture(e.pointerId); } catch (x) {} });
document.addEventListener('pointermove', e => { const d = ROOM_DRAG_; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > MEASURE_.roomDragPx) d.moved = true;
  if (d.moved) d.g.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
document.addEventListener('pointerup', e => { const d = ROOM_DRAG_; if (!d || !d.moved) return; const o = d.g.closest('.room-out'), f = o && o.closest('form'); if (!f) return;
  const ps = [...o.querySelectorAll('[data-room-place]')]; let best = null, near = Infinity;
  ps.forEach(p => { const b = p.getBoundingClientRect(), m = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY); if (m < near) { near = m; best = p; } });
  const hit = document.elementFromPoint && document.elementFromPoint(e.clientX, e.clientY), at = (e.target && e.target.closest && e.target.closest('.room-out [data-room-place]')) || (hit && hit.closest && hit.closest('.room-out [data-room-place]')) || best;
  if (at) roomEdit_(f, r => { const x = r.objects[d.i]; if (x) { x.on = +at.getAttribute('data-room-place') + 1; ROOM_SEL_ = { k: 'o', i: d.i }; } });
  setTimeout(() => { ROOM_DRAG_ = null; }, 0); });
/* a drag the browser takes back puts the object back */
document.addEventListener('pointercancel', () => { if (ROOM_DRAG_) ROOM_DRAG_.g.style.transform = ''; ROOM_DRAG_ = null; });
/* THE ROOM ORGANISER IS A TASK (owner, 25 Dec; 26 Dec: done visually): its drawing first, the whole card wide, in a pill like every other
   object; the one tapped said with its -, + and remove tags; the add tags, each a picture; then walk-round photos, kept (js/room-photos.js), and the plain truth that
   recognising objects from them is not built (no AI, owner 28 Dec). No lines to type, no how-to words. */
const roomSaid_ = () => (typeof ROOM_BUILT_ === 'string' ? ROOM_BUILT_ : ''); /* the last build's answer (js/room-photos.js), once loaded */
function roomTask_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  lazyJs_(); /* the photos' builder (js/room-photos.js, @lazy) asked for now: never in the first screen's bytes */
  roomRoom_().then(R => { if (R) document.querySelectorAll('form .room-out').forEach(o => { if (!o.firstChild) roomDraw_(o.closest('form'), R); }); });
  const act = (a, t, w) => pill_('choice', { attrs: { class: 'pill', type: 'button', 'data-room-act': a, 'aria-label': sayRaw_({ w }) }, text: t });
  return pill_('form', { html: [pill_('body', { attrs: { class: ['pill', 'room-out'], style: 'display:block' } }),
    pill_('row', { attrs: { class: 'room-tools', hidden: true }, html: [pill_('said', { attrs: { class: ['pill', 'room-tapped'], 'aria-live': 'polite' }, html: '&nbsp;' }), act('smaller', '\u2212', 'room-smaller'), act('bigger', '+', 'room-bigger'), act('remove', '\u00d7', 'remove')] }),
    pill_('row', { attrs: { class: 'room-adds' }, html: '' }), photoRow_(x),
    pill_('row', { html: [pill_('said', { attrs: { class: 'pill' }, text: sayRaw_({ w: 'room-from-photos' }) }), pill_('said', { attrs: { class: ['pill', 'room-built'], 'aria-live': 'polite', hidden: !roomSaid_() }, text: roomSaid_() })] })] });
}
/* A TOOL TAPPED: open under its card, tapped again closed; Read aloud speaks the card's body (again: stops). */
/* THE PIN BEING CHANGED, under one's own card's row: the boxes as dots, what was said, then the keys (sign.js signKeys_). */
const pinPart_ = () => { const dots = from => SIGN.pin.map((d, i) => pill_('choice', { do: 'sign-undigit', data: { i }, on: true, text: '\u2022' })).slice(from, from + SIGN_PIN_LEN);
  return pill_('row', { html: dots(0).concat(dots(SIGN_PIN_LEN), SIGN.said ? [pill_('said', { text: SIGN.said })] : []) }) + signKeys_(); };
let CARD_LISTEN_ = null; /* the one listening in progress (Speak), stopped by its tag */
/* READ ALOUD SPEAKS ONLY WHILE ITS TAG IS PRESSED (Finder sweep, 26 Dec: "Read aloud never stops"): the one reading (its utterance and card),
   stopped when its tag is tapped again, and by cardSayHeld_ after every paint when its tag is no longer pressed on screen: another tool of
   the card taken, the card gone (another step, back, home), so a reading never outlives the tag that started it. tools/checks/read-aloud-stops.js */
let CARD_SAYING_ = null;
const cardSayStop_ = () => { CARD_SAYING_ = null; try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* nothing to stop */ } };
const cardSayHeld_ = () => { const s = CARD_SAYING_; if (!s) return;
  const tag = document.querySelector('[data-do="card-tool"][data-t="read"][data-k="' + String(s.k).replace(/["\\]/g, '\\$&') + '"]');
  if (CARD_TOOL_[s.k] !== 'read' || !tag) { if (CARD_TOOL_[s.k] === 'read') CARD_TOOL_[s.k] = ''; cardSayStop_(); } };
if (typeof window === 'object' && window.addEventListener) window.addEventListener('pagehide', () => cardSayStop_());
/* READ ALOUD SAYS THE WORDS, NEVER A DRAWING (feature audit, 26 Dec: "ABC19 cm10 cm. ABC is…": a figure's labels were spoken, run together, before
   the stem): a figure, picture or drawing (figure, svg, img, canvas, math's hidden copy, aria-hidden) is left out of what is spoken.
   tools/checks/read-aloud-words.js. because: should.word */
const CARD_SAID_SKIP_ = 'figure, svg, img, canvas, picture, [aria-hidden="true"], .katex-mathml, .ans-fig';
const cardSaid_ = n => { const k = n.cloneNode(true); if (k.dataset && k.dataset.say) return k.dataset.say; if (k.matches && k.matches(CARD_SAID_SKIP_)) return ''; k.querySelectorAll(CARD_SAID_SKIP_).forEach(e => e.remove()); k.querySelectorAll('[data-say]').forEach(e => { e.textContent = e.dataset.say; }); return k.textContent; };
const cardTool_ = el => { const k = el.dataset.k, t = el.dataset.t;
  if (t === 'signout') { pathGo_({ t: 'signout' }); return; } /* one's own card: the one way to sign out (shell.js) */
  if (t === 'pin') { signPinChange_(); return; }
  if (t === 'send') { sendTap_(el); return; } /* SEND ACTS AT ONCE (owner, 26 Dec): the phone's share sheet, never a part that opens (js/learn.js sendTap_) */
  /* PRIVATE ADDRESS FOR SIRI (owner, 12 Dec; backend post-account.gs postDocketAddressOf_): one's own Docket's address, asked when tapped, shown
     under one's own card to copy; never kept on the page. docs/siri.md. */
  if (t === 'address' || t === 'address-new') { if (t === 'address' && CARD_TOOL_[k] === 'address') { CARD_TOOL_[k] = ''; paint(); return; }
    CARD_TOOL_[k] = 'address'; CARD_ADDRESS_ = ''; paint();
    asked_(() => api({ action: 'task', what: 'address', door: 'fetch', personId: USER.personId || '', renew: t === 'address-new' })).then(r => { CARD_ADDRESS_ = (r && r.address) || (r && r.error) || ''; paint(); }).catch(() => {}); return; }
  /* READ ALOUD AND SPEAK ARE ON WHILE THEY RUN (sweep, 22 Dec: tapped off, they changed nothing on screen): the tag is pressed while the card
     is read or listened to; tapped again it stops and lets go, and it lets go by itself when the reading is read through or the listening ends. */
  const toolOff_ = () => { if (CARD_TOOL_[k] === t) { CARD_TOOL_[k] = ''; paint(); } };
  if ((t === 'read' || t === 'speak') && (CARD_TOOL_[k] === t || (t === 'read' && CARD_SAYING_ && CARD_SAYING_.k === k))) { if (t === 'read') cardSayStop_(); if (t === 'speak' && CARD_LISTEN_) { try { CARD_LISTEN_.abort(); } catch (e) { /* already ended */ } CARD_LISTEN_ = null; } toolOff_(); return; }
  if (t === 'read') { const c = el.closest('.card'), sp = window.speechSynthesis; if (!sp) return; cardSayStop_();
    /* a part with `data-say` is spoken as it says (a word to spell is heard, never shown: settings.json englishWeb `say`) */
    const said = cardSaid_;
    const words = c ? [...c.querySelectorAll('.card > div > :not(.item):not(.chips):not(form)')].map(said).filter(x => x.trim()).join('. ') : ''; if (words.trim()) { const u = new SpeechSynthesisUtterance(words); if (el.dataset.lang) u.lang = el.dataset.lang; u.onend = () => { if (CARD_SAYING_ && CARD_SAYING_.u === u) { CARD_SAYING_ = null; toolOff_(); } }; /* let go when read through (only this reading: an earlier one cancelled ends late, and let go of this one while it still spoke); a voice that fails keeps it pressed until tapped again */ CARD_SAYING_ = { u, k }; CARD_TOOL_[k] = t; paint(); sp.speak(u); } return; }
  /* SPEAKABLE (owner, 22 Dec): the browser turns what is said into words (Web Speech API), put in the card's answer and sent as if typed, so the
     one marker marks it; never AI judging */
  if (t === 'speak') { const c = el.closest('.card'), box = c && c.querySelector('.ans-box'), SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!box || !SR) return;
    const r = new SR(); r.lang = el.dataset.lang || 'en-GB'; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = e => { box.value = String(e.results[0][0].transcript || '').trim().replace(/[.!?]+$/, '').toLowerCase(); box.dispatchEvent(new Event('input', { bubbles: true })); learnSubmit_(box); toolOff_(); };   /* the answer's one send (js/learn.js), as Enter does */
    r.onend = () => { CARD_LISTEN_ = null; }; /* pressed until tapped again, or an answer heard (a listening that fails keeps it, as Read aloud) */ CARD_LISTEN_ = r; CARD_TOOL_[k] = t; paint(); r.start(); return; }
  const was = CARD_TOOL_[k] || ''; 
  CARD_TOOL_[k] = t === 'ruler' ? (was === 'ruler' ? 'protractor' : was === 'protractor' ? '' : 'ruler') : was === t ? '' : t; paint(); };
/* ONE ENTRY PILL (owner, 4 Dec): every answer the site gives to a task a person sent (waiting, saved, refused, not
   saved) is shown by this one function, in the pill, in words from the word list; the backend's answer is saved when it says ok or success.
   because: should.oneway+should.word */
/* choices:entry */
function entry_(send, then) {
  STORE.said = null;
  return asked_(send).then(d => { const ok = !!(d && (d.ok || d.success)); STORE.said = ok ? (d.warn ? String(d.warn) : { w: 'saved' }) : d && d.error ? String(d.error) : { w: 'not-saved' }; if (ok && then) then(d); paint(); })
    .catch(() => { STORE.said = { w: 'not-saved' }; paint(); });
}
document.addEventListener('submit', e => {
  if (e.target && e.target.dataset && e.target.dataset.share != null) { e.preventDefault(); const k = e.target.dataset.share, x = (typeof stuffTasksBuild_ === 'function' ? stuffTasksBuild_() : []).find(y => pickKey_(y) === k);
    if (x) { taskShareTyped_(x, e.target.elements.w && e.target.elements.w.value); e.target.reset(); } return; }
  if (e.target && e.target.dataset && e.target.dataset.sheet != null) { e.preventDefault(); sheetTap_({ dataset: { key: e.target.dataset.sheet, op: 'send', w: e.target.elements.w && e.target.elements.w.value } }); e.target.reset(); return; }
  const form = e.target, x = form && form.dataset && ACT_ROWS_[form.dataset.act];
  if (!x) return;
  e.preventDefault();
  const a = kindActs_(x)[Number(form.dataset.i)], body = { action: a.route, personId: USER.personId || '' };
  Object.assign(body, a.set || {});
  Object.keys(a.send || {}).forEach(k => { body[k] = x[a.send[k]]; });
  (a.ask || []).forEach(q => { const v = form.elements[q.f] && String(form.elements[q.f].value).trim(); if (v) body[q.f] = v; });
  entry_(() => api(body), () => { Object.keys(ACT_CHOSEN_).forEach(c => { if (c.indexOf(form.dataset.act + ':') === 0) delete ACT_CHOSEN_[c]; }); kindAsks_(); });
});
/* A KIND MADE FROM OTHERS (kinds.json `make`): each row of a named kind that has its `when` detail becomes this kind's row, its details
   copied by `map` (this detail: that one) and `set`, after the kind's own asked rows; nothing is stored twice. because: word:derive (least work: a copy is work that helps nobody) */
function kindMake_() {
  const K = KINDS_(), rows = k => DATA[k + 's'] || DATA[(K[k].sheet || {}).tab] || [];
  Object.keys(K).filter(k => K[k].make).forEach(k => { keep_(k + 's', [].concat(ASKS_.rows[k] || [], ...[].concat(K[k].make).map(m => (K[m.kind] ? [].concat(rows(m.kind)) : [])
    .filter(r => r && r[m.when]).map((r, i) => Object.assign({ id: m.kind + '-' + (r.id || r[[].concat((K[m.kind].sheet || {}).id || [])[0]] || i) }, m.set || {}, /* its own key, so each is chosen alone. because: should.word */ ...Object.keys(m.map || {}).map(f => (r[m.map[f]] != null ? { [f]: r[m.map[f]] } : {}))))))); });
}
/* ONE WAY TO MAKE ANYTHING, ONE WAY TO CHANGE ANYTHING (owner, 4 Dec): a task is made by picking its kind, then each of its typed details by
   picking (kinds.json `list.details`, else the kind's `fields`: a choice its options, a date the next days, a flag yes or no, words the values
   already held, else typed); the task exists once its last detail is filled, sent as the one action `item` (mode write). A task is changed by
   tapping one of its detail pills and picking the new value, the same picker, the same write: tasks, lessons, a person's own details (their
   settings) alike. No per-kind form. tools/checks/one-make.js. because: should.oneway+site.form */
const detailsOf_ = k => { const K = KINDS_()[k] || {}, l = ((K.list || {}).details) || (Array.isArray(K.details) ? K.details : Object.keys(K.details || {}).map(f => Object.assign({ f }, K.details[f])));
  const own = [].concat(((K.sheet || {}).id) || [], ((K.sheet || {}).owner) || []);
  return l.filter(F => F && F.f && own.indexOf(colName_(F.f)) === -1 && /^(person|)$/.test(F.given_by || '')).map(F => (typeof F.def === 'boolean' && !F.type ? Object.assign({ type: 'flag' }, F) : F)); };
/* A TYPED AMOUNT OF MONEY is in the currency's whole units; kept in its minor unit (pence). because: world:standards */
const typed_ = (k, f, v) => (detailUnit_(k, f) === 'pence' && v !== '' && !isNaN(v) ? String(Math.round(Number(v) * Math.pow(10, minorUnit_()))) : v);
/* WHO MAY CHANGE A KIND (nothing is added on the site, owner 13 Dec): signed in, the kind kept in a store (its `sheet`), and its `edit`/`new` who if it names one; the backend decides again (tasks.gs taskMayWrite_). */
const mayEdit_ = k => { const K = KINDS_()[k] || {}, who = (K.edit || {}).who;
  return !!USER && !!K.sheet && detailsOf_(k).length > 0 && (!who || who === 'signedIn' || may_(who)); };
/* THE PICKS FOR ONE DETAIL: its options, yes / no, the values already held; a date the device's own date picker; words or a number typed; a detail
   not needed may be left (Any). The detail's name is the pill before them. because: site.form */
const pickPart_ = (k, F, act) => { const t = F.type || 'text', b = (v, say) => pill_('choice', { do: act, data: { f: F.f, v }, text: say });
  const vals = t === 'choice' && Array.isArray(F.options) ? F.options : /^(flag|date|when|number)$/.test(t) ? []
    : [...new Set(stuffTasksBuild_().filter(x => x.kind === k && x[F.f] != null && x[F.f] !== '' && typeof x[F.f] !== 'object').map(x => String(x[F.f])))];
  return pill_('row', { html: (t === 'flag' ? [b('TRUE', { w: 'yes' }), b('', { w: 'no' })] : vals.map(v => b(v, detailWords_(k, F.f, v)))).concat(F.need ? [] : [b('', { w: 'any' })]) }) /* the pills. because: site.form */
    + (/^(choice|flag)$/.test(t) ? '' : pill_('row', { html: (t === 'when' ? ['date', 'datetime-local'] : [t === 'number' ? 'number' : t === 'date' ? 'date' : 'text']).map(ty => /* a when: its day, or its day and time (owner, 9 Dec: a lesson is a task with a time) */
      pill_('typed', { attrs: { type: ty, enterkeyhint: 'done' }, data: { mk: act, f: F.f }, hint: label_(k, F.f), label: label_(k, F.f) })) })); }; /* the pills. because: site.form */
const MAKE_ = { got: {}, at: null, change: '' };
/* THE ONE WRITE, its answer said by the one entry (entry_). because: persons (knows the one task they want by choosing) */
const writeTask_ = (k, task) => entry_(() => api({ action: 'task', mode: 'write', kind: k, task }), () => kindAsks_());
/* CHANGE: on a chosen task a person may change, every detail is a pill; tapped, its picks follow; picked, it is written. */
/* A RECORD'S DETAILS TO CHANGE (owner, 5 Dec: Me drawn with the same card and row as everything else): each detail the one card, its pill row
   its label then its value, the pill to tap to change it (owner, 6 Dec: pills only), and its choices under it while chosen.
   A CARD SHOWS ONLY DETAILS THAT HAVE A VALUE (owner, 10 Dec): a detail with none is no row, never an empty row said as unset (tools/checks/card-valued.js). because: should.once+site.form */
const cardValued_ = (x, f) => x[f] != null && x[f] !== '';
const changePills_ = x => { const k = x.kind, F = detailsOf_(k).find(G => G.f === MAKE_.change); MAKE_.at = x;
  return detailsOf_(k).filter(G => cardValued_(x, G.f)).map(G => taskCardOf_({ tags: [label_(k, G.f), pill_('choice', { do: 'change', data: { f: G.f }, on: G.f === MAKE_.change,
      text: detailWords_(k, G.f, x[G.f]) })], html: [F && F === G ? pickPart_(k, F, 'change-v') : ''] })).join('') + addDetail_(x, k, F); };
/* ADD A DETAIL (owner, 10 Dec: any record may carry any detail its kind allows): every card one may change ends in one control, its
   pills the kind's details that have no value; one tapped, its choices (or a box to type in) follow, picked it is written as any change. because: should.once+site.form */
/* A SETTING IS NEVER A DETAIL ONE ADDS (owner, 13 Dec card spec): a detail kinds.json lists as a `setting` (travel mode, email switches, multipliers)
   is the site's own, never offered under Add a detail; one list for every kind (kinds.json details.setting). tools/checks/card-valued.js. because: should.once */
const settingOf_ = f => [].concat(TASK_KINDS.settings || []).indexOf(f) !== -1;
const addDetail_ = (x, k, F) => { const empty = detailsOf_(k).filter(G => !cardValued_(x, G.f) && !settingOf_(G.f)); if (!empty.length) return '';
  return taskCardOf_({ tags: [pill_('said', { text: { w: 'add-detail' } })], html: [pill_('row', { data: { acts: true }, html: empty.map(G => pill_('choice', { do: 'change', data: { f: G.f }, on: !!F && G.f === F.f, text: label_(k, G.f) })) }), F && empty.some(G => G.f === F.f) ? pickPart_(k, F, 'change-v') : ''] }); };
const changeSet_ = (f, v) => { const x = MAKE_.at, K = x && defOf_(x); if (!K) return; const idc = [].concat(K.sheet.id)[0];
  const task = { [idc]: x[idc] || x.id, [f]: v }; x[f] = v; MAKE_.change = ''; writeTask_(x.kind, task); };
/* A TYPED VALUE IS PICKED by Enter or by leaving the box (a date by choosing it). because: site.form */
const pickTyped_ = t => { const v = String(t.value).trim(); const k = (MAKE_.at || {}).kind;
  if (v) changeSet_(t.dataset.f, typed_(k, t.dataset.f, v)); };
document.addEventListener('keydown', e => { const t = e.target; if (t && t.dataset && t.dataset.mk && e.keyCode === MEASURE_.enterKey) { e.preventDefault(); pickTyped_(t); } }); /* 13: the Enter key (UI Events KeyboardEvent.keyCode). because: world:standards */
document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.mk) pickTyped_(t); });
/* SETTINGS ARE THE PERSON'S OWN DETAILS (owner, 4 Dec): with their handle chosen, their own record's details (kinds/person.json `fields`: their
   one channel, how they travel, which emails) are pills, changed as any detail is (changePills_); no settings area of its own. because: should.oneway+persons */
const mePart_ = () => { if (!USER || !mayEdit_('person')) return ''; const x = Object.assign({}, USER, { kind: 'person', person_id: USER.personId || USER.person_id || '' });
  return changePills_(x); };
/* A CARD SERVES ITS KIND'S END, AND NOTHING MORE ON ITS FACE (least-noticing): its heading, and for a kind with time (its `order`, or a detail
   the schema types date, time or moment) the next actual occurrences, worked from the rule; every other detail waits behind a tap. A detail
   the occurrences are worked from (RFC 5545's words) is never a line: the events are said, not the rule. because: word:notice (a person can notice only so much at once) */
/* the heading is the kind's first needed detail (`list.need`), else the record's proper name; a detail is part of the rule by its schema (`rule`). */
const cardHead_ = x => { const n = (((defOf_(x) || {}).list || {}).need || [])[0]; return n && x[n] ? n : x.name ? 'name' : x.title ? 'title' : x.full_name ? 'full_name' : 'id'; }; /* because: word:word (the site uses each word in one sense only) */
const cardTimes_ = k => { const K = KINDS_()[k] || {}; /* because: word:time (everything is in a place at a time, and change takes time) */
  return [].concat(K.order || [], (((K.list || {}).details) || []).filter(d => /^(date|time|moment)$/.test(d.type)).map(d => d.f)); };
/* THE NEXT OCCURRENCES of a timed record, in time order (from now): a rule's events (shared.js tickOccur_), a daily HH:MM its next today or
   tomorrow, a date or list of dates its next ones; else its last. The two next are shown (now, and what follows). because: word:time (everything is in a place at a time, and change takes time) */
const CARD_NEXT_ = 2; /* because: word:time (everything is in a place at a time, and change takes time) */
function cardNext_(x) {
  const now = tickMin_(new Date().toISOString()), day = TICK_DAY_MIN, d0 = Math.floor(now / day) * day, got = [];
  if (whenRead_(x).start != null) tickOccur_(x, now, now + TICK_.aheadDays * day).forEach(m => got.push(m)); /* because: word:time (everything is in a place at a time, and change takes time) */
  else { const w = whenRead_(x); [{ v: w.dates.concat(w.day != null ? [w.day] : []) }].concat(cardTimes_(x.kind).filter(f => f !== 'when' && WHEN_OLD_.indexOf(f) < 0).map(f => ({ v: x[f] }))).forEach(({ v: V }) => [].concat(V == null ? [] : V).forEach(v => { const hm = HH_MM_PARTS_RE.exec(String(v)); /* because: world:standards */
    const m = hm ? d0 + +hm[1] * 60 + +hm[2] : tickMin_(v); if (m != null) got.push(hm && m < now ? m + day : m); })); } /* because: world:standards */
  const s = [...new Set(got)].sort((a, b) => a - b), next = s.filter(m => m >= now); /* because: word:time (everything is in a place at a time, and change takes time) */
  return (next.length ? next : s.slice(-1)).slice(0, CARD_NEXT_).map(m => ({ m, today: Math.floor(m / day) === Math.floor(now / day) }));
}
const cardWhen_ = o => sayRaw_({ when: o.m * 6e4, opts: Object.assign({ hour: '2-digit', minute: '2-digit', timeZone: 'UTC' },
  o.today ? {} : { weekday: 'short', day: 'numeric', month: 'short' }) }); /* because: world:standards */
/* THE FACE: the heading and its times (`· 14:00`); THE REST: every other detail, as `detailPart_` draws it, the heading's and the rule's never. */
/* WHAT IS THE SAME ON EVERY CARD IN VIEW CARRIES NOTHING (least-noticing): those details are dropped from each card (the chips already say them),
   and a card whose heading is one of them is titled by the shortest detail that differs, as `detailPart_` says it (Question: 3). because: word:notice (a person can notice only so much at once) */
const cardSame_ = xs => { if (xs.length < 2) return [];
  return Object.keys(xs[0]).filter(p => xs[0][p] != null && typeof xs[0][p] !== 'object' && xs.every(x => String(x[p]) === String(xs[0][p]))); };
/* NO TWO SIBLINGS SAY ONE NAME (owner, 3 Dec: Hiring was a row of identical Lesson pills): cards in view whose headings are alike are each
   named further by what tells them apart, who, what and when, the details that differ among them, as `detailPart_` says them (never a price:
   a price is no name). Set by paint for the cards it draws. because: should.word (each word in one sense only: a task's own word) */
let CARD_TWINS_ = new Map();
const cardTwins_ = (xs, head) => { const by = new Map(), out = new Map();
  xs.forEach(x => { const h = head(x); by.set(h, (by.get(h) || []).concat([x])); });
  by.forEach((g, h) => { if (g.length < 2) return; /* one alone is its own name. because: should.word (each word in one sense only: a task's own word) */
    const ps = [...new Set([].concat(...g.map(x => Object.keys(x))))].filter(p => listDetailOf_(g[0].kind, p).unit !== 'pence' && !/pence$/i.test(p)
      && cardHides_(g[0]).indexOf(p) === -1 && g.some(x => String(x[p]) !== String(g[0][p])));
    /* the fewest details, in order, that make every name in the group its own. because: should.now (fewest parts) */
    const say = (x, n) => [h].concat(ps.slice(0, n).map(p => detailPart_(p)(x, null, x.kind)).filter(Boolean).map(b => b.text)).join(' · ');
    let n = 1; while (n < ps.length && new Set(g.map(x => say(x, n))).size < g.length) n++;
    if (ps.length) g.forEach(x => out.set(x, say(x, n))); });
  return out; };
/* THE FACE: its heading (a twin's named further), and its times. because: should.word (each word in one sense only: a task's own word) */
const cardFace_ = (x, same, hide) => { const t = cardTimes_(x.kind).length ? cardNext_(x) : [], h = cardHead_(x);
  let head = (h === 'id' ? '' : sayWords_(x[h])) /* A HEADING THAT IS ONE OF THE SITE'S WORDS (Chess, Calculator, LEGO verifier) IN THE READER'S (pt-BR walk, 26 Dec): sayWords_ changes a whole word it has, nothing else */ || (x.learner ? lessonHeading_(x.learner, x.subject) : '') || kindSay_(x); /* a lesson sent without its heading is headed as the backend heads it (shared-names.js). because: persons */ /* an id is never a heading: it means nothing to a person. because: persons */
  if (same && (same.indexOf(h) !== -1 || !x[h])) { const d = Object.keys(x).filter(p => same.indexOf(p) === -1 && [].concat(hide || []).indexOf(p) === -1)
    .map(p => detailPart_(p)(x, null, x.kind)).filter(Boolean).sort((a, b) => a.text.length - b.text.length)[0]; if (d) head = d.text; } /* because: word:notice (a person can notice only so much at once) */
  if (CARD_TWINS_.has(x)) head = CARD_TWINS_.get(x); /* because: should.word (each word in one sense only: a task's own word) */
  return { head, when: t.map(cardWhen_) }; };
/* the owner's settled way (data/settings/settings.json choices): choices:order. because: owner */
/* THE ONE TASK (owner, 4 Dec): every record is {id, name, choices, lines, people, time}. Its action is worked out, never stored: a mark
   scheme makes it answered (marked by code only), a time makes it ticked, anything else is read. Groups (paper, topic, book, list) are only
   choices its tasks share, never tasks. because: should.once */
const ITEM_CORE_SKIP_ = /^(kind|id|name|title|people|person_id|time|start|rrule)$/;
const taskCore_ = x => ({ id: pickKey_(x), name: nameOf_(x), time: timeOf_(x) || '',
  people: listOf_(x.person_id),
  choices: Object.keys(x).filter(f => !ITEM_CORE_SKIP_.test(f) && x[f] != null && typeof x[f] !== 'object' && !detailInner_(f)).reduce((o, f) => (o[f] = x[f], o), {}),
  lines: Object.keys(x).filter(f => detailNested_(x[f])).reduce((o, f) => (o[f] = x[f], o), {}) });
/* EVERYTHING IS A TASK, COMPLETED BY ANSWERING (owner, 9 Dec: kind is just a detail): a task with its own answer (a question) is answered by it, every other task by the word done; no kind is marked to be one. because: should.once */
const taskAct_ = x => (x && learnAsk_(x) ? 'answer' : 'tick');
/* WHAT IT ASKS, SAID (the schema's `activity`): Read, Answer or Do, a choice in Learn's one row like any other. because: should.once+site.form */
/* a question is answered before its words arrive, and so is a paper, the summary its questions are joined onto (kinds.json `library` `joined`). because: should.true */
/* WHO MADE IT (the schema's `source`, owner 4 Dec): the publisher, the record's exam board else its company (one fact, two cells); one name each
   by spelling (spellKey_ merges Corbettmaths and Corbett Maths). because: should.word */
/* THE BOARD THAT SET IT (owner, 11 Dec: makers stood beside AQA in one step): the row's exam_board only; who made a worksheet is Made by (js/access.js madeByName_). tools/checks/one-detail-step.js */
/* A QUESTION SET BY MORE THAN ONE BOARD (owner, 21 Dec: one question printed alike by AQA and Edexcel is held once, carrying both) holds a
   list, ["AQA","Edexcel"]: said as a list, each its own answer (shell.js detailRead_, the one way a detail holds several values), so it is
   found under each board; one board is said as one value. */
function boardOf_(x) { const n = k => (typeof SOURCE_NAMES === 'object' && SOURCE_NAMES[k]) || k, l = [].concat(x.exam_board == null ? [] : x.exam_board).map(k => String(k).trim()).filter(Boolean); return { say: l.length > 1 ? l.map(n) : l.length ? n(l[0]) : '' }; }
/* A SUBJECT AND ITS OPTION (owner, 4 Dec): "Combined Science: Synergy" is Combined science, option Synergy; a joining word never capitalised mid-name. because: should.word */
const subjectCase_ = s => String(s || '').trim().replace(/(\S) (And|Of|The|For|In|To)(?= )/g, (m, a, w) => a + ' ' + w.toLowerCase());
/* SUBJECTS BELONG TO THEIR MAKER (owner, 25 Dec; one choice per subject, live 25 Dec): a stored name is said as its maker says it, by the one
   subject list's generated `makers` (js/shared-subjects.js: an exam board's register names, its splits kept; @family's, '' , one per real
   distinction), else through `says` and the curriculum's short name `short`; never a hand list. tools/checks/subject-once.js. because: should.once */
/* THE MAKER CHOSEN (owner, 25 Dec: the subject step depends on the chosen maker): a board's own names once a board is on the path before the
   subject; with none chosen, @family's one name per subject, so the step never offers one subject twice. Pure (no path) where STUFF is absent. */
const subjectMakerOn_ = () => { if (typeof STUFF !== 'object' || !STUFF || !Array.isArray(STUFF.filters)) return true; const F = STUFF.filters, any = typeof ANY_ === 'undefined' ? undefined : ANY_;
  const b = F.findIndex(c => c && (c.detail === 'examBoard' || c.detail === 'madeBy') && c.value != null && c.value !== any), s = F.findIndex(c => c && c.detail === 'subject'); return b >= 0 && (s < 0 || b < s); };
const subjectMaker_ = x => { const b = x && x.exam_board; return subjectMakerOn_() ? String((Array.isArray(b) ? b[0] : b) || '').trim() : ''; };
const subjectOne_ = (s, m) => { const S = typeof SUBJECTS === 'object' && SUBJECTS || {}, k = (S.makers || {})[m || ''] || {}; if (k[s]) return k[s]; if (m && (S.makers || {})[m]) return s;
  const a = (S.says || {})[s] || s; return (S.short || {})[a] || a; };
function subjectSplit_(x) { const s = String(x.subject || ''), i = s.indexOf(':');
  return { subject: subjectOne_(subjectCase_((i < 0 ? s : s.slice(0, i)).replace(/ [AB]$/, '')), subjectMaker_(x)), option: i < 0 ? '' : subjectCase_(s.slice(i + 1)) }; }
/* A PAPER'S DATE, ITS OWN CHOICES (owner, 4 Dec): the year and month cells, else the date its name ends with ("— 1 June", a 5-a-day's). because: should.word */
const taskNameDate_ = x => (String(x.name || '').match(/ \u2014 (\d{1,2}) ([A-Z][a-z]+)$/) || []);
/* A ROW'S DATE, ONE READER (owner, 20 Dec: one function each, everything calls it): its exam year, its month (the stored month, else the month in
   its name, "— 7 June"), and its day from its name. Every date step and tag reads it (schema.json parts `from: rowDate_`). */
function rowDate_(x) { const m = +x.month, d = taskNameDate_(x);
  return { year: /^\d{4}$/.test(String(x.year || '')) ? String(x.year) : '', month: m >= 1 && m <= 12 ? MONTH_NAMES[m - 1] : d[2] || '', day: d[1] ? d[1] + ' ' + d[2] : '' }; }
/* A PAPER'S NAME WITHOUT ITS DATE ("Paper 2 (Calculator)"), its date being its own choices; a hyphened word in one casing. because: should.word */
function paperName_(x) { const n = String(x.name || '').replace(/ \u2014 .*$/, '').replace(/-([A-Z])(?=[a-z])/g, (m, c) => '-' + c.toLowerCase());
  /* A PUBLISHER'S SHEET SET FOR A BOARD IS ITS OWN PAPER (owner: two Iteration sheets, one for AQA, shared one value once "(AQA)" left the name):
     a sheet whose maker is not its board says the board from its exam_board detail, so the two versions are told apart; a board's own paper never. because: word:derive */
  const b = boardOf_(x).say, mk = String(x.company || '').trim(), own = typeof b === 'string' && b && mk && mk.indexOf(b) < 0 && b.indexOf(mk) < 0 && mk.indexOf(String(x.exam_board).trim()) < 0;
  return { say: x.paper_id != null && !taskNameDate_(x)[1] ? (own && n.indexOf('(' + b + ')') < 0 ? n + ' (' + b + ')' : n) : '' }; }
/* ITS ACTIVITY, AS STORED (owner, 10 Dec: the steps under Task split on the stored `activity`, so practicals and inserts are told from
   textbooks): the activity the task holds (a question's paper card is the questions' own: kinds.json question `joined`), said by its library's
   name, else its own key; a task with no activity takes no part in the step. because: word:derive */
/* WHAT IS THIS, ONE DETAIL (owner, 21 Dec: no free-typed label; the label comes from something real): said from the task's activity
   alone, its kinds `group` (Games, Tools) else the activity's own word; a task with no activity takes no part. tools/checks/one-what.js. because: should.once */
/* AN IDEA'S INFO CARD IS ONE OF ITS ITEMS (owner, 24 Dec, owner.json Finder "Learning web in the Finder"): no 'info or questions' step: an info
   card (its activity's noun is schema.json details.read's) is said as the questions' activity, and comes first among them (shell.js orderOf_). */
const isInfo_ = x => !!x && typeof x === 'object' && !!TASK_KINDS.readNoun && ((TASK_KINDS.activity || {})[x.activity] || {}).noun === TASK_KINDS.readNoun;
function categorySay_(x) { const A = TASK_KINDS.activity || {}, up = a => (A[a] || {}).does || (A[a] || {}).group; let g = x && x.activity && up(x.activity);
  for (let n = 0; g && up(g) && n < 9; n++) g = up(g); /* WHAT YOU DO WITH IT (owner, 25 Dec): a group's own group, to its end (a game is a tool) */
  return { say: g ? activityWord_(g) : activitySay_(x).say }; }
function activitySay_(x) { let a = x && x.activity; if (!a || !(TASK_KINDS.activity || {})[a]) a = x && (TASK_KINDS.activity || {})[x.kind] ? x.kind : '';
  const q = Object.keys(LIBS_()).find(k => (LIBS_()[k].joined || {}).kind === a); if (q) a = q;
  return { say: a ? activityWord_(a) : '' }; }
/* AN ACTIVITY'S NAME, ONE RULE (owner, 13 Dec: Questions beside Icon and Chess, Texts beside Textbooks): the plural of the one task it holds,
   its kinds.json `noun` (what it is: a set text, a textbook, a chess game), else its key; never a file's or a store's name. because: should.word */
const PLURAL_ = w => (/(s|x|z|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');
const activityWord_ = a => { const d = (TASK_KINDS.activity || {})[a] || {}; return capFirst_(d.plural ? String(d.plural) : PLURAL_(String(d.noun || a))); };
/* THE ONE DONE RECORD: who, task, when, result. One write for every answer, tick, take-back and forget; history, x of y, progress and the
   Docket all read it back (entries.mine, learnSeed_). because: should.once */
const done_ = (key, label, answer, result, o) => { if (USER && USER.personId) saved_(outbox_({ action: 'task', door: 'save', what: 'attempt', personId: USER.personId, sent: Date.now(),
  items: [{ id: newId_('s'), key, answer, verdict: result, at: Date.now(), label }] }), o); };
/* THE ONE TASK PILL (one core, step c): every task's own pill, a Question's and a Docket task's alike, one mould carrying the task's action
   (taskAct_); a change here shows on every screen. because: should.once+site.form */
const taskPill_ = (x, k, o) => pill_('choice', Object.assign({}, o, { attrs: o.attrs, data: Object.assign({ k, item: taskAct_(x) }, o.data) }));
/* A TASK ANSWERED DONE (owner.json, Tasks: every task is completed by answering): only Submit "done" calls this (learn.js learnSubmit_),
   kept with its time through done_ and filled at once; cleared and submitted, taken back (`back`). No tap of its own. The key a tap said is held per task, so a no-end task stays filled after its key moves on. because: persons */
const TICK_HOLD = {};
function taskAnswered_(t, typed) {
  const x = t && stuffTasksBuild_().find(r => t === TICK_HOLD[pickKey_(r)] || t === learnKeyOf_(r));
  if (!x) return;
  const p = pickKey_(x), said = typed && outcomeOf_(typed).word && outcomeOf_(typed).word !== 'done' ? String(typed).trim() : sayRaw_({ w: 'dk-did' }), /* a done outcome kept as typed (cancelled late, absent) */ was = LEARN.tried[t], held = TICK_HOLD[p];
  const o = { again: () => taskAnswered_(t), back: () => taskAnswered_(t), undo: () => { if (was) { LEARN.tried[t] = was; TICK_HOLD[p] = held; } else { delete LEARN.tried[t]; delete TICK_HOLD[p]; } } };
  if (was) { delete TICK_HOLD[p]; delete LEARN.tried[t]; done_(t, taskCore_(x).name || t, said, 'back', o); }
  else { LEARN.tried[t] = { typed: said, ink: '', given: said, ok: null, at: Date.now() }; TICK_HOLD[p] = t; learnKeep_(t, x, o); }
  paint();
}
