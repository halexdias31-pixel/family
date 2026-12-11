/* @family. — tools/lib/topic-of.js A DOCUMENT'S OWN TITLE IS ITS NAME, NEVER A TOPIC (owner, 11 Dec: a 1st Class Maths sheet's title was filed
   as the topic beside the site's real topics): a question's topics are its idea's name in the taxonomy (data/settings/taxonomy.json ideaNames,
   by its idea_id) where it has one; otherwise its stored topics, less any that is its own document's name (that name is the Paper step) or a
   paper's name ("Paper 1 Reading"). Applied where the library is built (tools/split-library.js), so regenerated data stays clean.
   tools/checks/topic-not-title.js. */
'use strict';
const key = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const docName = d => String((d && d.name) || '').replace(/ — .*$/, '');
const PAPER = /^paper \d/;
function ideaNames(tax) { return Object.assign({}, ...Object.values(tax || {}).map(s => (s && s.ideaNames) || {})); }
function topicsOf(r, doc, names) {
  const idea = names && r.idea_id && names[r.idea_id]; if (idea) return [String(idea).replace(/\s*,\s*/g, '; ')]; /* a topics cell is a comma list, so an idea's own comma is said as a semicolon */
  const own = key(docName(doc));
  return String(r.topics || '').split(',').map(t => t.trim()).filter(t => t && key(t) !== own && !PAPER.test(key(t)));
}
module.exports = { topicsOf, ideaNames, key, docName };
