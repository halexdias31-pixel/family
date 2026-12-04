#!/usr/bin/env node
/* @family. — tools/consequences.js EACH CONSEQUENCE IS A CHECK (owner, 2 Dec: no fact may lie dormant). One source: the consequence list in
   docs/root-plan.md (the "Consequence pass" sections, cycles 1–3). Every bullet there ends with `[checks: a, b]` naming what proves it, or
   `[checks: not checkable: <reason>]` when no code can, with the reason (e.g. whether a person became more able). `[checks: none]` fails: should
   (3 Dec) says each change shows, by marks a person can follow, that the site still does all that follows from the facts. A name is either
     - a kept check: tools/<name>.js that CI runs (a build step of the fast set, a named step or the kept-checks loop of
       .github/workflows/checks.yml) — asserted to still exist and still run, never re-run here (no duplicate work);
     - `c:<id>`: an assertion derived here, below, from the code and settings the consequence names.
   Fails on a bullet with no marker or no check (none, or not checkable without a reason), on a `because:` tag anywhere in tools/, js/ or
   backend/ whose fact has no checked consequence (word:<w> belongs to the fact that defines or first uses w, world:<source> to world), a name that is neither, a kept check CI no longer runs, or an assertion that does not hold. Prints the
   count covered and the uncovered bullets. Run in CI (checks.yml). because: word:derive (least work: code does it, not a person) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
/* newId_, the one id maker (js/shared-text.js), as learn.js finds it on the page. because: should.word (each word in one sense only) */
/* THE ONE MAKERS (js/view.js TEXT and PILL blocks), for code run here that draws: words through say_, every part through pill_. */
const PILL_JS_ = () => { const V = rd('js/view.js'); return "var locale_ = () => 'en', W_ = w => w, statusWord_ = w => w, fmtWhen_ = String, fmtMoney_ = String;"
  + "var esc = typeof esc === 'function' ? esc : x => String(x == null ? '' : x).replace(/[&<>\"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' })[c]);"
  + V.slice(V.indexOf('/* TEXT: begin */'), V.indexOf('/* PILL: end */')).replace(/^const (\w+)/gm, 'var $1'); };
