/* @family. — js/find-parts.js THE QUESTION ITEMS, BUILT ONCE PER PAYLOAD, AND THEIR PRIVATE HALF; the rest is js/find-parts-*.js, one reason to change each. because: should (least work: time spent on work that helps nobody is taken from what should asks) */
/* ONE BUILD PER PAYLOAD, whoever is signed in (nothing below reads the viewer): a sign-in re-lists Find without re-making every question. */
let Q_ITEMS = { from: null, rows: null, items: null };
function questionItems() {
  const all = DATA.questions || [];
  if (Q_ITEMS.from === DATA && Q_ITEMS.rows === all) return Q_ITEMS.items;
  Q_ITEMS = { from: DATA, rows: all, items: questionItemsNow_(all) };
  return Q_ITEMS.items;
}
function questionItemsNow_(all) {
  if (!all.length) return [];

  const stems = stemIndex_(all);
  /* BUILT ONCE PER DRAW, not looked up per question — `all` is 4,682 rows and this walks it once.
     Same reason `stemIndex_` is a map rather than a filter inside the loop. */
  const kit = needsIndex_(all);
  /* AND THE CODE ON EACH PAPER'S COVER — see `specIndex_`. Built once per draw, off the file. */
  const spec = specIndex_();
  /* EACH PART'S PLACE IN ITS QUESTION -- see `partKeys_`. */
  const partKey = partKeys_(all), numerals = partNumerals_(all);

  return all.filter(r => !isPreamble_(r) && !isDocument_(r)).map(r => {
    const lead = preamble_(r, stems);
    return {
      kind: 'question',
      /* "Q5b" IS THE NAME AND THE PAPER IS THE SUBTITLE. A list of parts all called
         "Paper 31: Statistics — June 2022" is a list nobody can read down. */
      name: 'Q' + r.q + qPartName_(r.part),
      key: 'q:' + r.id,
      /* NOT READY (tools/validate-questions.js `broken`): only an admin is offered it (`qOffered_`), and it says so */
      sub: (typeof qStatus_ === 'function' && qStatus_(r) === 'broken' ? 'Not ready \u00b7 ' : '') + (r.name || ''),
      subject: r.subject || '',
      /* THE SAME DERIVATION `allTopics` DID, and the only one it did: a grade is a band value when
         the band is a grade, and blank when it is a stage. Two ladders, one column. */
      grade: r.bandType === 'grade' ? (r.bandValue || '') : '',
      bandType: r.bandType || '', bandValue: r.bandValue || '',
      keystage: r.keystage || '', tier: r.tier || '',
      examBoard: r.examBoard || '', company: r.company || '',
      documentType: r.documentType || '', examWave: r.examWave || '',
      year: r.year || '',
      /* ---------- WHERE THIS QUESTION SITS IN ITS PAPER § */
      qNumber: r.q, qPart: r.part || '', qPartKey: partKey.get(r) || '',
      /* THE PART AS ITS TWO TAGS -- see `partSplit_`. `qPart` stays the raw cell beside it, because the
         sort, `usesAt_`, `qRef` and the checks' fixtures all read the cell. */
      qSplit: partSplit_(r.part, numerals.get(r)),
      /* THE TOPICS, RESOLVED ONCE. § */
      topic: topicOf_({ row: r.row || r, subject: r.subject || '' }),
      marks: r.marks, section: r.section,
      /* THE WORDS, THE FIGURE AND THE MARK SCHEME — `questionContent_`, so a row whose words come later (397) is given them in place. */
      ...questionContent_(r),
      /* THE SAME SPLIT `topics` AND `keystage` GET — one helper, because a comma is a comma. */
      images: topicAtoms_(r.images || (r.row && r.row.images)),
      /* WHAT TO ANSWER ON when the answer is a mark rather than words -- see `padSurface_`. */
      surface: r.surface || '',
      /* AND WHICH EARLIER PART'S DRAWING IT READS -- see `usesOf_`. */
      uses: r.uses || '',
      /* EVERY PREAMBLE THIS PART SITS UNDER, OUTERMOST FIRST — see `preamble_`. § */
      stems: lead,
      /* THE STEM'S WORDS TOO. § */
      /* AND THE TOPICS, WHICH THE SEARCH BOX COULD NOT SEE EITHER. § */
      /* ---------- AND WHO PUBLISHED IT, WHICH WAS NEITHER ASKABLE NOR SEARCHABLE § */
      /* ---------- BUILT THE FIRST TIME SOMETHING READS IT, NOT FOR EVERY ROW AT BOOT § */
      get text() {
        const v = questionText_(r, lead, spec);
        Object.defineProperty(this, 'text', { value: v, writable: true, enumerable: true, configurable: true });
        return v;
      },
      /* THE RAW FILE ROW WHERE THERE IS ONE, not the payload object built from it — see the note on `row:` in js/library.js. § */
      /* THE PAPER'S REQUIREMENT AND THE QUESTION'S OWN, already unioned — see `needsOf_`. A list,
         so the facet is multi-valued the way `keystage` is, and so a question can need two things. */
      needs: needsOf_(r, kit),
      row: r.row || r,
    };
  });
}

