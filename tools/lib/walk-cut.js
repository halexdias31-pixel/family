/* @family. — tools/lib/walk-cut.js A REQUEST THE WALK'S OWN NAVIGATION CUT IS NOT THE PAGE'S FAULT (coordinator, 31 Dec: WebKit's "<address> due to
   access control checks" and "Service Worker context closed" on every screen of tools/walk-signed.js): WebKit reports a fetch it cancelled as the
   last page went as a page error naming its address. One whose address the walk saw cancelled, or a worker closed within `grace` ms of a
   navigation, is the navigation's own; any other error is the page's. tools/checks/walk-cut.js */
'use strict';
const bare = u => String(u).replace(/^[a-z]+:\/\//i, '').replace(/^\/+/, '');
const cutOwn = (m, cut, since, grace) => { const a = /^(\S+) due to access control checks\.?$/.exec(String(m)); if (a) return cut.has(bare(a[1])) || since <= grace; /* (or just after a navigation: a fetch its worker served, whose cancel WebKit never reports to the page, 1 Jan, STA's index and counts) */
  return /^Service Worker context closed/.test(String(m)) && since <= grace; };
module.exports = { cutOwn, bare };
