/* @family. — digest.gs A LEARNER'S DAY FOLDED (the History card), the emails' inks; the Sunday parent email itself retired (owner, 1 Dec: it need not keep running). because: word:child+word:become (should asks that a child taught grows as much as possible) § */

/* ---------- WHAT A WEEK IS: MONDAY 00:00 TO SUNDAY 23:59, LONDON § */
function digestDay_(now) {
  const d = now instanceof Date && !isNaN(now) ? now : new Date();
  return Utilities.formatDate(d, DIGEST_TZ, 'yyyy-MM-dd');
}
/* EACH LEARNER'S QUESTIONS IN A SPAN, ONE LINE EACH — the week's email and the History card's one day (`postHistory_`) fold the same way. */
function digestLearners_(week, subRows) {
  /* ONE QUESTION, HOWEVER MANY BOXES IT HAS. § */
  /* AND NO "60 min" IN A NAME. § */
  /* because: should (a question called by its name, without the timer) */
  const tidy = v => attemptLabel_(v).split(' · ').filter(x => !/^\d+ min$/.test(x)).join(' · ');
  /* ---------- EVERY PRESS, FOLDED INTO ONE LINE PER QUESTION § */
  const joined = {};
  (subRows || []).forEach(r => digestFold_(joined, r, week, tidy));

  const per = {};
  Object.keys(joined).forEach(id => {
    const J = joined[id];
    if (!J.inWeek) return;
    const fresh = !J.before;
    const L = per[J.pid] || (per[J.pid] = { id: J.pid, fresh: [], again: [], days: [] });
    Object.keys(J.days).forEach(d => { if (L.days.indexOf(d) === -1) L.days.push(d); });
    /* THE NAME A PARENT CAN READ — see SCHEMA.submissions for why the backend cannot look a key up for itself. § */
    const label = digestSafe_(J.label) ? J.label : '';
    /* AND THE QUESTION'S WORDS (SCHEMA.submissions), by the same rule over the whole of them: § */
    const words = label && DIGEST_KEY_SHAPE.test(J.key) && digestWordsSafe_(J.words) ? J.words : '';
    /* AND HOW IT WENT, the week's last word on it — a verdict outside the vocabulary prints no mark. */
    const verdict = SUBMISSION_VERDICT.test(J.verdict) ? J.verdict : '';
    const answer = Object.keys(J.ans).sort().map(k => J.ans[k].a.trim()).filter(Boolean).join(' ; ');
    const item = { key: J.key, label: label, words: words, hidden: !label, last: J.last, verdict: verdict, answer: answer, tries: Object.keys(J.tries).length };
    (fresh ? L.fresh : L.again).push(item);
  });

  /* because: word:time (questions in the order they were answered) */
  const order = (a, b) => (a.last < b.last ? -1 : a.last > b.last ? 1 : a.label < b.label ? -1 : a.label > b.label ? 1 : 0);
  Object.keys(per).forEach(pid => {
    const L = per[pid];
    L.fresh.sort(order); L.again.sort(order); L.days.sort();
    L.count = L.fresh.length + L.again.length;
  });
  return per;
}

