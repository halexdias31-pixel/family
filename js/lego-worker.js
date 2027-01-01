/* @family. — js/lego-worker.js THE PHOTO READ OFF THE PAGE'S OWN THREAD (owner photos of 42218, 1 Jan: 10-27 s a photo, the page frozen
   the while). In a Web Worker only (inert in the page's bundle): the same js/lego-recog.js and js/lego-check.js the page has, asked for a
   beam's holes (scaleFromHoles) or the pieces' measures (measures) of one picture; the answer is the same as the page's own would be. */
if (typeof importScripts === 'function' && typeof document === 'undefined') {
  importScripts('lego-data.js', 'lego-recog.js', 'lego-match.js', 'lego-check.js');
  self.onmessage = function (e) { var q = e.data, a;
    try { a = q.op === 'holes' ? LegoRecog.scaleFromHoles(q.img) : LegoCheck.measures.apply(null, [q.img].concat(q.args || [])); self.postMessage({ id: q.id, ok: true, a: a }); }
    catch (err) { self.postMessage({ id: q.id, ok: false, e: String(err && err.message || err) }); } };
}
