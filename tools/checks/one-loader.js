/* @family. — tools/checks/one-loader.js ONE LOADER, ONE COPY, ONE ERROR PATH, OFFLINE THE SAME, ONE ASK PER SCREEN (site.form, owner 4 Dec):
   in the front end (js/store, sign, shell, access, view, core, learn) nothing fetches but store.js get_, and nothing writes DATA but store.js
   (load and keep_); get_ answers a failure with null and the reply pill's words (STORE.said); load keeps the screen as it was when nothing
   came, shows the last loaded payload offline, and draws once with a person's own rows asked with it; no "Reconnecting" line exists.
   Run in-process by tools/check.js, which plants each break in the real site and fails unless caught. because: site.form */
'use strict';
const FRONT = ['store', 'sign', 'shell', 'access', 'view', 'core', 'learn'].map(f => 'js/' + f + '.js');
const code = t => t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').map(l => l.replace(/\/\/.*$/, ''));
function judge(T) {
  const out = [];
  FRONT.forEach(f => code(T[f] || '').forEach((l, i) => {
    if (/(?<![\w.])fetch\(|XMLHttpRequest/.test(l) && !(f === 'js/store.js' && /^const get_ = /.test(l))) out.push(f + ':' + (i + 1) + ' fetches outside get_');
    if (f !== 'js/store.js' && /\bDATA(\[[^\]]+\]|\.\w+)?\s*=(?!=)/.test(l)) out.push(f + ':' + (i + 1) + ' writes DATA outside store.js');
  }));
  const S = T['js/store.js'] || '';
  if (!/const get_ = [^\n]*\.catch\(\(\) => \{ STORE\.said = /.test(S)) out.push('get_ has no one error path (STORE.said)');
  if (!/if \(!d && Object\.keys\(DATA\)\.length\) \{ paint\(\); return; \}/.test(S)) out.push('a failed load does not keep the screen as it was');
  if (!/localStorage\.getItem\('familyLast'\)/.test(S) || !/\{ w: 'offline' \}/.test(S)) out.push('offline does not show the last loaded payload with the offline pill');
  if (!/return USER && typeof kindAsks_ === 'function' \? kindAsks_\(\) : paint\(\);/.test(S)) out.push('a load draws more than once (a person\'s own rows not asked with it)');
  if (/id="reconnect"|Reconnecting/.test(T['index.html'] || '')) out.push('index.html keeps a Reconnecting line');
  return out;
}
const put = (T, f, a, b) => Object.assign({}, T, { [f]: T[f].replace(a, b) });
module.exports = {
  run: (text, tracked, plant) => { const T = {}; FRONT.concat('index.html').forEach(f => { try { T[f] = text(f); } catch (e) { T[f] = ''; } }); return judge(plant ? plant.plant(T) : T); },
  breaks: [
    { what: 'a fetch of its own', plant: T => put(T, 'js/learn.js', 'const learnGet_ = f => get_(', 'const learnGet_ = f => fetch(') },
    { what: 'DATA written in view.js', plant: T => put(T, 'js/view.js', "KIND_ASKED_[k] = keep_(k + 's', ", "KIND_ASKED_[k] = DATA[k + 's'] = (") },
    { what: 'no error path', plant: T => put(T, 'js/store.js', '.catch(() => { STORE.said = ', '.catch(() => { STORE.gone = ') },
    { what: 'a failed load blanks', plant: T => put(T, 'js/store.js', 'if (!d && Object.keys(DATA).length) { paint(); return; }', '') },
    { what: 'no offline copy', plant: T => put(T, 'js/store.js', "localStorage.getItem('familyLast')", "localStorage.getItem('x')") },
    { what: 'two draws per load', plant: T => put(T, 'js/store.js', "return USER && typeof kindAsks_ === 'function' ? kindAsks_() : paint();", 'paint();') },
    { what: 'a Reconnecting line', plant: T => Object.assign({}, T, { 'index.html': T['index.html'] + '<p id="reconnect"></p>' }) }],
  fail: 'one loader (store.js get_), one copy of DATA, one error path, offline the same way, one draw per load',
  pass: 'one loader, one copy, one error path'
};
