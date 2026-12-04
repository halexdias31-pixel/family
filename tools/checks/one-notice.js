/* @family. — tools/checks/one-notice.js NOTICES LIVE IN THE DOCKET (owner, 4 Dec): a notice is a shared task in the person's list (people.gs
   alert_ keeps it as a `task` in their `notices` list); no separate notifications place: no kind is found under Alerts or Notifications, and
   no front-end file draws a notifications place of its own. Run in-process by tools/check.js, which first plants each break and fails unless caught.
   because: should.oneway+site.holds */
'use strict';
const PLACE = /\b(?:notifications?|alerts?)-(?:panel|page|list|bell|place|inbox)\b|data-do="(?:notifications|alerts)"/i;
module.exports = {
  files: f => /^data\/settings\/kinds\/[\w-]+\.json$/.test(f) || /^js\/(?!core\.js$)[\w-]+\.js$/.test(f) || f === 'index.html',
  scan: (f, text) => {
    if (/\.json$/.test(f)) { let K = {}; try { K = JSON.parse(text); } catch (e) { return []; } return /^(?:alerts?|notifications?|notices?)$/i.test(String((K.find || {}).label || '')) ? [f + ': notices found in a place of their own (find.label ' + K.find.label + ')'] : []; }
    return text.split('\n').map((l, i) => PLACE.test(l) ? f + ':' + (i + 1) + ' a notifications place' : null).filter(Boolean); },
  breaks: [['data/settings/kinds/x.json', '{"find":{"label":"Alerts"}}'], ['js/x.js', "return '<div class=\"notifications-panel\">';"], ['js/x.js', "'<button data-do=\"alerts\">'"]],
  clean: [['data/settings/kinds/x.json', '{"find":{"label":"Tasks"}}'], ['js/x.js', "alert_(p, 'booked', m);"]],
  fail: 'keep each notice as a shared task in the person\'s list, never a notifications place',
  pass: 'notices live in the Docket'
};
