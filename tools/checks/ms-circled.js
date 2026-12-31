/* @family. — tools/checks/ms-circled.js THE ANSWER A SCHEME RINGS IS ITS KEY (STA KS2 2008 Reading 1-6: the right option circled in the
   drawing, its text only the question's options, so 1-4 had no scheme and 5-6 showed the question): tools/gen/paper-pdfs.js circledKeys
   gives a part whose scheme is none or only its question's words the ringed words its question offers, never a ring of a part with a scheme
   of its own (a pupil's worked example ringed, KS2 2026). With --pdf (checks redraw, where pymupdf is): tools/circled.py reads a made-up
   PDF's ring and the number above it, never a filled shape or a box. Planted: rings taken for any part; a filled shape read as a ring. */
'use strict';
const P = require('../gen/paper-pdfs.js'), path = require('path');
function run(read, tracked, plant) {
  const out = [], f = plant && plant.p === 'any' ? (got, q, R) => { got.forEach(x => { const r = R.find(y => y.q === x.place); if (r) x.answer = r.text; }); return got; } : P.circledKeys;
  const OWN = 'Award 1 mark for 36.';
  const qText = new Map([['Q-1', 'The girl looked up at the sky on that\nhot   cold   wet   mild   morning.'], ['Q-2', 'Work out 4 x 9.'], ['Q-3', 'Back at the house, she decided to\nopen the   hide the\nletters.   letters.']]);
  const got = f([{ id: 'Q-1', place: '1', answer: '' }, { id: 'Q-2', place: '2', answer: OWN }, { id: 'Q-3', place: '3', answer: 'Back at the house, she decided to\n2008 Rain Marksheme LIVE.qxp  13/12/07  Page 9\nopen the hide the letters. letters.' }], qText,
    [{ q: '1', text: 'hot' }, { q: '2', text: '4 9' }, { q: '3', text: 'hide the letters.' }]);
  if (got[0].answer !== 'hot') out.push('a part with no scheme does not take its ringed option: ' + JSON.stringify(got[0].answer));
  if (got[1].answer !== OWN) out.push('a part with a scheme of its own took a ring: ' + JSON.stringify(got[1].answer));
  if (got[2].answer !== 'hide the letters') out.push('a part whose scheme is only its question\'s words (and a typesetter\'s slug) does not take its ring: ' + JSON.stringify(got[2].answer));
  return out;
}
/* tools/circled.py over a made-up page: "1." then four boxes, one ringed (an ellipse, stroked) and one filled round (never a ring) */
function pdf(plant) {
  const cp = require('child_process'), os = require('os'), fs = require('fs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'circled-')), f = path.join(dir, 'ring.pdf');
  const mk = cp.spawnSync('python3', ['-P', '-c', `import pymupdf,sys
d=pymupdf.open();p=d.new_page();p.insert_text((50,100),'1.');
for i,w in enumerate(['hot','cold','wet','mild']): p.insert_text((80+i*70,140),w)
s=p.new_shape();s.draw_oval(pymupdf.Rect(74,125,112,148));s.finish(color=(0,0,0),width=2);s.commit()
s=p.new_shape();s.draw_oval(pymupdf.Rect(214,125,252,148));s.finish(color=(0,0,0),fill=(1,1,0));s.commit()
s=p.new_shape();s.draw_rect(pymupdf.Rect(284,125,330,148));s.finish(color=(0,0,0),width=2);s.commit()
d.save(sys.argv[1])`, f], { encoding: 'utf8' });
  if (mk.status) return ['could not make the made-up PDF: ' + mk.stderr.trim().split('\n').pop()];
  let src = fs.readFileSync(path.join(__dirname, '../circled.py'), 'utf8'); if (plant) src = src.replace("d.get('fill') is None and ", '');
  const py = path.join(dir, 'circled.py'); fs.writeFileSync(py, src);
  const r = cp.spawnSync('python3', ['-P', py, f], { encoding: 'utf8' }); fs.rmSync(dir, { recursive: true, force: true });
  if (r.status) return ['tools/circled.py does not run: ' + r.stderr.trim().split('\n').pop()];
  const got = JSON.parse(r.stdout);
  return got.length === 1 && got[0].q === '1' && got[0].text === 'hot' ? [] : ['tools/circled.py read ' + r.stdout.trim() + ', not the one ring around "hot" under 1.'];
}
module.exports = { run, breaks: [{ what: 'rings taken for any part', p: 'any' }], fail: 'a ringed answer is not a part\'s key', pass: 'a ringed answer is the key of a part with no scheme of its own' };
if (require.main === module) { const o = run().concat(process.argv.includes('--pdf') ? pdf() : []), caught = module.exports.breaks.every(b => run(null, null, b).length) && (!process.argv.includes('--pdf') || pdf(true).length);
  o.forEach(x => console.error('ms-circled: ' + x)); console.log('ms-circled: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
