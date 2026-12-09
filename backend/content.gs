/* @family. — 40_content.gs (5 of 8) RESOURCES, THE MAP, AND DRIVE. § */


/* WHAT A DRIVE FAILURE ACTUALLY MEANS, said in the place it happens. § */
/* THE CONSENT SCREEN, AS A LINK. § */
function consentUrl_() {
  try {
    const info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    const url = info && info.getAuthorizationUrl ? info.getAuthorizationUrl() : '';
    return url || '';
  } catch (err) { return ''; }
}


function geocodeVenues(force) {
  const t = placesTab_();
  if (!t.sheet) return { error: text_('msg-no-venues-tab') };
  if (t.headers.indexOf('postcode') < 0) {
    return { error: text_('msg-the-venues-tab-has-no-postcode') };
  }

  const want = t.rows.filter(r => S(r.name) && S(r.postcode)
    && (force || !(N(r.lat) && N(r.lng))));
  const noPostcode = t.rows.filter(r => S(r.name) && !S(r.postcode)).map(r => S(r.name));
  if (!want.length) {
    return { placed: 0, alreadyPlaced: t.rows.filter(r => N(r.lat) && N(r.lng)).length,
             noPostcode: noPostcode,
             note: noPostcode.length ? 'Fill in a postcode for those and run it again.'
                                     : 'Every venue with a postcode already has coordinates.' };
  }

  let placed = 0;
  const failed = [];
  /* A hundred a request is the service's own limit. Chunked rather than assumed, so the day this
     runs against a longer list it still works instead of silently returning nothing. */
  for (let i = 0; i < want.length; i += 100) {
    const batch = want.slice(i, i + 100);
    let out;
    try {
      const res = UrlFetchApp.fetch('https://api.postcodes.io/postcodes', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ postcodes: batch.map(r => S(r.postcode)) }),
      });
      out = JSON.parse(res.getContentText());
    } catch (err) {
      return { error: text_('msg-could-not-reach-postcodes-io', { v1: err }),
               placed: placed,
               note: text_('msg-apps-script-needs-the-external-request') };
    }

    (out && out.result || []).forEach((entry, k) => {
      const row = batch[k];
      const got = entry && entry.result;
      /* A postcode the service does not recognise comes back as a null result rather than an error, so it has to be tested for — otherwise a typo writes `undefined` § */
      if (!got || !got.latitude || !got.longitude) { failed.push(S(row.name) + ' — ' + S(row.postcode)); return; }
      placeSet_(t, row, { lat: got.latitude, lng: got.longitude });
      placed++;
    });
  }

  clearCache();
  const out2 = { placed: placed, couldNotPlace: failed, noPostcode: noPostcode };
  Logger.log(JSON.stringify(out2, null, 2));
  return out2;
}

/* ---------- WHETHER GOOGLE REFUSED A DRIVE CALL FOR WANT OF PERMISSION § */
function driveDenied_(raw) {
  return /permission|authoriz|authoris|scope/i.test(S(raw));
}

/* ---------- WHICH SCOPES THE TOKEN IN THIS DEPLOYMENT'S HAND ACTUALLY HOLDS § */
function heldScopes_() {
  try {
    const res = UrlFetchApp.fetch(
      'https://oauth2.googleapis.com/tokeninfo?access_token='
        + encodeURIComponent(ScriptApp.getOAuthToken()),
      { muteHttpExceptions: true });
    const held = String((JSON.parse(res.getContentText() || '{}') || {}).scope || '')
      .split(/\s+/).filter(Boolean);
    return { held: held, error: '' };
  } catch (err) {
    return { held: [], error: String((err && err.message) || err) };
  }
}

/* ---------- ONE SCOPE BY ITS WHOLE NAME, NEVER BY ITS FIRST LETTERS § */
function holdsScope_(held, name) {
  return (held || []).some(x => S(x).split('/auth/')[1] === name);
}

/* ---------- WHAT AN ADMIN DOES ABOUT A DRIVE REFUSAL, AS ONE SENTENCE § */
function driveFix_() {
  const consent = consentUrl_();
  return {
    consent: consent,
    say: (consent
      ? 'Open the consent link and press Allow, ticking every box; then run authoriseDrive in the '
        + 'Apps Script editor'
      : 'In the Apps Script editor run authoriseDrive and press Allow, ticking every box')
      + '. Only when its last line says READY: Deploy → Manage deployments → edit → Version: New '
      + 'version → Deploy. the authoriseDrive log says READY when it has worked.',
  };
}

