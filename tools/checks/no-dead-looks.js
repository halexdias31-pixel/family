/* @family. — tools/checks/no-dead-looks.js NO DEAD LOOKS (site.form, owner 4 Dec: no look and no part is kept that the site does not show):
   every class a css/*.css rule names is one the one pill maker gives (js/view.js PILL_IS_) or index.html writes, and every part PILL_IS_
   names is made by some pill_ call. Run in-process by tools/check.js, which plants each break in the real site. because: site.form */
'use strict';
const FRONT = ['store', 'sign', 'shell', 'access', 'view', 'core', 'learn'].map(f => 'js/' + f + '.js');
function judge(T, css) {
  const out = [], V = T['js/view.js'] || '', table = (V.match(/const PILL_IS_ = \{[\s\S]*?\};/) || [''])[0];
  const given = new Set([...table.matchAll(/class: (?:'([\w-]+)'|\[([^\]]*)\])/g)].flatMap(m => (m[1] ? [m[1]] : m[2].match(/[\w-]+/g) || [])));
  [...(T['index.html'] || '').matchAll(/class="([^"]*)"/g)].forEach(m => m[1].split(/\s+/).forEach(c => given.add(c)));
  css.forEach(([f, src]) => [...src.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-z][\w-]*)(?=[^{}]*\{)/gi)].forEach(m => { if (!given.has(m[1])) out.push(f + ': .' + m[1] + ' is given to nothing'); }));
  const calls = FRONT.map(f => T[f] || '').join('\n');
  [...table.matchAll(/'?([\w-]+)'?: \['[a-z]+'/g)].map(m => m[1]).filter(k => k !== 'class').forEach(k => { if (!calls.replace(table, '').includes("'" + k + "'")) out.push('js/view.js: part ' + k + ' is made by no pill_ call'); });
  return [...new Set(out)];
}
const CSS = t => ['css/010-tokens.css', 'css/020-base.css'].map(f => { try { return [f, t(f)]; } catch (e) { return [f, '']; } });
module.exports = {
  run: (text, tracked, plant) => { const T = {}; FRONT.concat('index.html').forEach(f => { try { T[f] = text(f); } catch (e) { T[f] = ''; } });
    const got = (plant ? plant.plant : x => x)({ T, css: CSS(text) }); return judge(got.T, got.css); },
  breaks: [
    { what: 'a class nothing gives', plant: ({ T, css }) => ({ T, css: css.concat([['css/x.css', '.old-card { padding: 0; }']]) }) },
    { what: 'a part nothing makes', plant: ({ T, css }) => ({ T: Object.assign({}, T, { 'js/view.js': T['js/view.js'].replace('const PILL_IS_ = {', "const PILL_IS_ = { banner: ['div'],") }), css }) }],
  fail: 'no look and no part kept that the site does not show',
  pass: 'no dead looks'
};
