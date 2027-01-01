/* @family. — tools/checks/ledger-has.js A CARD SAYS WHAT THE LEDGER HOLDS (owner: an imported key must mark): the deploy reads each row's word
   fields by name from the Ledger (`?cards=has`, backend/library-machine.gs libMachineHas_) and tools/machine-cards.js withHas brings a held
   card's `lib_has` up to them, so a key an import added (AQA 8462 2F 02.2, "9") is asked and marked, not left "Can not be marked yet".
   Made-up rows: a card whose Ledger row gained `answer` says so; a card with no `lib_has` (words here), a Ledger list without `html` and an
   equal list are left alone. Planted: the deploy not asking; the merge ignoring the Ledger; a row without lib_has given one. because: owner */
'use strict';
const path = require('path'), Module = require('module');
function faults(read, plant) {
  let mc = read('tools/machine-cards.js'), pages = read('.github/workflows/pages.yml').replace('bash tools/ledger-cards.sh', () => read('tools/ledger-cards.sh')); /* the reading, as the deploy runs it */
  if (plant === 'ask') pages = pages.replace(/\n.*\?cards=has.*\n/, '\n');
  if (plant === 'ignore') mc = mc.replace('r.lib_has = h; n++;', 'n++;');
  if (plant === 'wordless') mc = mc.replace("&& !wordless(r))) return;", ')) return;');
  if (plant === 'every') mc = mc.replace("if (!r || (!Object.prototype.hasOwnProperty.call(r, 'lib_has') && !wordless(r))) return;", 'if (!r) return;');
  const m = new Module(path.join(__dirname, '..', 'machine-cards.js')); m.filename = m.id; m.paths = Module._nodeModulePaths(path.join(__dirname, '..'));
  try { m._compile(mc.replace("if (require.main === module) run();", ''), m.id); } catch (e) { return ['tools/machine-cards.js does not load: ' + e.message]; }
  const out = [], rows = [{ row_id: 'Q-X-022', lib_has: 'html' }, { row_id: 'Q-X-023', kind: 'question', html: '<p>words here</p>' }, { row_id: 'Q-X-024', lib_has: 'html answer' }, { row_id: 'Q-X-025', lib_has: 'html' }, { row_id: 'Q-X-026', kind: 'question' }];
  m.exports.withHas(rows, { 'Q-X-022': 'html answer', 'Q-X-023': 'html answer', 'Q-X-024': 'html answer', 'Q-X-025': 'answer', 'Q-X-026': 'html answer card' });
  if (rows[0].lib_has !== 'html answer') out.push('a card whose Ledger row gained its key still says ' + JSON.stringify(rows[0].lib_has));
  if ('lib_has' in rows[1]) out.push('a card whose words are here was given a lib_has');
  if (rows[4].lib_has !== 'html answer card') out.push('a question with no words here and no lib_has did not take the Ledger\'s list (never in the public files)');
  if (rows[3].lib_has !== 'html') out.push('a Ledger list without the words themselves (html) was taken');
  const at = pages.indexOf('?cards=has'), build = pages.indexOf('name: Build (generators');
  if (at < 0 || build < 0 || at > build) out.push('the deploy does not read the Ledger\'s word fields (?cards=has) before its build');
  /* THE BACKEND SERVES IT, run (tools/lib/backend-vm.js): doGet ?cards=has answers libMachineHas_'s lists, raw */
  { let got; try { const B = require('../lib/backend-vm.js').load({}); let dg = read('backend/doget.gs'); if (plant === 'serve') dg = dg.replace("if (S(p.cards) === 'has')", "if (S(p.cards) === 'hasnt')");
      const i = dg.indexOf('function doGet('); B.$(dg.slice(i, dg.indexOf('\n}\n', i) + 2));
      got = B.$('(() => { libMachineHas_ = () => ({ "Q-X-1": "html answer" }); jsonRaw_ = s => "raw " + s; return String(doGet({ parameter: { cards: "has" } })); })()'); } catch (e) { got = 'threw: ' + e.message; }
    if (got !== 'raw {"Q-X-1":"html answer"}') out.push('the backend does not serve ?cards=has (doGet answered ' + String(got).slice(0, 120) + ')'); }
  return out;
}
module.exports = { fail: 'a card does not say the words the Ledger holds', pass: 'a held card\'s lib_has follows the Ledger (?cards=has) at every deploy',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the deploy not asking', p: 'ask' }, { what: 'the merge ignoring the Ledger', p: 'ignore' }, { what: 'a row without lib_has given one', p: 'every' }, { what: 'a wordless question left without', p: 'wordless' }, { what: 'the backend not serving ?cards=has', p: 'serve' }] };
