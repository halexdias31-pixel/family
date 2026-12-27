/* @family. — js/shared.js THE CODE BOTH SIDES RUN (owner queue 29 Nov, unification 2: one codebase front and back): pure functions the site
   and the backend share, kept once here. The site loads it after core.js; backend/files.json names it, so the Apps Script workflow pushes it into Apps
   Script as it stands. Pure: nothing at the top level but definitions; no window, document or DOM. */
/* THE PIECES ARE js/shared-*.js, one reason to change each, found by the glob (files-order on the site, backend/files.json on the backend). because: should.once */
/* ---------- from js/find-bundles.js ---------- */

/* ---------- from js/find-account.js ---------- */
/* A PIN'S LENGTH, every PIN detail's (form.js `askTags_`) and the backend's (this same file). */
const SIGN_PIN_LEN = 4;
/* ---------- from js/find-bundles.js ---------- */



/* W_: a word of settings.json factWords in the person's language (FACT_WORDS_LANG), else English; any other word, nothing. */
const W_ = w => { const F = (typeof SHARED_SETTINGS === 'object' && SHARED_SETTINGS.factWords) || []; if (!F.includes(w)) return ''; const l = typeof lang_ === 'function' ? lang_() : 'en', L = typeof FACT_WORDS_LANG === 'object' && FACT_WORDS_LANG[l]; return (L && L[w]) || w; };