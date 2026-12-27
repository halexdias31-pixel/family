/* @family. — tools/lib/address-slices.js THE ADDRESS'S OWN QUESTIONS IN HAND (country-stage and finder-country, 26 Dec: under Maths › @family
   the Finder holds only the papers' cards, none of which carries a curriculum node, so the checks read no country at all and failed on every
   build): every slice of the library whose subject and source the address chose (index.slices, js/learn.js learnSlice_), fetched, and every
   slice in hand counted (LEARN.use = null, as the build counts them: tools/learn-paths.js). The real rows of the build, never a made-up card. */
'use strict';
module.exports.inHand = pg => pg.evaluate(async () => {
  const at = d => (STUFF.filters.find(c => c.detail === d) || {}).value, subject = at('subject'), source = at('madeBy');
  const want = LEARN.index.slices.map((s, i) => ((!subject || s.subject === subject) && (!source || s.source === source) ? i : -1)).filter(i => i >= 0);
  LEARN.use = null; await Promise.all(want.map(i => learnSlice_(i))); DETAIL_PAINT_++; return want.length; });
