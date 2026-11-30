/* @family. — answer-line.js THE ONE ANSWER LINE (owner, 29 Nov, fewest base facts): no keypad of ours. Every typed answer is a plain
   native text box -- the phone's own keyboard, nothing corrected or capitalised -- written in the standard calculator notation everyone
   already knows (a/b a fraction, x^2 a power, sqrt(x) a root, pi, *), shown rendered under the line as it is typed, and stored as typed
   (`*` as ×, `pi` as π, `sqrt` as √, `<=` as ≤ ...: the characters the marker has always read), so marking is unchanged. */

/* ---------- THE ONE PARSER: what a calculator's notation writes, as the stored characters. Applied as it is typed. */
const ANS_NOTATION = [
  [/\*/g, '×'], [/(^|[^a-z])pi(?![a-z])/gi, '$1π'], [/(^|[^a-z])sqrt/gi, '$1√'], [/<=/g, '≤'], [/>=/g, '≥'], [/!=/g, '≠'], [/\+-/g, '±'],
];
const ansNotate_ = s => ANS_NOTATION.reduce((v, [re, to]) => v.replace(re, to), String(s == null ? '' : s));
/* AND THE SAME TEXT DRAWN: a/b stacked, ^n raised, √(...) over its bracket; plain text is left as it is (nothing to draw) */
const ANS_DRAWS = /[\/^√]/;
function ansDrawn_(s) {
  const t = String(s == null ? '' : s);
  if (!ANS_DRAWS.test(t)) return '';
  const atom = '(\\([^()]*\\)|[-−]?[0-9.]+[a-zπ]*|[a-zπ]+)';
  const bare = a => a.replace(/^\((.*)\)$/, '$1');
  let h = esc(t);
  h = h.replace(new RegExp('\\^' + atom, 'gi'), (m, a) => '<sup>' + bare(a) + '</sup>');
  h = h.replace(new RegExp(atom + '\\s*/\\s*' + atom, 'gi'), (m, a, b) => '<span class="ans-fr"><span>' + bare(a) + '</span><span>' + bare(b) + '</span></span>');
  return h;
}

/* ---------- THE LINE: one native textarea, a row high, growing with what is written (a number stays one line, an essay grows), and, under it, what it says drawn. `k` its answer's key (empty for a shown key), `name` what a
   reader hears, `more` the box's own attributes over the answer's (a table's cell, a shown key's read-only box). */
function ansLine_(k, val, name, more) {
  const v = val == null ? '' : String(val);
  const attrs = Object.assign({ class: 'qp-ans-in ans-in', 'data-do': 'qp-ans', 'data-k': k, rows: '1', inputmode: 'text', 'aria-label': name || text_('your-answer'),
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'enter' }, more || {});
  return cardBlocks_({ type: 'group', tag: 'span', look: 'ans-line', blocks: [{ type: 'control', tag: 'textarea', attrs, value: v },
    { type: 'group', tag: 'span', look: 'ans-show', attrs: { 'aria-hidden': 'true' }, inner: ansDrawn_(v) }] });
}
/* IT GROWS WITH ITS CONTENT (where the browser cannot size it itself) */
function ansGrow_(el) { if (!el || !el.style) return; el.style.height = ''; if (el.scrollHeight) el.style.height = el.scrollHeight + 'px'; }
document.addEventListener('focusin', e => { if (e.target && e.target.classList && e.target.classList.contains('ans-in')) ansGrow_(e.target); });
/* A LINE GIVEN A VALUE FROM ELSEWHERE (an answer synced in) draws it again */
function ansLineShow_(el) {
  const show = el && el.parentNode && el.parentNode.querySelector && el.parentNode.querySelector('.ans-show');
  if (show) show.innerHTML = ansDrawn_(el.value);
  ansGrow_(el);
}
/* AS IT IS TYPED: the notation's characters put in place (the caret kept where it was), then drawn; the answer's own `input` listener
   (find-cells.js) stores the result, so this runs first */
document.addEventListener('input', e => {
  const el = e.target;
  if (!el || !el.classList || !el.classList.contains('ans-in')) return;
  const was = el.value, now = ansNotate_(was);
  if (now !== was) {
    const at = el.selectionStart == null ? now.length : ansNotate_(was.slice(0, el.selectionStart)).length;
    el.value = now;
    try { el.setSelectionRange(at, at); } catch (err) { /* not a text box that takes a caret */ }
  }
  ansLineShow_(el);
  ansGrow_(el);
}, true);
