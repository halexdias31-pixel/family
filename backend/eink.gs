/* @family. — backend/eink.gs THE E-INK SCREEN (owner, 8 Dec, queue 5: the Waveshare ESP32-S3-ePaper-1.54 on his desk, tools/eink/). One mode of the
   one action `item` (items.gs itemAnswer_, mode `eink`):
     sync   the owner's alone: the Finder selection he chose "Show on e-ink" on (under a card's Share, js/learn.js einkPills_) becomes the screen's
            source: its path (the address after #), its words, its kind when it is one own list (the Docket) and the top lines the site drew for
            it, in the site's order. The first sync makes the screen's secret key; the reply gives it, so the site shows the screen's address.
     renew  the owner's alone: a new key (the old address stops answering).
     list   anyone with the key: the screen's lines as plain text (einkText_). Also `?eink=<key>` on doGet (doget.gs), which the screen reads.
   A Docket source is planned afresh on every read by the site's own plan (js/shared-time.js tickNowNextOf_, the private address's code,
   post-account.gs docketPlanOf_), so the screen follows the day; any other selection is the lines the site's Finder listed at sync (its own
   order, js/shell.js STUFF.sel), synced again by pressing Show on e-ink again. Kept as Script Properties EINK (the source) and EINK_KEY (the
   key), never in the repo or a log. No price is ever sent (a card's title only). because: should.once+owner */

const EINK_PROP_ = 'EINK', EINK_KEY_PROP_ = 'EINK_KEY', EINK_HEAD_ = 'eink-list';
const einkProps_ = () => PropertiesService.getScriptProperties();
const EINK_ = () => SHARED_SETTINGS.eink || { lines: 6, refreshMinutes: 15 };
/* ONE LINE ON THE SCREEN: its first line, spaces made one, cut to a line's length. */
const einkLine_ = t => S(t).split('\n')[0].replace(/\s+/g, ' ').trim().slice(0, LINE_MAX);
/* THE SCREEN'S ANSWER (pure): `eink-list`, `= <heading>`, `~ <minutes between refreshes>`, then "- <line>" for each of the first `lines`
   (settings.json eink). tools/eink/fit.h parseList reads exactly this. */
function einkText_(heading, lines, set) {
  const E = set || EINK_();
  return [EINK_HEAD_, '= ' + einkLine_(heading), '~ ' + Number(E.refreshMinutes)]
    .concat((lines || []).map(einkLine_).filter(Boolean).slice(0, Number(E.lines)).map(l => '- ' + l)).join('\n');
}
/* THE SOURCE'S LINES NOW (pure given its plan): a Docket's from the site's plan at `now`; any other, the lines kept at sync. */
function einkLinesPure_(src, plan, now) {
  if (src && einkPlanKind_(src.kind) && plan) return tickNowNextOf_(plan.items.concat(plan.shared), now, tickLeaves_(plan.items, now)).rows.map(r => r.title);
  return (src && src.lines) || [];
}
/* A SOURCE DRAWN FROM THE LIVE PLAN, not lines kept at sync: a kind whose kinds.json `eink` is `plan` (ITEM_KIND_DETAILS, cards-gen). */
const einkPlanKind_ = k => Object.prototype.hasOwnProperty.call(ITEM_KIND_DETAILS.eink, S(k)) && ITEM_KIND_DETAILS.eink[S(k)] === 'plan';
/* A TASK SHARED WITH THE SCREEN'S ACCOUNT IS SHOWN ON IT (owner, 9 Dec: a device can have an account; sharing to the e-ink displays the task):
   the account named by settings.json `eink.account`, its shared tasks first (items.gs itemSharedTasks_, titles only, never a price). */
function einkShared_() {
  const who = S(EINK_().account), p = who ? findPerson(who) : null;
  return p ? itemSharedTasks_(itemViewer_(p)).map(t => t.title) : [];
}
function einkSource_() { try { return JSON.parse(einkProps_().getProperty(EINK_PROP_) || 'null'); } catch (e) { return null; } }
const einkNewKey_ = () => { const k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); einkProps_().setProperty(EINK_KEY_PROP_, k); return k; };
/* THE SCREEN'S READ: plain text for the right key (docketSame_: every character compared), the refusal for any other. */
function einkListOf_(key) {
  if (!docketSame_(key, einkProps_().getProperty(EINK_KEY_PROP_))) return { error: text_('err-eink-key'), why: 'key' };
  const src = einkSource_();
  if (!src) return { text: einkText_(text_('eink-none'), einkShared_()) };
  const plan = einkPlanKind_(src.kind) ? docketPlanOf_(false) : null;
  return { text: einkText_(src.words, einkShared_().concat(einkLinesPure_(src, plan, docketNow_()))) };
}
/* doGet's `?eink=<key>`: always plain text (the refusal too, which the screen reads as no list and keeps its last). */
function einkAddress_(p) {
  const r = einkListOf_(S(p.eink));
  return ContentService.createTextOutput(r.text || r.error).setMimeType(ContentService.MimeType.TEXT);
}
/* SYNC: what the owner's site sends (js/learn.js einkTap_), each part held to its type and length. */
function einkSyncPure_(body, at) {
  const lines = (Array.isArray(body.lines) ? body.lines : []).map(einkLine_).filter(Boolean).slice(0, Number(EINK_().lines));
  return { path: S(body.path).slice(0, SHARED_SETTINGS.limits.favUrlMax), words: einkLine_(body.words) || text_('eink-none'), kind: einkPlanKind_(S(body.kind)) ? S(body.kind) : '', lines: lines, at: at };
}
function einkAnswer_(body, v) {
  const op = S(body.op);
  if (op === 'list') return einkListOf_(S(body.key));
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  if (!v.owner) return { error: text_('err-not-authorised'), why: 'owner' };
  if (op === 'sync') {
    const src = einkSyncPure_(body, Date.now());
    einkProps_().setProperty(EINK_PROP_, JSON.stringify(src));
    const key = einkProps_().getProperty(EINK_KEY_PROP_) || einkNewKey_();
    return { success: true, said: text_('eink-synced', { what: src.words }), key: key };
  }
  if (op === 'renew') return { success: true, said: text_('eink-renewed'), key: einkNewKey_() };
  return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
}