/* A QUESTION ITEM'S PRIVATE HALF (397): what the Ledger sends, off the mapped row. Spread into the item when it is built,
   and assigned onto it again when the words arrive (`libMerge_`, library.js). */
function questionContent_(r) {
  return {
    lead: r.lead, html: r.html, diagram: r.diagram || '',
    /* THE MARK SCHEME, WHICH THE BACKEND SENT TO NOBODY FOR MONTHS. § */
    answer: r.answer || '', answerType: r.answerType || '',
    /* THE EXPECTED DRAWING AS GEOMETRY, which Check marks the strokes against (366). */
    drawAnswer: r.drawAnswer || '',
    accept: r.accept || '', cells: r.cells || '', markWords: r.markWords || '',
    choices: r.choices || [], choiceRight: r.choiceRight || [],
    /* AN ORDERING'S EVERY RIGHT ORDER AND ITS TWO ENDS -- see `orderBox_` and library.js. */
    choiceWays: r.choiceWays || [], orderEnds: r.orderEnds || [],
    examinerNote: r.examinerNote || '',
  };
}

/* ================= A CARD WHOSE WORDS ARE IN THE LEDGER (397) =================
   Its title and tags, waiting, until `libItems` brings its words; a question comes with its stems and its other parts. */
function libSlim_(x) {
  if (!x) return false;
  if (isQ_(x)) return libWaits_(x.row) || (x.stems || []).some(p => libWaits_(p));
  if (isPractical_(x) || isProject_(x) || isContent_(x)) return libWaits_(x.row);
  return false;
}
/* `all`: every row that has words, come or not (a paper made available offline, offline.js), not only those still waiting. */
function libIdsFor_(x, all) {
  if (!x || !x.row) return [];
  if (isPractical_(x)) return ['pr:' + x.row.id];
  if (isProject_(x)) return ['pj:' + x.row.id];
  if (isContent_(x)) return ['ct:' + x.row.bookId + '#' + x.row.n];
  if (!isQ_(x)) return [];
  const rows = [x.row].concat((x.stems || []).map(p => p.row || p));
  const k = qId_(x);
  try { if (k) (questionParts_()[k] || []).forEach(s => rows.push(s.row)); } catch (e) { oops_(e, 'find:libIdsFor_') }
  return [...new Set(rows.filter(r => libWaits_(r) || (all && r && r.__libHas)).map(libWireQ_))];
}
/* ASK FOR ONE CARD'S WORDS (nothing, signed out — the card says so). */
function libWant_(x) { if (libSlim_(x)) libAsk_(libIdsFor_(x)); }
/* AN ITEM BY ITS KEY, off the list both finders are built from — for a merge to give the item its words in place. */
const LIB_ITEMS = new WeakMap();
function libItemByKey_(k) {
  let all;
  try { all = typeof ALL_MEMO !== 'undefined' && ALL_MEMO.items; } catch (e) { all = null; }
  if (!Array.isArray(all)) return null;
  let m = LIB_ITEMS.get(all);
  if (!m) { m = new Map(); all.forEach(x => { if (x && x.key) m.set(x.key, x); }); LIB_ITEMS.set(all, m); }
  return m.get(k) || null;
}
/* WHAT A WAITING CARD SAYS UNDER ITS TAGS: sign in, the dots, or why it did not come and Try again. */
function libSay_(x) {
  /* A GUEST WHO MAY READ IT (question:read / library:read for `anyone`) waits like anybody else: the dots, not "sign in" (live test, 19 Nov). */
  const guestMay = typeof libMayAsk_ === 'function' && libMayAsk_() && libIdsFor_(x).every(t => !/^q:/.test(t) || guestMay_('question'));
  if ((typeof USER === 'undefined' || !USER || !USER.token) && !guestMay) {
    return cardBlock_({ type: 'paperNote', look: 'lib-sign', text: 'Sign in to see this — your account is a few screens to the right.' });
  }
  /* A CARD NEWER THAN ITS WORDS (`lib_pending`, docs/library.md): the Ledger has not had them imported yet. */
  if (libIdsFor_(x).some(t => LIB.gone.has(t))) return empty_(x && x.row && (x.row.pending === true || libTrue(x.row.lib_pending)) ? 'Coming soon.' : 'Not in the library yet.');
  if (LIB.failed) {
    /* THE REASON IS SAID (432): a deploy to do, or a Ledger still filling, is not the same wait as a dropped line. */
    return `${empty_('Couldn’t load this. ' + LIB.failed)}
      ${tileRow_(tile_({ act: 'lib-retry' }))}`;
  }
  return loading_();
}
function libWaitHtml_(x) {
  const q = isQ_(x);
  /* THE ONE ANATOMY (owner, 10 Nov): no picture yet, its tags, its name as a line (not a heading), then what it waits for. */
  return findCard({ kind: 'libwait', name: (x && x.name) || '', kcOwn: { cls: 'lib-wait' + (q ? ' qcard' : ''), attrs: ` data-lib="${esc((x && x.key) || '')}"${q ? ' data-shape="Card" data-item-kind="question"' : ''} data-state="wait"`,
    tags: tagRow_(x), lines: cardBlocks_((q ? [] : [{ type: 'group', tag: 'p', look: 'kc-line', text: (x && x.name) || '' }]).concat({ type: 'group', look: 'lib-say', inner: libSay_(x) })) } });
}
/* THE PAGES ARE COUNTED AGAIN ONLY WHERE THEY ARE DRAWN AGAIN — counting them anywhere else would move every page under a column already drawn. */
function libPagesFresh_() {
  if (STUFF_PAGES && STUFF_PAGES.gen !== undefined && STUFF_PAGES.gen !== LIB.gen) STUFF_PAGES = { from: null, pages: [] };
}
/* WORDS AHEAD OF THE READER (447): fewer than LIB_AHEAD cards ahead whole or on their way asks the next LIB_AHEAD_BATCH
   in one call; on the question page, the first screenful once typing stops. */
