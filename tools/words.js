#!/usr/bin/env node
/* @family. — tools/words.js THE ONE WORDS FILE (foundation 3): data/settings/words.json, read through text_(key, vars) (core.js). */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./lib/gen.js');
const WF = path.join(ROOT, 'data/settings/words.json');
const WJ = JSON.parse(fs.readFileSync(WF, 'utf8')), words = Object.assign({}, WJ.words || {});
/* ONE TEXT, ONE KEY (because: should.word — the site uses each word in one sense only; said once): a text written under two keys is refused, case, spacing and a closing full stop aside (tools/ssot-audit.js wordSame);
   the second key goes in `aliases`, pointing at the first. */
{ const seen = {}, two = [], same = require('./ssot-audit.js').wordSame;
  for (const [k, v] of Object.entries(WJ.words || {})) if (typeof v === 'string') { const n = same(v); if (seen[n]) two.push(k + ' = ' + seen[n]); else seen[n] = k; }
  if (two.length) { console.error('words: one text under two keys (move the second to aliases): ' + two.join('; ')); throw new Error('words.json: one text under two keys'); } }
/* AN OLD KEY READS ITS ONE KEY'S TEXT (`aliases`, UNIFY NEXT 4), so a name kept in data or a sheet still works. */
for (const [old, to] of Object.entries(WJ.aliases || {})) if (old[0] !== '_' && typeof words[to] === 'string') words[old] = words[to];
/* THE WORDS ARE READ, NEVER COPIED (owner: normalise; as settings in #2175): tools/cards-gen.js writes WORDS_FILE into the one generated
   settings module per side (js/settings.js, backend/00-gen-settings.gs), built on deploy, never committed; tools/checks/settings-once.js keeps
   a copied block from coming back. */
module.exports = { words: () => words };
