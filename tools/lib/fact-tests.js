/* @family. — tools/lib/fact-tests.js ONE PREDICATE PER RULE (owner, 4 Dec: no reader is left a choice). Each key is a rule id of
   data/settings/axioms.json (<fact>.<part>, or <fact> for a fact with no parts); its `screen(s, role)` decides any screen the walk reads
   (tools/screen-walk.js snapshot) and returns its faults, each "<kind>: <what>" (empty = yes, the rule holds). The walk and the data checks
   call these and never say a rule again. Each rule carries one planted break (must fault) and one near miss (must pass): tools/fact-tests.js
   proves them in CI. because: should.oneway (the same goal by one rule, never one more rule) */
'use strict';
const settings = require('../../data/settings/settings.json');
/* ids as the data spells them: P-1MA1-1705-1H, PL-…, L…-S…, person ids P001 / P-E1, long hex */
const ID = /^(P|PL|Q)-[A-Z0-9]+(-[A-Z0-9]+)+$|^L[A-Z0-9-]*-S\d+$|^P-?E?\d{1,4}$|^[0-9a-f]{12,}$|^[A-Z]{1,3}\d*-\d{3,}/;
const RAW = /\[object |undefined|null|^\{|^\[/;
/* A UNIT SAID AS A KEY'S WORD ("Size gb: 1.90"): a field ending in a settings.json `units` word is said through its unit, never named by it. */
const UNIT_KEY = new RegExp('\\w\\s+(' + Object.keys(settings.units.value).join('|') + ')\\s*:', 'i');
const MORE = /^(more|show more|see more|next page|previous page|page \d+|load more)$/i;
/* ONE FORMAT (owner, 3 Dec): a date or time is written only by the shared Intl writers, never as stored. because: persons+world:cldr */
const FORMAT = /\b\d{4}-\d\d-\d\d\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{1,2}(?::\d\d)?\s?[ap]\.?m\.?(?![a-z])/i;
/* ONE FORMAT OF SHOWN WORDS (owner, 4 Dec phone: "everything|A ∩ B — …", "P6 Sets", "&"; axioms.json site): no list separator, long dash,
   "&" or leading code in any name or list shown. because: site.form+should.word */
const TEXT = [['a list separator', /\|/], ['a long dash', /\u2014/], ['an "&"', /&/], ['a code prefix', /^[A-Z]{1,2}\d+\s/]];
const PRICE = /£\s?\d|\b\d+(\.\d\d)?\s?(GBP|per hour|\/hr)\b/i;

const E = { said3: [], pills: [], heads: [], said: [], fewest: [], form: [], icons: [], mark: [], place: [], ends: [], box: [], again: [], text: '' };
const S = o => Object.assign({}, E, o);

const RULES = {
  /* because: should.word — each word, time and number in one sense only: a thing's own word, each thing one name, nothing said raw */
  'should.word': {
    screen(s) {
      const out = [];
      s.pills.concat(s.heads.map(label => ({ label }))).forEach(p => { if (ID.test(p.label)) out.push('id: "' + p.label + '"'); });
      const rows = {}; s.pills.forEach(p => (rows[p.row] = rows[p.row] || []).push(p.label));
      Object.values(rows).forEach(ls => { const seen = new Set(); ls.forEach(l => { if (l && seen.has(l)) out.push('twin: "' + l + '" twice in one row'); seen.add(l); }); });
      (s.said || []).forEach(l => { if ([l, l.replace(/^[^:]*:\s*/, '')].some(t => RAW.test(t)) || UNIT_KEY.test(l)) out.push('raw: "' + l + '"'); });
      [...new Set(s.said3 || [])].forEach(t => { const m = TEXT.find(([, re]) => re.test(t)); if (m) out.push('text: ' + m[0] + ' in "' + t.slice(0, 60) + '"'); });
      if (FORMAT.test(s.text)) out.push('format: "' + (s.text.match(FORMAT) || [])[0] + '"');
      return out;
    },
    breaks: [[S({ pills: [{ label: 'Maths', row: 1 }, { label: 'Maths', row: 1 }] })], [S({ said3: ['everything|A and B'] })], [S({ said3: ['P6 Sets'] })]],
    near: [[S({ pills: [{ label: 'Maths', row: 1 }, { label: 'Maths', row: 2 }], text: 'Thu 3 Dec' })]],
  },
  /* because: should.now — show only what they need now: fewest things and steps, no paging, no "More" */
  'should.now': {
    screen(s) { return s.fewest.map(t => 'fewest: ' + t).concat(s.pills.filter(p => MORE.test(p.label)).map(p => 'fewest: "' + p.label + '"')); },
    breaks: [[S({ pills: [{ label: 'Show more', row: 1 }] })]],
    near: [[S({ pills: [{ label: 'Show morels', row: 1 }] })]],
  },
  /* because: should.private — a child is never shown money (keeper: money for a child's lessons never shown to the child) */
  'should.private': {
    screen(s, role) { return role === 'child' && PRICE.test(s.text) ? ['price: "' + (s.text.match(PRICE) || [])[0] + '"'] : []; },
    breaks: [[S({ text: '£30 a lesson' }), 'child']],
    near: [[S({ text: '£30 a lesson' }), 'parent']],
  },
  /* because: site.form — every thing the site shows is a pill: no icons or picture mark, the language picker only in a person's own settings */
  'site.form': {
    screen(s) {
      return [...new Set(s.form)].map(m => 'form: ' + m).concat([...new Set(s.icons || [])].map(m => 'icon: "' + m + '"'), (s.mark || []).map(m => 'mark: ' + m),
        (s.place || []).map(m => 'place: ' + m), s.lang && !s.me ? ['lang: language picker outside settings'] : [],
        (s.ends || []).map(m => m.split(':')[0] + ': ' + m.slice(m.indexOf(':') + 2)), (s.box || []).map(m => 'box: ' + m), (s.again || []).map(m => 'again: ' + m));
    },
    breaks: [[S({ lang: true, me: false })]],
    near: [[S({ lang: true, me: true })]],
  },
};
// screenFaults(s, role): every rule's faults for one screen, each "<kind>: <what>".
const screenFaults = (s, role) => Object.values(RULES).flatMap(r => r.screen ? r.screen(s, role) : []);
module.exports = { RULES, screenFaults };