/* ONE PRESS INTO ITS QUESTION'S LINE — `digestPlan_`'s fold, one row at a time. */
function digestFold_(joined, r, week, tidy) {
  const pid = S(r && r.person_id), q = S(r && r.key).split('#')[0], slot = S(r && r.key).split('#')[1] || '';
  if (!pid || !q) return;
  const came = answerAtMs_(r.submitted_at);
  if (!came) return;
  const ms = answerAtMs_(r.pressed_at) || came;
  const day = digestDay_(new Date(came));
  if (day > week.end) return;
  const id = pid + '\u0001' + q;
  const J = joined[id] || (joined[id] = { pid: pid, key: q, before: false, inWeek: false, at: -1, last: '',
                                          verdict: '', label: '', labelAt: -1, words: '', wordsAt: -1, ans: {}, days: {}, tries: {} });
  const l = tidy(r.label), w = attemptWords_(r.words);
  if (l && ms >= J.labelAt) { J.label = l; J.labelAt = ms; }
  if (w && ms >= J.wordsAt) { J.words = w; J.wordsAt = ms; }
  /* WORK CARRIED OVER FROM BEFORE THE SWITCH IS HISTORY, WHENEVER IT ARRIVED (`SUBMISSION_CARRIED`): § */
  if (SUBMISSION_CARRIED.test(S(r.event_id))) { J.before = true; return; }
  if (day < week.start) { J.before = true; return; }
  J.inWeek = true;
  J.days[day] = 1;
  /* HOW MANY TRIES (owner, 20 Nov, 4e): one per press, whose boxes share its moment. */
  J.tries[ms] = 1;
  if (ms >= J.at) { J.at = ms; J.last = day; J.verdict = S(r.verdict); }
  /* WHAT THE CHILD LAST SENT, box by box — a worksheet's three boxes are one question (380). */
  const had = J.ans[slot];
  if (!had || ms >= had.ms) J.ans[slot] = { ms: ms, a: answerTyped_(S(r.answer).replace(/^'/, '')) };
}

/* ONLY WHAT WAS TYPED (owner, 20 Nov, 4e): an old many-box answer was kept as one string, ", , , , , , T";
   its empty slots go, and one made only of separators is blank. A choice list ("1,3") and a vector (⟮5,⟯) are left whole. */
function answerTyped_(a) {
  const t = S(a).trim();
  if (!/[^\s,;]/.test(t)) return '';
  if (/\u27ee/.test(t) || /^\d{1,2}(?:,\d{0,2})*$/.test(t)) return t;
  const bits = t.split(/\s*[,;]\s*/);
  return bits.some(b => !b) ? bits.filter(Boolean).join(/;/.test(t) ? ' ; ' : ', ') : t;
}

/* ---------- LIGHTER HTML, THE SAME EMAIL § */
function digestSlim_(html) {
  const end = html.indexOf('</style>');
  if (end < 0) return html;
  const count = {};
  html.replace(/ style="([^"<>{}]*)"/g, (m, v) => { count[v] = (count[v] || 0) + 1; return m; });
  /* because: word:derive (repeated styles said once) */
  const save = v => count[v] * (v.length + 9) - (v.length + 6) - count[v] * 6;
  const pick = Object.keys(count).filter(v => count[v] > 1 && save(v) > 0).sort((a, b) => save(b) - save(a) || (a < b ? -1 : 1));
  const name = {};
  let css = '', i = 0;
  pick.forEach(v => {
    const c = 'z' + (i).toString(36);
    if (css.length + v.length + c.length + 3 > DIGEST_STYLE_MAX) return;
    css += '.' + c + '{' + v + '}';
    name[v] = c;
    i++;
  });
  const body = html.slice(end).replace(/<([a-z][a-z0-9]*)\b([^<>]*)>/gi, (m, tag, attrs) => {
    let a = /^table$/i.test(tag) ? attrs.replace(/ border="0"/, '') : attrs;
    const st = / style="([^"<>{}]*)"/.exec(a);
    if (st && name[st[1]]) {
      const c = name[st[1]];
      a = a.replace(st[0], '');
      a = / class="/.test(a) ? a.replace(/ class="([^"]*)"/, (x, k) => ' class="' + k + ' ' + c + '"') : ' class="' + c + '"' + a;
    }
    return '<' + tag + a + '>';
  });
  return html.slice(0, end) + css + body;
}

/* THE EMAIL'S COLOURS: the site's black-and-gold screen (style.css `:root`, as DIGEST_INK in cards-gen.gs by tools/cards-gen.js; `--email-*` where an email needs its own) — page, pane, card, ink, verdicts; no paper, even for the answer box (25 Oct, 457). */
function digestInk_() {
  return Object.assign({}, DIGEST_INK, { mono: "ui-monospace,'SF Mono','Cascadia Mono',Menlo,Consolas,'Courier New',monospace" });
}

/* HOW ONE QUESTION WENT, by the week's last word on it — never how many goes it took (the owner, 20 Oct): the site's ONE STATUS SET
   (owner, 23 Nov, UNIFY item 4), `statusOf_` and its words, as js/shared.js has them. */
function digestHow_(verdict) {
  return statusOf_(S(verdict));
}
/* THE WORDS AND COLOUR FOR EACH WAY A QUESTION WENT — the summary's figures and each card's verdict say the same thing, the status words. */
function digestHowSay_() {
  const ink = digestInk_(), tone = { right: ink.right, part: ink.gold, wrong: ink.wrong, unmarked: ink.gold, untried: ink.dim };
  return ['right', 'part', 'wrong', 'attempted', 'untried'].map(id => ({ id: id, many: statusWord_(id).toLowerCase(), one: id === 'part' ? '' : ({ right: '✓ ', wrong: '✗ ' }[id] || '') + statusWord_(id), tone: tone[id] }));
}
/* A NAME THAT IS A PAPER'S AND NOT A TOPIC'S — "Paper 1F (Non-calculator) — June 2024", "Paper X", a mock, a 5-a-day's date, a board, a year or a month (380, 20 Oct). */
const DIGEST_NOT_TOPIC = /\bpapers?\b|\bmock\b|\bspecimen\b|5-a-day|\b(?:19|20)\d\d\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b|\b(?:aqa|edexcel|ocr|wjec|eduqas|ccea)\b|testing agency/i;
/* WHAT ONE QUESTION WAS ABOUT: the library's `topics`; else its topic worksheet's own name; else, for a paper, only its subject (`own: false`). */
function digestTopicOf_(q, libRow) {
  const ok = t => !!t && t.length <= NAME_MAX && digestSafe_(t); // a topic is a name: one cap per meaning. because: world:standards
  const tags = S(libRow && libRow.topics).split(',').map(t => t.trim()).filter(ok);
  if (tags.length) return { own: true, list: tags };
  const sheet = t => S(t).replace(/\s*\((?:foundation|higher)\)$/i, '').trim();
  const bits = S(q && q.label).split(' · ').map(x => x.trim()).filter(Boolean);
  if (bits.length && /^worksheet$/i.test(bits[bits.length - 1])) bits.pop();
  /* A QUESTION'S LABEL ENDS IN ITS NUMBER ("Q3", "Q8ii"); a content card's ends in its own title, so nothing is cut from it. */
  if (/^q:/.test(S(q && q.key)) && bits.length > 1 && /^Q?\d+[a-z]*(?:\(?[ivx]+\)?)*$/i.test(bits[bits.length - 1])) bits.pop();
  /* ONE QUESTION SET: a board's set or a dated one (a 5-a-day) is named for its sitting, not a topic. */
  const paperish = libRow ? !!(S(libRow.exam_board) || S(libRow.month) || /[\u2014\u2013]\s*\d{1,2}\s+[A-Za-z]+\s*$/.test(S(libRow.name))) : false;
  const name = libRow ? sheet(libRow.name) : bits.length > 1 ? sheet(bits[bits.length - 1]) : '';
  if (!paperish && ok(name) && !DIGEST_NOT_TOPIC.test(name)) return { own: true, list: [name] };
  const subj = S(libRow && libRow.subject) || (bits.length > 1 ? bits[0] : '');
  return { own: false, list: ok(subj) && !DIGEST_NOT_TOPIC.test(subj) ? [subj] : [] };
}
/* "a, b and c" */
function digestAnd_(list) {
  return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

/* ---------- THE SUMMARY ABOVE THE QUESTIONS (20 Oct, docs/history/380): how many, how they went, the topics, the days */
/* because: should (how many, how they went: every outcome said, no cap; owner 2 Dec, no limits) */
function digestSummary_(items, days, lib, week) {
  const says = digestHowSay_();
  const count = {};
  (items || []).forEach(q => { const h = digestHow_(q && q.verdict); count[h] = (count[h] || 0) + 1; });
  const shown = says.filter(w => count[w.id]);
  const sentence = shown.map(w => count[w.id] + ' ' + w.many);
  const said = sentence.length ? sentence[0].charAt(0).toUpperCase() + digestAnd_(sentence).slice(1) + '.' : '';
  /* THE TOPICS (`digestTopicOf_`), in the order they were first met in the week (events); a paper's bare subject only when nothing in the week has a topic of its own. */
  const tally = {}, subj = {};
  /* because: word:time (topics in the order first met) */
  (items || []).slice().sort((a, b) => S(a && a.last) < S(b && b.last) ? -1 : S(a && a.last) > S(b && b.last) ? 1 : 0).forEach(q => {
    const T = digestTopicOf_(q, digestLibRow_(lib && lib.rows ? lib : null, q && q.key));
    T.list.forEach(t => { const into = T.own ? tally : subj; into[t] = (into[t] || 0) + 1; });
  });
  const from = Object.keys(tally).length ? tally : subj;
  const topics = Object.keys(from);
  /* ALWAYS A TOPICS LINE when there was work, even one the week cannot name — its absence is what the owner noticed (20 Oct). */
  /* EVERY TOPIC, never "and N more" (owner, 16 Nov). */
  const topicSay = topics.length ? topics : ['not recorded'];
  const NAMES = WEEKDAYS_;
  const dayNames = (days || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && (!week || (d >= week.start && d <= week.end)))
    .sort().map(d => NAMES[new Date(d + 'T12:00:00Z').getUTCDay()]);
  const lines = [];
  if (said) lines.push(said);
  if (topicSay.length) lines.push('Topics: ' + digestAnd_(topicSay) + '.');
  if (dayNames.length) lines.push('Days: ' + digestAnd_(dayNames) + '.');
  return { lines: (items || []).length ? lines : [] };
}

/* THE ROW A KEY NAMES, WHEN THE CARD WOULD DRAW IT: § */
function digestLibRow_(lib, key) {
  const k = S(key);
  if (!lib || !lib.rows || !/^q:/.test(k)) return null;
  const q = lib.rows[k.slice(2)];
  return q && q.kind === 'question' && ON_(q.active) && (S(q.html) || S(q.lead) || S(q.diagram)) ? q : null;
}

/* ---------- THE ROWS THE WEEK'S EMAIL PRINTS, FETCHED ONCE FOR THE WHOLE RUN § */
function digestEmailLibrary_(week, subRows, cfg) {
  const ids = {};
  (subRows || []).forEach(r => {
    const k = S(r && r.key).split('#')[0];
    if (!/^q:/.test(k) || !DIGEST_KEY_SHAPE.test(k)) return;
    const came = answerAtMs_(r.submitted_at);
    if (!came) return;
    const day = digestDay_(new Date(came));
    if (day >= week.start && day <= week.end) ids[k.slice(2)] = 1;
  });
  const want = Object.keys(ids);
  if (!want.length) return { rows: {}, pre: [] };
  const got = digestLibrary_(S(cfg && cfg.site_url) || SITE_URL);
  if (got.error) return { rows: {}, pre: [], error: got.error };
  const found = digestLibraryFind_(got.text, want);
  /* THE WORDS ARE IN THE LEDGER NOW (397): the file gives the card, `lib_questions` the question. A miss costs the words, never the email. */
  try { digestLibraryFill_(found); } catch (err) { found.fillError = S(err && err.message || err); }
  return found;
}

/* EACH ROW THE EMAIL PRINTS, WITH ITS PRIVATE FIELDS PUT BACK — a row whose file copy says `lib_has` has words in the Ledger. */
function digestLibraryFill_(found) {
  const rows = Object.keys(found.rows || {}).map(k => found.rows[k]).concat(found.pre || []);
  const want = rows.filter(one => one && S(one.lib_has));
  for (let i = 0; i < want.length; i += 200) {
    const part = want.slice(i, i + 200);
    /* a question shown in a second set (`same_as`) reads the words of the row it is */
    const got = libContent_(part.map(one => 'q:' + S(one.same_as || one.row_id))).items;
    part.forEach(one => {
      const c = got['q:' + S(one.same_as || one.row_id)];
      if (!c) return;
      Object.keys(c).forEach(k => { one[k] = c[k]; });
      delete one.lib_has;
    });
  }
  return found;
}

/* ---------- TEXT THAT CAME OFF A PHONE, AND MAY GO OUT UNDER THE BUSINESS'S NAME § */
function digestSafe_(s) {
  const t = attemptLabel_(s);
  return !!t && !/:\/\/|\bwww\.|@|\b[a-z0-9-]{2,}\.[a-z]{2,}\b/i.test(t);
}

/* `digestSafe_` FOR A QUESTION'S WORDS — the same refusal over the WHOLE text. § */
function digestWordsSafe_(s) {
  const t = attemptWords_(s);
  return !!t && !DIGEST_WORDS_REFUSE.some(re => re.test(t));
}

/* THE WAY BACK: every trigger of the email's handler, and every one in `DIGEST_RETIRED_RUNS`, gone, and nothing else; and the Script Properties that describe § */
function removeWeeklyDigest() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === DIGEST_RUN) { ScriptApp.deleteTrigger(t); n++; } });
  try { PropertiesService.getScriptProperties().deleteProperty(DIGEST_BOOKED); } catch (err) { /* best-effort; the next load tries again */ }
  return { removed: n };
}
/* ---------- HISTORY (owner, 18 Nov): one learner's one day, by the Sunday email's own fold and summary over {start: d, end: d}.
   Seen by the learner, a parent they accepted, a tutor booked with them and the admin (`workFileMaySee_`). */
