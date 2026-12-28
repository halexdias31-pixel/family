/* @family. — backend/epson-print.gs PRINT ON THE OWNER'S EPSON (owner, 26 Dec: "print this pdf to my printer now"): Epson Connect's Email
   Print gives a printer its own address (…@print.epson.com); a PDF or a picture emailed to it is printed. One mode of the one action `task`
   (taskAnswer_, mode `epson`), the owner's alone, reached from Share (js/learn.js epsonPills_): a Drive file (`file`, its id) or the
   card as drawn (`png`, base64) is sent through the one mail door (people.gs mailSend_) to the address held in the Script Property
   EPSON_PRINT_EMAIL. The address is never in the repository (tools/checks/epson-print.js). because: owner */
const EPSON_PROP_ = 'EPSON_PRINT_EMAIL';
const epsonAddress_ = () => { try { return S(PropertiesService.getScriptProperties().getProperty(EPSON_PROP_)).trim(); } catch (e) { return ''; } };
/* WHAT IS PRINTED: the Drive file by its id, else the card's picture; null for neither. */
function epsonBlobOf_(body) {
  const id = S(body.file).trim();
  if (DRIVE_ID_RE.test(id)) return DriveApp.getFileById(id).getBlob();
  const png = S(body.png).replace(/^data:image\/png;base64,/, '');
  if (png) return Utilities.newBlob(Utilities.base64Decode(png), 'image/png', (S(body.words).replace(/[^\w -]+/g, '').slice(0, 60) || 'card') + '.png');
  return null;
}
function epsonAnswer_(body, v) {
  if (!v || !v.row) return errOf_('err-sign-in-first', 'signed-out');
  if (!v.site) return { error: text_('err-not-authorised'), why: 'owner' };
  const to = epsonAddress_();
  if (!to) return { error: text_('epson-no-address'), why: 'address' };
  let blob = null;
  try { blob = epsonBlobOf_(body); } catch (e) { return { error: text_('err-not-found'), why: 'file' }; }
  if (!blob) return { error: text_('err-not-found'), why: 'file' };
  const sent = mailSend_({ to, print: EPSON_PROP_, subject: S(body.words).slice(0, LINE_MAX) || BRAND_NAME, body: BRAND_NAME, name: BRAND_NAME, attachments: [blob] }, false);
  if (sent === false) return { error: text_('err-not-authorised'), why: 'mail' }; /* the one mail switch is off (settings.json mail.send) */
  return { ok: true, said: text_('epson-sent') };
}
