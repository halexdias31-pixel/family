/* @family. — tools/checks/pdf-text.js ONE PDF TO TEXT (owner, 9 Dec: one path per job): no JavaScript file under tools/ runs pdftotext but
   tools/lib/pdf-text.js; every reader asks it. Planted: a reader that shells out to pdftotext itself. because: owner */
'use strict';
const ONE = 'tools/lib/pdf-text.js', RUN = /(?:execFileSync|execSync|spawnSync|spawn|execFile)\(\s*['"`]pdftotext\b|subprocess\.\w+\(\s*\[\s*['"]pdftotext['"]/;
/* THE RATCHET: Python readers not yet moved onto the one path (each moved is taken off; none is added) */
const LEFT = ['tools/english-lengths.py'];
function run(read, tracked, plant) {
  const files = plant && plant.files ? Object.keys(plant.files) : tracked.filter(f => /^tools\/.*\.(?:js|py)$/.test(f) && !/^tools\/checks\//.test(f) && !LEFT.includes(f));
  const src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f);
  return files.filter(f => f !== ONE && RUN.test(src(f))).map(f => f + ' runs pdftotext itself (use tools/lib/pdf-text.js)');
}
module.exports = { run,
  fail: 'a tool reads a PDF by its own pdftotext call',
  pass: 'every PDF read goes through tools/lib/pdf-text.js',
  breaks: [{ what: 'a reader shelling out to pdftotext', files: { 'tools/drive-papers.js': "execFileSync('pdftotext', ['-l', '2', f, '-'])" } },
    { what: 'a Python reader shelling out to pdftotext', files: { 'tools/hand-read.py': "html = subprocess.run(['pdftotext', '-bbox', sheet, '-'], capture_output=True, text=True).stdout" } }] };