/* because: word:day (one learner's one day) */
function postHistory_(body) {
  const me = findPerson('', S(body.personId));
  if (!me || !S(me.person_id)) return jsonOut({ success: false, message: text_('err-sign-in-first') });
  const of = S(body.of) || S(me.person_id), day = S(body.day);
  if (!workFileMaySee_(me, of)) return jsonOut({ success: false, message: 'Not yours to see.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return jsonOut({ success: false, message: 'Pick a day.' });
  const week = { start: day, end: day };
  const rows = read(TAB.submissions).rows.filter(r => key(r.person_id) === key(of));
  const L = Object.values(digestLearners_(week, rows))[0] || { fresh: [], again: [], days: [] };
  const items = L.fresh.concat(L.again);
  let lib = null;
  try { lib = digestEmailLibrary_(week, rows, config()); } catch (err) { lib = null; }
  const sum = digestSummary_(items, L.days, lib, week);
  const says = {};
  digestHowSay_().forEach(w => { says[w.id] = w; });
  /* THE DAY BY TOPIC (owner, 30 Nov: the lesson comment's draft is derived from it): each topic's right / part / wrong, the commonest first */
  const byTopic = {};
  items.forEach(q => {
    const how = digestHow_(q.verdict), T = digestTopicOf_(q, digestLibRow_(lib && lib.rows ? lib : null, q && q.key));
    T.list.forEach(t => { const o = byTopic[t] || (byTopic[t] = { topic: t, right: 0, part: 0, wrong: 0, n: 0 }); o.n++;
      if (how === 'right') o.right++; else if (how === 'wrong') o.wrong++; else if (how !== 'open') o.part++; });
  });
  /* THE COMMENT SAVED FOR THIS DAY (people.lesson_comments, {day: words}), shown back to whoever may see the day */
  let comment = '';
  try { const who = findPerson('', of); comment = S((JSON.parse(S(who && who.lesson_comments) || '{}') || {})[day]); } catch (err) { comment = ''; }
  return jsonOut({ success: true, of: of, day: day, summary: sum.lines, comment: comment,
    topics: Object.keys(byTopic).map(k => byTopic[k]).sort((a, b) => b.n - a.n || a.topic.localeCompare(b.topic)),
    items: items.map(q => ({ label: q.hidden ? 'A question' : q.label, words: q.words, answer: q.answer, tries: q.tries || 1,
                             how: digestHow_(q.verdict), mark: (/(\d+\/\d+)$/.exec(q.verdict) || [])[1] || '', again: L.again.indexOf(q) !== -1 })) });
}

/* A SUNDAY TRIGGER STILL BOOKED (the email retired, 1 Dec) removes itself when it fires. because: word:keeper (the keeper answers for the site and is a person it should help) */
function weeklyDigestRun() { removeWeeklyDigest(); }
