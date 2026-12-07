/* SIX 1MA1 PAPERS READ SHORT, RETIRED, 7 DEC (papers-short-7dec): the papers run of 7 Dec made six Pearson papers from the uploaded folder
   with only their first question's parts (their numbering lost after question 1). Their 20 rows in the question library (lib_questions,
   each a minted card) are set inactive (`active` False), never deleted: matched on exactly these ids, backup first, a re-run "nothing to do".
   Proven on a book() by tools/checks/papers-short.js. because: should.true (a false thing shown makes a person know less) */
const PAPERS_SHORT_IDS_ = ['D-P-1MA1-2411-3H', 'Q-1MA1-2411-3H-1a', 'Q-1MA1-2411-3H-1b', 'D-P-1MA1-2411-2H', 'Q-1MA1-2411-2H-1b',
  'D-P-1MA1-2411-1H', 'Q-1MA1-2411-1H-1b', 'Q-1MA1-2411-1H-1a', 'Q-1MA1-2411-1H-1c', 'D-P-1MA1-2406-3H', 'Q-1MA1-2406-3H-1a',
  'Q-1MA1-2406-3H-1b', 'Q-1MA1-2406-3H-1c', 'D-P-1MA1-2406-2H', 'Q-1MA1-2406-2H-1b', 'Q-1MA1-2406-2H-1c', 'Q-1MA1-2406-2H-1a',
  'D-P-1MA1-2405-1H', 'Q-1MA1-2405-1H-1a', 'Q-1MA1-2405-1H-1b'];
/* the library tab's rows, each with its card's `active` read out (the row's sheet number kept for the write) */
function papersShortRead_() {
  const def = LIB_FILES.questions, sh = tabSheet_(def.tab), rows = [];
  const last = sh ? sh.getLastRow() : 0;
  tabRows_(sh, 2, last - 1, 3 + LIB_PARTS).forEach((cells, i) => {
    const r = libRowIn_(cells); let o = null, c = null;
    try { o = JSON.parse(r.json); c = JSON.parse(o.card); } catch (err) { return; }
    /* the field is the whole card as text (Sheets would make a bare True of `active` in the backup, which then never read back) */
    if (c && c.row_id === r.id) rows.push({ id: r.id, card: S(o.card), _row: i + 2, _o: o, _c: c });
  });
  return { tab: def.tab, sheet: sh, headers: ['id', 'card'], rows };
}
/* pure: the change for one row, or nothing when it is already inactive */
function papersShortTo_(row) { return PAPERS_SHORT_IDS_.indexOf(row.id) !== -1 && S(row._c.active) !== 'False' ? { card: JSON.stringify(Object.assign({}, row._c, { active: 'False' })) } : {}; }
function papersShortWrite_(row, set, t) {
  const o = Object.assign({}, row._o, { card: set.card }), json = JSON.stringify(o);
  const cells = libRowOut_({ id: row.id, json: json, sum: libSum_(json) });
  tabPut_(t.sheet, row._row, 1, [cells]);
  const back = libRowIn_(tabRows_(t.sheet, row._row, 1, 3 + LIB_PARTS)[0]);
  return back.id === row.id && back.json === json ? '' : 'the row ' + row.id + ' did not read back';
}
const papersShortJob_ = () => ({ parts: [{ tab: 'lib_questions', read: papersShortRead_, from: t => t.rows.filter(r => PAPERS_SHORT_IDS_.indexOf(r.id) !== -1), to: r => papersShortTo_(r), write: papersShortWrite_ }],
  said: l => l.length + ' library row(s) set inactive (six 1MA1 papers read short)' });
function proofPapersShort_() {
  const left = papersShortRead_().rows.filter(r => PAPERS_SHORT_IDS_.indexOf(r.id) !== -1 && S(r._c.active) !== 'False');
  return left.length ? left.length + ' of the six short 1MA1 papers\' rows are still active' : '';
}
