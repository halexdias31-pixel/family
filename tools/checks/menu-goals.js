/* @family. — tools/checks/menu-goals.js THE MAIN MENU FROM THE DATA'S GOALS (derive, 6 Dec: data/settings/owner.json): the ends the first row offers
   are the goals the kinds hold (tools/kinds.js endsOf), in `should`'s order (settings endSay) and then by rule; no list of ends is typed in
   tools/kinds.js; the ends both sides get are byte-identical to the typed list they replace; and a goal `should` names in another order moves
   with it. because: should.once */
'use strict';
const WAS = '["knowing","again","teaching","own","site"]';
function faults(plant) {
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), out = [];
  let src = fs.readFileSync(path.join(ROOT, 'tools/kinds.js'), 'utf8');
  if (plant && plant.typed) src += '\nconst ENDS = [' + JSON.parse(WAS).map(e => "'" + e + "'").join(', ') + '];\n';
  if (/\[\s*'(knowing|again|teaching|own|site|business)'\s*,\s*'(knowing|again|teaching|own|site|business)'/.test(src)) out.push('tools/kinds.js types a list of ends again (the kinds\' goals say them)');
  const KD = require('../kinds.js'), K = require('../lib/kinds-src.js').kindsJson(ROOT).kinds; /* the one reader every tool reads kinds.json by (an activity that defines its items is a kind: a booking) */
  const got = JSON.stringify(KD.endsOf(K).ends);
  if (got !== WAS) out.push('the ends moved: ' + got + ', proven ' + WAS);
  const built = fs.readFileSync(path.join(ROOT, 'js/kinds.js'), 'utf8'), m = /"ends":(\[[^\]]*\])/.exec(built);
  if (!m || (plant && plant.moved ? m[1].replace('"again","teaching"', '"teaching","again"') : m[1]) !== WAS) out.push('js/kinds.js ITEM_KINDS.ends is not the derived order (run the fast build)');
  return out;
}
module.exports = { fail: 'the main menu\'s ends are typed or moved', pass: 'the main menu\'s ends derived from the kinds\' goals, in should\'s order, byte-identical',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a list of ends typed again', typed: true }, { what: 'the menu order moved', moved: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('menu-goals: ' + x)); console.log('menu-goals: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
