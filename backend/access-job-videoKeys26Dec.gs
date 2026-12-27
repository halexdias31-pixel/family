/* @family. — access-job-videoKeys26Dec.gs THE VIDEO KEYS' PLACES (owner, 26 Dec: video lessons, "use placeholders"): each Script
   Property the video adapter needs (backend/video.gs, the provider settings.json video.provider names) made once as the placeholder
   (backend/adapters.gs ADAPT_.placeholder, PASTE_HERE) where it is missing, so the owner finds each by name in Project Settings › Script Properties and
   pastes its value over. A property that exists is never touched, whatever it holds. Nothing is read from or written to the Ledger.
   because: owner+should.safe */
const VK_ = { id: 'video-keys-26dec' };
const vkMissing_ = () => { const A = videoAdapter_(), P = PropertiesService.getScriptProperties().getProperties();
  return A ? A.props.filter(k => !Object.prototype.hasOwnProperty.call(P, k)) : []; };
function vkMake_(k) { const P = PropertiesService.getScriptProperties(); if (P.getProperty(k) == null) P.setProperty(k, ADAPT_.placeholder); return ''; }
function videoKeysJob_() {
  return { parts: [{ tab: 'video-keys', read: () => ({ headers: ['id'], rows: vkMissing_().map((k, i) => ({ id: k, _row: i + 1 })) }),
    from: t => t.rows, make: r => vkMake_(r.id) }],
    said: () => 'each missing video key made in Script Properties as ' + ADAPT_.placeholder + ' (none overwritten)' };
}
function proofVideoKeys_() { const m = vkMissing_(); return m.length ? 'video keys still missing: ' + m.join(', ') : ''; }
