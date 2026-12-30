/* @family. — check/library-schema.js THE LIBRARY'S ONE SCHEMA (R4, R5): each card file's columns and closed vocabularies, and
   `validate(row, file)`. Read by every tool that writes a row. */
'use strict';
const cp = require('child_process');
const { ROOT, read, S } = require('./gen');
const L = require('./lib-full.js');
const SETS = require('./sets.js');

/* ---------- THE LEVEL TABLE (settings.json `levels`), levelsIn_ and the makers' names, held here since the old front end that had them went (1 Dec) ---------- */
let APP = null;
function app() {
  if (APP) return APP;
  const LEVEL_TABLE = require('./one-settings.js').values().levels.list;
  /* THE SITE'S OWN levelsIn_ (js/shared-levels.js), run here as the backend runs it, never a copy (tools/ssot-audit.js `logic`) */
  const levelsIn_ = (() => { const vm = require('vm'), fs = require('fs'), path = require('path');
    const ctx = { SHARED_SETTINGS: Object.assign({}, require('./one-settings.js').values(), { school: require('./one-settings.js').values().iscedLevels.school }) };
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/shared-levels.js'), 'utf8') + '\n;this.levelsIn_ = levelsIn_;', ctx); return ctx.levelsIn_; })();
  
  /* THE MAKERS: every company a paper card names that is no board (the cards are the source, never a hand list). */
  const cards = (read('data/questions.json') || []).filter(r => r && r.kind === 'document');
  const LIB_SOURCES = [...new Set(cards.map(r => S(r.company)).filter(c => c && !cards.some(d => S(d.exam_board) === c)))].concat('@family');
  APP = { LEVEL_TABLE, levelsIn: levelsIn_, LIB_SOURCES: [...new Set(LIB_SOURCES)] };
  return APP;
}
const LEVEL_TABLE = () => app().LEVEL_TABLE;
/* THE ONE SUBJECT LIST (tools/subjects.js: DfE KS1–KS3, Ofqual KS4 up, off-ladder from their own sources), read from its generated block
   in js/shared.js with the curriculum's own short names (Maths): a subject cell holds one of these, never a paper's name, a heading
   ("Subject content – Biology") or a topic. because: word:derive (least work: code does it, not a person) */
let SUBJ = null;
const SUBJECT_LIST = () => SUBJ || (SUBJ = (S => new Set(S.list.concat(Object.values(S.short || {}))))(require('../subjects.js').listShort()));
const levelsIn = cell => Array.from(app().levelsIn(cell));
const LEVELS = () => LEVEL_TABLE().map(l => l.level);
const levelEntry = name => LEVEL_TABLE().find(l => l.level === name) || null;

/* ---------- THE CLOSED VOCABULARIES ---------- */
const KEY_STAGES = ['KS1', 'KS2', 'KS3', 'KS4', 'KS5'];
const BOARDS = ['AQA', 'Edexcel', 'STA', 'DVSA', 'OCR', 'Eduqas', 'QAA', 'WJEC', 'CCEA', 'SQA', 'CIE', 'IB']; /* the exam boards and official bodies whose own papers are on the site (owner, 30 Dec: tools/lib/boards.js) */
/* A BOARD BY ITS LONG NAME, as `company` spells a board's own paper. */
const BOARD_NAMES = ['Standards & Testing Agency'];
const SOURCES = () => Array.from(app().LIB_SOURCES);
/* A SOURCE WHOSE SETS ARE ONE BOARD'S OWN QUESTIONS BY TOPIC, and so carry that board (owner, 24 Nov). */
const BOARD_TOPIC_SOURCES = ['Physics & Maths Tutor', '@family'];
const TIERS = () => [...new Set([].concat(...LEVEL_TABLE().map(l => l.tiers)))];

/* THE QUESTIONS FILE'S CLOSED LISTS (moved here from js/check-library.js; the story of each word is in
   docs/notes/js/check-library.js.md under its old heading). A list column is checked per item. */
function VOCAB() {
  return {
    kind:          ['document', 'preamble', 'question'],
    active:        ['True', 'False'],
    /* ONE QUESTION SET (owner, 23 Nov, UNIFY item 3): a paper, a worksheet, an exercise, a 5-a-day are one kind; the source is a tag (tools/lib/sets.js). */
    document_type: [SETS.SET_KIND],
    key_stage:     KEY_STAGES,
    band_type:     ['grade', 'stage', 'tier', 'year'],
    /* THE TIERS ARE LEVEL_TABLE'S (`Foundation Plus`, `Higher Plus` are Corbettmaths' 5-a-day levels). */
    tier:          TIERS(),
    level:         LEVELS(),
    exam_board:    BOARDS,
    /* WHO MADE IT: a board (by either name) or a worksheet maker, which is a Source and not a board (O3). */
    company:       BOARDS.concat(BOARD_NAMES, SOURCES()),
    /* `exam_wave` WENT (owner, 7 Dec: from the exam calendar): a set's series is its month's (js/shared-levels.js seriesOf_, Ofqual's series). */
    /* `order` IS AN ORDERING — items tapped into slots, marked by their order (`orderBox_` in find.js). */
    answer_type:   ['annotate', 'calculation', 'drawing', 'explain', 'order', 'proof', 'short', 'spoken', 'written'],   /* spoken: said into Speakable (js/view.js), marked as typed */
    /* WHAT A MARK IS MADE ON — squared paper, axes, a blank space, or the passage itself. */
    surface:       ['blank', 'coord', 'grid', 'text'],
    month:         ['5', '6', '11'],
    /* 4 TO 7 ARE REAL PAPER NUMBERS: Edexcel Combined Science, and OCR RS's seventh component (H573/07). */
    paper:         ['1', '2', '3', '4', '5', '6', '7'],
    /* WHAT YOU HAVE TO HAVE IN FRONT OF YOU — one comma-list, not booleans. */
    needs:         ['Calculator', 'No calculator', 'Compass', 'Ruler', 'Protractor', 'Tracing paper',
                    'Periodic table', 'Equation booklet'],
    needs_print:   ['True', 'False'],
    printable:     ['True', 'False'],
    trackable:     ['True', 'False'],
    print_required:['True', 'False'],
    pages_checked: ['True', '2026-08-06'],
    verified:      ['True'],
    currency:      ['GBP'],
    lib_pending:   ['True'],
  };
}
/* A LEVEL IS A LIST OF REAL LEVELS (O1): `KS3, GCSE` is two. check-library reads VOCAB through this per item; validate's own level
   block below asks level itself. */
const LIST_COLS = new Set(['needs', 'key_stage', 'level']);

/* ---------- ONE TABLE OF COLUMN NAMES PER CARD FILE: `cols` every column a row may have, and which column holds each idea ---------- */
const FILES = {
  questions: {
    cols: ['row_id', 'paper_id', 'question', 'kind', 'same_as', 'section', 'active', 'name', 'subject', 'key_stage', 'band_type',
      'band_value', 'tier', 'source_url', 'trackable', 'printable', 'company', 'exam_board', 'year', 'level',
      'paper', 'month', 'document_type', 'source_id', 'html', 'part', 'subpart', 'marks', 'answer_type', 'function_verified', 'answer',
      'accept', 'lead', 'figure', 'diagram', 'diagram_twin', 'diagram_twin_wh', 'examiner_note', 'examiner_report', 'guide',
      'needs_print', 'pages', 'pages_checked', 'topics', 'print_required', 'mark_words', 'diagram_by', 'surface',
      'draw_answer', 'verified', 'choices', 'choice_right', 'order_ends', 'uses', 'sort_order', 'needs', 'cells',
      'spec_code', 'paper_code', 'spec_ref', 'lines', 'placeholder', 'currency', 'total_marks', 'lib_pending', 'lib_has', 'description', 'exam_date',
      'images', 'idea_id', 'tests'],
    level: 'level', keystage: 'key_stage', tier: 'tier', board: 'exam_board', company: 'company', topics: 'topics',
    vocab: true,
  },
  textbooks: {
    cols: ['book_id', 'chapter', 'title', 'summary', 'subject', 'level', 'keystage', 'board', 'spec', 'tier', 'topics',
      'active', 'spec_ref', 'idea', 'words', 'points', 'formulas', 'diagram', 'anim', 'about', 'html', 'css', 'lib_pending', 'lib_has', 'year_group', 'format',
      'part_of', 'specs', 'idea_id'],
    level: 'level', keystage: 'keystage', tier: 'tier', board: 'board', topics: 'topics',
  },
  practicals: {
    cols: ['practical_id', 'name', 'subject', 'level', 'exam_board', 'spec_ref', 'compliance', 'venue', 'feasible',
      'group_size', 'minutes', 'item_ids', 'active', 'sort_order', 'topics', 'age_min', 'wow', 'practical_type', 'aim',
      'outcome', 'safety', 'maths_link', 'equipment', 'steps', 'notes', 'science', 'log', 'variables', 'diagram', 'risks',
      'hazard', 'cost_per_run_gbp', 'setup_cost_gbp', 'excluded_reason', 'reconsider_at_age', 'lib_pending', 'lib_has'],
    level: 'level', board: 'exam_board', topics: 'topics',
  },
  inserts: {
    cols: ['insert_id', 'name', 'summary', 'subject', 'level', 'keystage', 'board', 'tier', 'for_subjects', 'for_levels',
      'for_tiers', 'verified', 'verified_note', 'official', 'sections', 'table', 'active', 'elements', 'for_papers',
      'sources', 'line_numbers', 'lib_pending', 'lib_has', 'source_text', 'of'],
    level: 'level', keystage: 'keystage', tier: 'tier', board: 'board', forLevels: 'for_levels', forTiers: 'for_tiers',
  },
};

/* ---------- THE TOPICS' OWN SPELLINGS: every label and alias in data/topics.json, exactly ---------- */
let TOPICS = null;
function topicWords() {
  if (TOPICS) return TOPICS;
  TOPICS = new Set();
  read('data/topics.json').forEach(t => {
    if (!t) return;
    if (t.label) TOPICS.add(String(t.label).trim());
    String(t.aliases || '').split(',').map(s => s.trim()).filter(Boolean).forEach(a => TOPICS.add(a));
  });
  return TOPICS;
}

const atoms = v => (Array.isArray(v) ? v.map(S) : S(v).split(',').map(s => s.trim())).filter(Boolean);

/* AN ANSWER THE MATHS KEYPAD CAN TYPE: its head (the bold words, or up to the dash), or an accepted way, holds a digit or
   is algebra (an operator, `)(`, `b − a`). A word or a letter (`random`, `F`) is not. */
function mathsy(answer) {
  const h = S(answer);
  const b = /^\s*<b>([\s\S]*?)<\/b>/i.exec(h);
  const head = (b ? b[1] : h.split(/&mdash;|—/)[0]).replace(/<[^>]+>/g, ' ').replace(/&minus;/g, '−')
    .replace(/&times;/g, '×').replace(/&divide;/g, '÷').replace(/&pi;/g, 'π').replace(new RegExp(require('./site-re.js')('js/mark-levels.js', 'HTML_ENTITY_RE').source, 'gi'), ' ');
  return /\d/.test(head) || /[=+−×÷^√π/]|\)\s*\(|\b[a-zA-Z]\s*[−-]\s*[a-zA-Z]\b/.test(head);
}

/* A NOTE SAYING A PART'S MARKS ARE FOR THE PARTS BEFORE IT TOO, in the library's two shapes: "The question's N mark is
   for …", "The paper gives (its) N marks for the whole / all / both / … together". */
const SHARED = /\bthe question(?:'|’|&rsquo;)s \d+ marks? (?:is|are) for\b|\bthe paper (?:gives|prints) (?:its )?\d+ marks? for (?:the whole\b|all\b|both\b|[^.]*?\btogether\b|[^.]*?\bdoes not divide them\b)/i;
/* WORDS THAT ASK FOR SOMETHING TO BE FILLED IN: a table, Venn or tree completed, boxes filled, a figure labelled, a
   matching. Not one missing number (the answer box), a label on one's own drawing, a Punnett square (cells fold case). */
const FILL_IN = [
  /\b(?:complete|fill in)(?: in)? (?:the |this )?(?:[\w-]+ ){0,3}?(?:table|grid|venn diagram|tree diagram|frequency tree|distance chart|tally chart)\b/i,
  /\b(?:fill in|write(?: in)?) the missing (?:[\w-]+ )?(?:numbers|digits|words|values)\b|\bfill in the (?:blanks|gaps|boxes)\b/i,
  /\b(?:write|put)\b[^.?]{0,40}?\bin (?:each (?:empty |blank )?box|the (?:empty |blank )?boxes)\b|\bgo in the boxes\b/i,
  /\bwhat (?:number|digit|word|letter)s? goes? in (?:box|cell|region)\b/i,
  /\blabel (?:the|each) (?:parts?|structures?|blanks?|boxes|organs?)\b|\blabel (?:the )?(?:diagram|figure)\b/i,
  /\bmatch each\b|\bdraw (?:a |one )?lines? (?:from|to) each\b|\bjoin each\b/i,
];
/* PARTS THE CELLS RULE LEAVES, one written reason each: cells mark each box alone, so an open pair or an open table stays as
   it is; a bulk-imported paper (521) whose boxes and key were pictures has nothing here to make cells from. */
const PICTURED = 'the paper prints its boxes as pictures and the scheme its key as drawn lines, neither in the text layer: no items, options or key here to make cells from';
/* AWAITING ITS MARK SCHEME (584): pending, unverified past-paper part with no answer of any kind; cells wait for the scheme. */
const schemeOwed = row => S(row.kind) === 'question' && S(row.lib_pending) === 'True' && S(row.verified) !== 'True'
  && SETS.isExamSet(row) && !['answer', 'accept', 'cells', 'mark_words', 'draw_answer', 'choice_right'].some(f => S(row[f]));
const CELLS_EXEMPT = {
  'Q-CBM-square-numbers-16': 'an open pair (81 and 9, or 36 and 54): one box per value, marked as a pair',
  'Q-CBM-5AD-F-0606-1': 'an open pair in either order (5 and -5): one box per value, marked as a pair',
  'Q-CBM-5AD-F-0606-1b': 'an open pair in either order (4 and -1): one box per value, marked as a pair',
  'Q-STA-KS2-2024-P3-11': 'its digits could not be recovered from the transcription (examiner note), so there is no answer to make cells from',
  'Q-AQA-7402-1806-2-064': 'an open table: the four phenotypes and their ratios may be written in any order, which cells marked a box at a time cannot accept',
  'Q-AQA-7402-2011-1-081': 'an open table: any three of five differences, in any order, which cells marked a box at a time cannot accept',
  'Q-AQA-7402-2206-1-071': 'an open table: any three of seven differences, in any order, which cells marked a box at a time cannot accept',
  'Q-AQA-8463-2111-1F-011': PICTURED,
  'Q-AQA-8463-2206-1F-045': PICTURED,
  'Q-AQA-8463-2206-2F-011': 'its magnets are pictures the text layer lost, and the scheme’s ticks with them: no rows or key here to make cells from',
  'Q-AQA-8463-2306-1F-016': PICTURED,
  'Q-AQA-8463-2506-1F-015': PICTURED,
  'Q-AQA-8464B-2306-1F-011': PICTURED,
  'Q-AQA-8464B-2506-1F-036': PICTURED,
  'Q-AQA-8464B-2506-2F-021': PICTURED,
  'Q-AQA-8464B-2506-2F-051': PICTURED,
  'Q-AQA-8464B-2506-2H-011': PICTURED,
  'Q-AQA-8464C-2111-1F-036': PICTURED,
  'Q-AQA-8464C-2406-2F-011': PICTURED,
  'Q-AQA-8464C-2406-2F-045': PICTURED,
  'Q-AQA-8464C-2506-1F-013': PICTURED,
  'Q-AQA-8464C-2506-1F-023': PICTURED,
  'Q-AQA-8464C-2506-2F-026': 'the candidate builds the table: its headings and units are their own words, either way round, which cells marked a box at a time cannot accept',
  'Q-AQA-8464P-2206-1F-036': 'the scheme’s key is drawn lines its text layer lost, and two of the descriptions (the source, the time) could each be the control variable',
  'Q-AQA-8464P-2506-1F-042': PICTURED,
  'Q-AQA-8582-2011-2-105': 'half its cells are open: any sporting example that suits the body type, which a cell’s list of ways cannot mark',
  'Q-AQA-8582-2206-2-124': 'half its cells are open: any of several effects on the body in the candidate’s words, which a cell’s list of ways cannot mark',
  'Q-OCR-H420-2011-01-21a': 'the scheme’s ticks and crosses did not survive its text layer, so there is no key here to make cells from',
  'Q-OCR-H420-2306-03-02cii': 'the scheme’s ticks and crosses did not survive its text layer, so there is no key here to make cells from',
  'Q-OCR-J248-1906-02-17a': 'one of its three blanks is the displayed formula of butane to draw, which a cell cannot hold',
};
function fillIn(html) {
  const t = S(html).replace(new RegExp(require('./patterns.js').SVG_BLOCK.source, 'gi'), ' ').replace(/<[^>]+>/g, ' ').replace(new RegExp(require('./patterns.js').NBSP_ENTITY.source, 'g'), ' ').replace(new RegExp(require('./site-re.js')('js/mark-levels.js', 'HTML_ENTITY_RE').source, 'gi'), ' ').replace(/\s+/g, ' ');
  for (const re of FILL_IN) { const m = re.exec(t); if (m) return m[0]; }
  return '';
}

/* THE LEVELS A ROW IS TAUGHT AT, read as `levelsOf_` reads an item: a stage band wins over the level cell. */
function rowLevels(row, file) {
  const f = FILES[file];
  if (!f || !f.level) return [];
  const band = file === 'questions' && S(row.band_type) === 'stage' ? S(row.band_value) : '';
  return levelsIn(band || row[f.level]);
}

/* ---------- validate(row, file): THIS ROW'S OWN PROBLEMS, each { rule, col, msg } ---------- */
function validate(row, file) {
  const f = FILES[file];
  if (!f) throw new Error('check/library-schema.js knows no card file `' + file + '` — one of ' + Object.keys(FILES).join(', '));
  const out = [];
  const bad = (rule, col, msg) => out.push({ rule: rule, col: col, msg: msg });
  if (!row || typeof row !== 'object' || Array.isArray(row)) { bad('shape', '', 'is not an object'); return out; }

  /* EVERY COLUMN IS ONE THE FILE HAS: a typo is a new column nothing reads. */
  Object.keys(row).forEach(k => { if (f.cols.indexOf(k) === -1) bad('column', k, 'column `' + k + '` is not a column of ' + file); });

  /* THE QUESTIONS FILE'S CLOSED LISTS. Level, tier and board are asked below, in every file alike. */
  if (f.vocab) {
    const V = VOCAB();
    Object.keys(V).forEach(col => {
      if (col === 'level' || col === 'tier' || col === 'exam_board' || col === 'key_stage' || !(col in row)) return;
      const parts = LIST_COLS.has(col) ? atoms(row[col]) : [S(row[col])];
      parts.forEach(v => { if (V[col].indexOf(v) === -1) bad('vocab', col, col + ' ' + JSON.stringify(v) + ' is not in its closed list'); });
    });
  }

  /* LEVEL: a list of real levels, spelled as LEVEL_TABLE spells them — never a range, never another spelling (O1). */
  const LV = LEVELS();
  [[f.level, 'level'], [f.forLevels, 'for_levels']].forEach(([col]) => {
    if (!col || !S(row[col])) return;
    atoms(row[col]).forEach(a => {
      if (LV.indexOf(a) !== -1) return;
      const as = levelsIn(a);
      const known = as.every(l => LV.indexOf(l) !== -1);
      bad('level', col, col + ' ' + JSON.stringify(a) + (known
        ? (as.length > 1 ? ' is a range — store the list ' + JSON.stringify(as.join(', ')) : ' is spelled ' + JSON.stringify(as[0]))
        : ' is not a level (' + LV.join(', ') + ')'));
    });
  });
  if (file === 'questions' && S(row.band_type) === 'stage' && S(row.band_value)) {
    const b = levelsIn(row.band_value);
    if (!b.every(l => LV.indexOf(l) !== -1)) bad('level', 'band_value', 'band_value ' + JSON.stringify(S(row.band_value)) + ' is a stage band and not a level');
  }

  /* KEY STAGE, TIER AND BOARD: closed lists in every file. */
  const TI = TIERS();
  if (f.keystage) atoms(row[f.keystage]).forEach(k => { if (KEY_STAGES.indexOf(k) === -1) bad('vocab', f.keystage, f.keystage + ' ' + JSON.stringify(k) + ' is not a key stage'); });
  [f.tier, f.forTiers].forEach(col => {
    if (col) atoms(row[col]).forEach(t => { if (TI.indexOf(t) === -1) bad('tier', col, col + ' ' + JSON.stringify(t) + ' is not a tier (' + TI.join(', ') + ')'); });
  });
  if (f.board) atoms(row[f.board]).forEach(b => { if (BOARDS.indexOf(b) === -1) bad('vocab', f.board, f.board + ' ' + JSON.stringify(b) + ' is not an exam board'); });

  /* LEVEL, KEY STAGE AND TIER AGREE: each key stage and tier is one LEVEL_TABLE gives one of the row's levels. */
  const lv = rowLevels(row, file).map(levelEntry);
  if (lv.length && lv.every(Boolean)) {
    const stages = [].concat(...lv.map(l => l.stages)), tiers = [].concat(...lv.map(l => l.tiers));
    const names = lv.map(l => l.level).join(', ');
    if (f.keystage) atoms(row[f.keystage]).forEach(k => { if (KEY_STAGES.indexOf(k) !== -1 && stages.indexOf(k) === -1) bad('agree', f.keystage, 'key stage ' + k + ' is not one of ' + names + "'s (" + (stages.join(', ') || 'none') + ')'); });
    /* EACH LEVEL HAS ITS KEY STAGE: a key stage cell that names some of a row's levels' stages names them all, so `KS3, GCSE` is never
       `KS3` alone (the stages are settings.json iscedLevels school.uk's, read through LEVEL_TABLE). */
    if (f.keystage && atoms(row[f.keystage]).length) lv.forEach(l => { if (l.stages.length && !l.stages.some(k => atoms(row[f.keystage]).indexOf(k) !== -1)) bad('agree', f.keystage, 'level ' + l.level + ' has none of its key stages (' + l.stages.join(', ') + ') in ' + f.keystage); });
    if (f.tier) atoms(row[f.tier]).forEach(t => { if (TI.indexOf(t) !== -1 && tiers.indexOf(t) === -1) bad('agree', f.tier, 'tier ' + t + ' is not one of ' + names + "'s (" + (tiers.join(', ') || 'none') + ')'); });
    if (file === 'questions' && S(row.band_type) === 'stage' && S(row.band_value) && S(row.level)) {
      const a = levelsIn(row.band_value).join(', '), b = levelsIn(row.level).join(', ');
      if (a !== b) bad('agree', 'level', 'the stage band says ' + a + ' and the level cell ' + b);
    }
  }

  /* A WORKSHEET MAKER IS A SOURCE, NOT A BOARD (O3): its sheet names no exam board -- except a Source whose sets are one board's own
     past-paper questions gathered by topic (owner, 24 Nov: Physics & Maths Tutor's AQA topic questions are tagged board AQA). */
  if (f.company && SOURCES().indexOf(S(row[f.company])) !== -1 && S(row[f.board]) && !BOARD_TOPIC_SOURCES.includes(S(row[f.company]))) {
    bad('source', f.board, S(row[f.company]) + ' is a Source, so its sheet carries no ' + f.board + ' (' + S(row[f.board]) + ')');
  }

  /* A BOARD'S OWN PAPER (past or specimen) NAMES THE BOARD TWICE: its maker (`company`) is the board it is set by. */
  if (f.company && f.board && S(row[f.board])) {
    const co = S(row[f.company]), bo = S(row[f.board]);
    if (bo && !co) bad('board', f.company, 'an exam set of ' + bo + ' names no company');
    else if (BOARDS.indexOf(co) !== -1 && co !== bo) bad('board', f.board, 'an exam set made by ' + co + ' is set by ' + (bo || 'no board'));
  }

  /* SUBJECT: one of the one subject list's, in every file that has the column. */
  ['subject', 'for_subjects'].forEach(col => { if (f.cols.indexOf(col) !== -1) atoms(row[col]).forEach(v => { if (!SUBJECT_LIST().has(v)) bad('subject', col, col + ' ' + JSON.stringify(v) + ' is not a subject on the one subject list (tools/subjects.js)'); }); });

  /* TOPICS: each spelled exactly as data/topics.json spells a label or an alias. */
  if (f.topics) atoms(row[f.topics]).forEach(t => { if (!topicWords().has(t)) bad('topic', f.topics, 'topic ' + JSON.stringify(t) + ' is not a label or alias in data/topics.json'); });

  if (file === 'questions') {
    const kind = S(row.kind), live = S(row.active) !== 'False';
    /* MARKS: a whole number wherever given; a live past-paper part with none is asked in validateFile (a run may share them). */
    if (S(row.marks) && !/^\d+$/.test(S(row.marks))) bad('marks', 'marks', 'marks ' + JSON.stringify(S(row.marks)) + ' is not a whole number');
    if (S(row.total_marks) && !/^\d+$/.test(S(row.total_marks))) bad('marks', 'total_marks', 'total_marks ' + JSON.stringify(S(row.total_marks)) + ' is not a whole number');
    /* THE ANSWER'S SHAPE IS ITS TYPE'S: a calculation's answer has a number in it; an ordering has its options and its order. */
    if (kind === 'question' && S(row.answer_type) === 'calculation' && S(row.answer) && !mathsy(row.answer) && !(S(row.accept) && mathsy(row.accept))) bad('answer', 'answer', "a calculation whose answer is neither a number nor algebra — it gets a number keypad");
    if (kind === 'question' && S(row.answer_type) === 'order' && S(row.html) && !(S(row.choices) && S(row.choice_right))) bad('answer', 'choices', 'an ordering with no choices or no choice_right');
    /* A PART THAT ASKS TO FILL SOMETHING IN IS ANSWERED IN CELLS (the owner's fill-in standard): never on the diagram. */
    if (kind === 'question' && live && !S(row.cells) && !CELLS_EXEMPT[S(row.row_id)] && !schemeOwed(row)) {
      const ask = fillIn(row.html);
      if (ask) bad('cells', 'cells', 'its words ask to ' + JSON.stringify(ask) + ' and it has no cells — a table of cells, laid out as the paper\'s');
    }
  }

  /* NAMES AS THE SOURCE WROTE THEM (owner, 12 Dec: data refused if it doesn't fit; was tools/checks/library-clean.js; tested in tools/checks/schema-refuses.js): no HTML entity in a
     plain field; a document's or textbook's name holds no maker and is not glued to its parents' details; a live document is not named by a
     curriculum statement (that is its objective); a question's topic, read from its cell as the build reads it (clean.js topicsCell: a list split at commas, a scrap cell its objective), is a topic, never a scrap or a sentence. The rules are tools/lib/clean.js's. */
  if (file === 'questions' || file === 'textbooks') {
    const C = require('./clean.js'), kind = S(row.kind);
    C.PLAIN.forEach(k => { if (typeof row[k] === 'string' && C.hasEntity(row[k])) bad('clean', k, k + ' ' + JSON.stringify(row[k].slice(0, 60)) + ' holds an HTML entity'); });
    if (file === 'questions' && kind === 'document') {
      if (C.isGlued(row.name, row) || (row.writing && String(row.name).indexOf(row.writing + ', ') === 0)) bad('clean', 'name', 'name ' + JSON.stringify(S(row.name)) + ' is glued to its parents');
      if (C.stripMaker(row.name || '', row).maker) bad('clean', 'name', 'name ' + JSON.stringify(S(row.name)) + ' holds its maker');
      if (S(row.active) === 'True' && C.isStatement(row.name) && !row.objective) bad('clean', 'name', 'name ' + JSON.stringify(S(row.name)) + ' is a curriculum statement (its objective)');
    }
    if (file === 'questions' && kind === 'question') [].concat(row.topics || []).flatMap(c => C.topicsCell(c).topics).forEach(t => { if (C.isBadTopic(t)) bad('clean', 'topics', 'topic ' + JSON.stringify(String(t).slice(0, 60)) + ' is a scrap or a sentence'); });
    if (file === 'textbooks') {
      if (C.stripMaker(row.title || '', row).maker) bad('clean', 'title', 'title ' + JSON.stringify(S(row.title)) + ' holds its maker');
      if (row.chapter && C.isGlued(row.title, row)) bad('clean', 'title', 'title ' + JSON.stringify(S(row.title)) + ' is glued to its parents');
    }
  }

  /* A STORED LEVEL IS IN ENGLISH (audit, 26 Dec: "Nível de leitura 1" on the en-GB site; was tools/checks/level-english.js): a live question's
     web_level is its ladder's English words and a step ("Level 3", "Reading level 2"); the page says it in the viewer's language. */
  if (file === 'questions' && S(row.active) !== 'False' && S(row.web_level)) {
    const W = require('./one-settings.js').values().words, ok = new RegExp('^(Level|' + W.words['rd-level'] + ') \\d+$');
    if (!ok.test(S(row.web_level))) bad('web-level', 'web_level', 'web_level ' + JSON.stringify(S(row.web_level)) + ' is not stored in English');
  }

  /* A FINDER VALUE IS IN THE RECORDS' ENGLISH (was tools/checks/finder-values-english.js): web_level, level, subject, key_stage,
     document_type, kind and band_value (their word part, a number aside) are never a word only another language says (settings.json
     words.derived); the phone says each in its own words. */
  if (file === 'questions') {
    const D = require('./one-settings.js').values().words.derived || {}, en = new Set(), other = new Map();
    Object.keys(D).forEach(l => Object.keys(D[l] || {}).forEach(k => { en.add(k.toLowerCase()); if (typeof D[l][k] === 'string') other.set(D[l][k].toLowerCase(), l); }));
    ['web_level', 'level', 'subject', 'key_stage', 'document_type', 'kind', 'band_value'].forEach(c => { const v = S(row[c]), w = v.replace(/ \d+$/, '').toLowerCase();
      if (v && other.has(w) && !en.has(w)) bad('english', c, c + ' ' + JSON.stringify(v) + ' is in ' + other.get(w) + ', not the records\' English'); });
  }

  /* No lib_pending rule: the marker stays on once the words arrive (docs/library.md), so its presence says nothing. */
  return out;
}

/* ---------- THE FILE'S CROSS-ROW RULES, AND EVERY ROW'S OWN: [{ id, rule, col, msg }] ---------- */
function validateFile(rows, file) {
  const def = L.defs().files[file];
  const idOf = r => (def ? L.idOf(def, r) : '') || '(no id)';
  const out = [];
  (rows || []).forEach(r => validate(r, file).forEach(p => out.push(Object.assign({ id: idOf(r) }, p))));
  if (file !== 'questions') return out;
  const qs = (rows || []).filter(r => r && S(r.kind) === 'question');
  const byPaper = new Map(), byQ = new Set();
  qs.forEach(r => {
    const pid = S(r.paper_id);
    if (!byPaper.has(pid)) byPaper.set(pid, []);
    byPaper.get(pid).push(r);
    byQ.add(pid + '|' + S(r.question));
  });
  /* THE NEXT PART OF THE SAME QUESTION, IN FILE ORDER, THAT CARRIES MARKS — the one a run of unmarked parts shares. */
  const order = new Map(qs.map((q, i) => [q, i]));
  const laterMarked = q => byPaper.get(S(q.paper_id)).find(o => S(o.question) === S(q.question) && order.get(o) > order.get(q) && S(o.marks)) || null;
  (rows || []).forEach(r => {
    if (!r) return;
    const pid = S(r.paper_id);
    /* A PREAMBLE STANDS OVER A QUESTION: its paper (and its question, when it names one) has a question row. */
    if (S(r.kind) === 'preamble' && !(S(r.question) ? byQ.has(pid + '|' + S(r.question)) : byPaper.has(pid))) {
      out.push({ id: idOf(r), rule: 'preamble', col: 'question', msg: 'a preamble with no question under it' });
    }
    /* A LIVE PAST-PAPER PART HAS MARKS, or a later part of its question carries the run's marks and its examiner note
       says so (the note is private, so a pending row without its words is not counted). */
    /* (a question shown in a second set, `same_as`, shares its marks as the row it is does, which is checked there) */
    if (S(r.kind) === 'question' && S(r.active) !== 'False' && SETS.isExamSet(r) && !S(r.marks) && !S(r.same_as)) {
      const later = laterMarked(r);
      if (!later) out.push({ id: idOf(r), rule: 'marks', col: 'marks', msg: 'a past-paper question with no marks' });
      else if (!SHARED.test(S(later.examiner_note))) out.push({ id: idOf(r), rule: 'marks', col: 'examiner_note', msg: 'no marks, and ' + idOf(later) + ' after it has marks but no examiner note saying they are for the parts together' });
    }
    /* TOTAL_MARKS COVERS WHAT IS COUNTED: never under its parts' sum, equal once each part has or shares marks. A
       switched-off part counts (it is on the paper); a cover with no question is hidden (O6), not asked. */
    if (S(r.kind) === 'document' && /^\d+$/.test(S(r.total_marks)) && byPaper.has(pid)) {
      const mine = byPaper.get(pid);
      const sum = mine.reduce((n, q) => n + (Number(S(q.marks)) || 0), 0), total = Number(S(r.total_marks));
      const whole = mine.every(q => /^\d+$/.test(S(q.marks)) || laterMarked(q));
      if (sum > total || (whole && mine.length && sum !== total)) {
        out.push({ id: idOf(r), rule: 'total', col: 'total_marks', msg: 'total_marks ' + total + ' and its questions count ' + sum });
      }
    }
  });
  return out;
}

/* ---------- THE GATE (R5): the problems these rows have that the same rows did not have before; a tool refuses on any ---------- */
const keyOf = p => p.id + '\u0000' + p.rule + '\u0000' + p.msg;
function newProblems(file, rows, before) {
  const had = new Set(validateFile(before || [], file).map(keyOf));
  return validateFile(rows, file).filter(p => !had.has(keyOf(p)));
}
function refuse(file, rows, before, who) {
  const fresh = newProblems(file, rows, before);
  if (!fresh.length) return;
  throw new Error((who || file) + ': refused, nothing written — ' + fresh.length + ' row problem(s) the schema (tools/lib/library-schema.js) does not allow:\n'
    + fresh.slice(0, 12).map(p => '  ' + p.id + ': ' + p.msg).join('\n') + (fresh.length > 12 ? '\n  …' : ''));
}

/* THE FILE AS COMMITTED (HEAD), with this machine's words put back — what a tool's rows are compared with. [] if git has none. */
function committed(file, map) {
  const def = L.defs().files[file];
  let rows;
  try {
    rows = JSON.parse(cp.execFileSync('git', ['show', 'HEAD:' + def.file], { cwd: ROOT, maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch (e) { return []; }
  const words = map || L.readPrivate(file) || {};
  return rows.map(r => {
    if (!r || !Object.prototype.hasOwnProperty.call(r, 'lib_has')) return r;
    const w = Object.assign({}, r, words[L.wordsIdOf(def, r)] || {});
    delete w.lib_has;
    return w;
  });
}

module.exports = { BOARD_TOPIC_SOURCES, SUBJECT_LIST, schemeOwed, fillIn, FILL_IN, SHARED, CELLS_EXEMPT, FILES, VOCAB, LIST_COLS, KEY_STAGES, BOARDS, BOARD_NAMES, SOURCES, TIERS, LEVELS, LEVEL_TABLE,
                   levelsIn, rowLevels, validate, validateFile, newProblems, refuse, committed, topicWords };
