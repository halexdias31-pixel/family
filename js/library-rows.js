/* @family. — js/library-rows.js EACH LIBRARY ROW AS THE APP READS IT: practicals, projects, chapters and questions: a piece of library.js (found by the glob; backend/files.json takes js/library*.js). because: word:derive (least work: time spent on work that helps nobody is taken from what should asks) */
/* ONE PRACTICAL, AS THE CARD READS IT — a function so a row whose words arrive later (397) is mapped again in place. */
function libPractical_(r) {
  const id = libS(r.practical_id).trim();
  return {
    id: id, name: libS(r.name), subject: subjectOn_(libS(r.subject), libS(r.paper_id)), level: libS(r.level),
    board: libS(r.exam_board), specRef: libS(r.spec_ref),
    compliance: libS(r.compliance),
    /* AN EXACT MATCH, NOT A SUBSTRING, AND THE DIFFERENCE IS FIVE PRACTICALS. § */
    required: libS(r.compliance) === 'AQA required practical',
    /* ---------- AN EXPERIMENT OR A THING YOU MAKE § */
    practicalType: libS(r.practical_type),
    topics: libS(r.topics), aim: libS(r.aim), outcome: libS(r.outcome),
    venue: libS(r.venue), feasible: libS(r.feasible),
    groupSize: libN(r.group_size), minutes: libN(r.minutes),
    safety: libS(r.safety), mathsLink: libS(r.maths_link),
    /* ---------- THE KIT, AS A NAME AND A QUANTITY § */
    equipment: kitParse_(libS(r.equipment)),
    steps: libS(r.steps).split('|').map(s => s.trim()).filter(Boolean),
    /* THE SHOP JOIN, BY ID, AND NOTHING READS IT YET. § */
    itemIds: libS(r.item_ids),
    notes: libS(r.notes),
    order: libS(r.sort_order) === '' ? null : libN(r.sort_order),

    /* ---------- THE TEN COLUMNS THE HOME EXPERIMENTS BROUGHT WITH THEM § */
    ageMin: libNum(r.age_min), hazard: libS(r.hazard), wow: libS(r.wow),
    science: libS(r.science),
    log: libS(r.log).split('|').map(t => t.trim()).filter(Boolean),
    variables: libS(r.variables).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- THE APPARATUS, AS INLINE SVG § */
    diagram: libS(r.diagram),
    /* ---------- THE RISK ASSESSMENT, ONE SENTENCE PER HAZARD § */
    risks: libS(r.risks).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- A COST OF NOTHING IS NOT THE SAME FACT AS NO COST § */
    costPerRun: libNum(r.cost_per_run_gbp), setupCost: libNum(r.setup_cost_gbp),
    /* AND WHY IT IS NOT DONE, WHERE IT IS NOT DONE. § */
    excluded: libS(r.excluded_reason),
    reconsiderAt: libNum(r.reconsider_at_age),
    /* WHICH PRIVATE FIELDS THE LEDGER HOLDS FOR IT (397) — blank once they are here, or when the file held them all along. */
    libHas: libS(r.lib_has).trim(),
  };
}

/* ONE PROJECT, THE SAME WAY. */
function libProject_(r) {
  const id = libS(r.project_id).trim();
  return {
    id: id, name: libS(r.name), summary: libS(r.summary),
    subject: subjectOn_(libS(r.subject), libS(r.paper_id)), level: libS(r.level),
    ageMin: libNum(r.age_min), ageMax: libNum(r.age_max), sessions: libNum(r.sessions),
    makes: libS(r.makes), topics: libS(r.topics),
    materials: kitParse_(libS(r.materials)),
    steps: libS(r.steps).split('|').map(s => s.trim()).filter(Boolean),
    safety: libS(r.safety), share: libS(r.share),
    order: libS(r.sort_order) === '' ? null : libN(r.sort_order),
    /* ---------- A PROJECT OR A COURSEWORK, ONE COLUMN § */
    projectType: libS(r.project_type).trim().toLowerCase() || 'project',
    board: libS(r.exam_board).trim(), specRef: libS(r.spec_ref).trim(),
    libHas: libS(r.lib_has).trim(),
  };
}

