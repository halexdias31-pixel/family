/* @family. — tools/checks/item-buttons.js NO BUTTON PER PERSON OR PER ITEM, AND NO WAY OUT BUT SEND, ON EVERY PILL (owner, 26 Dec, owner.json
   decisions: "No generated buttons" and "One Send tag"; send-one.js holds the schema's tags, this the pills drawn by code): every choice pill
   made once per element of a list (`.map(x => pill_('choice', …))`) in js/ is one of the sites named below, each with why it may stand,
   and no pill but Send's says print, send, share or e-ink. Four are kept only until the owner decides (30 Dec): they are named so no new one
   creeps in. Planted: a new per-person button; a new Print pill. because: owner+should.once */
'use strict';
/* [file, a piece of the pill's own text that names it, why it may stand] */
const KNOWN = [
  ['js/cheatsheet.js', "cs: 'pick'", 'PENDING THE OWNER (30 Dec): a cheat sheet line picked by a tag per line'],
  ['js/learn.js', "op: 'add', t: id", 'PENDING THE OWNER (30 Dec): a print order unit added by a tag per unit'],
  ['js/learn.js', "op: 'drop', t: id", 'PENDING THE OWNER (30 Dec): a print order unit taken off by a tag per unit'],
  ['js/sign.js', "do: 'new-activity'", 'PENDING THE OWNER (30 Dec): what a new task is, a tag per activity'],
  ['js/sign.js', "do: 'sign-digit'", 'the PIN keypad: a key per digit, no person or item'],
  ['js/view.js', "do: 'sign-undigit'", 'the PIN typed so far: a dot per digit, no person or item'],
  ['js/view.js', "do: 'change'", "a new task's empty details: a tag per detail of the form, no person or item"],
  ['js/games.js', "class: 'emu", 'a kept game (owner, 25 Dec): the console pad'],
  ['js/games.js', "class: 'race-place'", 'a kept game (owner, 25 Dec): the racer\'s places']];
const OUTS = [['js/cheatsheet.js', "cs: 'print'", 'PENDING THE OWNER (30 Dec): the cheat sheet\'s own Print (Send sends a screen-sized picture, not the A4 sheet)']];
const MAP = /\.map\(\s*(?:\w+|\([^()]*\))\s*=>\s*\[?\s*pill_\('choice',\s*\{([^\n]{0,160})/g;
/* a pill named for printing, sending, sharing as a picture or showing on e-ink, or a card's picture or link sent another way (the print shop's
   order steps, `print-…`, and the e-ink's setup on the owner's own card are not ways out of a card) */
const OUT = /pill_\('choice',\s*\{[^\n]{0,200}?(?:w: '(?:print|send|share-image|eink|airprint|email)'|cs: 'print'|do: 'task-(?:image|link)')/g;
function faults(read, tracked, plant) {
  const out = [], files = tracked.filter(f => /^js\/.*\.js$/.test(f) && f !== 'js/settings.js' && !/^js\/(mark-|shared-mark-one|shared-lost)/.test(f));
  const seen = new Set(), seenOut = new Set();
  files.forEach(f => { let t = read(f);
    if (plant === 'person' && f === 'js/learn.js') t += "\nconst zz_ = ps => ps.map(p => pill_('choice', { do: 'share-to', data: { p: p.id }, text: p.name }));";
    if (plant === 'print' && f === 'js/learn.js') t += "\nconst zz2_ = () => pill_('choice', { do: 'task-x', text: { w: 'print' } });";
    for (const m of t.matchAll(MAP)) { const k = KNOWN.find(([kf, bit]) => kf === f && m[0].includes(bit)); if (k) seen.add(k); else out.push(f + ': a choice pill made per element of a list (' + m[0].slice(0, 90) + '…): one tag per person or item (owner, 26 Dec: no generated buttons)'); }
    for (const m of t.matchAll(OUT)) { const k = OUTS.find(([kf, bit]) => kf === f && m[0].includes(bit)); if (k) seenOut.add(k); else out.push(f + ': a pill that prints, sends or shares besides Send (' + m[0].slice(0, 90) + '…) (owner, 26 Dec: one Send tag)'); }
  });
  KNOWN.concat(OUTS).filter(k => !seen.has(k) && !seenOut.has(k)).forEach(k => out.push(k[0] + ': the named site "' + k[1] + '" is gone: take it off tools/checks/item-buttons.js (' + k[2] + ')'));
  return out;
}
module.exports = { fail: 'a button per person or item, or a second way out of a card, drawn by code', pass: 'every per-element choice pill and every way out of a card is a named site',
  run: (read, tracked, plant) => faults(read, tracked, plant && plant.p), pending: KNOWN.concat(OUTS).filter(k => /^PENDING/.test(k[2])),
  breaks: [{ what: 'a new per-person button', p: 'person' }, { what: 'a new Print pill', p: 'print' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const T = require('child_process').execSync('git ls-files', { cwd: path.join(__dirname, '..', '..') }).toString().trim().split('\n');
  const f = faults(R, T); f.forEach(x => console.error('item-buttons: ' + x));
  for (const b of module.exports.breaks) if (!faults(R, T, b.p).length) { console.error('item-buttons: plant not caught: ' + b.what); process.exitCode = 1; }
  console.log('item-buttons: ' + (f.length ? 'FAIL' : module.exports.pass)); if (f.length) process.exitCode = 1; }
