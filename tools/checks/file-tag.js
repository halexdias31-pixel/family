/* @family. — tools/checks/file-tag.js A FILE IS PICKED FROM A TAG (live walk, iPhone 13, 26 Dec: the Room organiser showed the browser's bare
   "Choose Files · No file chosen" control beside an empty round pill). js/view.js pill_ is run on made-up file inputs (the photo tag, an
   upload, a console's file): each comes out as a tag (label.pill) saying its label, the input inside it, hidden (a tap on the label opens it); the
   photo progress tag is hidden until a photo is taken. Planted: the file kept bare; the input shown;
   the progress tag given a blank. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let v = read('js/view.js');
  if (p === 'bare') v = v.replace("if (d[0] === 'input' && a.type === 'file') return", "if (false) return");
  if (p === 'shown') v = v.replace("'<input' + at + ' hidden></label>'", "'<input' + at + '></label>'");
  if (p === 'blank') v = v.replace("class: ['pill', 'photo-at'], hidden: true }", "class: ['pill', 'photo-at'] }");
  const block = (/\/\* PILL: begin \*\/[\s\S]*?\n\}\n/.exec(v) || [''])[0];
  if (!block) return ['js/view.js: the pill block not found'];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const C = { esc, say_: t => (t == null ? '' : typeof t === 'string' ? esc(t) : esc(t.w || '')), sayRaw_: t => (typeof t === 'string' ? t : (t && t.w) || ''), SAY_SEP_: '\u241e', sayLines_: t => [t] };
  try { vm.runInNewContext(block.replace(/^const /gm, 'var ') + '\nthis.pill = pill_;', C); } catch (e) { return ['js/view.js pill_ did not run: ' + e.message]; }
  [{ type: 'file', accept: 'image/*', class: 'task-photos', 'aria-label': 'Add photos' }, { type: 'file', class: 'task-upload', 'aria-label': 'Upload' }, { type: 'file', class: 'emu-file' }].forEach(attrs => {
    const h = C.pill('typed', { attrs });
    if (!/^<label class="pill file-pick">[^<]+<input [^>]*type="file"[^>]* hidden><\/label>$/.test(h)) out.push('a file input is drawn bare, not as a tag holding it: ' + h.slice(0, 160)); });
  if (!/^<input /.test(C.pill('typed', { attrs: { class: 'imp-n' } }))) out.push('a text input is no longer a plain input');
  const row = (/^const photoRow_ = [^\n]*\n[^\n]*\n/m.exec(v) || [''])[0];
  if (!/class: \['pill', 'photo-at'\], hidden: true \}/.test(row)) out.push('js/view.js photoRow_: the progress tag is drawn before a photo is taken, an empty pill');
  if (!/if \(at\) at\.hidden = false;/.test(v)) out.push('js/view.js photosTaken_: the progress tag is never shown once a photo is taken');
  return out;
}
module.exports = { run, fail: 'a file is picked from the browser\'s bare control, or an empty pill shows', pass: 'every file input is a tag saying its label; an empty progress tag is not drawn',
  breaks: [{ what: 'the file kept bare', p: 'bare' }, { what: 'the input shown over its tag', p: 'shown' }, { what: 'the progress tag given a blank', p: 'blank' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('file-tag: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('file-tag: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