/* A CHAPTER'S THREE LISTS — `name — text`, `[H]` marking a higher-tier line — and which of them the Ledger still holds (397). */
function libTbItem_(s) {
  const t = libS(s).trim(), higher = /^\[H\]\s*/.test(t), body = t.replace(/^\[H\]\s*/, '');
  const at = body.indexOf(' — ');
  return at < 0 ? { name: '', text: body, higher: higher }
                : { name: body.slice(0, at).trim(), text: body.slice(at + 3).trim(), higher: higher };
}
function libChapterBody_(r) {
  const list = v => libS(v).split('|').map(s => s.trim()).filter(Boolean).map(libTbItem_);
  return { idea: libS(r.idea).trim(), words: list(r.words), formulas: list(r.formulas),
           points: list(r.points).map(p => ({ text: (p.name ? p.name + ' — ' : '') + p.text, higher: p.higher })),
           diagram: libS(r.diagram), libHas: libS(r.lib_has).trim() };
}

/* ---------- THE THREE BLOCKS, MOVED OUT OF `doget.gs` § */
function libraryExtras_(d, extra) {
  if (!d || !extra) return d;
  libExtrasSheets_(d, extra);
  libExtrasBooks_(d, extra);
  libExtrasData_(d, extra);
  libExtrasBoxing_(d, extra);
  return d;
}
/* Cheat sheet, practicals and projects: one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasSheets_(d, extra) {
  /* the cheat sheet's components ------------------------------------------------------------ BLANK IS NOT ZERO and three states are not two. § */
  if (extra.cheatsheet && extra.cheatsheet.length) {
    const out = [];
    extra.cheatsheet.forEach(r => {
      const id = libS(r.part_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push({
        id: id, name: libS(r.name), levels: libS(r.levels), tier: libS(r.tier),
        /* WHICH SUBJECT, for the cheat sheet's subject select — a column of the file like `levels`, and it wins the way `levels` does. § */
        subject: subjectOn_(libS(r.subject), libS(r.paper_id)),
        heightMm: libS(r.height_mm) === '' ? null : libN(r.height_mm),
        half: libS(r.half_width) === '' ? null : libOn(r.half_width),
        startOn: libOn(r.start_on),
        inExam: libS(r.in_exam) === '' ? null : libOn(r.in_exam),
        order: libS(r.sort_order) === '' ? null : libN(r.sort_order),
      });
    });
    d.cheatsheet = out;
  }


  /* the practicals -------------------------------------------------------------------------- TWO COLUMNS ARE PIPE-SEPARATED AND THAT IS MEASURED, NOT PREFERRED. § */
  if (extra.practicals && extra.practicals.length) {
    const out = [];
    extra.practicals.forEach(r => {
      const id = libS(r.practical_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push(libPractical_(r));
    });
    d.practicals = out;
  }

  /* the projects ----------------------------------------------------------------------------- THE PRACTICALS' MAPPING, CUT TO WHAT A PROJECT HAS. § */
  if (extra.projects && extra.projects.length) {
    const out = [];
    extra.projects.forEach(r => {
      const id = libS(r.project_id).trim();
      if (!id || !libOn(r.active)) return;
      out.push(libProject_(r));
    });
    d.projects = out;
  }
}
/* The textbooks: one block of libraryExtras_, reading only `d` and `extra`. */
/* because: persons (one block of the textbooks) */
function libExtrasBooks_(d, extra) {
  /* the textbooks --------------------------------------------------------------------------- ONE ROW PER CHAPTER, GROUPED HERE INTO ONE OBJECT PER BOOK, because a § */
  if (extra.textbooks && extra.textbooks.length) {
    const books = {}, order = [], sa = {};
    extra.textbooks.forEach(r => {
      const id = libS(r.book_id).trim();
      if (!id || !libOn(r.active)) return;
      /* AN ANIMATION ROW STAYS IN THE FILE, HIDDEN (88a): its engine is in attic until it returns as a card. */
      /* ONE STANDARD ANIMATION (the science library, 16 Nov): an `sa` row is a step-animated SVG the shared CSS plays; it rides on its chapter. */
      if (libS(r.anim).trim()) { if (r.svg_is || /^\s*<svg class="sa[ "]/.test(libS(r.html))) (sa[id + '#' + libN(r.chapter)] = sa[id + '#' + libN(r.chapter)] || []).push({ id: libS(r.anim).trim(), title: libS(r.title), about: libS(r.about), svg: libS(r.html), svgIn: libS(r.svg_in) }); return; }
      if (!books[id]) { books[id] = { id: id, chapters: [] }; order.push(id); }
      const b = books[id], n = libN(r.chapter);
      /* ---------- THE COVER IS THE CHAPTERS' DEFAULTS, AND NOT A CARD ANY MORE § */
      const own = { subject: subjectOn_(libS(r.subject), libS(r.paper_id)).trim(), level: libS(r.level).trim(),
                    keystage: libS(r.keystage).trim(), board: libS(r.board).trim(), spec: libS(r.spec).trim() };
      if (n === 0) {
        Object.assign(b, own, { name: libS(r.title), summary: libS(r.summary) });
        return;
      }
      b.chapters.push(Object.assign({ n: n, title: libS(r.title), higher: /^higher$/i.test(libS(r.tier).trim()), tier: libS(r.tier).trim(), own: own,
                                      topics: libS(r.topics), specRef: libS(r.spec_ref).trim(), pending: /^true$/i.test(libS(r.lib_pending).trim()),
                                      /* THE SCHOOL YEARS A CHAPTER IS TAUGHT IN (770), `3, 4, 5, 6`: a key stage spans years, so the funnel can ask which. */
                                      years: libS(r.year_group).split(',').map(t => t.trim()).filter(t => /^\d{1,2}$/.test(t)) },
                                    libChapterBody_(r)));
    });
    /* A BOOK WITH NO TITLE PAGE IS NOT A BOOK: it has no name to be found by, so it is left out
       rather than drawn as a blank card. The check refuses the file first. */
    d.textbooks = order.map(id => books[id]).filter(b => b.name)
      .map(b => Object.assign(b, { chapters: b.chapters.sort((p, q) => p.n - q.n).map(c => {
        /* A CHAPTER'S OWN CELL WINS, a blank one takes the cover's. `own` goes once it is read. */
        ['subject', 'level', 'keystage', 'board', 'spec'].forEach(k => { c[k] = c.own[k] || b[k] || ''; });
        c.bookId = b.id;
        c.anims = sa[b.id + '#' + c.n] || [];
        delete c.own;
        return c;
      }) }));
  }
}
/* Inserts, portraits, timelines and the history database: one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasData_(d, extra) {
  /* the inserts ---------------------------------------------------------------------------- ONE ROW EACH, read whole (455). */
  if (extra.inserts && extra.inserts.length) {
    const list = v => libS(v).split(',').map(t => t.trim()).filter(Boolean);
    d.inserts = extra.inserts.filter(r => r && libS(r.insert_id).trim() && libOn(r.active)).map(r => ({
      /* ONE ATTACHMENT KIND (queue item 6): a title, its sheet or text, the sets it belongs to; `of` (source | sheet) only a tag */
      kind: 'attachment', of: libS(r.of).trim(),
      id: libS(r.insert_id).trim(), name: libS(r.name), summary: libS(r.summary),
      subject: subjectOn_(libS(r.subject), libS(r.paper_id)).trim(), levels: list(r.level), keystage: libS(r.keystage).trim(),
      boards: list(r.board), tiers: list(r.tier),
      forSubjects: list(r.for_subjects), forLevels: list(r.for_levels), forTiers: list(r.for_tiers),
      verified: libOn(r.verified), verifiedNote: libS(r.verified_note),
      official: Array.isArray(r.official) ? r.official.filter(o => o && o.url) : [],
      sections: Array.isArray(r.sections) ? r.sections : [],
      table: libS(r.table).trim(), elements: Array.isArray(r.elements) ? r.elements : [],
      /* A READING INSERT (458): one paper's, by its paper ids; the extract is the Ledger's (`in:` on the wire) and `libHas` says it is there */
      forPapers: list(r.for_papers), sources: list(r.sources), lineNumbers: libOn(r.line_numbers),
      sourceText: libS(r.source_text), libHas: libS(r.lib_has).trim(), pending: libOn(r.lib_pending),
    }));
  }

  /* the history database ------------------------------------------------------------------- (459) every cell a string, the years numbers or null, an event's scene (`px`) its list of lines; a row needs its id. */
  /* EVERY PERSON'S PIXEL PORTRAIT (batch D, tools/people_pix.py) and the TIMELINES (batch F, tools/timelines.py: events by id). */
  if (extra.specs && extra.specs.length) d.specs = extra.specs.filter(r => r && r.id && r.url && Array.isArray(r.sections));
  if (extra.portraits && extra.portraits.length) d.portraits = extra.portraits.filter(r => r && r.id && Array.isArray(r.px)); if (extra.timelines && extra.timelines.length) d.timelines = extra.timelines.filter(r => r && r.id && Array.isArray(r.events));
  HIST_DB.forEach(t => {
    if (!extra[t.file] || !extra[t.file].length) return;
    d[t.file] = extra[t.file].filter(r => r && libS(r.id).trim()).map(r => {
      const o = {};
      Object.keys(r).forEach(k => { o[k] = t.years.indexOf(k) >= 0 ? libNum(r[k]) : Array.isArray(r[k]) ? r[k].map(libS) : libS(r[k]).trim(); });
      return o;
    });
  });
}
/* Boxers and bouts (`libLook` serves both): one block of libraryExtras_, reading only `d` and `extra`. */
function libExtrasBoxing_(d, extra) {
  /* the boxers ------------------------------------------------------------------------------ ---------- THE RECORD IS `libNum`, NOT `libN`, AND FOURTEEN FIGHTERS § */
  /* because: word:name (one name, whatever its case) */
  const libLook = v => libS(v).trim().toLowerCase();
  if (extra.boxers && extra.boxers.length) {
    const out = [];
    extra.boxers.forEach(r => {
      if (!libS(r.name) || !libOn(r.active)) return;
      out.push({
        id: libS(r.boxer_id), name: libS(r.name), nickname: libS(r.nickname),
        sex: libS(r.sex), country: libS(r.country), bornIn: libS(r.born_in),
        stance: libS(r.stance), dob: libS(r.dob), dod: libS(r.dod),
        heightCm: libNum(r.height_cm), reachCm: libNum(r.reach_cm),
        divisions: libS(r.divisions), bestDivision: libS(r.best_division),
        activeFrom: libS(r.active_from), activeTo: libS(r.active_to), status: libS(r.status),
        wins: libNum(r.wins), winsKo: libNum(r.wins_ko),
        losses: libNum(r.losses), lossesKo: libNum(r.losses_ko),
        draws: libNum(r.draws), noContests: libNum(r.no_contests), recordAsOf: libS(r.record_as_of),
        worldTitles: libS(r.world_titles), lineal: libTrue(r.lineal),
        hallOfFame: libTrue(r.hall_of_fame), ringRank: libS(r.ring_rank),
        promoter: libS(r.promoter), trainer: libS(r.trainer),
        notableWins: libS(r.notable_wins), notableLosses: libS(r.notable_losses),
        image: libS(r.image).trim(), imageCredit: libS(r.image_credit).trim(), notes: libS(r.notes),
        look: { skin: libLook(r.look_skin), hair: libLook(r.look_hair),
                hairColour: libLook(r.look_hair_colour), facial: libLook(r.look_facial) },
        trunks: libLook(r.trunks_usual),
      });
    });
    d.boxers = out;
  }

  /* the bouts ------------------------------------------------------------------------------- SORTED OLDEST FIRST, because a rivalry only reads correctly in order § */
  if (extra.fights && extra.fights.length) {
    const out = [];
    extra.fights.forEach(r => {
      if (!libOn(r.active)) return;
      const a = libS(r.boxer_a), b = libS(r.boxer_b);
      if (!a || !b) return;
      out.push({
        id: libS(r.fight_id), rivalryId: libS(r.rivalry_id),
        boutNo: libN(r.bout_no), boutTotal: libN(r.bout_total), series: libS(r.series),
        event: libS(r.event_name),
        aId: libS(r.boxer_a_id), a: a, bId: libS(r.boxer_b_id), b: b,
        /* CUT TO THE DAY HERE, ONCE. § */
        date: libS(r.date).slice(0, ISO_DAY_LEN),
        venue: libS(r.venue), city: libS(r.city), country: libS(r.country),
        division: libS(r.division), titles: libS(r.titles), rounds: libN(r.scheduled_rounds),
        result: libS(r.result), winnerId: libS(r.winner_id), winner: libS(r.winner),
        method: libS(r.method), endRound: libN(r.end_round),
        scorecards: libS(r.scorecards), attendance: libS(r.attendance), notes: libS(r.notes),
        video: libS(r.video_url) || libS(r.video_search_url),
        verified: libOn(r.verified),
        /* THE TRUNKS EACH CORNER WORE THAT NIGHT, where a source names them — the fight card dresses each fighter in these and in nothing else (`boxerPic_`). § */
        trunksA: libLook(r.trunks_a), trunksB: libLook(r.trunks_b),
      });
    });
    out.sort((p, q) => libS(p.date).localeCompare(libS(q.date)));
    d.fights = out;
  }
}

