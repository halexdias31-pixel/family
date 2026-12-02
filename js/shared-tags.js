/* @family. — js/shared-tags.js A CARD'S TAGS: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- from js/find-figures.js ---------- */
/* EVERY TAG ON A CARD IS AN ANSWER YOU CAN PICK IN THE FINDER: § */
const TAG_NAME = /[A-Za-z]/;
/* A TAG THAT IS ONLY TAGS ALREADY ON THE ROW, SIDE BY SIDE — `5-a-day Foundation` after `5-a-day` and `Foundation` — says nothing new. */
function tagMadeOf_(text, said) {
  const t = String(text).toLowerCase(), parts = said.map(w => String(w).toLowerCase()).filter(Boolean);
  const from = i => i === t.length || parts.some(p => t.startsWith(p, i) && (i + p.length === t.length || (t[i + p.length] === ' ' && from(i + p.length + 1))));
  return parts.length > 1 && t.indexOf(' ') > 0 && from(0);
}
/* A CARD'S FACET TAGS AS DATA (the master template's `tags`); tagRow_ draws them as a row. */
/* THE ONE TAG SET (owner, 23 Nov; kinds.json `tagSet` as CARD_TAGS): a facet's tag kind, '' when it is not one a card shows. */
const tagKindOf_ = f => { const k = CARD_TAGS.kinds.find(k => k.fields.indexOf(f) >= 0); return k ? k.kind : ''; };
/* THE ONE PICKER, the site's and the email's: `{ field, text }` tags in, the set's kinds out, one of each in its order, a `join` kind's */
/* tags as one ("Q1" "a" "i" is Q1ai), never more than a person notices at once (settings.json `notice.few`, Cowan 2001). Anything else on the tag rides along on the one kept. */
/* because: persons (one tag of each kind, never more than notice.few) */
function tagsKept_(tags) {
  const out = [];
  CARD_TAGS.kinds.forEach(k => {
    const mine = (tags || []).filter(t => t && k.fields.indexOf(t.field) >= 0)
      .sort((a, b) => k.fields.indexOf(a.field) - k.fields.indexOf(b.field));
    if (!mine.length) return;
    out.push(k.join ? Object.assign({}, mine[0], { text: mine.map(t => t.text).join('') }) : mine[0]);
  });
  return out.slice(0, (SHARED_SETTINGS.notice || {}).few || 1);
}
/* ---------- from js/find-facets.js ---------- */
/* A SHOW FITS A TAG (kcTidy_'s KC_TAG_MAX, 30), or the card moves it to an open-only line: § */
/* facet-show:<field>, in facetSay_), else the first of its reference ("II-II.122.3"), its name before a § */
const SHOW_MAX = 30;
/* because: persons (a show fits a tag, or moves to an open-only line) */
function showForms_(s) {
  s = String(s == null ? '' : s).trim();
  if (s.length <= SHOW_MAX) return [s];
  const trim = t => t.replace(/[\s,;:.?!'’·/&…-]+$/, '');
  const head = t => trim(t.slice(0, SHOW_MAX - 1).replace(/\s+\S*$/, ''));
  const out = [], ref = /^((?:[IVX]+(?:-[IVX]+)*\.)?\d+(?:\.\d+)+)\s/.exec(s), cut = trim(s.replace(/\s*[([].*$/, ''));
  /* A NUMBERED PART ("…, part 55", "…, Canon 8") KEEPS ITS NUMBER: the end is what tells it from its neighbours. */
  const num = /(?:^|[\s,;:.-])((?:part|canon|section|chapter|book|article|question|no\.?|act|scene)\s+[\w.]+|\d+[\w.]*)$/i.exec(s);
  const ends = tail => trim(s.slice(0, SHOW_MAX - tail.length - 2).replace(/\s+\S*$/, '')) + '… ' + tail;
  if (ref) out.push(ref[1]);
  /* A TITLE AND ITS SUBTITLE ("Paper 3 · Section A: Statistics") says the title, never "Section A…". */
  const head1 = trim(s.replace(/:\s.*$/, ''));
  if (!ref && head1 !== s && head1.length >= 4 && head1.length <= SHOW_MAX) out.push(head1);
  if (num && !ref) out.push(ends(num[1]));
  if (cut.length >= 4 && cut.length <= SHOW_MAX) out.push(cut);
  const h = head(cut.length >= 4 ? cut : s);
  if (h.length >= 4) out.push(h + '…');
  out.push(ends(s.slice(-12).replace(/^\S*\s/, '').replace(/^[\s,;:.-]+/, '')), s.slice(0, SHOW_MAX - 1).trim() + '…');
  return out.filter(t => t.length <= SHOW_MAX && t.length > 2);
}