const NEW_ID_JS_ = (rd('js/shared-text.js').match(/let NEW_ID_N_[\s\S]*?\nfunction newId_[^\n]*\n/) || [''])[0];
const ls = (d, re) => fs.readdirSync(path.join(ROOT, d)).filter(f => re.test(f)).map(f => d + '/' + f);
const JS = () => ls('js', /\.js$/).map(p => [p, rd(p)]);
const LAWS = () => JSON.parse(rd('data/settings/laws.json')).laws || {};
const SETTINGS = () => require('./lib/one-settings.js').values(rd);
/* THE BACKEND IN ITS VM (tools/lib/backend-vm.js), quiet, at the checks' day. */
const VM = () => require('./lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} } });
const noComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* A LIBRARY RULE HOLDS ON EVERY ROW of every card file (tools/lib/library-schema.js validate). */
const libRule = rule => { const L = require('./lib/library-schema.js'), out = [];
  ['questions', 'textbooks', 'practicals', 'inserts'].forEach(f => { const p = 'data/' + f + '.json'; if (!fs.existsSync(path.join(ROOT, p))) return;
    JSON.parse(rd(p)).forEach(r => L.validate(r, f).filter(x => x.rule === rule).forEach(x => out.push(f + ': ' + x.msg))); });
  return out.length ? out.length + ' rows break `' + rule + '`, e.g. ' + out[0] : ''; };

/* THE ASSERTIONS, each a consequence turned into code: returns '' when it holds, else what is wrong. */
const C = {
  /* should: one way to choose; no drop-down, nothing that opens in place, no More. */
  'no-select': () => { const bad = JS().concat([['index.html', rd('index.html')]]).filter(([, s]) => /<select\b|<details\b|createElement\(['"](select|details)['"]\)/.test(noComments(s))).map(([p]) => p);
    const w = JSON.parse(rd('data/settings/words.json')); const more = Object.keys(w).filter(k => /^(more|show-more|see-more)$/.test(k));
    return bad.length ? 'a drop-down or details in ' + bad.join(', ') : more.length ? 'a More word: ' + more.join(', ') : ''; },
  /* persons (refined 2 Dec: a person looks over a set in turns): no list of choices is cut by a count; no file reads a notice count (settings.json notice gone, 2 Dec),
     the row is all its values in order, the tags every kind, and no button list is sliced before it is drawn. */
  'no-cap': () => { const bad = JS().filter(([, s]) => /notice\b[^\n]*\.few|FEW_\(|\.slice\(0,[^)]*\)\s*\.map\([^)]*=>\s*'<button/.test(noComments(s))).map(([p]) => p);
    const s = rd('js/shell.js');
    return bad.length ? 'choices cut by a count in ' + bad.join(', ') : !/const rowOf_ = [^\n]*\{ some: orderOf_\(l,/.test(s) ? 'js/shell.js rowOf_ no longer shows every value' : /data-do="span"|text_\('more'\)/.test(s) ? 'js/shell.js hides choices behind a group or More' : ''; },
  /* should / noticing-time: nothing moves unless chosen: no interval, autoplay or scroll in js/, every transition and animation off. */
  'no-motion': () => { const bad = JS().filter(([, s]) => /setInterval\(|\bautoplay\b|scrollIntoView\(/.test(noComments(s))).map(([p]) => p);
    const css = ls('css', /\.css$/).map(rd).join('\n'), moving = (css.match(/(?:transition|animation)\s*:(?!\s*none\b)[^;}]+/g) || []);
    return bad.length ? 'motion in ' + bad.join(', ') : moving.length ? 'css moves: ' + moving.slice(0, 3).join('; ') : !/transition: none; animation: none/.test(css) ? 'css no longer turns motion off' : ''; },
  /* not-choose: no choice made for the person: no autofocus or preset `selected`; `checked` only from the record's own value. */
  'no-preset': () => { const bad = JS().concat([['index.html', rd('index.html')]]).filter(([, s]) => { const t = noComments(s);
    return /<[a-z][^<>]*\s(autofocus|selected)\b[^<>]*>|\.(autofocus|selected)\s*=\s*true|'\s(autofocus|selected)'/.test(t) || (t.match(/<input[^<>]*\schecked\b|'\schecked'|\.checked\s*=\s*true/g) || []).length > (t.match(/\.value \? ' checked'/g) || []).length; }).map(([p]) => p);
    return bad.length ? 'a preset choice in ' + bad.join(', ') : ''; },
  /* true-now: what is fetched is asked fresh. */
  'no-store': () => /cache: 'no-store'/.test(rd('js/store.js')) ? '' : 'js/store.js no longer asks no-store',
  /* persons: a child by the law where they are: an age per country with its statute. */
  'majority': () => { const L = LAWS().majority || {}, g = rd('tools/cards-gen.js'), a = rd('js/shared-country.js');
    return !Number.isInteger(L.age) ? 'laws.json majority has no age' : SETTINGS().majority ? 'settings.json types majority again (it is laws.json\'s)' : !/laws\.json[\s\S]{0,200}j\.majority/.test(g) ? 'tools/cards-gen.js no longer derives majority from laws.json' : !/SHARED_SETTINGS\.majority/.test(a) ? 'adultAge_ no longer reads SHARED_SETTINGS.majority' : ''; },
  /* lawful: every law has its citation, what it requires, an official URL and a world:<source> that settings.json sources names. */
  'laws': () => { const L = LAWS(), src = require('./lib/one-settings.js').sources(rd), ids = Object.keys(L);
    const bad = ids.filter(k => { const e = L[k]; return !e.law || !e.requires || !/^https:\/\/(www\.)?(legislation\.gov\.uk|gov\.uk|ico\.org\.uk)\//.test(e.url || '') || !src[e.because] || !(e.code || e.owner); });
    return !ids.length ? 'laws.json is empty' : bad.length ? 'laws.json entries lack law/requires/official url/world source/code-or-owner: ' + bad.join(', ') : ''; },
  /* book-at-once (owner, 3 Dec): one Book event makes a person booked at once (on the booking, the job active); a Cancel takes them off; the
     old stage and move lists, their machine and the `move` action are gone. Run in the backend VM. because: keeper (the keeper answers for the site) */
  'book-at-once': () => { const ctx = VM(), A = JSON.parse(rd('data/settings/kinds-posts/actions.json'));
    const got = JSON.parse(ctx.$(`(() => { let evs = []; eventsForJob = () => evs;
      evs = [{ actor: 'Zz', role: 'client', action: EV_BOOK }]; const one = participantsOf('J-1'), st = jobStatusOf('J-1');
      evs = evs.concat([{ actor: 'Zz', role: 'client', action: EV_CANCEL }]); const gone = participantsOf('J-1').length;
      return JSON.stringify({ one, st, gone, lists: Object.keys(OPTION_DEFAULTS).filter(k => k === 'participant_status' || k === 'action'),
        old: ['BM', 'ACT', 'BM_EFFECT', 'bmApply', 'bmActionsFor', 'postMove_'].filter(n => { try { return typeof eval(n) !== 'undefined'; } catch (e) { return false; } }) }); })()`));
    return got.one.length !== 1 || got.one[0].name !== 'Zz' || got.st !== 'active' ? 'one Book does not make a booking booked at once (got ' + JSON.stringify(got.one) + ', ' + got.st + ')'
      : got.gone ? 'a Cancel does not take a booking away'
      : got.lists.length ? 'OPTION_DEFAULTS still lists ' + got.lists.join(', ')
      : got.old.length ? 'the booking machine is still there: ' + got.old.join(', ')
      : A.some(x => x.name === 'move') ? 'kinds-posts/actions.json still answers `move`' : ''; },
  /* lawful (childrens-code): a child is never told a price, run (cycle 7): the booking receipt (backend/post-booking.gs lessonNotify_, through
     the one card maker js/cards-render.js) sent to a student carries no price, to a grown-up it does; and every kind with a money part, said to a
     reader seen as a child any way the see object names one, says no price. The site's own sees_ is run per role by profile-roles. because: keeper+should.private */
  'child-no-price': () => { const ctx = VM();
    return ctx.$(`(() => { const sent = [], bad = []; notify = (to, subj, body) => sent.push(typeof body === 'function' ? body() : body); deliver_ = () => {};
      const body = { subject: 'Zz', price: '4321', total: '4321', day: '2026-11-23', time: '10:00', venue: 'Online', weeks: '1', requestedTutor: 'P-T' };
      const as = role => { sent.length = 0; findPerson = () => ({ person_id: 'P-1', role, parent_email: role === 'student' ? 'p@example.org' : '', first_name: 'Zz', last_name: 'Yy' }); lessonNotify_(body, 'P-1', 'J-1', true); return sent[0] || ''; };
      if (/4[,.]?321/.test(as('student'))) bad.push('lessonNotify_ tells a child the price');
      if (!/4[,.]?321/.test(as('client'))) bad.push('lessonNotify_ tells a grown-up no price either (the check sees nothing)');
      Object.keys(ITEM_KINDS.kinds).forEach(k => { const L = cardLetterOf_(k), all = cardLetterParts_(k); if (!all.some(p => /^money\\./.test(p))) return;
        const row = {}; all.forEach(p => (L.words[p].need || []).forEach(f => { row[f] = /^money\\./.test(p) ? '4321' : 'Zz'; }));
        [{ kid: true }, { child: true }].forEach(see => { /* the child flag the backend derives from relations (isChild_), never a role label */
          if (/4[,.]?321/.test(renderCard({ kind: k, inline: 'text', row, see }))) bad.push(k + ' card tells ' + JSON.stringify(see) + ' the price'); }); });
      return bad.join('; '); })()`); },
  /* lawful (gdpr-principles, storage limitation): backups and logs kept a set number of days and the nightly job reads it. */
  'keep-days': () => Number.isInteger((SETTINGS().safety || {}).keepDays) && /SHARED_SETTINGS\.safety\.keepDays/.test(rd('backend/nightly.gs')) ? '' : 'safety.keepDays is missing or backend/nightly.gs no longer reads it',
  /* world: things in a place at a time, one zone. */
  'one-zone': () => { const tz = SETTINGS().tz; try { new Intl.DateTimeFormat('en', { timeZone: tz }); return ''; } catch (e) { return 'settings.json tz is not a time zone: ' + tz; } },
  /* owner-night: his night is his day part that holds rest, derived (tools/keeper-day.js) into SHARED_SETTINGS.keeperDay and read by the nightly job. */
  'owner-night': () => !require('./keeper-day.js').faults(SETTINGS().keeperDay || {}, require('./keeper-day.js').derive(SETTINGS().keeperDay || {})).length && /SHARED_SETTINGS\.keeperDay\.night/.test(rd('backend/nightly.gs')) ? '' : 'settings.json keeperDay is not { first, parts }, or backend/nightly.gs does not read SHARED_SETTINGS.keeperDay.night',
  /* owner-night: only the nightly jobs read the night; no other code holds a person back by it. */
  'night-blocks-none': () => { const gen = /^(backend\/constants\.gs|js\/core\.js)$/, hit = ls('backend', /\.gs$/).concat(ls('js', /\.js$/))
      .filter(p => !gen.test(p) && p !== 'backend/nightly.gs' && /keeperDay\.night/.test(noComments(rd(p))));
    return hit.length ? 'the keeper\'s night is read outside backend/nightly.gs: ' + hit.join(', ') : ''; },
  /* any-hour: the bookable week is every day the site names times the day's 24 hours. */
  'any-hour': () => { const got = JSON.parse(VM().$('JSON.stringify([AVAIL_HOURS, AVAIL_DAYS.length])')), days = SETTINGS().days.length;
    return got[0].length === 24 && got[0].every((h, i) => h === i) && got[1] === days && days === 7
      ? '' : 'the backend (run) books hours ' + JSON.stringify(got[0]) + ' on ' + got[1] + ' days, not the day\'s 24 hours on every day of settings.json days'; },
  /* no-rate-cap: no rate cap in settings, backend or js. */
  'no-rate-cap': () => { const hit = ['data/settings/settings.json'].concat(ls('backend', /\.gs$/), ls('js', /\.js$/)).filter(p => /rateMax/.test(rd(p)));
    return hit.length ? 'a rate cap in ' + hit.join(', ') : ''; },
  /* proper-names: a chip of words says itself, an id never; a card heading is never the id. */
  'no-id-label': () => { const s = rd('js/shell.js'), v = rd('js/view.js');
    return !/const chipName_ = \(all, f, v\) => \{ if \(f\.field === 'kindLabel' \|\| !fieldMachine_\(f\.field, v\)\) return v;/.test(s) ? 'js/shell.js chipName_ may show a record name for a value of words, or an id'
      : !/h === 'id' \? ''/.test(v) ? 'js/view.js cardFace_ may head a card with its id' : ''; },
  /* persons (few) + proper-names: a card's face is its heading and its times, nothing else. */
  'card-face': () => /return \{ head, when: t\.map\(cardWhen_\) \}; \};/.test(rd('js/view.js')) ? '' : 'js/view.js cardFace_ returns more than heading and times',
  /* persons (sees clearly only what stands out): muted only for a card's secondary lines. */
  'muted-lines': () => { const uses = ls('css', /\.css$/).filter(p => !/tokens/.test(p)).flatMap(p => (rd(p).match(/[^{}]*\{[^}]*color:\s*var\(--muted\)[^}]*\}/g) || []).map(r => r.split('{')[0].trim().split('\n').pop()));
    const bad = uses.filter(sel => !/\.card > (p\.line|details > p)/.test(sel) && /\.card\b|question|answer/.test(sel)); return bad.length ? 'main content muted: ' + bad.join(', ') : ''; },
  /* should: one sense per word in the subject facet: every subject cell is on the one subject list (tools/lib/library-schema.js). */
  'subjects-only': () => libRule('subject'),
  /* least-noticing (one fact shown once): each level's key stage is named with it (tools/lib/library-schema.js `agree`). */
  'stages-agree': () => libRule('agree'),
  /* events: a payment's due date is the first lesson's; no payment on the site. */
  'no-payment': () => { const hit = JS().filter(([, s]) => /stripe|paypal|checkout\.|payment_intent/i.test(noComments(s))).map(([p]) => p); return hit.length ? 'payment code in ' + hit.join(', ') : ''; },
  /* should (know, do): a repeating record is asked as did-you and every answer, signed in, is kept on the person's own submissions. */
  'learn-keep': () => { const s = rd('js/learn.js'); return !/function learnHabit_\(/.test(s) ? 'js/learn.js has no learnHabit_' : !/learnKeep_\s*=|function learnKeep_\(/.test(s) ? 'js/learn.js has no learnKeep_' : ''; },
  /* persons (marks that mean): long answers marked by code against their scheme's criteria. */
  'marks-mean': () => fs.existsSync(path.join(ROOT, 'js/mark-levels.js')) && /learnCriteria_\(/.test(rd('js/learn.js')) ? '' : 'js/mark-levels.js or learn.js learnCriteria_ is gone',
  /* world (true-now on drawings): the key's points must lie on the line as drawn, sampled along it. */
  'line-as-drawn': () => /const learnLineOk_ = [^\n]*\[0, 0\.25, 0\.5, 0\.75, 1\]/.test(rd('js/learn.js')) ? '' : 'js/learn.js learnLineOk_ no longer samples the line as drawn',
  /* learn / purpose (each person becomes more able across visits), run end to end (cycle 7): an answer pressed in the page (js/learn.js learnKeep_)
     is written by the backend (submissionsAppend_ on an in-memory sheet), read back as that person's own (submissionsBuild_ `mine`, nobody
     else's), and seeds the next visit (learnSeed_): the wrong one stands wrong, so it is asked again, the right one right. because: should.grow+persons */
  /* persons (a body needs food, rest and movement again and again, with no end; owner, 3 Dec), run: the person makes their own Docket item one
     with no end (backend docketAgainPure_, every other item left as it was); its circle (I did it, js/learn.js dkDid_) is kept with its
     time, and the item is still there, ready again at once; a one-off said is taken back by a second tap. */
  'no-end': () => { const ctx = VM(), cell = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ id: 'a1', title: 'Zz' }, { id: 'a2', title: 'Yy' }] }] });
    const out = JSON.parse(ctx.$('docketAgainPure_(' + JSON.stringify(cell) + ', "a1", true)') || 'null'), items = out && out.lists[0].items;
    if (!items || items.length !== 2 || items[0].again !== true || items[1].again) return 'backend docketAgainPure_ does not make only that item one with no end';
    if (JSON.parse(ctx.$('docketAgainPure_(' + JSON.stringify(JSON.stringify(out)) + ', "a1", false)')).lists[0].items[0].again) return 'docketAgainPure_ does not let the item end again';
    const vm = require('vm'), sent = [], fe = { console: { log() {}, warn() {}, error() {} }, CSS: { escape: x => x },
      document: { addEventListener() {}, querySelector: () => ({ value: 'yes' }) }, api: b => { sent.push(...JSON.parse(JSON.stringify(b.items || []))); return Promise.resolve({}); } };
    vm.createContext(fe); const F = c => vm.runInContext(c, fe);
    F("var DATA = { submissions: { mine: {} } }, USER = { personId: 'P-S' }, SHARED_SETTINGS = { limits: { cellMax: 5000 }, noticeMs: 1000, days: [[0,'Monday'],[1,'Tuesday'],[2,'Wednesday'],[3,'Thursday'],[4,'Friday'],[5,'Saturday'],[6,'Sunday']] }, ISO_MIN_LEN = 16, ISO_DAY_LEN = 10;"
      + "var KINDS_ = () => ({ docket: { list: { order: {} } } }), text_ = (k, o) => k + (o && o.what ? ':' + o.what : ''), esc = x => String(x), pickKey_ = x => x.kind + ':' + x.id, cardRest_ = x => (x.steps ? [1] : []), cardHides_ = () => [], painted = 0, paint = () => { painted++; }, timers = [], setTimeout = (f, ms) => timers.push([f, ms]);");
    F(rd('js/shared-time.js')); F(NEW_ID_JS_); F(PILL_JS_()); F(rd('js/learn.js'));
    F('var X = Object.assign({ kind: "docket" }, ' + JSON.stringify(items[0]) + '), Y = { kind: "docket", id: "a2", title: "Yy" }, stuffItemsBuild_ = () => [X, Y];');
    /* the Docket is said, never answered: no typing box, no drawing surface, on the list or the chosen item; one circle per row. because: persons */
    if (/ans-box|ans-pad/.test(F('learnAnswerPart_(X) + dkListPart_([X, Y])'))) return 'a Docket item shows the learning answer area';
    if ((F('dkListPart_([X, Y])').match(/data-do="dk-did"/g) || []).length !== 2) return 'a Docket task is not said by one tap on its pill';
    /* form (owner, 3 Dec: a task has no parts): every task one pill of one mould, in one row; a nested item's step its own task (dkFlat_); no marks over it. because: site.form */
    const one = F('dkListPart_(dkFlat_([Object.assign({ steps: ["a"] }, X), Y]).map(x => Object.assign({ kind: "docket" }, x)))'), mould = (one.match(/<button[^>]*>/g) || []).map(b => b.replace(/ data-k="[^"]*"| aria-pressed="[^"]*"/g, ''));
    if (mould.length !== 3 || new Set(mould).size !== 1 || !/>a<\/button>/.test(one) || /\/s0"/.test(one) || /data-do="pick"|<b>|<h\d|<span/.test(one) || (one.match(/<p\b/g) || []).length !== 1) return 'Docket tasks are not all the same pill in one row';
    const k1 = F('learnKeyOf_(X)');
    F('dkDid_(learnKeyOf_(X))');
    if (sent.length !== 1 || sent[0].key !== k1 || !(sent[0].at > 0)) return 'the pill of a no-end item does not keep its answer with its time (sent ' + JSON.stringify(sent) + ')';
    if (F('learnKeyOf_(X)') === k1) return 'a no-end item answered is closed, not ready again at once';
    /* a one-off: said, its pill is filled at once and stays where it is; no timer moves it; a second tap takes it back (`back`). because: site.form+persons */
    const ky = F('learnKeyOf_(Y)'); F('timers.length = 0; dkDid_(learnKeyOf_(Y))');
    const said = F('dkListPart_([X, Y])');
    if (!/aria-pressed="true"[^>]*>Yy/.test(said)) return 'a tapped Docket pill is not filled at once';
    if (F('timers.length') !== 0) return 'a tapped Docket pill moves by itself after a time';
    if (said.indexOf('Zz') > said.indexOf('Yy')) return 'a said Docket task changed its place';
    F('dkDid_(learnKeyOf_(Y))');
    return sent.length !== 3 || sent[2].key !== ky || sent[2].verdict !== 'back' || F('!!LEARN.tried[learnKeyOf_(Y)]') || /aria-pressed="true"[^>]*>Yy/.test(F('dkListPart_([X, Y])')) ? 'tapping a filled task does not take it back' : ''; },
  /* should (every choice is about the things themselves): one person's own list (a kind with `list.order`) is never split by a facet (js/shell.js paint `listed`). */
  'docket-no-facet': () => /listed = \(items\.length > 0 && items\.every\(dkListed_\)\) \|\| \(!items\.length && ownListChosen_\(\)\), f = items\.length > 1 && !listed/.test(rd('js/shell.js')) ? '' : 'js/shell.js may ask a facet over the Docket',
  'learn-seed': () => { const vm = require('vm'), sentItems = [], fe = { document: { addEventListener() {} }, console: { log() {}, warn() {}, error() {} },
      api: b => { sentItems.push(...JSON.parse(JSON.stringify(b.items || []))); return Promise.resolve({}); } };
    vm.createContext(fe); const F = c => vm.runInContext(c, fe);
    F("var DATA = { submissions: { mine: {} } }, USER = { personId: 'P-S' }, SHARED_SETTINGS = { limits: { cellMax: 5000 } };"); F(NEW_ID_JS_); F(PILL_JS_()); F(rd('js/learn.js'));
    F("LEARN.tried.q1 = { typed: '7', ink: '', given: '7', ok: false }; LEARN.tried.q2 = { typed: '9', ink: '', given: '9', ok: true }; learnKeep_('q1', { name: 'Q1' }); learnKeep_('q2', { name: 'Q2' });");
    if (sentItems.length !== 2) return 'js/learn.js learnKeep_ sent ' + sentItems.length + ' of 2 answers';
    const B = require('./lib/backend-vm.js').book(), ctx = VM(), H = { events_log: ctx.$('ITEM_STORE_KINDS.events.columns'), items: ctx.$('ITEM_STORE_KINDS.items.columns') };
    ctx.findSheet_ = at => { const n = at.names[0]; if (!B.tabs[n]) B.tabs[n] = Object.assign(B.sheet(n, H[n] ? [H[n].slice()] : []), { getParent: () => B.ss }); return B.tabs[n]; };
    ctx.$(`submissionsAppend_('P-S', ${JSON.stringify(sentItems)}, Date.now()); submissionsAppend_('P-O', [{ id: Date.now() + '-zzzzzz', key: 'q3', answer: '1', verdict: 'wrong', at: Date.now() }], Date.now()); clearCache();`);
    const mine = JSON.parse(ctx.$("JSON.stringify(submissionsBuild_('P-S', false, []).mine)"));
    if (mine.q3) return 'submissionsBuild_ gives a person another\'s answer';
    F('LEARN.tried = {}; LEARN.seeded = new Set(); DATA = { submissions: { mine: ' + JSON.stringify(mine) + ' } }; learnSeed_();');
    const t = JSON.parse(F('JSON.stringify(LEARN.tried)'));
    return !t.q1 || t.q1.ok !== false || t.q1.given !== '7' ? 'a wrong answer kept on one visit is not asked again on the next (got ' + JSON.stringify(t.q1) + ')'
      : !t.q2 || t.q2.ok !== true ? 'a right answer kept on one visit is not known on the next (got ' + JSON.stringify(t.q2) + ')' : ''; },
  /* owner-worry: checks run in CI on every PR and push; Pages deploys only after Checks passed. */
  'ci-gates': () => { const c = rd('.github/workflows/checks.yml'), p = rd('.github/workflows/pages.yml');
    return !/^\s+pull_request:/m.test(c) || !/^\s+push:/m.test(c) ? 'checks.yml no longer runs on every PR and push' : !/workflow_run:[\s\S]*workflows: \[Checks\]/.test(p) || !/conclusion == 'success'/.test(p) ? 'pages.yml may deploy without green Checks' : ''; },
  /* owner-worry: a trigger whose function is gone is deleted when triggers are installed, none named by hand. */
  'triggers-tidy': () => /typeof globalThis\[fn\] !== 'function'\) ScriptApp\.deleteTrigger/.test(rd('backend/setup.gs')) ? '' : 'backend/setup.gs installTriggers_ no longer drops triggers whose function is gone',
  /* small: no js file over 600 lines (the largest was 506, 2 Dec). */
  'small-files': () => { const big = JS().filter(([, s]) => s.split('\n').length > 600).map(([p]) => p); return big.length ? 'over 600 lines: ' + big.join(', ') : ''; },
  /* least-noticing / true-now: a newer build swaps itself in, but never over an unsent answer. */
  'version-swap': () => { const s = rd('index.html'); return /window\.versionCheck_ =/.test(s) && /!unsent\(\) && !\(typeof WAIT === 'object' && WAIT\.n\)\) swap\(/.test(s) && /pageshow/.test(s) ? '' : 'index.html versionCheck_ no longer swaps in a newer build, waits on unsent answers, or listens for pageshow'; },
  /* should (one mould) + world/persons (change takes time; a person notices it): every PIN digit on the path is a filled pill (tapped again, gone); while the
     request is in flight one more pill, not filled, is last on the path (store.js waitPill_, form) and no pill changes; a failed request says so in words. Run on js/sign.js itself. */
  'sign-path-mould': () => { const vm = require('vm'); let fail = null, keep = null;
    const c = { document: { addEventListener() {} }, USER: null, SIGN_PIN_LEN: 4, esc: x => String(x), W_: w => w, locale_: () => 'en', statusWord_: w => w, fmtWhen_: String, fmtMoney_: String, WAIT: { n: 0 }, ROW_END_: '\u0000', waitPill_: () => c.WAIT.n ? '<span class="pill wait">do</span>' : '', text_: k => k, paint() {}, saveUser_() {}, load: () => Promise.resolve(),
      api: () => ({ then(ok) { keep = ok; return { catch(no) { fail = no; } }; } }) };
    vm.createContext(c); const V = rd('js/view.js'), blk = V.slice(V.indexOf('/* TEXT: begin */'), V.indexOf('/* PILL: end */'));
    vm.runInContext(blk.replace(/^const (\w+)/gm, 'var $1') + ';' + rd('js/sign.js') + ';this.S=SIGN;this.row=signPath_;this.dig=signDigit_;', c);
    c.S.step = 'pin'; c.S.who = 'a'; ['1', '2'].forEach(c.dig);
    const pills = (c.row().join(' ').match(/data-do="sign-undigit"[^>]*>[^<]*/g) || []);
    if (pills.length !== 2 || !pills.every(x => /aria-pressed="true">•$/.test(x))) return 'js/sign.js: a PIN digit is not a filled pill';
    ['3', '4'].forEach(c.dig); c.WAIT.n = 1; const r = c.row().join(' '); c.WAIT.n = 0;
    if (!/data-do="sign-undigit"[^>]*>•<\/button> <span class="pill wait">/.test(r) || /aria-busy/.test(r)) return 'js/sign.js: the PIN being checked is not one waiting pill last on the path';
    fail(new Error('x')); return /sign-unreached/.test(c.row().join(' ')) ? '' : 'js/sign.js: a failed sign-in request is not said in words'; },
  /* persons (few at once): answering a question, sign-in is the one word, the facts' own "name". */
  'sign-one-word': () => /answering && !SIGN\.step && !SIGN\.open\) return pill_\('row', \{ html: \[pill_\('choice', \{ do: 'sign-restart', text: \{ fact: 'name' \} \}\)\] \}\);/.test(rd('js/sign.js')) ? '' : 'js/sign.js signRow_ shows more than the one word "name" while a question is answered',
  /* persons (choose within what carers allow): a carer sets the child's allowance — the one action, gated to a grown-up who is the child's
     accepted parent, kept in the child's own `allows` cell (the only place it is). */
  'carer-sets-allows': () => { const a = JSON.parse(rd('data/settings/kinds-posts/actions.json')).find(x => x.name === 'childAllows');
    const cols = JSON.parse(rd('data/settings/kinds-ledger/columns.json')).people || [];
    if (!a || a.handler !== 'postChildAllows_') return 'kinds-posts/actions.json has no childAllows → postChildAllows_';
    if (cols.indexOf('allows') === -1) return 'the people tab has no allows column';
    /* run (cycle 7): a grown-up who does not look after the child is refused and the cell untouched; the carer's allowance is kept, a
       question Find does not ask dropped, and allowsOf_ reads back exactly what was kept. */
    return VM().$(`(() => { const bad = [], kid = { person_id: 'P-S', role: 'student', allows: '' }, ps = [kid, { person_id: 'P-C', role: 'client' }, { person_id: 'P-O', role: 'client' }];
      jsonOut = x => x; clearCache = () => {}; findPerson = (e, id) => ps.find(p => p.person_id === id) || null;
      acceptedChildren = id => id === 'P-C' ? [kid] : []; read = () => ({ rows: [kid] }); setCell = (t, r, c, v) => { r[c] = v; };
      const f = DIGEST_TAG_FIELDS[0], want = JSON.stringify([{ field: f, value: 'Zz' }, { field: 'zz-no-such-question', value: 'Zz' }]);
      postChildAllows_({ personId: 'P-O', childId: 'P-S', allows: want });
      if (kid.allows) bad.push('postChildAllows_ lets a grown-up who does not look after the child set their allowance');
      postChildAllows_({ personId: 'P-C', childId: 'P-S', allows: want });
      const got = JSON.stringify(allowsOf_(kid)); if (got !== JSON.stringify([{ field: f, value: 'Zz' }])) bad.push('after their carer allowed ' + f + '=Zz the child keeps ' + got);
      return bad.join('; '); })()`); },
  /* persons (a child chooses within it): the allowance reaches the child at sign-in and every record they are shown passes allowedFor_. */
  'child-within-allows': () => /allows: allowsOf_\(r\)/.test(noComments(rd('backend/dopost.gs'))) && /if \(u\) return allowedFor_\(x, u\)/.test(noComments(rd('js/access.js')))
    ? '' : 'the child is not sent allowsOf_ (backend/dopost.gs) or sees_ does not ask allowedFor_ (js/access.js)',
  /* should (those who look after them) + one mould: the carer sets it with Find's own choices, as pill buttons, each child named. */
  /* persons (each reads best in their own language): the page's lang and every word follow the person's choice, offered as pills by each
     language's own name; a word missing in it stays English. because: persons */
  /* persons (each reads best in their own language; a person's language is a fact about them, chosen once) + should (only what they need now):
     pills named by CLDR in their own locale, offered in a person's own settings (signRow_ with the handle chosen) and to a guest on the
     signed-out row only; a signed-in choice kept on their record (setLanguage), the browser's languages the default. because: persons+should.now */
  'lang-choice': () => { const sh = noComments(rd('js/shell.js')), c = noComments(rd('js/shared-country.js')), sg = noComments(rd('js/sign.js'));
    const acts = JSON.parse(rd('data/settings/kinds-posts/actions.json')), a = acts.find(x => x.name === 'setLanguage');
    return /new Intl\.DisplayNames\(\[l\]/.test(sh) && /do: 'lang'/.test(sh) && /lang: el => langSet_\(el\.dataset\.l\)/.test(sh) && /action: 'setLanguage'/.test(sh)
      && a && a.handler === 'postSetLanguage_' && /'language', l\)/.test(rd('backend/post-account.gs'))
      && /const want = \[u && u\.language, pick\]\.concat\(typeof navigator === 'object' \? \(navigator\.languages/.test(c) && /document\.documentElement\.lang = got/.test(c)
      && /do: 'signout', text: \{ w: 'sign-out' \} \}\)\] \}\) \+ ROW_END_ \+ langPart_\(\)/.test(sg) ? '' : 'the language is no longer the browser\'s by default, chosen in a person\'s own settings by pills named in their own language and kept on their record, or <html lang> no longer follows it'; },
  /* should (only what they need now): the picker is drawn by sign.js signRow_ alone (own settings only; a guest reads the device's language, form), no other screen. because: should.now */
  'lang-only-settings': () => { const fs = require('fs'), path = require('path'), bad = [];
    for (const f of fs.readdirSync(path.join(__dirname, '..', 'js'))) if (f.endsWith('.js') && f !== 'core.js') {
      const n = (noComments(rd('js/' + f)).match(/langPart_\(\)/g) || []).length, own = f === 'sign.js' ? 1 : 0;
      if (n !== own) bad.push(f + ' draws the language picker ' + n + '×'); }
    return bad.length ? 'the language picker is drawn outside a person\'s settings: ' + bad.join('; ') : ''; },
  'lang-fallback': () => /typeof L\[key\] === 'string'\) \? L\[key\] : WORDS_FILE\[key\]/.test(rd('js/shared-country.js')) && /\(L && L\[w\]\) \|\| w/.test(rd('js/shared.js')) ? '' : 'a word missing in the chosen language no longer falls back to English',
  /* number (a first, and each next one): a count or order is worked out from a first and each next, never typed out; tools/english-words.js
     numbers each stage by its name, the unnumbered one the next after the highest. because: world */
  'stage-from-name': () => { const N = require('./english-words.js').stageNums(['KS3', 'GCSE', 'KS1', 'KS2']), want = { KS1: 1, KS2: 2, KS3: 3, GCSE: 4 };
    return JSON.stringify(N) === JSON.stringify(Object.assign({}, ...Object.keys(N).map(k => ({ [k]: want[k] })))) ? '' : 'tools/english-words.js stageNums numbers KS3, GCSE, KS1, KS2 as ' + JSON.stringify(N) + ', not by name and the next after the highest'; },
  'allows-pills': () => { const s = noComments(rd('js/shell.js'));
    return /const allowsPart_ = [\s\S]*?pill_\('choice', \{ do: 'allow'/.test(s) && /allow: el => allowSet_\(el\)/.test(s) && /\[mine \? '' : allowsPart_\(\), USER \? '' : signRow_\(false\)\]/.test(s)
      && /STUFF\.filters\.map\(f => \(\{ field: f\.field, value: f\.value \}\)\)/.test(s) ? '' : "js/shell.js no longer offers a carer Find's choices as pill buttons for a child's allowance"; },
  /* should (those who teach a person see only what serves the teaching): the teacher's role, derived (tools/lib/roles-derive.js, fact `teacher`), is
     run through the backend's own builders in the vm. items.gs: of every kind staff may see, a row naming their student, they are sent only fields
     whose derived end is who the row is, knowing or teaching, never a price or a way to reach a person; get-people.gs: no student, carer contact or
     birth date; factsFor_: their own students' facts only, and of those only the ones that serve the teaching. because: should.private+persons */
  'tutor-teaching': () => {
    const R = require('./lib/roles-derive.js').derived(SETTINGS().roles), id = Object.keys(R.ids).find(k => R.ids[k].fact === 'teacher');
    if (!id) return 'no role is the fact `teacher`';
    const ctx = require('./lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} } });
    const bad = JSON.parse(ctx.$(`(() => { const bad = [], CONTACT = /(^|_)(emails?|phones?|address(es)?|postcode)$/, TEACH = ['', 'knowing', 'teaching'];
      const me = { person_id: 'P-T', role: ${JSON.stringify(R.ids[id].fact)}, first_name: 'Tea', last_name: 'Cher', handle: 'tea', listed: 'TRUE' };
      const kid = { person_id: 'P-S', role: 'student', first_name: 'Stu', last_name: 'Zzlast', handle: 'stu', email: 'zz-s@x.invalid', phone: '07000000001',
        parent_email: 'zz-p@x.invalid', date_of_birth: '2015-03-04', address: 'Zz Road' };
      if (!hasRole(me, 'tutor')) bad.push('the teacher role ${id} is not staff to the backend');
      const v = { row: me, id: 'P-T', admin: false, owner: false, child: false, staff: true, family: [], students: { 'P-S': 1 } };
      Object.keys(ITEM_STORE_KINDS.kinds).forEach(k => { const sp = ITEM_STORE_KINDS.kinds[k], sh = sp.sheet;
        if (!/staff/.test(String((sp.see || {}).who))) return;
        const fs = [...new Set([].concat(SCHEMA[sh.tab] || [], sh.columns || [], sh.show || [], [].concat(sh.id || []), sh.owner || [], Array.isArray(sp.fields) ? sp.fields.map(f => f.f) : Object.keys(sp.fields || {})))];
        const data = {}; fs.forEach(f => { data[f] = 'x'; }); (sh.owner || []).concat(['person_id', 'learner_id']).forEach(c => { if (c in data) data[c] = 'P-S'; });
        if (!itemMaySee_(sp, data, v)) return;
        const money = [].concat(...Object.keys(ITEM_STORE_KINDS.kinds).map(x => ((ITEM_STORE_KINDS.kinds[x].see || {}).hide || {}).prices || []));
        Object.keys(itemShape_(sp, data, v)).forEach(f => { const e = fieldEnd_(sp, f);
          if (TEACH.indexOf(e) === -1 || money.indexOf(f) !== -1 || CONTACT.test(f)) bad.push(k + '.' + f + ' (end ' + (e || 'who') + ') reaches a teacher who is no party to it'); }); });
      read = t => ({ rows: [], sheet: null, headers: [] });
      const p = getPayloadLists_(); getPeople_(me, false, null, [me, kid], null, p);
      const said = JSON.stringify(p); ['Zzlast', 'zz-s@', 'zz-p@', '07000000001', '2015-03-04', 'Zz Road'].forEach(x => { if (said.indexOf(x) !== -1) bad.push('get-people.gs sends a teacher ' + x); });
      if (p.students.length) bad.push('get-people.gs sends a teacher the students list');
      const other = Object.assign({}, kid, { person_id: 'P-O' });
      bookedCircles_ = () => [{ teach: [{ person_id: 'P-T' }], learn: [{ person_id: 'P-S' }] }, { teach: [{ person_id: 'P-X' }], learn: [{ person_id: 'P-O' }] }];
      read = t => ({ rows: t === TAB.people ? [kid, other] : t === TAB.facts ? PERSON_FACT_KEYS.map(w => ({ who: 'P-S', what: w, value: '1' })).concat([{ who: 'P-O', what: PERSON_FACT_KEYS[0], value: '1' }]) : [] });
      const f = factsFor_(me) || []; if (f.some(x => x.who !== 'P-S')) bad.push('factsFor_ sends a teacher facts of a person they do not teach');
      /* each fact field a teacher is sent serves the teaching (tools/kinds.js factsTeaching); business, ventures and notes never. */
      f.filter(x => PERSON_FACT_TEACHING.indexOf(x.what) === -1 || ['business', 'ventures', 'notes'].indexOf(x.what) !== -1).forEach(x => bad.push('factsFor_ sends a teacher the fact ' + x.what + ', which does not serve the teaching'));
      ['age', 'school_year', 'course', 'board', 'set_texts', 'school', 'subjects', 'target_grade', 'needs'].forEach(w => { if (!f.some(x => x.what === w)) bad.push('factsFor_ keeps the fact ' + w + ' from a teacher, though it serves the teaching'); });
      if (!f.length) bad.push('factsFor_ sends a teacher none of their own student (the check sees nothing)');
      return JSON.stringify(bad); })()`));
    return bad.length ? bad.length + ' breach(es): ' + bad.slice(0, 4).join('; ') : ''; },
  /* persons (a teacher helps another know) + world: an 11+ date is a place's, never the country's: no settings or laws file holds one 11+ date for all. */
  'eleven-plus-place': () => { const hit = ls('data/settings', /\.json$/).filter(p => { let bad = false; (function walk(o, k) {
      if (o && typeof o === 'object') return Object.keys(o).forEach(x => walk(o[x], x));
      if (/eleven|11-?plus/i.test(k || '') && /\d{4}-\d\d-\d\d/.test(String(o))) bad = true; })(JSON.parse(rd(p)), ''); return bad; });
    return hit.length ? 'an 11+ date held for the whole country in ' + hit.join(', ') : ''; },
  /* world (each thing in a place at a time; change takes time): run in the backend vm, getting from one lesson's place to the next takes
     the route's minutes, an unknown route some minutes (never none), and a lesson whose getting-there overlaps the one before is refused. because: world (each thing is in a place at a time; change takes time) */
  /* THREE READINGS IN ONE BLOCK (owner, 3 Dec): a block names every track set for it, each plan's bookmark moves on by itself next time, and the tidy keeps them. */
  'tracks-per-block': () => { const ctx = VM();
    return ctx.$(`(() => { dkCycleSet_({ cycle: ['06:00', '12:00', '18:00'] });
      const it = { id: 'a1', title: 'Zz', repeat: '8h', start: '2026-11-01T06:00', tracks: ['8@06:00=pa', '8@06:00=pb', '8@06:00=pc', '8@12:00=pa'] };
      const at6 = dkTrackOf_(it, dkOn_('2026-11-02 07:00')).map(t => t.id).join(), at12 = dkTrackOf_(it, dkOn_('2026-11-02 13:00')).map(t => t.id).join();
      const m0 = dkMarks_(it, '2026-11-02 07:00'), m1 = dkMarks_(it, '2026-11-02 13:00');
      return at6 !== 'pa,pb,pc' ? 'dkTrackOf_ gives ' + at6 + ' for a block with three tracks' : at12 !== 'pa' ? 'dkTrackOf_ gives ' + at12 + ' for the noon block'
        : ['pa', 'pb', 'pc'].some(k => m1[k] !== m0[k] + 1) ? 'dkMarks_ does not move each plan on by one: ' + JSON.stringify([m0, m1]) : ''; })()`)
      || (JSON.stringify(ctx.$(`listItemTidy_({ fields: ${JSON.stringify(JSON.parse(rd('data/settings/kinds/docket.json')).list.fields)} }, { title: 'Zz', tracks: ['8@06:00=pa', '8@06:00=pb'] }, true, 0).tracks`)) === '["8@06:00=pa","8@06:00=pb"]' ? '' : 'the docket tidy drops tracks, so the inbox and the site cannot set them'); },
  /* THE BLOCK'S READINGS (owner, 3 Dec): a step tracking three plans gives three passages, each its own plan's next; a plan without cuts moves one chapter a time. because: persons (a person does some things again and again) */
  /* persons (3 Dec: each person's day has the parts they choose; a thing done again and again is due once in each part): the same code counts any
     person's parts from their own cell, the keeper's three as before, and one part a day for a person who chose none. */
  'day-parts': () => VM().$(`(() => { const it = { id: 'd1', title: 'Zz', repeat: '8h', start: '2026-11-01T07:30' }, out = [];
    [[['07:30', '19:00'], '2026-11-02 20:00', 3, '2026-11-02/2'], [['06:00', '12:00', '18:00'], '2026-11-02 20:00', 5, '2026-11-02/3'], [[], '2026-11-02 20:00', 1, '2026-11-02/1']].forEach(([c, now, n, on]) => {
      dkCycleSet_({ cycle: c }); const got = dkCount_(it, now), o = dkOn_(now);
      if (got !== n || o !== on) out.push(JSON.stringify(c) + ': ' + got + ' parts since start, part ' + o + '; want ' + n + ', ' + on); });
    dkCycleSet_({}); return out.join('; '); })()`),
  /* holds (3 Dec: each thing a person chooses, says they did, or no more wants is one more record; no record is taken away but when the law
     says it must be): the places in backend/ that take a row away (delRow, deleteRow(s)), outside the self-expiring migration jobs and their runner (access-migrate.gs), may only
     fall against main, until each is a record kept with its time (the law's erasure, people.gs, the one that stays). */
  'no-delete-grows': () => { const cp = require('child_process'), re = /\bdelRow\(|\.deleteRows?\(/g, n = s => (noComments(s).match(re) || []).length;
    const here = ls('backend', /\.gs$/).filter(p => !/access-job-|access-migrate/.test(p)).reduce((t, p) => t + n(rd(p)), 0);
    let main = here; try { main = cp.execSync('git ls-tree --name-only origin/main backend/', { cwd: ROOT }).toString().split('\n').filter(p => /\.gs$/.test(p) && !/access-job-|access-migrate/.test(p))
      .reduce((t, p) => t + n(cp.execSync('git show origin/main:' + p, { cwd: ROOT }).toString()), 0); } catch (e) { /* no main here: no ratchet */ }
    return here > main ? here + ' places take a row away, main has ' + main + ': keep it as a record with its time instead' : ''; },
  'readings-per-block': () => VM().$(`(() => { dkCycleSet_({ cycle: ['06:00', '12:00', '18:00'] });
    const cell = { plans: [{ id: 'pa', name: 'A', parts: [['x/a', 1, 3], ['x/b', 1, 2]] }, { id: 'pb', name: 'B', parts: [['x/c', 1, 9]], cuts: [0, 4] }, { id: 'pc', name: 'C', loop: true, parts: [['x/d', 0, 1]] }] };
    const it = { id: 'a1', title: 'Zz', repeat: '8h', start: '2026-11-01T06:00', tracks: ['8@06:00=pa', '8@06:00=pb', '8@06:00=pc'] };
    const at = now => dkReadings_(it, now, cell).map(r => r.at.map(c => c.join(':')).join(',')), a = at('2026-11-01 07:00'), b = at('2026-11-02 07:00'), c = at('2026-11-04 07:00');
    const want = [['x/a:1', 'x/c:1,x/c:2,x/c:3,x/c:4', 'x/d:0'], ['x/a:2', 'x/c:5,x/c:6,x/c:7,x/c:8,x/c:9', 'x/d:1'], ['x/b:1', '', 'x/d:1']];
    return [a, b, c].map((g, i) => g.join('|') === want[i].join('|') ? '' : 'readings at occurrence ' + i + ' are ' + JSON.stringify(g) + ', not ' + JSON.stringify(want[i])).filter(Boolean).join('; '); })()`),
  'travel-time': () => { const ctx = require('./lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} } });
    return ctx.$(`(() => { const ev = [{ key: 'a', at: '2026-11-23T10:00', place: { address: '1 Alpha Road' } }, { key: 'b', at: '2026-11-23T11:00', place: { address: '9 Beta Street' } }];
      const known = placeLeadsPure_(ev, '5 Home Lane', '', {}, () => 25, '2026-11-20').leads.b, none = placeLeadsPure_(ev, '5 Home Lane', '', {}, () => null, '2026-11-20').leads.b,
        far = placeLeadsPure_(ev, '5 Home Lane', '', { 'driving|x|y': 90 }, () => null, '2026-11-20').leads.b;
      const busy = tutorBusyPure_([], [{ dates: ['2026-11-23T10:00'], minutes: 60 }], '2026-11-30'), at = ['2026-11-23T11:00'];
      return known !== 25 ? 'placeLeadsPure_ gives ' + known + ' minutes for a 25-minute route'
        : !(none > 0) ? 'placeLeadsPure_ gives an unknown route no time' : far < 90 ? 'placeLeadsPure_ gives an unknown route less than the longest known one' : busy.some(([a, b]) => !(b > a)) ? 'tutorBusyPure_ holds a lesson that takes no time'
        : canTakePure_([], '', '', ['2026-11-23T10:30'], 60, busy) !== 'clash' ? 'canTakePure_ books a tutor into two lessons at once'
        : canTakePure_([], '', '', at, 60, busy) !== '' ? 'canTakePure_ refuses a lesson right after another (travel time is not a gate)'
        : canTakePure_([], '', '', ['2026-11-29T03:00'], 60, []) !== '' ? 'canTakePure_ refuses a tutor with no timetable at an hour of their choosing' : ''; })()`); },
};

/* THE KEPT CHECKS CI RUNS: build steps of the fast set, named steps and the loop of checks.yml. */
function ciChecks() {
  const y = rd('.github/workflows/checks.yml'), got = new Set();
  (y.match(/node tools\/([\w-]+)\.js/g) || []).forEach(m => got.add(m.replace(/^node tools\/|\.js$/g, '')));
  const loop = /for c in ([\w\s-]+); do/.exec(y); if (loop) loop[1].trim().split(/\s+/).forEach(c => got.add(c));
  if (got.has('check')) require('./check.js').checks(ROOT).forEach(c => got.add(c.name)); /* the runner's own list */
  if (got.has('build')) ls('tools', /\.js$/).forEach(p => { if (/^\/\* @step fast\b/m.test(rd(p))) got.add(path.basename(p, '.js')); });
  return got;
}

/* THE CONSEQUENCES: each bullet of the three pass sections, with its marker. */
function consequences() {
  const md = rd('docs/root-plan.md').split('\n'), out = []; let on = false;
  md.forEach((l, i) => { if (/^## /.test(l)) on = /^## Consequence pass/.test(l); else if (on && /^- /.test(l)) {
    const m = /\[checks: ([^\]]+)\]\s*$/.exec(l); out.push({ line: i + 1, text: l.slice(2, 90), raw: m ? m[1] : '', facts: (l.match(/`([\w-]+)`/g) || []).map(x => x.slice(1, -1)), checks: m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : null }); } });
  return out;
}

function run() {
  const ci = ciChecks(), list = consequences(), bad = [], none = [], ran = {};
  list.forEach(c => {
    if (!c.checks) return bad.push('docs/root-plan.md:' + c.line + ' has no [checks: …] marker: ' + c.text);
    if (c.checks.length === 1 && c.checks[0] === 'none') return bad.push('docs/root-plan.md:' + c.line + ' has no check: add one, or mark it [checks: not checkable: <reason>]: ' + c.text);
    if (/^not checkable\b/.test(c.checks[0])) return /^not checkable:\s*\S{3,}/.test(c.raw) ? none.push(c) : bad.push('docs/root-plan.md:' + c.line + ' is not checkable but gives no reason');
    c.checks.forEach(n => {
      if (/^c:/.test(n)) { const f = C[n.slice(2)]; if (!f) return bad.push('docs/root-plan.md:' + c.line + ' names no assertion ' + n);
        if (!(n in ran)) ran[n] = f(); if (ran[n]) bad.push('docs/root-plan.md:' + c.line + ' ' + n + ': ' + ran[n]); }
      else if (!fs.existsSync(path.join(ROOT, 'tools', n + '.js')) && !fs.existsSync(path.join(ROOT, 'tools/checks', n + '.js')) && !fs.existsSync(path.join(ROOT, 'tools/checks', n + '.json'))) bad.push('docs/root-plan.md:' + c.line + ' names tools/' + n + '.js, which is gone');
      else if (!ci.has(n)) bad.push('docs/root-plan.md:' + c.line + ' names ' + n + ', which CI does not run');
    });
  });
  /* EVERY TAG'S FACT HAS A CHECK: the facts named (in backticks) by a checked consequence, against each because: id in code. */
  const A = JSON.parse(rd('data/settings/axioms.json')), facts = Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'senses');
  const checked = new Set(); list.filter(c => c.checks && !none.includes(c)).forEach(c => c.facts.forEach(f => checked.add(f)));
  const defs = require('./base-words.js').defines(A), lc = facts.map(k => [k, ' ' + String(A[k].says || '').toLowerCase().replace(/[^a-z ]/g, ' ') + ' ']);
  const factOf = id => facts.includes(id.split('.')[0]) ? id.split('.')[0] : /^world:/.test(id) ? 'world' : /^word:/.test(id) ? (w => defs[w] || (lc.find(([, t]) => t.includes(' ' + w + ' ')) || [])[0])(id.slice(5).replace(/-/g, ' ')) : null;
  const code = ls('tools', /\.js$/).concat(ls('tools/lib', /\.js$/), ls('js', /\.js$/), ls('backend', /\.(gs|js)$/)), tagged = {};
  code.forEach(p => (rd(p).match(/because:\s*[\w:-]+(?:\.[\w-]+)?(?:\+[\w:-]+(?:\.[\w-]+)?)*/g) || []).forEach(t => t.replace(/because:\s*/, '').split('+').forEach(id => { const f = factOf(id); if (f) (tagged[f] = tagged[f] || new Set()).add(p); })));
  Object.keys(tagged).filter(f => !checked.has(f)).forEach(f => bad.push('rules tagged because: ' + f + ' (e.g. ' + [...tagged[f]][0] + ') follow from a fact no consequence checks'));
  Object.keys(C).filter(k => !list.some(c => (c.checks || []).includes('c:' + k))).forEach(k => bad.push('assertion c:' + k + ' is named by no consequence'));
  console.log('consequences: ' + (list.length - none.length) + ' of ' + list.length + ' covered by a check; ' + Object.keys(ran).length + ' assertions held; ' + none.length + ' not checkable; facts checked: ' + facts.filter(f => checked.has(f)).length + ' of ' + facts.length + ', tags on unchecked facts: ' + Object.keys(tagged).filter(f => !checked.has(f)).length);
  none.forEach(c => console.log('  not checkable (docs/root-plan.md:' + c.line + '): ' + c.text));
  bad.forEach(b => console.error('FAIL ' + b));
  if (bad.length) process.exit(1);
}
if (require.main === module) run();
module.exports = { run, consequences, C };
// @check (tools/check.js runs it in CI)
