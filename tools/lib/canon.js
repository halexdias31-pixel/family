/* @family. — tools/lib/canon.js A VALUE WITH ITS KEYS SORTED, as text: two Docket cells that differ only in key order are the same (refactor 3f:
   an item read back from its row has its shape's field order; backend post-account.gs taskCanon_ is the backend's own). */
'use strict';
const srt = v => (Array.isArray(v) ? v.map(srt) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = srt(v[k]), o), {}) : v);
const canon = v => { if (typeof v === 'string') { try { return JSON.stringify(srt(JSON.parse(v))); } catch (e) { return v; } } return JSON.stringify(srt(v)); };
module.exports = { canon, srt };
