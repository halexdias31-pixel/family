/* @family. — tools/checks/post-pic-local.js A NEW POST'S PICTURE DRAWS AT ONCE (live walk, 26 Dec: a picture on a new task took about 10 s to
   draw, asked back of Drive by photo:fetch). js/sign.js newTaskPic_ run with a made-up picture and a file door that answers its Drive id: the
   picture it sent is kept for the visit under that id (shell.js PHOTO_KEPT_), so the card wears it with no photo:fetch. Planted: not kept. because: should.now */
'use strict';
const vm = require('vm');
/* EVERYTHING AT ONCE: a thenable that runs its step now, so the rule stays synchronous */
const now = v => (v && typeof v.then === 'function' ? v : { then: f => now(f(v)), catch: () => now(v) });
function run(read, tracked, plant) {
  let src = read('js/sign.js'); const i = src.indexOf('function newTaskPic_('), j = src.indexOf('\n}\n', i);
  if (i < 0) return ['js/sign.js: newTaskPic_ not found'];
  let fn = src.slice(i, j + 3); if (plant && plant.p === 'drop') fn = fn.replace("PHOTO_KEPT_[d.file] = 'data:image/jpeg;base64,' + data;", '');
  const C = { USER: { personId: 'P1' }, NEW_: { last: 'Sunset', has: {} }, PHOTO_KEPT_: {}, SHARED_SETTINGS: { postPicture: { width: 400, ratio: 2, quality: 0.8 } }, switchOn_: () => true, paint() {}, load() {}, loadFailed_() {}, sayRaw_: () => '',
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }, Promise: { resolve: now }, api: () => now({ success: true, file: 'F1' }), saved_: p => p,
    document: { createElement: () => ({ getContext: () => ({ drawImage() {} }), toDataURL: () => 'data:image/jpeg;base64,QUJD' }) } };
  C.Image = function () { const me = this; Object.defineProperty(me, 'src', { set() { me.width = 800; me.height = 600; me.onload(); } }); };
  vm.runInNewContext(fn + '\nthis.go = newTaskPic_;', C);
  C.go({ type: 'image/png', name: 'sunset.png' });
  return C.PHOTO_KEPT_.F1 === 'data:image/jpeg;base64,QUJD' ? [] : ['a new post\'s picture is not kept from the phone\'s own copy: the card waits for photo:fetch (js/sign.js newTaskPic_)'];
}
module.exports = { run, fail: 'a new post\'s picture waits for Drive', pass: 'a new post\'s picture draws at once from the phone\'s own copy', breaks: [{ what: 'the sent picture not kept', p: 'drop' }] };
