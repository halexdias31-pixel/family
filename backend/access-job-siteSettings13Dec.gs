/* THE SITE'S SETTINGS TASK UNDER SETTINGS, 13 DEC (site-settings-category-13dec; owner, 13 Dec: "Site settings" stood among his own tasks):
   the settings task (settings.json siteTask) is a task like any other, shown under its category when that is chosen, so its row is given
   category Settings, as the seedlings are given Ideas; nothing else in the row changes. The old cell kept in backup_site_settings_13dec
   first; a re-run is "nothing to do". Proven on a book() by tools/checks/site-settings-category.js. because: should.once+should.safe */
const SITE_TASK_CATEGORY_ = 'Settings';
/* pure: the row's details with its category Settings, or null when it already is. */
function siteSettingsPure_(d) { return S(d.category) === SITE_TASK_CATEGORY_ ? null : Object.assign({}, d, { category: SITE_TASK_CATEGORY_ }); }
const siteSettingsRows_ = t => (t.rows || []).filter(r => S(r.id) === SITE_TASK && S(r.kind) === 'task' && siteSettingsPure_(migrateTaskDetails_(r)));
function siteSettingsJob_() {
  return { parts: [migrateTaskPart_(d => siteSettingsPure_(d), siteSettingsRows_)],
    said: l => l.length + ' settings task(s) given category Settings (the old cell kept in the backup first)' };
}
function proofSiteSettings_() { clearCache(); const n = siteSettingsRows_(migrateTasksImg_()).length; return n ? 'the site\'s settings task has no category Settings yet' : ''; }
