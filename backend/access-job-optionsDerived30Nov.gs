
/* THE TYPED ROWS OF THE DERIVED LISTS, the option kind's rows in the items tab whose list is derived: storeDropKinds_ backs them up whole and deletes them. */
function optionsDerived30NovRun_() {
  const listOf = r => { try { return S(JSON.parse(S(r.data_1) || '{}').list_name); } catch (e) { return ''; } };
  return storeDropKinds_(['option'], 'backup_options_30nov', r => !!OPTION_DERIVED_[listOf(r)]);
}