/* ONE QUESTION ROW, AS THE APP READS IT — a function so a row whose words arrive later (397) is mapped again in place. */
function libQuestion_(r) {
  /* ---------- A DOCUMENT IS NOT A QUESTION, AND IT COMES THROUGH ANYWAY § */
  const docRow = norm(r.kind) === 'document';
  return {
    id: libS(r.row_id), paper: libS(r.paper_id),
    sourceId: libS(r.source_id || r.paper_id),
    q: libS(r.question), part: libS(r.part), kind: norm(r.kind) || 'question',
    section: libS(r.section), marks: libN(r.marks),
    /* A ROW STANDING IN FOR SOMETHING NOT YET TYPED — see `placeholder` in check-library.js and
       `.qsheet-stem.is-standin` in the stylesheet. A boolean the card reads, not prose it has to
       match against. */
    placeholder: String(r.placeholder) === 'True',
    /* `figure` SAYS WHICH KIND OF PICTURE; `diagram` IS THE PICTURE. § */
    /* THE TWIN STANDS IN WHILE THE DRAWING IS ON ITS WAY, or never comes (a guest; a Ledger row without it): a blank there said "Figure not drawn yet." (owner, 15 Nov). */
    figure: libS(r.figure), diagram: libS(r.diagram) || libTwinSvg_(r),
    /* WHAT YOU HAVE TO HAVE IN FRONT OF YOU — a comma-list, the way `topics` and `keystage` are. § */
    needs: libS(r.needs),
    isDoc: docRow,
    /* ---------- PICTURES THAT ARE PHOTOGRAPHS OR SCANS, NOT DRAWINGS § */
    images: libS(r.images),
    /* `diagramBy` WAS HERE, read for the credit line under a redrawn picture. The line went on 18 Oct
       (docs/history/355); `diagram_by` stays on the row as provenance and nothing on screen reads it. */
    lead: libS(r.lead), html: libS(r.html),
    /* ---------- AN INSERT IS SEVERAL THINGS, AND IT USED TO BE ONE § */
    lines: libS(r.lines), order: libN(r.sort_order),
    /* THE INSERT LINES IT NAMES ("A:8-14", tools/source-lines.js), drawn from the insert above its words; `withheld` when they cannot be. */
    sourceLines: libS(r.source_lines).trim(), sourceLinesWithheld: libS(r.source_lines_withheld).trim(),
    company: libS(r.company),
    answer: libS(r.answer), answerType: norm(r.answer_type),
    /* ---------- WHAT A MARK IS MADE ON, WHEN THE ANSWER IS A MARK § */
    surface: norm(r.surface),
    /* WHICH EARLIER PART'S DRAWING THIS ONE NEEDS IN FRONT OF IT -- `b` on "Use your graph to find estimates" after (b) drew the graph. § */
    uses: libS(r.uses),
    /* WHAT A STUDENT COULD TYPE AND BE RIGHT. § */
    accept: libS(r.accept),
    /* THE BLANKS OF A GRID OR TABLE, `;` between cells, `|` between ways, `-` a blank not asked (find.js, `cellsOf_`). */
    cells: libS(r.cells),
    /* KEY WORDS THAT MARK A SHORT WORDED ANSWER WITHOUT AI (find.js, `markWords_`). */
    markWords: libS(r.mark_words),
    /* THE EXPECTED DRAWING AS GEOMETRY (find.js, `drawMarker_`, 366). */
    drawAnswer: libS(r.draw_answer),
    /* A CLOSED LIST OF OPTIONS, TAPPED RATHER THAN TYPED. § */
    choices: libS(r.choices).split('|').map(t => t.trim()).filter(Boolean),
    /* ---------- AN ORDERING IS THE SAME TWO COLUMNS AND ONE MORE § */
    choiceRight: choiceKeys_(r.choice_right)[0] || [],
    choiceWays: choiceKeys_(r.choice_right),
    orderEnds: libS(r.order_ends).split('|').map(t => t.trim()).filter(Boolean),
    /* TWO COLUMNS, ONE FACT, AND THEY ARE DISJOINT. § */
    needsPrint: libTrue(r.needs_print) || libTrue(r.print_required),
    examinerNote: libS(r.examiner_note), examinerReport: libS(r.examiner_report),
    guide: libS(r.guide),
    name: libS(r.name), subject: subjectOn_(libS(r.subject), libS(r.paper_id)),
    documentType: libS(r.document_type), keystage: libS(r.key_stage),
    bandType: libS(r.band_type), bandValue: libS(r.band_value),
    tier: libS(r.tier), examBoard: libS(r.exam_board),
    examWave: libS(r.exam_wave), year: libS(r.year),
    /* ---------- AND THE ROW ITSELF, WHICH COSTS A POINTER § */
    row: r,
    /* WHICH PRIVATE FIELDS THE LEDGER STILL HOLDS FOR THIS ROW (397): blank once they are here, or when the file held them. */
    libHas: libS(r.lib_has).trim(),
  };
}

/* ---------- THE TWO BLOCKS, MOVED OUT OF `doget.gs` § */
function libraryInto_(d, rows) {
  if (!d || !Array.isArray(rows)) return d;
  const cfg = (d.constants && d.constants.vars) || {};

  /* --- the questions ------------------------------------------------------------------------- */
  const qs = [];
  /* A PAPER'S COVER WITH NO QUESTION UNDER IT IS HIDDEN UNTIL ITS QUESTIONS ARE IMPORTED (O6): one rule here, not a flag per row. */
  const held = new Set();
  rows.forEach(r => { if (r && norm(r.kind) === 'question' && libOn(r.active)) held.add(libS(r.paper_id)); });
  if (typeof LIBQ !== 'undefined' && LIBQ.held) LIBQ.held.forEach(id => held.add(id));   /* a paper whose slice is not here yet still shows */
  rows.forEach(r => {
    if (!libS(r.row_id) || !libOn(r.active)) return;
    if (norm(r.kind) === 'document' && !held.has(libS(r.paper_id))) return;
    qs.push(libQuestion_(r));
  });
  d.questions = qs;

  /* ---------- THE CHECKLISTS WERE BUILT HERE AND ARE NOT ANY MORE § */

  return d;
}