/* ---------- A DRIVE FAILURE, SAID TO WHOEVER MET IT § */
function driveTrouble_(err, admin) {
  const raw = String((err && err.message) || err || '');
  if (!driveDenied_(raw)) return raw;
  if (!admin) {
    return 'The site is not allowed to save files to Google Drive at the moment — that is on our '
      + 'side, not yours, and the admin can see how to fix it.';
  }

  /* THE DIAGNOSIS COMES WITH THE FAILURE. § */
  const s = heldScopes_();
  if (s.error) {
    /* It could not even ask. That needs script.external_request, so the manifest has not reached
       this deployment at all — which is a different answer from "the Drive scope is missing", and
       it points at a different step. */
    return [raw, 'This deployment could not ask Google what it is allowed to do (' + s.error + '), so '
      + 'the manifest has not reached it. Sync backend/ — appsscript.json is one of its files — then '
      + 'deploy a NEW VERSION: a deployed version pins its manifest.'].join('\n');
  }

  if (!holdsScope_(s.held, 'drive')) {
    /* ---------- THE MANIFEST WAS THE WHOLE CAUSE, AND THIS NOTE USED TO SAY IT COULD NOT BE § */
    const fix = driveFix_();
    return ['Drive refused it: this deployment holds ' + (holdsScope_(s.held, 'drive.readonly')
      ? 'drive.readonly, so it can read the folder and cannot add to it.' : 'no Drive scope at all.'),
      'FIX: ' + fix.say]
      .concat(fix.consent ? ['Consent link: ' + fix.consent] : []).join('\n');
  }
  /* The scope is held and the call still failed. That is a different problem entirely, and
     sending somebody back round the authorisation loop would waste their afternoon. */
  return [raw, '.../auth/drive IS held, so this is not the scope. Most likely the folder in '
    + '`posts_folder` belongs to another account or is on a shared drive that refuses sharing by '
    + 'link. authoriseDrive names the folder and tries a test file.'].join('\n');
}

function getPostFolder() {
  const cfg = config();
  let id = S(cfg.posts_folder || cfg.POSTS_FOLDER || cfg.postsFolder) || POSTS_FOLDER;

  /* A pasted URL works as well as a bare id. Somebody copying a folder link and pasting the whole
     thing is the obvious mistake, and refusing it would be pedantry — the id is right there. */
  const fromUrl = (id.match(/folders\/([\w-]{10,})/) || [])[1];
  if (fromUrl) id = fromUrl;

  if (!id) id = PropertiesService.getScriptProperties().getProperty('POSTS_FOLDER_ID') || '';
  if (!id) return null;

  try {
    return DriveApp.getFolderById(id);
  } catch (e) {
    /* Wrong id, or a folder this script cannot reach. Returning null rather than throwing, so the
       caller can say something useful instead of the request dying. */
    return null;
  }
}

/* ---------- ONE PICTURE, KEPT IN DRIVE AND SHARED BY LINK § */
function driveKeep_(folder, raw, name) {
  const v = S(raw).trim();
  if (!v) return '';
  if (!/^data:/i.test(v)) return v;
  const parts = v.split(',');
  const type = ((parts[0] || '').match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
  const ext = ({ 'image/jpeg': 'jpg', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v' })[type]
    || (type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
  const blob = Utilities.newBlob(Utilities.base64Decode(parts[1] || ''), type, S(name) + '.' + ext);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  /* `#video` IS HOW THE PHONE KNOWS WHICH ELEMENT TO DRAW. A Drive address names no type. */
  return driveFileUrl_(file.getId())
    + (/^video\//i.test(type) ? '#video' : '');
}


/* ---------- ONE REPORT RULE (486): a row's kind, item, state and weight, old rows included ---------- */
/* WHAT IS MARKED (494): every item with an open note for Claude, as `kind|id` — sent to everybody as `reportedItems`, no names in it. */
function reportedItems_() {
  const out = [];
  claudeNotesOpen_().forEach(n => { if (/\|/.test(n.itemId) && out.indexOf(n.itemId) === -1) out.push(n.itemId); });
  return out;
}
/* A FLAG (owner, 16 Nov: "no more typing… they click the flag and it toggles on"): a row in `claude_notes` whose note is FLAG_NOTE.
   A person's own flags still waiting, as `kind|id`, are what their flag tiles show on. */
const FLAG_NOTE = 'Flagged';
const flagRow_ = r => S(r.note).split('\n')[0] === FLAG_NOTE && (!norm(r.status) || norm(r.status) === 'open' || norm(r.status) === 'pending');
function myFlags_(pid) {
  const t = readKind_('claude_note');
  if (!t.sheet || !S(pid)) return [];
  const out = [];
  t.rows.forEach(r => { if (S(r[colName_('madeBy')]) === S(pid) && flagRow_(r) && out.indexOf(rowItemIdOf_(r)) === -1) out.push(rowItemIdOf_(r)); });
  return out;
}



/* ---------- `pdfPageCount` AND `refreshPageCounts` WERE HERE § */

/* ---------- GALLERY ------------------------------------------------------------------------- */

/** A bare folder id, or the id pulled out of a full Drive URL. */

/* ---------- NOTES FOR CLAUDE (484): every open row of `claude_notes`, in the order they were written, and the plain-text file a session reads ---------- */
function claudeNotesOpen_() {
  const t = readKind_('claude_note');
  if (!t.sheet) return [];
  /* because: word:time (notes in the order they were written) */
  const at = v => v instanceof Date ? v.getTime() : (Date.parse(S(v)) || 0);
  /* OPEN IS BLANK OR `open`: not done, dismissed or still waiting for the admin (`pending`, 494). */
  return t.rows.filter(r => S(r[colName_('noteId')]) && (!norm(r.status) || norm(r.status) === 'open'))
    .map((r, i) => ({ id: S(r[colName_('noteId')]), at: at(r[colName_('madeAt')]), by: S(r[colName_('madeBy')]), column: S(r.column), itemId: rowItemIdOf_(r),
                      itemLabel: S(r[colName_('itemLabel')]), note: S(r.note), _i: i }))
    .sort((a, b) => (a.at - b.at) || (a._i - b._i)).map(r => { delete r._i; return r; }); // because: word:time (in the order written)
}
