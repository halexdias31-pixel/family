/* @family. — access-job-adapterKeys26Dec.gs WHERE THE SERVICE KEYS GO (owner, 26 Dec: adapters that wait for his account details). Creates each
   missing Script Property the adapters read (backend/adapters.gs ADAPT_.keys) as the placeholder PASTE_HERE, which the adapters count as not
   set, so he only fills them in (Apps Script › Project Settings › Script Properties). Never overwrites a value; never writes a real key. because: owner+should.safe */
const adapterKeyNames_ = () => [].concat(...Object.keys(ADAPT_.keys).map(m => ADAPT_.keys[m])).filter((k, i, a) => a.indexOf(k) === i);
function akMissing_() { const P = PropertiesService.getScriptProperties(); return adapterKeyNames_().filter(k => !S(P.getProperty(k))); }
function akMake_() { const P = PropertiesService.getScriptProperties(); akMissing_().forEach(k => P.setProperty(k, ADAPT_.placeholder)); return ''; }
function adapterKeysJob_() {
  return { parts: [{ tab: 'adapter-keys', read: () => ({ headers: ['id'], rows: akMissing_().length ? [{ id: 'adapter-keys-26dec', _row: 1 }] : [] }),
    from: t => t.rows, make: () => akMake_() }],
    said: () => 'the missing service-adapter Script Properties created as PASTE_HERE to fill in (none overwritten)' };
}
function proofAdapterKeys_() { const m = akMissing_(); return m.length ? 'still missing: ' + m.join(', ') : ''; }
