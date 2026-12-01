/* ================= CHEMISTRY (550): ELEMENTS, SUBSTANCES AND REACTIONS, A CARD EACH, IN THE LIBRARY ================= */
/* data/chemistry/: three files asked for when a finder paints, as mechanics' are (548); groundwork for a lab simulator. */

const CHEM = { data: null, asking: null, failed: false, items: null, from: null };
const CHEM_FILES = { elements: 'Element', substances: 'Substance', reactions: 'Reaction' };
const CHEM_SUBJECT = 'Chemistry';

/* A ROW IS A CARD ONLY WITH AN ID AND A SOURCE (check-chemistry). */
const chemIndex_ = () => libFilesIndex_(CHEM, 'chemistry', CHEM_FILES, r => r && r.id && r.source);

/* ONE ITEM A ROW: Card type is `mKind`, the Library's one card-type question (548); the rest read the row's own fields. */
function chemItems_() {
  const d = CHEM.data;
  if (!d) return [];
  if (CHEM.items && CHEM.from === d) return CHEM.items;
  const list = [];
  Object.keys(CHEM_FILES).forEach(file => (d[file] || []).forEach(r => {
    list.push({
      kind: 'chem', mKind: CHEM_FILES[file], key: 'chem:' + r.id, name: r.name, subject: CHEM_SUBJECT, image: '', row: null,
      text: [r.name, r.symbol, r.also, r.formula, r.category, r.type, r.use, r.pattern].filter(Boolean).join(' '),
      cCategory: r.category || r.type || '', cGroup: r.group || '', cPeriod: r.period || '', cState: r.state || '',
      chem: r,
    });
  }));
  CHEM.items = list; CHEM.from = d;
  return list;
}


