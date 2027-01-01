/* @family. — sw.js THE DEVICE'S COPY OF THE FILES (owner, 8 Dec: "the site is unusable because it loads so slowly"): a return visit is drawn
   from here, never waiting on the wire. Four ways, by address, and nothing else is touched (the backend's own answers pass straight by):
   - the page itself (a navigation): the wire first (never the browser's own HTTP copy), this copy only when the wire fails, so a deploy is seen on the next open;
   - a file named with its build (`?t=`, index.html's LOAD): the copy first, it can never change under that name;
   - stamp.txt and commit.txt (the version checks, tools/live-check.js): the wire only;
   - any other file of the site (data/, the library, words): the copy at once, and a fresh one fetched behind it for next time.
   A build's file put in drops the same file of every other build, so the copy never grows past one site. because: should.now */
'use strict';
/* ONE COPY PER BUILD (owner, 11 Dec: his phone after a deploy): index.html registers sw.js?v=<build stamp>, so each deploy is a new worker with
   its own cache; on taking over it deletes every other build's, so no file of an old build is ever served under a new page. */
const VER = new URL(self.location.href).searchParams.get('v') || '0', CACHE = 'family-' + VER;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^family-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
/* ONE CACHE STEP A FILE, NEVER A WALK OF THE WHOLE CACHE (signed walk, 1 Jan: with the worker, WebKit's STA waited 31 s on find.json still open
   13.5 s; kept out, no screen over 7 s): each file put in read every key of the cache to drop its other builds, and WebKit runs cache steps one
   after another, so every match waited behind hundreds of reads. The same path's other copies go in one delete (ignoreSearch). tools/checks/sw-behind.js */
const put = (q, r) => { if (r && r.ok && r.type === 'basic') { const c = r.clone();
  caches.open(CACHE).then(k => k.delete(q.url, { ignoreSearch: true }).then(() => k.put(q, c))).catch(() => {}); } return r; };
/* DOCKET ITEMS DUE NOW (backend/push.gs): a push carries no words; this asks the backend, with this phone's secret token (kept by js/learn.js
   pushTap_ in the family-push cache), for its person's due-now titles, and always shows one notification (iOS ends a subscription whose pushes
   show nothing). A tap opens the Docket. */
self.addEventListener('push', e => e.waitUntil(caches.open('family-push').then(c => c.match('/push-token')).then(r => (r ? r.json() : null))
  .then(k => (k && k.api && k.token ? fetch(k.api + '?push=' + encodeURIComponent(k.token)).then(r => r.json()) : null)).catch(() => null)
  .then(d => { const t = d && Array.isArray(d.titles) ? d.titles : [];
    return self.registration.showNotification(t.length ? t[0] : (d && d.head) || 'Docket', { body: t.length > 1 ? t.slice(1).join('\n') : (d && d.head) || 'Something on your Docket is due now.', tag: 'docket-due', icon: 'icon-192.png', data: { url: './' } }); })));
self.addEventListener('notificationclick', e => { e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => (cs.length ? cs[0].focus() : self.clients.openWindow((e.notification.data && e.notification.data.url) || './')))); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || /\.txt$/.test(u.pathname)) return;
  if (q.mode === 'navigate') return e.respondWith(fetch(q, { cache: 'no-store' }).then(r => put(q, r)).catch(() => caches.match(q, { ignoreSearch: true })));
  if (u.searchParams.has('t')) return e.respondWith(caches.match(q).then(h => h || fetch(q).then(r => put(q, r))));
  /* THE FRESH COPY BEHIND A KEPT ONE IS WAITED FOR (31 Dec, WebKit: "Service Worker context closed"): the worker is kept alive until it is in
     (e.waitUntil), so it is not closed with that fetch still open. tools/checks/sw-behind.js */
  const f = caches.match(q).then(h => { const w = fetch(q).then(r => put(q, r)); return { h, w }; });
  e.waitUntil(f.then(x => x.w).catch(() => {}));
  e.respondWith(f.then(x => (x.h ? (x.w.catch(() => {}), x.h) : x.w)));
});
