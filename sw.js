/* @family. — sw.js THE DEVICE'S COPY OF THE FILES (owner, 8 Dec: "the site is unusable because it loads so slowly"): a return visit is drawn
   from here, never waiting on the wire. Four ways, by address, and nothing else is touched (the backend's own answers pass straight by):
   - the page itself (a navigation): the wire first, this copy only when the wire fails, so a deploy is seen on the next open;
   - a file named with its build (`?t=`, index.html's LOAD): the copy first, it can never change under that name;
   - stamp.txt and commit.txt (the version checks, tools/live-check.js): the wire only;
   - any other file of the site (data/, the library, words): the copy at once, and a fresh one fetched behind it for next time.
   A build's file put in drops the same file of every other build, so the copy never grows past one site. because: should.now */
'use strict';
const CACHE = 'family-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const put = (q, r) => { if (r && r.ok && r.type === 'basic') { const c = r.clone(), p = new URL(q.url).pathname;
  caches.open(CACHE).then(k => k.keys().then(ks => Promise.all(ks.filter(x => new URL(x.url).pathname === p && x.url !== q.url).map(x => k.delete(x)))).then(() => k.put(q, c))).catch(() => {}); } return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || /\.txt$/.test(u.pathname)) return;
  if (q.mode === 'navigate') return e.respondWith(fetch(q).then(r => put(q, r)).catch(() => caches.match(q, { ignoreSearch: true })));
  if (u.searchParams.has('t')) return e.respondWith(caches.match(q).then(h => h || fetch(q).then(r => put(q, r))));
  e.respondWith(caches.match(q).then(h => { const f = fetch(q).then(r => put(q, r)); return h ? (f.catch(() => {}), h) : f; }));
});
