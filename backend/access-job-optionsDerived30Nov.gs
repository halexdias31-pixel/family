
/* THE TYPED ROWS OF THE DERIVED LISTS, the option kind's rows in the items tab whose list is derived: storeDropKinds_ backs them up whole and deletes them. */
function optionsDerivedListOf_(r) { try { return S(JSON.parse(S(r.data_1) || '{}').list_name); } catch (e) { return ''; } }
function optionsDerived30NovRun_() {
  return storeDropKinds_(['option'], 'backup_options_30nov', r => !!OPTION_DERIVED_[optionsDerivedListOf_(r)]);
}
/* ITS PROOF: no typed option row of a derived list is left (reads only). because: should.once */
function optionsDerivedTodo_() {
  return storeImg_(TAB.items, ['option']).rows.filter(r => S(r.kind) === 'option' && S(r.id) !== STORE_MARK && !!OPTION_DERIVED_[optionsDerivedListOf_(r)]);
}