function libAheadCards_(pages, from, n) {
  /* Counted by question: a waiting question's parts are a card each, but one card once its words land. */
  const out = [], seen = new Set();
  for (let i = Math.max(0, from); i < pages.length; i++) {
    const x = pages[i] && pages[i].x;
    if (!x || out.indexOf(x) !== -1) continue;
    let k = x;
    try { if (isQ_(x)) k = 'q:' + (qId_(x) || x.key); } catch (e) { k = x; }
    if (!seen.has(k) && seen.size >= n) break;
    seen.add(k);
    out.push(x);
  }
  return out;
}
const libOnWay_ = x => !libSlim_(x) || libIdsFor_(x).every(t => LIB.pending.has(t) || LIB.flying.has(t) || LIB.gone.has(t));
function libAheadAsk_(cards) {
  if (cards.slice(0, LIB_AHEAD).every(libOnWay_)) return;
  cards.forEach(x => { if (libSlim_(x)) libWant_(x); });
}
function libAhead_() {
  const F = FINDER;
  let pages, at;
  try { pages = stuffPages_(); at = (PAGE[F.id] || 0) - stuffFirstResult_(); } catch (e) { return; }
  if (!pages.length) return;
  if (at < 0) {
    /* ONE WAIT PER FINDER: the other finder filling must not cancel this one's first ask. */
    const T = LIB.ahead = (LIB.ahead && typeof LIB.ahead === 'object') ? LIB.ahead : {};
    clearTimeout(T[F.id]);
    const first = libAheadCards_(pages, 0, LIB_AHEAD);
    if (first.some(libSlim_)) {
      T[F.id] = setTimeout(() => inFinder_(F, () => { const p = stuffPages_(); if (p[0] && p[0].x === first[0]) libAheadAsk_(libAheadCards_(p, 0, LIB_AHEAD)); }), 0); /* at once: a late fetch would move the screen after the tap settled (form: nothing moves untapped). because: form */
    }
    return;
  }
  libAheadAsk_(libAheadCards_(pages, at, LIB_AHEAD_BATCH));
  /* THE CARD IN FRONT WAS COUNTED BEFORE ITS WORDS CAME, and they are here: drawn again, a moment from now. */
  const pg = pages[at];
  if (pg && pg.slim && !libSlim_(pg.x)) setTimeout(() => libRepaintFinder_(F), 0);
}
/* THE FINDER DRAWN AGAIN WHERE IT STANDS, and onto the first page of the card that was waiting in front. */
function libRepaintFinder_(F) {
  if (!F || typeof AT === 'undefined') return;
  if (AT !== F.id || (typeof findKeep_ === 'function' && findKeep_(F.id))) { markStale_(F.id); return; }
  inFinder_(F, () => {
    const pg = stuffPages_()[(PAGE[F.id] || 0) - stuffFirstResult_()];
    const key = pg && pg.x ? pg.x.key : '', part = pg && !pg.slim ? (pg.part || null) : undefined;
    paintStuff(true);
    if (!key) return;
    /* THE SAME PAGE IN FRONT AFTER THE COUNT: its own part if it was whole, else the first page of the card that waited. */
    const pages = stuffPages_(), first = stuffFirstResult_();
    const now = pages[(PAGE[F.id] || 0) - first];
    const i = pages.findIndex(p => p && p.x && p.x.key === key && (part === undefined || (p.part || null) === part));
    if (i >= 0 && (!now || !now.x || now.x.key !== key || (now.part || null) !== (pages[i].part || null))) goPage(F.id, first + i, true);
  });
}
