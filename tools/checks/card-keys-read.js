/* @family. — tools/checks/card-keys-read.js BUTTONS AND TAGS THE SAME EVERYWHERE (owner.json decisions, Site: no per-kind variants): every
   key a kind's `card` sets in data/settings/kinds.json is read by the site's code (js/, not its generated copies) or the backend; a per-kind
   card setting nothing reads is a variant left lying, and fails. because: should.once */
'use strict';
const GEN = /^js\/(core|kinds)\.js$/;
function run(read, tracked, plant) {
  let K = {}; try { K = JSON.parse(require('../lib/kinds-text.js').text(read)).kinds || {}; } catch (e) { return ['kinds.json does not parse']; }
  if (plant && plant.key) K = Object.assign({}, K, { zz: { card: { [plant.key]: 1 } } });
  const src = tracked.filter(f => (/^js\/[\w-]+\.js$/.test(f) && !GEN.test(f)) || /^backend\/[\w-]+\.gs$/.test(f) || /^tools\/(build|lib\/[\w-]+)\.js$/.test(f)).map(read).join('\n');
  const keys = new Set(); Object.values(K).forEach(k => Object.keys((k && k.card) || {}).forEach(c => keys.add(c)));
  /* NO PER-KIND LOOK (owner.json, Site: buttons and tags the same everywhere): the one card (js/shell.js card_) draws every kind alike, so no
     kind sets its own class, tag look, tool row or tiles. */
  const LOOKS = ['look', 'tagLook', 'toolRow', 'tiles'], own = LOOKS.filter(c => keys.has(c)).map(c => 'a kind\'s card sets its own `' + c + '`: the one card draws every kind alike');
  return own.concat([...keys].filter(c => !/[sS]ay$/.test(c) /* a `say` is its note, read by people */).filter(c => !new RegExp('(\\.|[\'"`])' + c + '\\b').test(src)).map(c => 'a kind\'s card sets `' + c + '`, which no code reads'));
}
module.exports = { GEN, run, fail: 'a per-kind card setting no code reads', pass: 'every kind\'s card setting is read by the code',
  breaks: [{ what: 'an unread card key', key: 'zzUnreadVariant' }, { what: 'a per-kind look', key: 'look' }] };
