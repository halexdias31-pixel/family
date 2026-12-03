/* THE TYPED FOCUS OPTION ROWS, the option kind's rows in the items tab whose list is `focus`: storeDropKinds_ backs them up whole and deletes them. */
const focusListOf_ = r => { try { return S(JSON.parse(S(r.data_1) || '{}').list_name); } catch (e) { return ''; } };
function optionsFocusTodo_() {
  clearCache();
  return (storeImg_(TAB.items, ['option']).rows || []).filter(r => S(r.kind) === 'option' && S(r.id) !== STORE_MARK && focusListOf_(r) === 'focus');
}
function optionsFocus3DecRun_() {
  return storeDropKinds_(['option'], 'backup_options_focus_3dec', r => focusListOf_(r) === 'focus');
}
