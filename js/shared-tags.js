/* THE ONE PICKER, the site's and the email's: `{ detail, text }` tags in, the set's kinds out, one of each in its order, a `join` kind's */
/* tags as one ("Q1" "a" "i" is Q1ai), every kind shown, none hidden to fit a count. Anything else on the tag rides along on the one kept. */
/* because: persons (one tag of each kind; a person looks over them in turns) */
function tagsKept_(tags) {
  const out = [];
  CARD_TAGS.kinds.forEach(k => {
    const mine = (tags || []).filter(t => t && k.details.indexOf(t.detail) >= 0)
      .sort((a, b) => k.details.indexOf(a.detail) - k.details.indexOf(b.detail));
    if (!mine.length) return;
    out.push(k.join ? Object.assign({}, mine[0], { text: mine.map(t => t.text).join('') }) : mine[0]);
  });
  return out;
}
