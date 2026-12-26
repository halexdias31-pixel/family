/* @family. — backend/eink.gs THE E-INK SCREEN (owner, 8 Dec, queue 5: the Waveshare ESP32-S3-ePaper-1.54 on his desk, tools/eink/). One mode of the
   one action `item` (tasks.gs taskAnswer_, mode `eink`):
     sync   the owner's alone: a list the owner sent (the older text mode; owner, 9 Dec: the screen is
            not an account) becomes the screen's source: its path and its title as the heading and the one line. The first sync makes the screen's secret key; the entry gives it, so the site shows the screen's address.
     renew  the owner's alone: a new key (the old address stops answering).
     list   anyone with the key: the screen's lines as plain text (einkText_). Also `?eink=<key>` on doGet (doget.gs), which the screen reads.
   A Docket source is planned afresh on every read by the site's own plan (js/shared-time.js tickNowNextOf_, the private address's code,
   post-account.gs docketPlanOf_), so the screen follows the day; any other selection is the lines the site's Finder listed at sync (its own
   order, js/shell.js STUFF.sel), synced again by pressing Show on e-ink again. Kept as Script Properties EINK (the source) and EINK_KEY (the
   key), never in the repo or a log. No price is ever sent (a card's title only). because: should.once+owner */

const EINK_PROP_ = 'EINK', EINK_KEY_PROP_ = 'EINK_KEY', EINK_HEAD_ = 'eink-list', EINK_PIC_PROP_ = 'EINK_PIC', EINK_SEND_PROP_ = 'EINK_SEND', EINK_PIC_HEAD_ = 'eink-pic';
/* A CARD SENT FROM THE PHONE (owner, 26 Dec: one Send tag; the e-ink is in the phone's share sheet by the Shortcut "Send to e-ink", tools/eink/README.md, "Send to e-ink"):
     pic      the Shortcut's post: the send key (made by the owner on his own card, `sendkey`) and the shared PNG as base64. Its look is derived
              once here by the one mechanism (js/shared-eink.js einkPicOf_: settings.json eink panel, look), never hand-set, and kept (Script
              Property EINK_PIC, the panel's 5000 bytes as base64); the screen's source becomes that picture until the next send or sync.
     sendkey  the owner's alone: a new send key for the Shortcut (the old one stops working).
   The screen then reads `eink-pic`, `~ <minutes>`, `* <the panel's bits, base64>` (tools/eink/fit.h parsePic). */
const EINK_PIC_MAX_ = 4000000; /* characters of base64 the Shortcut may post (about 3 MB of PNG; the Shortcut sends it resized) */
const einkPicText_ = (b64, set) => [EINK_PIC_HEAD_, '~ ' + Number((set || EINK_()).refreshMinutes), '* ' + b64].join('\n');
const einkProps_ = () => PropertiesService.getScriptProperties();
const EINK_ = () => SHARED_SETTINGS.eink;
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
/* A SOURCE DRAWN FROM THE LIVE PLAN, not lines kept at sync: a kind whose kinds.json `eink` is `plan` (TASK_KIND_DETAILS, cards-gen). */
/* A SCREEN SYNCED BEFORE THE FOLD (owner, 9 Dec: all tasks are equal) names the old kind; it is read as the kind it now is (`was`). */
const einkPlanKind_ = k => [S(k), S((TASK_KIND_DETAILS.was || {})[S(k)])].some(w => w && Object.prototype.hasOwnProperty.call(TASK_KIND_DETAILS.eink, w) && TASK_KIND_DETAILS.eink[w] === 'plan');
function einkSource_() { try { return JSON.parse(einkProps_().getProperty(EINK_PROP_) || 'null'); } catch (e) { return null; } }
const einkNewKey_ = () => { const k = secretKey_(); einkProps_().setProperty(EINK_KEY_PROP_, k); return k; };
/* THE SCREEN'S READ: plain text for the right key (docketSame_: every character compared), the refusal for any other. */
function einkListOf_(key) {
  if (!docketSame_(key, einkProps_().getProperty(EINK_KEY_PROP_))) return { error: text_('err-eink-key'), why: 'key' };
  const src = einkSource_();
  if (!src) return { text: einkText_(text_('eink-none'), []) };
  if (src.pic) { const b = einkProps_().getProperty(EINK_PIC_PROP_); if (b) return { text: einkPicText_(b) }; }
  const plan = einkPlanKind_(src.kind) ? docketPlanOf_(false) : null;
  return { text: einkText_(src.words, einkLinesPure_(src, plan, localIso_())) };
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
  if (op === 'pic') return einkPicAnswer_(body);
  if (!v.row) return errOf_('err-sign-in-first', 'signed-out');
  if (!v.site) return { error: text_('err-not-authorised'), why: 'owner' };
  if (op === 'sync') {
    const src = einkSyncPure_(body, Date.now());
    einkProps_().setProperty(EINK_PROP_, JSON.stringify(src));
    const key = einkProps_().getProperty(EINK_KEY_PROP_) || einkNewKey_();
    return { success: true, said: text_('eink-synced', { what: src.words }), key: key };
  }
  if (op === 'sendkey') { const k = secretKey_(); einkProps_().setProperty(EINK_SEND_PROP_, k); return { success: true, said: text_('eink-send-key-new'), send: k, key: einkProps_().getProperty(EINK_KEY_PROP_) || einkNewKey_() }; }
  if (op === 'keys') return { success: true, send: einkProps_().getProperty(EINK_SEND_PROP_) || '', key: einkProps_().getProperty(EINK_KEY_PROP_) || '' };
  if (op === 'renew') return { success: true, said: text_('eink-renewed'), key: einkNewKey_() };
  return { error: text_('msg-mode-is-read-write-event-or-set'), why: 'op' };
}
/* THE SHORTCUT'S POST (pure but for the properties): the right send key (every character compared), a PNG no larger than EINK_PIC_MAX_,
   derived by the one mechanism; anything else refused and nothing kept. */
function einkPicAnswer_(body) {
  const sk = einkProps_().getProperty(EINK_SEND_PROP_);
  if (!sk || !docketSame_(S(body.key), sk)) return { error: text_('err-eink-key'), why: 'key' };
  const png = S(body.png);
  if (!png || png.length > EINK_PIC_MAX_) return { error: text_('err-eink-pic'), why: 'size' };
  let bits;
  try { bits = einkPicOf_(png); } catch (e) { return { error: text_('err-eink-pic'), why: 'png' }; }
  einkProps_().setProperty(EINK_PIC_PROP_, bits);
  einkProps_().setProperty(EINK_PROP_, JSON.stringify({ pic: true, words: einkLine_(body.words) || text_('eink-pic-words'), at: Date.now() }));
  if (!einkProps_().getProperty(EINK_KEY_PROP_)) einkNewKey_();
  return { success: true, said: text_('eink-pic-sent') };
}
