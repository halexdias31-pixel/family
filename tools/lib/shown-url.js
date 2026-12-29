/* @family. — tools/lib/shown-url.js A LINK WRITTEN INTO WORDS A PERSON READS (29 Dec: the Talmud's source showed "%D7%AA%D7%9C..."): the address
   with its percent-escapes read back (decodeURI), so the words never carry an escape code (tools/sweep.js escape-code); left as it is when it does not decode. */
'use strict';
module.exports = u => { const s = String(u == null ? '' : u); try { return decodeURI(s); } catch (e) { return s; } };
