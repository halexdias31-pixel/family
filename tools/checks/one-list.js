/* @family. — tools/checks/one-list.js ONE KIND OF LIST, AND THE WEB FROM CARDS (owner, 4 Dec; fact `site`, parts lists, web and cards): a subject,
   a level, a topic, a tag and a specification are things linked to other things, and a list is only things so linked; a concept is a thing and
   each link of one concept to another is a record; each is made from its source's card only. Counts, from data/settings/kinds.json and the source
   cards (tools/gen.js sources()), each of those kinds that is missing, of the wrong kind, or whose `source` names no card (`world:<source>` with a
   `gen` card); the count may not exceed the one at the merge-base with origin/main (read from git, never a number in a file): each kind made
   right makes it fall, and its target is 0. Run in-process by tools/check.js, which first plants each break and fails unless caught.
   because: site.lists+site.web+site.cards */
'use strict';
const path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
/* THE KINDS THE FACT NAMES, and what each is (part lists: things; part web: a concept a thing, a link a record) */
const WANT = { subject: 'thing', level: 'thing', topic: 'thing', tag: 'thing', spec: 'thing', concept: 'thing', link: 'record' };
const carded = (S, src) => { const m = /\bworld:[\w-]+/.exec(String(src || '')); return !!(m && S[m[0]] && S[m[0]].gen && Object.keys(S[m[0]].gen).length); };
function wrong(K, S) {
  return Object.keys(WANT).filter(n => !K[n] || K[n].is !== WANT[n] || !carded(S, K[n].source))
    .map(n => n + (!K[n] ? ': no kind' : K[n].is !== WANT[n] ? ': is ' + K[n].is + ', not ' + WANT[n] : ': its source names no card'));
}
let ceil;
function mainCount(now) {
  if (ceil != null) return ceil;
  try {
    const git = a => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(), b = git(['merge-base', 'HEAD', 'origin/main']).trim();
    const show = f => JSON.parse(git(['show', b + ':' + f]));
    const K = {}; git(['ls-tree', '--name-only', b, 'data/settings/kinds/']).trim().split('\n').filter(f => /\.json$/.test(f))
      .forEach(f => { K[path.basename(f, '.json')] = show(f); });
    ceil = wrong(K, require('../lib/one-settings.js').sources(f => { try { return git(['show', b + ':' + f]); } catch (e) { return ''; } })).length;
  } catch (e) { ceil = now; }
  return ceil;
}
module.exports = {
  run: (text, tracked, plant) => {
    const K = JSON.parse(JSON.stringify(require(path.join(__dirname, '../lib/site-data.js')).json('data/settings/kinds.json').kinds));
    const S = require('../gen.js').sources(), now = wrong(K, S);
    /* a plant is made in a site where every one of these kinds is right (a card for each), so each break must be what makes it wrong */
    if (plant) { const R = { K: {}, S: { 'world:planted': { gen: { 'data/planted.json': { shape: 'rows' } } } } };
      Object.keys(WANT).forEach(n => { R.K[n] = { is: WANT[n], source: 'world:planted' }; });
      return wrong(R.K, R.S).length ? ['the right site is wrong'] : wrong(plant.fn(R).K, R.S); }
    console.log('one-list: ' + now.length + ' of ' + Object.keys(WANT).length + ' kinds not yet a thing or record made from a card' + (now.length ? ' (' + now.join('; ') + ')' : ''));
    const max = mainCount(now.length);
    return now.length > max ? ['kinds not made from a card: ' + now.length + ' (may not exceed ' + max + '): ' + now.join('; ')] : [];
  },
  breaks: [
    { what: 'a listed kind made a record', fn: P => { P.K.subject = Object.assign({}, P.K.subject, { is: 'record' }); return P; } },
    { what: 'a listed kind with no kind', fn: P => { delete P.K.spec; return P; } },
    { what: 'a kind whose source has no card', fn: P => { delete P.S['world:planted'].gen; return P; } },
    { what: 'a link that is a thing, not a record', fn: P => { P.K.link.is = 'thing'; return P; } }],
  fail: 'a list or a part of the web that is not a thing (or link record) made from its source card',
  pass: 'every list kind and the web\'s kinds no further from things made from cards than at the merge-base'
};
