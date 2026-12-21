/* @family. — tools/checks/fail-look.js ONE FAILURE LOOK (owner, 21 Dec: "No connection, tap to retry" did not follow the theme): every
   offline, load-failed and save-failed state is a plain tag (store.js failTag_ or waitPill_), never a card, banner or style of its own, and it
   retries by itself once the device is back online. Read: the load failure is drawn only through failTag_, no css styles an offline,
   error or banner look, and the store listens for `online`. Run: failTag_ from the source draws one row with one tappable tag.
   Planted: the load failure as a card again; an error banner style. because: site.form */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, b) { const plant = b && b.p, out = [];
  let sh = read('js/shell.js'), st = read('js/store.js');
  let css = fs.readdirSync(path.join(__dirname, '../../css')).filter(f => /\.css$/.test(f) && !/\.min\./.test(f)).map(f => read('css/' + f)).join('\n');
  if (plant === 'card') sh = sh.replace("parts.unshift(failTag_('reload',", "parts.unshift(taskCardOf_('reload',");
  if (plant === 'banner') css += '\n.offline-banner { background: red; }';
  css = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  if (/taskCardOf_\(\{\s*title:\s*say_\(\{\s*w:\s*'load-failed'/.test(sh) || !/parts\.unshift\(failTag_\('reload'/.test(sh)) out.push('the load failure is not the one failure tag (shell.js failTag_)');
  if (/\.(offline|error|err|banner|toast|alert)[\w-]*\s*[{,]/i.test(css)) out.push('a failure has a look of its own in css (offline, error, banner, toast or alert)');
  if (!/addEventListener\('online'/.test(st)) out.push('a failure does not retry by itself when the device is back online');
  const fn = (/^const failTag_ = .*$/m.exec(st) || [''])[0]; if (!fn) return out.concat(['failTag_ not found']);
  const h = new Function('pill_', fn + '\nreturn failTag_;')((k, o) => k === 'row' ? '<p class="chips">' + o.html.join('') + '</p>' : '<button data-do="' + o.do + '">' + o.text + '</button>')('reload', 'Offline');
  if (h !== '<p class="chips"><button data-do="reload">Offline</button></p>') out.push('failTag_ is not one row with one tappable tag: ' + h);
  return out; }
module.exports = { run, fail: 'a failure has a look of its own', pass: 'every failure is one plain tag that retries by itself and on a tap', breaks: [{ what: 'the load failure as a card', p: 'card' }, { what: 'an error banner style', p: 'banner' }] };
