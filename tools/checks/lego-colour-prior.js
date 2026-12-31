/* @family. — tools/checks/lego-colour-prior.js A RARE COLOUR IS A LESS LIKELY READING (owner photos of 42218, 31 Dec: of 23 hand-labelled
   pieces one was named its colour; red read as Modulex Red, yellow as Clikits Yellow). js/lego-recog.js colourOf adds K.colourPrior for each
   e-fold fewer parts made in a colour than in the commonest (tools/lego-data.js writes the count into colors.json), so of two colours that
   look alike the one many parts are made in is read; with no count it reads by look alone. Planted breaks: the count ignored; the count
   read backwards. */
'use strict';
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, () => ({}), m.exports); return m.exports; };
function run(read, tracked, plant) {
  let R; try { R = load(read, 'js/lego-recog.js', plant); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const bad = [], common = 4, rare = 1032, hex = 'C91A09', seen = { colour: R.palette({ [common]: ['Red', hex, 0] })[0].lab };
  // (the rare colour a shade nearer the reading than the common one)
  const near = { colour: seen.colour.map((v, k) => k ? v + 1 : v) };
  const pal = R.palette({ [common]: ['Red', hex, 0, 5000], [rare]: ['Modulex Red', hex, 0, 17] });
  pal.filter(p => p.id === rare).forEach(p => { p.lab = near.colour; });
  const got = R.colourOf(near, pal);
  if (!got.length || got[0][0] !== common) bad.push('js/lego-recog.js colourOf: a red a shade nearer a colour 17 parts are made in than one 5000 are was read as the rare one (' + JSON.stringify(got.slice(0, 2)) + ')');
  const plain = R.palette({ [common]: ['Red', hex, 0], [rare]: ['Modulex Red', hex, 0] }); plain.filter(p => p.id === rare).forEach(p => { p.lab = near.colour; });
  const g2 = R.colourOf(near, plain);
  if (!g2.length || g2[0][0] !== rare) bad.push('js/lego-recog.js colourOf: with no counts the nearer colour was not read (' + JSON.stringify(g2.slice(0, 2)) + ')');
  return bad;
}
module.exports = { run, fail: 'of two colours that look alike, the one far more parts are made in must be read', pass: 'a common colour beats a rare one a shade nearer; with no counts, the nearer is read',
  breaks: [
    { what: 'the count ignored', file: 'js/lego-recog.js', edit: t => t.replace('+ (top && p.use != null ? K.colourPrior', '+ (false ? K.colourPrior') },
    { what: 'the count read backwards', file: 'js/lego-recog.js', edit: t => t.replace('Math.log(top / Math.max(1, p.use))', 'Math.log(Math.max(1, p.use) / top)') },
  ] };
