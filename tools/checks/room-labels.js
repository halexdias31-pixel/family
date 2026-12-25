/* @family. — tools/checks/room-labels.js ROOM LABELS WHOLE AND INSIDE (owner, 25 Dec: "Sta…", "Desk la…", "Keepsakes b…" cut; "Laptop" over a
   shelf line): js/view.js roomFig_ draws each object's whole name, wrapped and shrunk until every line fits inside its box. Run on made-up
   objects. Planted: names cut with an ellipsis again. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let v = read('js/view.js'); const out = [];
  if (plant && plant.p === 'cut') v = v.replace("a.f = f; return a; };", "a.f = f; return a.map(t => t.slice(0, 3) + '\\u2026'); };");
  const g = re => (re.exec(v) || [''])[0], src = [g(/^const ROOM_FIG_ = [^\n]*/m), g(/^const roomFig_ = [\s\S]*?\n  return pill_\('fig'[^\n]*\n/m)];
  if (src.some(x => !x)) return ['js/view.js: roomFig_ not found'];
  const W = { pill_: (is, o) => (is === 'svg-text' ? '<text x="' + o.attrs.x + '" y="' + o.attrs.y + '" style="' + o.attrs.style + '">' + o.text + '</text>' : is === 'fig' ? o.html : '') };
  vm.runInNewContext(src.join('\n') + '\nthis.f = roomFig_; this.F = ROOM_FIG_;', W);
  const objs = [{ name: 'Stapler', w: 8, h: 6 }, { name: 'Desk lamp', w: 14, h: 30 }, { name: 'Keepsakes box', w: 20, h: 12 }, { name: 'Laptop', w: 32, h: 3 }];
  const svg = W.f([{ p: { stack: 'S', w: 80 }, wide: 80, top: 10, gap: 35, objs }], 'S'), H = 10 + 35 + 2 * W.F.pad, y = v => H - W.F.pad - v;
  const texts = [...svg.matchAll(/<text x="([\d.e-]+)" y="([\d.e-]+)" style="font-size:([\d.e-]+)px">([^<]*)<\/text>/g)];
  objs.forEach(o => { const mine = texts.filter(t => t[4] && o.name.indexOf(t[4]) !== -1 || /\u2026/.test(t[4]));
    const said = texts.map(t => t[4]).filter(t => o.name.split(' ').some(w => t.split(' ').indexOf(w) !== -1)).join(' ');
    if (said.replace(/\s+/g, ' ') !== o.name) out.push('"' + o.name + '" is drawn as "' + said + '"');
    mine.forEach(t => { const f = +t[3], yy = +t[2]; if (yy > y(10) + 0.01 || yy - f < y(10 + o.h) - 0.01) out.push('"' + t[4] + '" of "' + o.name + '" is drawn outside its box, over a shelf line'); }); });
  if (texts.some(t => /\u2026/.test(t[4]))) out.push('a name is cut with an ellipsis');
  return out;
}
module.exports = { run, fail: 'a room label is cut or crosses a shelf line', pass: 'every room label is whole and inside its object', breaks: [{ what: 'names cut again', p: 'cut' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('room-labels: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('room-labels: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
