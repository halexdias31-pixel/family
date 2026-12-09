/* @family. — 20_people.gs (3 of 8) WHO SOMEBODY IS, and what follows from that: § */
const HANDLE_SPECIAL_RE = /[.*+?^$()|[\]\\]/g; /* a handle pattern's special characters, all but {} (its {n} is filled after), said once */


/* A person may hold SEVERAL roles — a parent who also tutors, an admin who teaches. § */
/* THE ROLE CELL HOLDS EACH ROLE'S FACT WORD (owner, 3 Dec: owner, teacher, carer, child, person; should: one word, one sense);
   the old id words are read only until the job roles-words-3dec is proven (setup.gs PROVEN_), then never. */
const ROLE_BY_WORD_ = Object.fromEntries(ROLE_IDS.map(r => [norm(ROLES_.ids[r].fact), r]));
let ROLE_OLD_READ_ = null;
function roleOldRead_() {
  if (ROLE_OLD_READ_ === null) { try { ROLE_OLD_READ_ = !S(PropertiesService.getScriptProperties().getProperty('PROVEN_roles-words-3dec')); } catch (e) { ROLE_OLD_READ_ = true; } }
  return ROLE_OLD_READ_;
}
/* A FACT WORD A ROLE ONCE HAD (owner, 3 Dec: the client was "look after", which names no one; now "carer"): read until roles-carer-3dec is proven. */
const ROLE_WORD_WAS_ = { 'look after': 'client' }; // because: persons (the old cells still read until rewritten)
let ROLE_WAS_READ_ = null;
function roleWasRead_() {
  if (ROLE_WAS_READ_ === null) { try { ROLE_WAS_READ_ = !S(PropertiesService.getScriptProperties().getProperty('PROVEN_roles-carer-3dec')); } catch (e) { ROLE_WAS_READ_ = true; } }
  return ROLE_WAS_READ_;
}
/* THE OWNER'S OLD WORD (owner, 6 Dec: "keeper" became "owner"): a role cell still saying "keeper" is the admin role, read until the job
   owner-words-6dec has rewritten every such cell (its proof). Without it the live owner held no admin rank (6 Dec, 06:55: "no owner found"). */
const ROLE_FACT_WAS_ = { keeper: 'admin' }; // because: should.safe (the stored cells still read until rewritten)
const roleIdOf_ = w => ROLE_BY_WORD_[w] || (ROLE_FACT_WAS_[w] && !ROLE_BY_WORD_[w] ? ROLE_FACT_WAS_[w] : '') || (ROLE_IDS.indexOf(w) !== -1 && roleOldRead_() ? w : '') || (ROLE_WORD_WAS_[w] && !ROLE_BY_WORD_[w] && roleWasRead_() ? ROLE_WORD_WAS_[w] : '');
/* A PERSON'S ROLES FROM THEIR RELATIONS, NEVER THE CELL'S LABEL (owner, 3 Dec: relations, not roles): once the job relations-same-3dec has
   proven every row's relations give the rank its cell gave, the cell is never read again (it stays in the Ledger, unused); until then the
   job file reads it (roleCellOf_), so the switch changes nobody's permissions. because: should.private+persons */
let REL_PROVEN_ = null;
function relationsProven_() {
  if (REL_PROVEN_ === null) { try { REL_PROVEN_ = !!S(PropertiesService.getScriptProperties().getProperty('PROVEN_relations-same-3dec')); } catch (e) { REL_PROVEN_ = false; } }
  return REL_PROVEN_;
}
function rolesOf(row) {
  const list = relationsProven_() ? relRoles_(relationsOf_(row)) : roleCellOf_(row);
  return list.length ? list : [ROLES_.default];
}
/* A ROLE CELL AS WRITTEN: each role id as its fact word; any other word (a title) as it is. */
const roleCell_ = list => list.map(x => (ROLES_.ids[x] ? ROLES_.ids[x].fact : x)).join(', ');
/* WHO TEACHES: settings.json roleRules.teaches. because: should.once */
/* A RULE OF WHO MAY, AS DATA (settings.json roleRules): true when the row meets any of its terms, a role held or a permission word it may. */
function ruleHolds_(name, r) {
  const R = (SHARED_SETTINGS.roleRules || {})[name];
  if (!R) throw new Error('no role rule called ' + name);
  return !!r && ruleTerm_(R, r);
}
/* ONE TERM: any / all of terms, not a term, a role, a permission word, a field's value, or another rule. */
function ruleTerm_(t, r) {
  if (t.any) return t.any.some(x => ruleTerm_(x, r));
  if (t.all) return t.all.every(x => ruleTerm_(x, r));
  if (t.not) return !ruleTerm_(t.not, r);
  if (t.role) return hasRole(r, t.role);
  if (t.may) return whoMay_(r, t.may);
  if (t.field) return norm(r[t.field]) === norm(t.is);
  if (t.rule) return ruleHolds_(t.rule, r);
  throw new Error('a role rule term with nothing to ask: ' + JSON.stringify(t));
}
const teaches_ = r => ruleHolds_('teaches', r);
function hasRole(row, want) { return rolesOf(row).indexOf(norm(want)) !== -1; }
/* WHO ARE YOU (who-1): one row, ONE QUESTION, as the site's `may_` (data-who.js). No row = a guest. */
/* The fixed words are settings.json `roles.may` by the shared `mayWord_`; else PERMISSIONS (permissions.json). */
function whoMay_(row, what) {
  const role = !row ? ROLES_.guest.tier : rankTier_(rankOf(row));
  const fixed = mayWord_(what, role, rankOf(row), what === 'owner' && !!row && !!S(row.email) && norm(row.email) === norm(ownerEmail_()));
  if (fixed !== undefined) return fixed;
  return Object.prototype.hasOwnProperty.call(PERMISSIONS, what) && PERMISSIONS[what].indexOf(role) !== -1;
}
/* Which role the site should treat as their MAIN one when it has to pick just one — the most
   privileged they hold, so an admin who is also a parent gets the admin view. */
function mainRole(row) {
  const r = rolesOf(row);
  return ROLE_IDS.find(x => r.indexOf(x) !== -1) || ROLES_.default;
}

/* The other half of that cell: § */
function titlesOf(row) {
  return rolesOf(row).map(x => ROLE_TITLES[x]).filter(Boolean);
}


/* A TUTOR WHO TICKED THE BOX AND HAS NOT BEEN SAID YES TO — see `LISTED_PENDING`. An admin is never
   pending: they are the person who says yes, so their own tick is its own approval. */
function tutorPending_(row) { return ruleHolds_('tutorPending', row); } /* settings.json roleRules.tutorPending */

/* ---------- ONE RANK PER ACCOUNT (400): Student < Client < Staff < Admin, each holding everything below ----------
   Read from the `role` cell, so old rows keep working (docs/accounts.md). A pending tutor keeps their other rank. */
/* because: word:shows (who may see and do what) */
function rankOf(row) {
  if (!row) return '';
  const held = rolesOf(row).map(roleWord_), pending = norm(row.listed) === norm(LISTED_PENDING);
  const id = ROLE_IDS.find(x => held.indexOf(x) !== -1 && !(ROLES_.ids[x].pending && pending)) || ROLES_.default;
  return ROLES_.ids[id].rank;
}
/* AT LEAST THIS RANK — the one comparison every gate asks. */
/* because: word:shows (who may see and do what) */
function rankAtLeast_(row, want) { return RANKS.indexOf(rankOf(row)) >= RANKS.indexOf(want) && !!row; }

/* ---------- WHAT A PERSON IS ALLOWED TO ACT AS, WHICH IS NOT ALWAYS WHAT THE CELL SAYS § */
function actingRole_(row) {
  const r = rolesOf(row).filter(x => !(ROLES_.ids[x] && ROLES_.ids[x].pending && tutorPending_(row)));
  if (!r.length) return ROLE_IDS[ROLE_IDS.length - 1];
  return ROLE_IDS.find(x => r.indexOf(x) !== -1) || ROLES_.default;
}


/* Find a person by ID FIRST, then by name. § */
function findPerson(nameOrId, altId) {
  const rows = readKind_('person').rows;
  /* The id, if one was passed and it is an id rather than something else handed in by mistake —
     a caller that passes the whole tab object as the second argument must not have it stringified
     into a search term. */
  const alt = (altId && typeof altId !== 'object') ? key(altId) : '';
  if (alt) {
    const byAlt = rows.find(r => key(pidOf_(r)) === alt);
    if (byAlt) return byAlt;
  }
  const want = key(nameOrId);
  if (!want) return null;
  // An exact id match wins outright.
  const byId = rows.find(r => key(pidOf_(r)) === want);
  if (byId) return byId;
  /* ---------- AND AN E-MAIL ADDRESS, MATCHED AS AN ADDRESS RATHER THAN AS A NAME § */
  const mail = norm(nameOrId);
  return rows.find(r =>
    key(firstNameOf_(r) + ' ' + lastNameOf_(r)) === want ||
    key(r.handle) === want ||
    (mail.indexOf('@') !== -1 && norm(r.email) === mail))
    /* AN OLD HANDLE STILL FINDS ITS PERSON — a renamed first name moves the handle, never the links to it. */
    || rows.find(r => handleWasOf_(r).split(',').some(w => key(w) === want)) || null;
}

/* AN E-MAIL ADDRESS THAT ALREADY ANSWERS TO SOMEBODY ELSE. § */
function emailRefusal_(want, me) {
  const mail = norm(want);
  if (!mail) return '';                       // clearing your address is not taking anybody's
  const mine = me ? key(pidOf_(me)) : '';
  const clash = readKind_('person').rows.some(r => {
    if (mine && key(pidOf_(r)) === mine) return false;      // your own row is not a clash
    return !!norm(r.email) && norm(r.email) === mail;
  });
  return clash ? 'That e-mail address is already on another account.' : '';
}

/* ONE FUNCTION THAT SAYS WHY A HANDLE IS REFUSED, OR NOTHING AT ALL. § */

/* WHAT A HANDLE MEANS RATHER THAN HOW IT IS SPELLED: handleFold_ and HANDLE_SHAPE are js/form.js's (js/shared.js). */

/**
 * Why `want` may not be this person's handle — '' when it may.
 * `me` is their row, so their own cells are not counted as a clash.
 */
function handleTrouble_(want, me, wordsOnly) {
  /* ---------- TWO FORMS, AND WHICH ONE EACH LINE BELOW USES IS THE WHOLE OF IT § */
  const shown = String(want == null ? '' : want).trim();
  const raw = shown.toLowerCase();
  if (!raw) return 'Type the name you want.';
  if (!HANDLE_SHAPE.test(raw)) {
    return text_('handle-shape');
  }

  const folded = handleFold_(raw);

  if (HANDLE_RESERVED.indexOf(raw) !== -1 || HANDLE_RESERVED.indexOf(folded) !== -1) {
    return '"' + shown + '" is kept for the school\'s own accounts.';
  }

  /* THE ALLOW LIST IS CHECKED FIRST, or `analysis` never gets the chance. § */
  /* ---------- AND THE FIRST VERSION OF THIS LINE LET EVERY BANNED WORD THROUGH § */
  const innocent = Object.keys(HANDLE_ALLOWED).some(w =>
    folded === w || folded.startsWith(w) || folded.endsWith(w));
  if (!innocent) {
    for (let i = 0; i < HANDLE_BLOCKED.length; i++) {
      if (folded.indexOf(HANDLE_BLOCKED[i]) !== -1) {
        /* THE WORD IS NOT QUOTED BACK. Naming it is repeating it, on a site children read, and the
           person typing it already knows which one it was. */
        return 'That handle has a word in it we do not allow. Pick another.';
      }
    }
  }

  if (wordsOnly) return '';
  /* ---------- TAKEN, AND AGAINST ALL THREE COLUMNS § */
  /* ---------- AND AGAINST EVERY HANDLE SOMEBODY ELSE USED TO HAVE (342) § */
  const mine = me ? key(pidOf_(me)) : '';
  const clash = readKind_('person').rows.some(r => {
    if (mine && key(pidOf_(r)) === mine) return false;       // your own row is not a clash
    return key(r.handle) === key(raw)
        || key(firstNameOf_(r) + ' ' + lastNameOf_(r)) === key(raw)
        || handleWasOf_(r).split(',').some(w => key(w) === key(raw));
  });
  if (clash) return '"' + shown + '" is taken.';

  /* ---------- AND NO MONTH, WHICH THERE USED TO BE § */
  return '';
}

/* ---------- A HANDLE IS A TEMPLATE ANYBODY CAN WORK OUT FOR THEMSELVES (docs/history/364) */
/* First two and last two letters of the first name, even overlapping, and the year joined: "fiey2026" (owner, 13 Nov). A clash adds
   a counter ("fiey20262"); earliest joiner first. No surname, no birthday, nothing random. */
const HANDLE_NO_LETTER = 'x';

/* THE OLD SHAPES (342) are read, never made: an old handle is a sign-in alias in `handle_was`, and
   `handleAnswers_` still spells a long first name out in one. */
const HANDLE_ADJ = ['kind', 'brave', 'honest', 'patient', 'gentle', 'loyal', 'humble', 'wise',
                    'fair', 'caring', 'cheerful', 'hopeful', 'generous', 'grateful', 'faithful',
                    'joyful', 'calm', 'steady', 'true', 'careful', 'polite', 'helpful', 'bold',
                    'sincere', 'modest', 'noble', 'diligent', 'earnest', 'upright', 'valiant'];
const HANDLE_FIRST_MAX = 9;
const HANDLE_FALLBACK = 'friend';
const HANDLE_TAIL_MIN = 10, HANDLE_TAIL_MAX = 99;
/* EVERY ORDER OF THE THREE PARTS THAT STARTS WITH A LETTER (a handle never starts with its number), worked out, never listed. because: word:derive (least work: code does it, not a person) */
const HANDLE_PARTS = KIND_PAGES.person.groups.handleParts;
const HANDLE_ORDERS = HANDLE_PARTS.flatMap(a => HANDLE_PARTS.filter(b => b !== a).map(b => [a, b, HANDLE_PARTS.find(c => c !== a && c !== b)]))
  .filter(o => o[0] !== 'nn');

/* LETTERS NFKD DOES NOT TAKE APART — a stroke or a ligature is not an accent, so `Ł` stays `Ł` and its
   initial would otherwise be lost. The common ones, folded by hand. */
const HANDLE_KID_FOLD = { 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'þ': 't', 'æ': 'a', 'œ': 'o', 'ß': 's', 'ı': 'i' };

/** The first-name part of a handle: lower-case ASCII letters and digits, starting with a letter,
    at most `HANDLE_FIRST_MAX` long. '' when nothing usable is left. */
function handleFirst_(first) {
  return String(first == null ? '' : first).toLowerCase()
    .replace(/[^a-z0-9]/g, '').replace(/^[0-9]+/, '').slice(0, HANDLE_FIRST_MAX);
}

/* The pieces of a handle in the generated shape — `{ head, word, tail, order }` — or null. § */
function handleParts_(h, first) {
  const s = String(h == null ? '' : h);
  if (!s || (s.match(/_/g) || []).length > 1) return null;
  const heads = [handleFirst_(first), HANDLE_FALLBACK].filter(Boolean);
  const part = { first: '(' + heads.join('|') + ')', virtue: '(' + HANDLE_ADJ.join('|') + ')',
                 nn: '(\\d{2})' };
  const orders = HANDLE_ORDERS.concat([['first', 'virtue']]);
  for (let i = 0; i < orders.length; i++) {
    const m = s.match(new RegExp('^' + orders[i].map(p => part[p]).join('_?') + '$'));
    if (!m) continue;
    const got = { head: '', word: '', tail: '', order: orders[i].join('-') };
    orders[i].forEach((p, j) => {
      if (p === 'first') got.head = m[j + 1];
      else if (p === 'virtue') got.word = m[j + 1];
      else got.tail = m[j + 1];
    });
    if (got.tail && (+got.tail < HANDLE_TAIL_MIN || +got.tail > HANDLE_TAIL_MAX)) continue;
    return got;
  }
  return null;
}


/* A NAME'S LETTERS folded to a–z (accents off, `HANDLE_KID_FOLD` for the ones NFKD keeps), in order. */
function handleLetters_(v) {
  return Array.from(String(v == null ? '' : v).toLowerCase()).map(c => {
    try { c = c.normalize('NFKD').charAt(0); } catch (err) { /* an engine without normalize keeps the raw letter */ }
    c = HANDLE_KID_FOLD[c] || c;
    return /^[a-z]$/.test(c) ? c : '';
  }).join('');
}

/* WHERE A PERSON FIRST SHOWS UP when their row has no joined_on: every tab whose columns (SCHEMA, kinds.json ledger) name a person and a
   date, [tab, its person columns, its dated columns]; a row marks each person it names at each of its dates. Derived, not listed.
   because: world (a thing on a row was there at the row's time) + should (least work: said once, in the schema) */
const HANDLE_ACTIVITY = Object.keys(SCHEMA).filter(t => t !== 'people').map(t => [t,
  SCHEMA[t].filter(c => /^(person|parent|child)_id$/.test(c)), SCHEMA[t].filter(c => /_(at|on)$|^at$/.test(c))])
  .filter(x => x[1].length && x[2].length);

/* EACH PERSON'S EARLIEST RECORDED ACTIVITY, `{ person_id: Date }` — their own dated cells and every tab above. A missing tab is skipped. */
function handleFirstSeen_(rows) {
  const out = {};
  const see = (id, v) => {
    const d = S(id) && v ? sheetDate(v) : null;
    if (d && (!out[S(id)] || d < out[S(id)])) out[S(id)] = d;
  };
  (rows || []).forEach(r => [colName_('handleChangedAt'), colName_('agreementSignedAt')].forEach(c => see(r[colName_('personId')], r[c])));
  HANDLE_ACTIVITY.forEach(([tab, idCols, dateCols]) => {
    if (!TAB[tab]) return;
    try { (read(TAB[tab]).rows || []).forEach(x => idCols.forEach(i => dateCols.forEach(c => see(x[i], x[c])))); } catch (err) { /* a missing tab adds no dates */ }
  });
  return out;
}

/* WHEN THEY JOINED, as a Date, and where it came from: joined_on, else first activity (`seen`), else now. */
function handleJoined_(r, seen) {
  const own = r && S(r[colName_('joinedOn')]) ? sheetDate(r[colName_('joinedOn')]) : null;
  if (own) return { when: own, from: colName_('joinedOn') };
  const act = seen && r && seen[pidOf_(r)];
  if (act) return { when: act, from: 'activity' };
  return { when: new Date(), from: 'now' };
}

/* THE STEM (owner, 13 Nov): first two + last two letters of the first name, overlap and all (`fiey`, `alli`, `jpjp`); one letter is doubled first. */
function handleStems_(r) {
  let first = handleLetters_(r && r[colName_('firstName')]) || HANDLE_NO_LETTER;
  if (first.length < 2) first += first;
  return [first.slice(0, 2) + first.slice(-2)];
}

/* The template's candidates for row `r`, in the order tried: each stem + year joined, then a counter. */
function handleCandidates_(r, seen) {
  const stems = handleStems_(r);
  const year = String(handleJoined_(r, seen).when.getFullYear());
  const out = stems.map(st => st + year);
  for (let i = 2; i <= HANDLE_TAIL_MAX; i++) out.push(stems[stems.length - 1] + year + i); // because: word:word (the site uses each word in one sense only)
  return out;
}

/* ALREADY IN THE TEMPLATE'S SHAPE for this first name (any year) — such a handle is never moved again. */
function handleInShape_(h, r) {
  if (handleLawIs_(h, r)) return true;
  const stems = handleStems_(r);
  const m = S(h).toLowerCase().match(/^([a-z]+)(\d{4})(\d*)$/);
  return !!m && stems.indexOf(m[1]) !== -1 && (!m[3] || m[1] === stems[stems.length - 1]);
}

/* THE HANDLE THE TEMPLATE GIVES ROW `r`: the first candidate `trouble(want)` does not refuse, or ''. */
function handleTemplate_(r, trouble, seen) {
  const all = handleCandidates_(r, seen);
  for (let i = 0; i < all.length; i++) if (!trouble(all[i])) return all[i];
  return '';
}

/* One handle for a person about to be written or already on the tab — `handleTrouble_` is the gate, so somebody else's handle or old handle is never given. `me` may be a draft row. */
function handleMake_(me, seen) {
  return handleLaw_(me || {}, want => handleTrouble_(want, me && me[colName_('personId')] ? me : null), seen);
}

/* ---------- THE USERNAME FORMAT IS ONE REPLACEABLE CONFIG (owner chose 16 Nov: first name + surname initial + year joined, e.g. SamD2026). */
/* `pattern` names its parts: {First} the first name, {Pick} one of `picks` (drawn among those still free), {Year} the year joined; */
/* `counter` is added when every pick is taken ({n} = 2, 3…). Change only this object to change every new username and the admin's rename. */
const HANDLE_FORMAT = { pattern: '{First}{Initial}{Year}', picks: [], counter: '-{n}' };
/* {Initial} is the surname's first letter, capital; none when there is no surname. */
const handleLawInitial_ = r => (handleLetters_(r && r[colName_('lastName')]).charAt(0) || '').toUpperCase();
const HANDLE_LAW_FIRST_MAX = 12;
function handleLawFirst_(r) {
  const l = handleLetters_(r && r[colName_('firstName')]).slice(0, HANDLE_LAW_FIRST_MAX) || HANDLE_FALLBACK;
  return l.charAt(0).toUpperCase() + l.slice(1);
}
/* THE FORMAT AS A MATCHER, so a username already in it is never moved by the old template's migrations. */
const handleLawRe_ = () => new RegExp('^' + HANDLE_FORMAT.pattern.replace(HANDLE_SPECIAL_RE, '\\$&')
  .replace('{First}', '([A-Z][a-z]*)').replace('{Pick}', '(?:' + (HANDLE_FORMAT.picks.join('|') || 'x') + ')').replace('{Initial}', '[A-Z]?').replace('{Year}', '\\d{4}')
  + '(?:' + HANDLE_FORMAT.counter.replace(HANDLE_SPECIAL_RE, '\\$&').replace('{n}', '\\d+') + ')?$');
/* `taken(h)` says a candidate is not free; `pick(n)` draws 0..n-1 (Math.random for a joiner, seeded for the admin's rename). */
function handleLaw_(r, taken, seen, pick) {
  const draw = pick || (n => Math.floor(Math.random() * n));
  const F = HANDLE_FORMAT, stem = handleLawFirst_(r), initial = handleLawInitial_(r), year = String(handleJoined_(r, seen).when.getFullYear());
  const picks = F.pattern.indexOf('{Pick}') !== -1 && F.picks.length ? F.picks : [''];
  for (let n = 1; n <= HANDLE_TAIL_MAX; n++) { // because: word:word (the site uses each word in one sense only)
    const free = picks.map(c => F.pattern.replace('{First}', stem).replace('{Pick}', c).replace('{Initial}', initial).replace('{Year}', year)
      + (n > 1 ? F.counter.replace('{n}', String(n)) : '')).filter(h => !taken(h));
    if (free.length) return free[Math.min(free.length - 1, draw(free.length))];
  }
  return '';
}
/* ALREADY THE LAW for this first name (any colour, year or counter). */
function handleLawIs_(h, r) {
  const esc = reEsc_;
  const F = HANDLE_FORMAT, stem = esc(handleLawFirst_(r));
  const re = new RegExp('^' + esc(F.pattern).replace('\\{First\\}', stem).replace('\\{Pick\\}', '(?:' + (F.picks.map(esc).join('|') || 'x') + ')')
    .replace('\\{Initial\\}', '[A-Z]?').replace('\\{Year\\}', '\\d{4}') + '(?:' + esc(F.counter).replace('\\{n\\}', '\\d+') + ')?$');
  return re.test(S(h));
}

/* THE THREE COLUMNS A HANDLE MOVE NEEDS, the ones `t` lacks: one list for the follow and the rename. */
function handleColsLacking_(t) {
  return ['handle', colName_('handleWas'), colName_('handleChangedAt')].filter(c => !t || !t.headers || t.headers.indexOf(c) === -1);
}

/* THE HANDLE FOLLOWS THE FIRST NAME (one rule): the cells a changed `first` on row `r` also writes, {} when it already fits. The old handle goes to handle_was and still signs in. */
function handleFollow_(t, r, first) {
  if (!t || !t.headers || !r || handleColsLacking_(t).length) return {};
  const draft = Object.assign({}, r, { first_name: first });
  const has = S(r.handle);
  if (!S(first) || key(first) === key(firstNameOf_(r)) || (has && handleInShape_(has, draft))) return {};
  const made = handleLawRe_().test(has) ? handleLaw_(draft, want => handleTrouble_(want, r), null)
    : handleTemplate_(draft, want => handleTrouble_(want, r), null);
  if (!made || key(made) === key(has)) return {};
  const out = { handle: made, handle_changed_at: new Date() };
  if (has) out[colName_('handleWas')] = handleWasWith_(r[colName_('handleWas')], has);
  return out;
}

/* ---------- THE ROWS AN OLD HANDLE STILL SIGNS IN (342) § */
/* EACH ENTRY ANSWERS AS A CURRENT HANDLE DOES (`handleAnswers_`) — exactly, or with a long first name spelled out where the handle keeps nine letters of it. § */
function handleWasRows_(rows, typed) {
  const want = key(typed);
  if (!want) return [];
  return (rows || []).filter(r => handleWasOf_(r).split(',').some(w => handleAnswers_(w, r[colName_('firstName')], want)));
}
/* THE ENTRY AS IT IS STORED — what the reply says the child used to be, not what they typed. */
function handleWasEntry_(r, typed) {
  const want = key(typed);
  return handleWasOf_(r).split(',').map(w => w.trim())
    .find(w => w && handleAnswers_(w, r && r[colName_('firstName')], want)) || '';
}

/* ---------- THE ROWS A TYPED HANDLE IS, FOR SIGNING IN AND FOR A FORGOTTEN PIN § */
/* identityRows_ (refactor S2): THE ONE IDENTITY LOOKUP — what was typed is a handle (a leading `@` dropped) or an email,
   answered from the people rows. A current handle wins over an old one (342); an email matches the row's address.
   Returns { rows, by: 'handle'|'email', old } — `old` true when only a handle somebody had before answered. */
function identityRows_(rows, typed) {
  const m = norm(typed).replace(/^@+/, '');
  if (!m) return { rows: [], by: 'handle', old: false };
  if (m.indexOf('@') !== -1) return { rows: (rows || []).filter(x => norm(x.email) === m), by: 'email', old: false };
  const now = handleRows_(rows, typed);
  if (now.length) return { rows: now, by: 'handle', old: false };
  const was = handleWasRows_(rows, typed);
  return { rows: was, by: 'handle', old: was.length > 0 };
}
function handleRows_(rows, typed) {
  const want = key(typed);
  if (!want) return [];
  return (rows || []).filter(r => handleAnswers_(r.handle, r[colName_('firstName')], want));
}
/* ONE HANDLE AGAINST WHAT WAS TYPED (`want`, already through `key`), for somebody called `first`: § */
function handleAnswers_(h, first, want) {
  const have = key(h);
  if (!have || !want) return false;
  if (have === want) return true;
  const cut = handleFirst_(first);
  const whole = String(first == null ? '' : first).toLowerCase()
    .replace(/[^a-z0-9]/g, '').replace(/^[0-9]+/, '');
  if (!cut || whole.length <= cut.length || !handleParts_(h, first)) return false;
  return have.replace(cut, whole) === want;
}

/* `handleBareFree_` WAS HERE. § */

/* `handle_was` with `was` added at the front: § */
function handleWasWith_(cell, was) {
  const list = String(cell == null ? '' : cell).split(',').map(x => x.trim()).filter(Boolean);
  const w = String(was == null ? '' : was).trim();
  if (w && (!list.length || key(list[0]) !== key(w))) list.unshift(w);
  return list.join(', ');
}

/* AND WHAT A TUTOR CHARGES MOVES ONCE A MONTH, ALL FOUR FIELDS TOGETHER. § */
function pricingMoved_(me, fields) {
  if (!me || !fields) return [];
  /* `N` ON BOTH SIDES, so `'4'` off a form and `4` off a sheet are the same answer. All four of these
     are numbers — two counts and two money figures — and a string compare would refuse every save. */
  return PRICING_FIELDS.filter(f => Object.prototype.hasOwnProperty.call(fields, f)
                                 && N(fields[f]) !== N(me[f]));
}

/* A CHANGE IS A PRICE THAT HAD A VALUE: a new tutor filling their blank rate, then their class size, is setting up, not changing (1150). */
function pricingChanged_(me, fields) {
  return pricingMoved_(me, fields).filter(f => S(me[f]) !== '');
}

function pricingRefusal_(me, fields, isAdmin) {
  if (!me) return '';
  if (!pricingMoved_(me, fields).length) return '';   // nothing moved: not a change at all
  /* TWO SHAPES THE PRICE CANNOT USE, refused for an admin too. § */
  const got = f => Object.prototype.hasOwnProperty.call(fields, f) ? fields[f] : me[f];
  /* A RATE THAT IS NOT A PRICE (405): a word or a minus; no upper cap (because: owner). Blank stays allowed — it is the open rate. */
  const rate = S(got(colName_('ratePerHour')));
  if (rate !== '' && !(/^\d*\.?\d+$/.test(rate) && Number(rate) > 0)) {
    return 'The rate is pounds an hour, more than 0 — "' + rate.slice(0, TAG_MAX) + '" is not one.'; // because: should.now (a refused value only as long as a person needs)
  }
  const seat = S(got(colName_('extraSeatRate')));
  if (seat !== '' && !(N(seat) >= 0 && N(seat) <= SEAT_RATE_MAX && !isNaN(Number(seat)))) {
    /* "THE" RATE, NOT "YOUR" RATE: an admin on somebody else's row is told this too (the review of 345). */
    return 'An extra seat costs at most what the first student does — as a share of the rate, 0 to ' + SEAT_RATE_MAX
         + ', where 0.5 is half the rate for each extra student.';
  }
  const lo = S(got(colName_('minStudents'))), hi = S(got(colName_('maxStudents')));
  if (lo !== '' && hi !== '' && N(lo) > N(hi)) {
    return 'The fewest students (' + lo + ') is more than the most (' + hi + ').';
  }
  /* AN ADMIN FIXING A TUTOR'S RATE OR CAP IS THE REMEDY RATHER THAN THE THING BEING BRAKED — the
     same exemption, for the same reason, the handle cooldown had while there was one. */
  if (isAdmin || !pricingChanged_(me, fields).length) return '';
  /* ONE DATE AND NO COUNTER: the rule is "has a month passed", and a row that has never changed has
     no cell and is free. */
  const last = sheetDate(me[colName_('pricingChangedAt')]);
  if (!last) return '';
  const next = new Date(last.getTime() + PRICING_COOLDOWN_DAYS * 864e5);
  if (next <= new Date()) return '';
  /* WHAT IT SAYS IS THE GROUP, NOT THE FIELD THAT HAPPENED TO MOVE. Naming one of the four would
     read as an invitation to change the other three, which is exactly what one clock refuses. */
  return 'You changed what you charge and the class sizes you take on ' + fmtDate(last)
       + '. You can change them again on ' + fmtDate(next) + '.';
}

/* A MANAGER IS ANOTHER TUTOR OR THE ADMIN, BY PERSON ID, NEVER YOURSELF; blank is the admin. Loops are cut by `chainShares_`. */
function managerRefusal_(me, asked) {
  if (!me || !asked || !Object.prototype.hasOwnProperty.call(asked, MANAGER_FIELD)) return '';
  const want = S(asked[MANAGER_FIELD]);
  if (!want || want === S(me[MANAGER_FIELD])) return '';
  if (key(want) === key(pidOf_(me))) return 'You cannot be your own manager.';
  const row = readKind_('person').rows.find(r => key(pidOf_(r)) === key(want));
  if (!teaches_(row)) return 'Your manager has to be one of the tutors.';
  return '';
}

/* THE AGES A TUTOR TEACHES — ONE READER, AND A REFUSAL ASKED BEFORE ANYTHING IS WRITTEN. § */
function ageRefusal_(me, asked) {
  if (!me || !asked) return '';
  const has = f => Object.prototype.hasOwnProperty.call(asked, f);
  const moved = AGE_FIELDS.filter(f => has(f) && S(asked[f]) !== S(me[f]));
  if (!moved.length) return '';
  const end = f => f === colName_('ageMin') ? 'youngest' : 'oldest';
  const off = moved.find(f => S(asked[f]) !== '' && !AGE_OPTIONS.some(o => norm(o) === norm(asked[f])));
  if (off) {
    return 'The ' + end(off) + ' age has to be one from the list — ' + AGE_OPTIONS[0] + ' to '
         + AGE_OPTIONS[AGE_OPTIONS.length - 2] + ', or ' + AGE_OPTIONS[AGE_OPTIONS.length - 1]
         + '.';
  }
  const got = f => has(f) ? asked[f] : me[f];
  const lo = ageRank_(got(colName_('ageMin'))), hi = ageRank_(got(colName_('ageMax')));
  if (lo != null && hi != null && !isNaN(lo) && !isNaN(hi) && lo > hi) {
    return 'The youngest age you teach (' + ageOut_(got(colName_('ageMin'))) + ') is older than the oldest ('
         + ageOut_(got(colName_('ageMax'))) + ').';
  }
  return '';
}


/* ---------- HOW LONG A SESSION IS — `ageRefusal_`'S RULE FOR THE OTHER RANGE ON THE CARD § */
/* because: world (a session's hours are a number) */
function hoursRank_(v) {
  const s = S(v);
  if (!s) return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
function hoursRefusal_(me, asked) {
  if (!me || !asked) return '';
  const has = f => Object.prototype.hasOwnProperty.call(asked, f);
  const moved = LESSON_FIELDS.filter(f => has(f) && S(asked[f]) !== S(me[f]));
  if (!moved.length) return '';
  const end = f => f === colName_('minHours') ? 'shortest' : 'longest';
  const off = moved.find(f => S(asked[f]) !== '' && LESSON_OPTIONS.indexOf(S(asked[f])) === -1);
  if (off) {
    return 'The ' + end(off) + ' session has to be a whole number of hours from ' + LESSON_OPTIONS[0] + ' to '
         + LESSON_OPTIONS[LESSON_OPTIONS.length - 1] + '.';
  }
  const got = f => has(f) ? asked[f] : me[f];
  const lo = hoursRank_(got(colName_('minHours'))), hi = hoursRank_(got(colName_('maxHours')));
  const low = lo == null ? 1 : lo;
  if (hi != null && !isNaN(low) && !isNaN(hi) && low > hi) {
    return 'The shortest session (' + low + ' ' + plural_(low, 'hour') + ') is longer than the longest ('
         + hi + ' ' + plural_(hi, 'hour') + ').';
  }
  return '';
}

/** Every row that answers to this name — so a collision can be SEEN rather than silently resolved. */
function peopleNamed(name) {
  const want = key(name);
  if (!want) return [];
  return readKind_('person').rows.filter(r =>
    key(pidOf_(r)) === want ||
    key(firstNameOf_(r) + ' ' + lastNameOf_(r)) === want ||
    key(r.handle) === want ||
    handleWasOf_(r).split(',').some(w => key(w) === want));
}

/** Give every row a permanent id. Rows that predate this have none, which is how they were
    identified by name in the first place. Idempotent; never changes an id that exists. */
function ensurePersonIds_() {
  const t = readKind_('person');
  const c = t.headers.indexOf(colName_('personId'));
  if (c < 0) return 0;
  /* MOVED TO THE ITEMS TAB (kinds.json ledger.moved): the column below is not this tab's, so each row is asked through the store. */
  if (t.moved) {
    const at = Date.now();
    let made = 0;
    t.rows.forEach((r, i) => { if (!pidOf_(r)) { setCell(t, r, colName_('personId'), 'P' + at + '-' + i); made++; } });
    clearCache();
    return made;
  }
  const last = t.sheet ? t.sheet.getLastRow() : 0;
  if (last < 2) return 0;

  /* Batched for the same reason the resources are. Fifteen people is not four hundred rows, but a
     write per row is a round trip per row whatever the count, and this runs on the first request
     after every deploy now. */
  const ids = tabRows_(t.sheet, 2, last - 1, 1, c + 1);
  const stamp = Date.now();
  let added = 0;
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim()) continue;
    ids[i][0] = 'P' + stamp + '-' + i;
    added++;
  }
  if (added) tabPut_(t.sheet, 2, c + 1, ids);
  clearCache();
  return added;
}


/* `childrenOf` read the `children` cell and nothing else. It is above, reading the family tab
   first — see the note there on why two sources became one. */

/* ---------- `countTicks` WAS HERE § */

/**
 * WHAT THE BUSINESS IS CALLED.
 *
 * From the brand tab, with the obvious fallback — so the name on a post follows the one place it
 * is written down, and changing it is a cell rather than a search through the source.
 */
function brandName() {
  /* THE NAME CAME OFF THE `brand` TAB AND THAT TAB IS `data/settings/brand.json` NOW. § */
  return BRAND_NAME;
}

/** What the app calls this role. */
function toAppRole(sheetRole) {
  const r = norm(sheetRole);
  return ROLE_TO_APP[r] || r;
}

/* `toSheetRole` was here — the way back from the app's words to the sheet's, `parent` to `client`. § */


/* ---------- WHO IS RELATED TO WHOM § */
function acceptedLinks() {
  return readKind_('family_link').rows.filter(r => norm(r.state) === 'accepted');
}

/* `seedFamilies` WAS HERE. § */

/* A PARENT'S CHILDREN, FROM THE ONE PLACE THAT HOLDS THEM. § */
/* ---------- RENAMED, BECAUSE THERE WERE TWO `childrenOf` AND THIS ONE NEVER RAN § */
function childNamesOf(personRow) {
  /* BY FIRST NAME (`nameFor_`): these fill the booking form's "Which of your children?", and what is
     ticked there is written into `for_children` and read by the tutor. The owner, 10 Oct. */
  const linked = acceptedChildren(pidOf_(personRow)).map(c => nameFor_(c));
  if (linked.length) return linked;
  return typedKids_(personRow).map(k => k.shown);
}

/* ---------- THE CHILDREN A PARENT TYPED INTO THEIR OWN `children` CELL, AS THEY MAY BE SAID § */
function typedKids_(personRow) {
  return S(personRow && personRow.children).split(/[,\n]/).map(x => x.trim()).filter(Boolean).map(typed => {
    const row = peopleNamed(typed)[0];
    return { typed: typed, shown: row ? nameFor_(row) : typed.split(/\s+/)[0] };
  });
}

/* `for_children` AS IT MAY BE KEPT: each name the phone sent that is one of the booker's typed-only
   children (`typedKids_`) becomes what `childNamesOf` offers for her; the rest as sent. Empty stays
   empty — a booking for yourself. */

/** The children who accepted this parent. */
function acceptedChildren(personId) {
  const ids = acceptedLinks().filter(r => parentIdOf_(r) === S(personId)).map(r => childIdOf_(r));
  return ids.map(id => findPerson(id)).filter(Boolean);
}

/** The parents this child accepted. */
function acceptedParents(personId) {
  const ids = acceptedLinks().filter(r => childIdOf_(r) === S(personId)).map(r => parentIdOf_(r));
  return ids.map(id => findPerson(id)).filter(Boolean);
}

/** Everyone who shares a parent with this child — themselves excluded. */
function siblingsOf(personId) {
  const parents = acceptedLinks().filter(r => childIdOf_(r) === S(personId)).map(r => parentIdOf_(r));
  const ids = [...new Set(acceptedLinks()
    .filter(r => parents.indexOf(parentIdOf_(r)) !== -1 && childIdOf_(r) !== S(personId))
    .map(r => childIdOf_(r)))];
  return ids.map(id => findPerson(id)).filter(Boolean);
}

/* ---------- WHO A SIGNED-IN PERSON MAY SEE (386; one set rule, owner 3 Dec): a person's record is in the set of each person who shares a
   lesson's set with them, from relations alone, never a rank: themself; the children they look after; in each booked lesson, its teachers see
   its learners and their carers, and its learners and their carers see its teachers. null is no rule: nobody signed in, or the owner (in
   every set). Otherwise a set of ids. because: should.private */
function seesWhom_(me) {
  if (!me || !pidOf_(me)) return null;
  if (whoMay_(me, 'admin')) return null;
  const meId = pidOf_(me), ids = {}, has = rows => rows.some(r => pidOf_(r) === meId);
  const put = rows => rows.forEach(r => { if (r && pidOf_(r)) ids[pidOf_(r)] = true; });
  ids[meId] = true;
  put(childrenOf(meId));
  bookedCircles_().forEach(ring => {
    if (has(ring.teach)) { put(ring.learn); put(ring.kin); }
    if (has(ring.learn) || has(ring.kin)) put(ring.teach);
  });
  return ids;
}
/* EVERY LIVE BOOKING AS PEOPLE: its tutors, the students it is for, and those students' parents. A parent's booking is for the children it names, or all of them. */
function bookedCircles_() {
  let jobs = [];
  try { jobs = readKind_('booking').rows; } catch (err) { return []; }
  const out = [];
  jobs.forEach(j => {
    const jobId = jobIdOf_(j) || String(j._row);
    let ps = [];
    try { ps = participantsOf(jobId); } catch (err) { ps = []; }
    const tutors = ps.filter(p => p.seat === 'tutor').map(p => findPerson(p.name)).filter(Boolean);
    if (!tutors.length) return;
    const named = S(j[colName_('forChildren')]).split(/[,\n]/).map(x => key(x.trim())).filter(Boolean);
    const children = [], families = [];
    ps.filter(p => p.seat === 'client').map(p => findPerson(p.name)).filter(Boolean).forEach(c => {
      if (isChild_(c)) { children.push(c); return; }
      families.push(c);
      const kids = childrenOf(pidOf_(c));
      const mine = kids.filter(k => named.some(n => n === key(kidFirst_(k)) || n === key(personDisplayName(k)) || n === key(k.handle)));
      (named.length ? mine : kids).forEach(k => children.push(k));
    });
    children.forEach(st => acceptedParents(pidOf_(st)).forEach(pr => { if (families.indexOf(pr) === -1) families.push(pr); }));
    out.push({ jobId, teach: tutors, learn: children, kin: families });
  });
  return out;
}
/* MAY THIS VIEWER SEE THIS PERSON — in their set, or an admin (whoever they talk to is the person responsible for the site). */
function seesPerson_(vis, row) {
  if (!vis) return true;
  if (!row) return false;
  if (vis[pidOf_(row)]) return true;
  return rankOf(row) === 'admin';
}

/* THE CHILDREN ON SOMEBODY'S ACCOUNT. § */
function childrenOf(parentId) {
  const ids = [...new Set(acceptedLinks()
    .filter(r => parentIdOf_(r) === S(parentId))
    .map(r => childIdOf_(r)))];
  return ids.map(id => findPerson(id)).filter(Boolean);
}

/* FIRST AND LAST, AND NOTHING ELSE. `full_name` was the same fact typed a third time and the people
   tab's redesign dropped it — see `SCHEMA.people`. */
function personDisplayName(r) {
  return (firstNameOf_(r) + ' ' + lastNameOf_(r)).trim();
}

/* A CHILD IS CALLED BY THEIR FIRST NAME — TO EVERYBODY, IN EVERYTHING THE SERVER SAYS THE OWNER, 10 OCT: § */
/* ---------- WHO THE NET IS WORKING FOR (342) § */
function netViewerSet_(row) {
  if (!row) { NET_VIEWER_ = null; return NET_VIEWER_; }
  /* BY THE ONE RULE (roles.js viewerOf_): who they are to what they are sent. */
  const admin = whoMay_(row, 'admin'), child = isChild_(row);
  const vw = viewerOf_({ owner: admin, teaches: hasRole(row, 'tutor'), child, noMoney: moneyBarred_(row) });
  NET_VIEWER_ = { id: key(pidOf_(row)), admin, child, noMoney: vw.noMoney, see: vw.see };
  return NET_VIEWER_;
}

/* ---------- NO PRICE REACHES A CHILD (398) — the owner, 23 Oct: "Kids' profiles shouldn't be able to see tutors' prices." */
/* Every reply meets it in `jsonOut`, and the kept doGet body before it is kept. A key here is emptied
   wherever it sits (an array to [], an object to {}, a figure deleted), so every `|| []` still holds. */
const KID_PRICE_KEYS = KIND_PAGES.booking.groups.kidPriceKeys;
/* THE CONFIG ROWS THAT PRICE A BOOKING — config.vars reaches every phone (`configPublic_`). */
const KID_PRICE_VARS = KIND_PAGES.booking.groups.kidPriceVars;
/* WHAT A CHILD IS TOLD INSTEAD OF A PRICE, by a refused action and by the phone (`KID_ASK_PARENT`, core.js). */
const KID_ASK_PARENT = 'A parent books and pays for sessions — ask yours to book this one. Nothing was booked.';
/* THE ACTIONS THAT SPEND MONEY are those whose kinds.json `posts` `roles` name member and not child (`permChildDenied_`). */

function netViewerIsChild_() { return !!(NET_VIEWER_ && NET_VIEWER_.child); }
/* NO PRICE TO ONE NOT KNOWN TO BE AN ADULT (moneyBarred_); a child is never known to be one, and nor is nobody signed in (owner, 5 Dec:
   prices reach only signed-in adults). because: owner+persons */
function netViewerNoMoney_() { return !NET_VIEWER_ || !!(NET_VIEWER_.child || NET_VIEWER_.noMoney); }

/* EVERY REPLY THROUGH THE ONE NET (Mark 2, 38): the doors (core.gs jsonOut, doget.gs getKeepAndSend_ and freshFor_) call this and nothing else,
   so what one viewer is sent is filtered once, by the one rule: no child's surname, no price to one not known to be an adult. */
function viewerNet_(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  try { kidNamesOff_(obj); } catch (err) { /* a strip that finds nothing to strip leaves the payload as it is */ }
  try { kidPricesOff_(obj); } catch (err) { /* a strip that finds nothing to strip leaves the payload as it is */ }
  return obj;
}
function kidPricesOff_(obj) {
  if (!netViewerNoMoney_() || !obj || typeof obj !== 'object') return obj;
  const walk = o => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    Object.keys(o).forEach(k => {
      const v = o[k];
      if (KID_PRICE_KEYS.indexOf(k) !== -1) {
        if (Array.isArray(v)) o[k] = [];
        else if (v && typeof v === 'object') o[k] = {};
        else delete o[k];
        return;
      }
      /* HER OWN SETTINGS STAY WHOLE (sign-in reply, myProfile): a form opened without a field writes it back blank on Save. */
      if (k === 'profile' && NET_VIEWER_ && key(o.personId) === NET_VIEWER_.id) return;
      /* A VENUE'S `+£15/h` IS A TAG, so a tag with a pound sign goes. */
      if (k === 'tags' && Array.isArray(v)) { o[k] = v.filter(t => !/£/.test(String(t))); return; }
      if (k === 'vars' && v && typeof v === 'object') KID_PRICE_VARS.forEach(x => { delete v[x]; });
      walk(v);
    });
  };
  walk(obj);
  return obj;
}
/* MAY THIS VIEWER SEE THIS GROWN-UP'S WHOLE NAME — themselves, an admin, or a CHILD THIS GROWN-UP IS ON
   THE FAMILY TAB WITH (`netKin_`). Nobody known is nobody. */
function netSeesWhole_(pid) {
  const v = NET_VIEWER_;
  if (!v) return false;
  if (v.admin) return true;
  if (!v.id) return false;
  const p = key(pid);
  if (v.id === p) return true;
  return !!p && netKin_(v)[p] === true;
}
/* ---------- THE GROWN-UPS ON A CHILD'S OWN FAMILY ROWS SEE HER — SHE SEES THEIR WHOLE NAMES (342, round 2) § */
const NET_KIN_STATES = ['asked', 'accepted'];
function netKin_(v) {
  let rows = [];
  try { rows = readKind_('family_link').rows; } catch (err) { return {}; }
  if (v.kin && v.kin.rows === rows && v.kin.n === rows.length) return v.kin.ids;
  const ids = {};
  rows.forEach(f => {
    if (key(childIdOf_(f)) === v.id && NET_KIN_STATES.indexOf(norm(f.state)) !== -1 && key(parentIdOf_(f))) ids[key(parentIdOf_(f))] = true;
  });
  v.kin = { rows: rows, n: rows.length, ids: ids };
  return ids;
}
/* WHO IS CALLED BY THEIR FIRST NAME TO SOMEBODY ELSE: a child (to everybody, 333), and a grown-up who
   is neither acting as a tutor nor an admin (342) — `actingRole_`, so a Tutor tick nobody has said yes
   to is not a public card. */
function namePrivate_(r) {
  if (!r) return false;
  if (isChild_(r)) return true;
  const a = actingRole_(r);
  return a !== 'tutor' && a !== 'admin';
}
/* THE ADDRESS AN EMAIL GOES TO, AS A VIEWER: § */
function mailViewer_(to) {
  const a = norm(to);
  if (!a || /[,;]/.test(a)) return null;
  let hits = [];
  try { hits = readKind_('person').rows.filter(r => norm(r.email) === a); } catch (err) { return null; }
  return hits.length === 1 && !addressPending_(hits[0]) ? hits[0] : null;
}

/* ---------- A WHOLE NAME TYPED TO SEE WHETHER IT IS SOMEBODY'S ACCOUNT (342, the review) § */

/* THE CHILD RELATION ITSELF (fact `persons`: one a carer looks after), as the role table ranks it: the one place a rank names it. because: persons */
function isChild_(r) {
  return !!r && rankOf(r) === relRank_({ cared: true });
}
/* KNOWN TO BE AN ADULT (owner, 4 Dec; facts `persons`: an adult is not a child; `owner`: no child is in the set of money): a date of birth
   at or over the age the law where they are sets, or one who answers for the site, teaches, looks after a child (a carer: the adults the law names), or is the payer in an agreement; and never one
   the relations make a child. Whose age is not known is not known to be an adult. Pure. because: owner+persons */
function provenAdultPure_(f) {
  return !!f && !f.child && (f.adultAge === true || !!f.owner || !!f.teaches || !!f.cares || !!f.payer);
}
/* THE PAYERS OF EVERY AGREEMENT, once per request (core.gs requestFresh_ forgets them: kept across requests, a warm instance skipped a write). because: owner */
let PAYERS_ = null;
function payerIds_() {
  if (PAYERS_) return PAYERS_;
  PAYERS_ = {};
  try { allLessons_().forEach(x => { if (S(x.ls && x.ls.payerId)) PAYERS_[S(x.ls.payerId)] = true; }); } catch (err) { /* none known */ }
  return PAYERS_;
}
/* KEPT OUT OF MONEY'S SET (no price, no agreement, no receipt) until known to be an adult. because: owner+persons */
function moneyBarred_(r) {
  if (!r) return true;
  const rel = relationsOf_(r);
  return isChild_(r) || !provenAdultPure_({ child: rel.cared, adultAge: rel.adultAge, owner: rel.owner || whoMay_(r, 'admin'),
    teaches: rel.teaches || hasRole(r, 'tutor'), cares: rel.cares, payer: !!payerIds_()[pidOf_(r)] });
}

/* THE FIRST NAME, or the handle when the row has none (a hand-typed row with only a surname must not
   fall back to the one word it has). */
function kidFirst_(r) {
  const first = firstNameOf_(r);
  if (first) return first;
  return S(r && r.handle) ? '@' + S(r.handle) : '';
}

/* ---------- WHAT EVERY ROW OF THE PEOPLE TAB SAYS ABOUT CHILDREN, WORKED OUT ONCE § */
function kidMemo_() {
  let rows = [];
  try { rows = readKind_('person').rows; } catch (err) { rows = []; }
  if (KID_MEMO_ && KID_MEMO_.rows === rows && KID_MEMO_.n === rows.length) return KID_MEMO_;
  const firsts = {};
  /* EVERYBODY CALLED BY A FIRST NAME, not only the children (342): a child Sam and a parent Sam on one
     roster are two people who both read "Sam", so both are told apart by their handles. */
  rows.forEach(r => {
    if (!namePrivate_(r)) return;
    const k = norm(r[colName_('firstName')]);
    if (k) firsts[k] = (firsts[k] || 0) + 1;
  });
  KID_MEMO_ = { rows: rows, n: rows.length, firsts: firsts, idx: null };
  return KID_MEMO_;
}
/* A WRITE TO THE PEOPLE TAB — any table with a first and a last name — retires what was worked out. */
function kidMemoDrop_(t) {
  if (KID_MEMO_ && t && t.headers && t.headers.indexOf(colName_('firstName')) !== -1 && t.headers.indexOf(colName_('lastName')) !== -1) KID_MEMO_ = null;
  /* AND A WRITE TO THE FAMILY TAB retires which grown-ups this viewer sees whole (`netKin_`). */
  if (NET_VIEWER_ && t && t.headers && t.headers.indexOf(colName_('childId')) !== -1 && t.headers.indexOf(colName_('parentId')) !== -1) NET_VIEWER_.kin = null;
}

/* HOW MANY CHILDREN ANSWER TO THIS FIRST NAME — two or more and the handle goes beside it. */
function kidFirstShared_(r) {
  const k = norm(r && r[colName_('firstName')]);
  if (!k) return false;
  return (kidMemo_().firsts[k] || 0) > 1;
}

/* A person's name as it may leave the server, TO THIS REQUEST'S VIEWER (`NET_VIEWER_`). § */
function nameFor_(r, cardHasHandle) {
  if (!r) return '';
  if (!isChild_(r) && netSeesWhole_(r[colName_('personId')])) return personDisplayName(r);
  return nameToOthers_(r, cardHasHandle);
}
/* The name as anybody who is not this person or an admin may have it: § */
function nameToOthers_(r, cardHasHandle) {
  if (!r) return '';
  if (!namePrivate_(r)) return personDisplayName(r);
  const first = kidFirst_(r);
  if (!cardHasHandle && firstNameOf_(r) && S(r.handle) && kidFirstShared_(r)) {
    return first + ' (@' + S(r.handle) + ')';
  }
  return first;
}

/* ---------- A NAME SOMEBODY USED TO HAVE § */
function nameWasWith_(cell, was) {
  const list = S(cell).split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  const w = S(was);
  if (w && (!list.length || key(list[0]) !== key(w))) list.unshift(w);
  return list.slice(0, NAME_WAS_KEEP).join(', ');
}

/* ---------- THE NET: EVERY CHILD'S WHOLE NAME, AND WHAT TO SAY INSTEAD § */
function kidNamesIndex_() {
  const m = kidMemo_();
  if (m.idx) return m.idx;
  /* `adult` AND `wholeAdult`: § */
  const out = { re: null, said: {}, whole: {}, wholeAny: false, adult: {}, wholeAdult: {} };
  const word = w => reEsc_(w).replace(/['\u2019]/g, "(?:'|\u2019|&#39;|&#x27;|&apos;)");
  const alts = [];
  const add = (full, shown, pid) => {
    full = S(full).replace(/\s+/g, ' ').trim();
    if (!full) return;
    if (!/\s/.test(full)) {
      if (out.whole[norm(full)] === undefined) {
        out.whole[norm(full)] = shown; out.wholeAny = true;
        if (pid) out.wholeAdult[norm(full)] = pid;
      }
      return;
    }
    const k = kidNameKey_(full);
    if (out.said[k] !== undefined) return;
    out.said[k] = shown;
    if (pid) out.adult[k] = pid;
    alts.push(full.split(/\s+/).map(word).join('\\s+'));
  };
  const kids = m.rows.filter(isChild_);
  /* THE GROWN-UPS WHO ARE NOT ON A PUBLIC CARD (342) — and not one whose whole name a tutor or an admin also answers to: § */
  const pub = {};
  m.rows.forEach(r => { if (!namePrivate_(r)) pub[kidNameKey_(personDisplayName(r))] = true; });
  const grown = m.rows.filter(r => !isChild_(r) && namePrivate_(r) && !pub[kidNameKey_(personDisplayName(r))]);
  /* because: word:name (a private name is never shown to others) */
  const pidOf = r => key(pidOf_(r)) || '?';
  kids.forEach(r => { if (lastNameOf_(r)) add(personDisplayName(r), nameToOthers_(r)); });
  grown.forEach(r => { if (lastNameOf_(r)) add(personDisplayName(r), nameToOthers_(r), pidOf(r)); });
  kids.forEach(r => {
    const shown = nameToOthers_(r);
    nameWasOf_(r).split(/[,\n]/).forEach(w => { if (key(w) && key(w) !== key(personDisplayName(r))) add(w, shown); });
  });
  grown.forEach(r => {
    const shown = nameToOthers_(r);
    nameWasOf_(r).split(/[,\n]/).forEach(w => { if (key(w) && key(w) !== key(personDisplayName(r))) add(w, shown, pidOf(r)); });
  });
  if (alts.length) {
    /* LONGEST FIRST, so `Mary Ann Kind` is taken whole before a `Mary Ann` could be. */
    alts.sort((a, b) => b.length - a.length);
    out.re = new RegExp('(?<![\\p{L}\\p{N}])(?:' + alts.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
  }
  m.idx = out;
  return out;
}
function kidNameKey_(s) {
  return norm(s).replace(/&#39;|&#x27;|&apos;|\u2019/g, "'").replace(/\s+/g, ' ');
}

/* ---------- WHERE THE WHOLE-VALUE RULE DOES NOT REACH: A BOX THAT HOLDS ONE PART OF A NAME § */
function kidWholeOk_(field) { return !/^(first_?name|last_?name|surname)$/i.test(S(field)); }

/* WHERE IN `s` THE NET CHANGES SOMETHING: `[{ at, end, said }]`, in order. */
function kidNamesSpans_(s, i, wholeOk) {
  if (typeof s !== 'string' || !s) return [];
  if (wholeOk && i.wholeAny) {
    const w = i.whole[norm(s)];
    /* A GROWN-UP'S, TO THEMSELVES OR AN ADMIN, IS LEFT AS IT IS (342). */
    const own = i.wholeAdult && i.wholeAdult[norm(s)] !== undefined && netSeesWhole_(i.wholeAdult[norm(s)]);
    if (w !== undefined && !own) return [{ at: 0, end: s.length, said: w }];
  }
  /* A WHOLE NAME HAS A SPACE IN IT — the cheap test that lets nine strings in ten straight past. */
  if (!i.re || !/\s/.test(s)) return [];
  /* `exec` ON THE ONE PATTERN, not `matchAll`: § */
  const out = [];
  const re = i.re;
  re.lastIndex = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const k = kidNameKey_(m[0]);
    const n = i.said[k];
    if (n === undefined) continue;
    /* A GROWN-UP'S WHOLE NAME TO THEMSELVES OR AN ADMIN IS LEFT (342) — and the search goes on from the next character rather than past it, so a child's whole name § */
    if (i.adult && i.adult[k] !== undefined && netSeesWhole_(i.adult[k])) { re.lastIndex = m.index + 1; continue; }
    out.push({ at: m.index, end: m.index + m[0].length, said: n });
  }
  re.lastIndex = 0;
  return out;
}
function kidSpansApply_(s, spans) {
  let o = '', p = 0;
  spans.forEach(z => { o += s.slice(p, z.at) + z.said; p = z.end; });
  return o + s.slice(p);
}

/** Every child's whole name in `v` (a string, or an object or array walked in place) → `nameFor_`. */
function kidNamesOff_(v, idx) {
  const i = idx || kidNamesIndex_();
  if (!i.re && !i.wholeAny) return v;
  const fix = (s, field) => {
    const sp = kidNamesSpans_(s, i, i.wholeAny && kidWholeOk_(field));
    return sp.length ? kidSpansApply_(s, sp) : s;
  };
  /* ONCE PER OBJECT. `jobs`, `liveJobs` and `clientClasses` are one array under three names, and a walk
     that followed every reference would do the rosters three times. */
  const seen = new Set();
  const walk = (x, field) => {
    if (typeof x === 'string') return fix(x, field);
    if (!x || typeof x !== 'object' || seen.has(x)) return x;
    const kind = Object.prototype.toString.call(x);
    if (kind !== '[object Object]' && kind !== '[object Array]') return x;      // a Date, a Blob
    seen.add(x);
    /* AN ARRAY'S ITEMS ARE WHAT ITS KEY SAYS THEY ARE — `forChildren: ['Thistlebrook']` is names. */
    if (Array.isArray(x)) { for (let n = 0; n < x.length; n++) x[n] = walk(x[n], field); return x; }
    Object.keys(x).forEach(k => {
      const val = walk(x[k], k);
      /* AND A KEY, because a lookup keyed by a name is a name too. */
      const k2 = fix(k, '');
      if (k2 !== k && !(k2 in x)) { delete x[k]; x[k2] = val; } else x[k] = val;
    });
    return x;
  };
  return walk(v, '');
}

/* ---------- AND ON THE WAY BACK IN: WHAT THE NET SHORTENED IS NOT WRITTEN OVER WHAT IT SHORTENED § */
function kidNamesBack_(stored, sent, field, idx) {
  if (typeof stored !== 'string' || typeof sent !== 'string' || !stored || stored === sent) return sent;
  const i = idx || kidNamesIndex_();
  const sp = kidNamesSpans_(stored, i, kidWholeOk_(field));
  if (!sp.length) return sent;
  if (kidNamesSpans_(sent, i, kidWholeOk_(field)).length) return sent;
  const shown = kidSpansApply_(stored, sp);
  if (shown === sent) return stored;
  /* WHERE EACH NAME SITS IN WHAT WAS SHOWN. */
  const segs = [];
  let shift = 0;
  sp.forEach(z => { const a = z.at - shift; segs.push({ s0: z.at, s1: z.end, n0: a, n1: a + z.said.length }); shift += (z.end - z.at) - z.said.length; });
  let p = 0;
  while (p < shown.length && p < sent.length && shown[p] === sent[p]) p++;
  let q = 0;
  while (q < shown.length - p && q < sent.length - p && shown[shown.length - 1 - q] === sent[sent.length - 1 - q]) q++;
  let a = p, b = shown.length - q;
  const letter = c => !!c && /[\p{L}\p{N}]/u.test(c);
  /* A NAME THE EDIT RUNS INTO BELONGS TO THE EDIT. Repeated until it settles, since taking one in can
     reach the next. */
  for (let moved = true; moved;) {
    moved = false;
    segs.forEach(g => {
      const sentB = sent.length - (shown.length - b), typed = a < sentB;
      if (g.n0 < a && (g.n1 > a || (g.n1 === a && typed && letter(sent[a])))) { a = g.n0; moved = true; }
      if (g.n1 > b && (g.n0 < b || (g.n0 === b && typed && letter(sent[sentB - 1])))) { b = g.n1; moved = true; }
    });
  }
  const toStored = n => { let o = n; segs.forEach(g => { if (g.n1 <= n) o += (g.s1 - g.s0) - (g.n1 - g.n0); }); return o; };
  return stored.slice(0, toStored(a)) + sent.slice(a, sent.length - (shown.length - b)) + stored.slice(toStored(b));
}

/* ---------- AND THE MAIL, THROUGH ONE DOOR § */
function mailOut_(o) {
  /* A PARENT GETS NO EMAIL FROM THE SITE (owner, 11 Nov): theirs goes to the admin to pass on, unless it is an optional kind they ticked. */
  const kind = S(o && o.kind);
  if (o) delete o.kind;
  const bare = !!(o && o.firstNamesOnly);
  if (o) delete o.firstNamesOnly;
  const K = NOTIFY_KINDS[kind];
  if (o && !(K && !K.always)) {
    const keep = [];
    S(o.to).split(',').map(x => x.trim()).filter(Boolean).forEach(a => {
      const r = mailParentRow_(a);
      if (!r) { keep.push(a); return; }
      const admin = ownerEmail_();
      if (!admin) { console.log('parent email held: no admin address to send it to. Subject: ' + S(o.subject)); return; }
      const who = (firstNameOf_(r) || text_('mail-parent-a-parent')) + (S(r.handle) ? ' (@' + S(r.handle) + ')' : '');
      const said = text_('mail-parent-forward-said', { who: who, address: a });
      const c = Object.assign({}, o, { to: admin, subject: text_('mail-parent-forward-subject', { who: who, subject: S(o.subject) }), body: said + '\n\n' + S(o.body) });
      /* THE NOTE GOES INSIDE THE CARD (`emailFrame_`), first, never ahead of the document. */
      if (typeof o.htmlBody === 'string') { const at = o.htmlBody.indexOf('<div class="gd">'), p = emailP_(esc(said));
        c.htmlBody = at === -1 ? p + o.htmlBody : o.htmlBody.slice(0, at + 16) + p + o.htmlBody.slice(at + 16); }
      mailSend_(c, bare, r);
    });
    if (!keep.length) return;
    o.to = keep.join(',');
  }
  return mailSend_(o, bare);
}
/* THE ROW AN ADDRESS REACHES AS A PARENT — a client or a linked parent who is not a tutor or admin; pending rows count, as sign-in links go to them. */
function mailParentRow_(addr) {
  const a = norm(addr);
  let hits = [];
  try { hits = readKind_('person').rows.filter(r => norm(r.email) === a); } catch (err) { return null; }
  const par = hits.filter(r => { const ro = notifyRoles_(r);
    return ro.indexOf('tutor') === -1 && ro.indexOf('admin') === -1 && (ro.indexOf('client') !== -1 || notifyParent_(r)); });
  return hits.length && par.length === hits.length ? par[0] : null;
}
/* `viewer`: a redirected parent's email is netted as that parent would read it, so it can be passed on as it stands. */
function mailSend_(o, bare, viewer) {
  /* THE ONE MAIL SWITCH (owner, 9 Dec; settings.json `mail`): while off, nothing is sent, the refusal is logged, and false comes back. */
  if (!(SHARED_SETTINGS.mail && SHARED_SETTINGS.mail.send)) {
    try { console.log('mail off: not sent (' + S(o && o.subject).slice(0, 80) + ')'); } catch (err) { /* logging never stops the caller */ }
    return false;
  }
  /* FOR THE PERSON IT GOES TO (342): § */
  /* `firstNamesOnly`: A WHOLE NAME BECOMES THE FIRST NAME ALONE, NEVER "First (@handle)". § */
  const was = NET_VIEWER_;
  try {
    netViewerSet_(viewer || mailViewer_(o && o.to));
    const idx = bare ? kidNamesBare_(kidNamesIndex_()) : kidNamesIndex_();
    ['subject', 'body', 'htmlBody'].forEach(k => { // because: world:standards (an email's subject and its plain and HTML bodies, RFC 5322 / 2046)
      if (typeof o[k] === 'string') o[k] = kidNamesOff_(o[k], idx); });
  } catch (err) { /* a broken people tab names no child, so there is nothing to take out */ }
  finally { NET_VIEWER_ = was; }
  return MailApp.sendEmail(o);
}
/* THE NET'S INDEX WITH EVERY " (@handle)" TAKEN OFF WHAT A NAME BECOMES — `mailOut_`'s `firstNamesOnly`. § */
function kidNamesBare_(idx) {
  const off = m => {
    const o = {};
    Object.keys(m || {}).forEach(k => { const v = S(m[k]).replace(/\s*\(@[^)]*\)\s*$/, ''); if (v && v.charAt(0) !== '@') o[k] = v; });
    return o;
  };
  const whole = off(idx.whole);
  return Object.assign({}, idx, { said: off(idx.said), whole: whole, wholeAny: Object.keys(whole).length > 0 });
}


/* ---------- AN ADDRESS NOBODY HAS PROVED REACHES THIS PERSON § */
function addressPending_(r) { return S(r && r.verified).toUpperCase() === 'PENDING'; }

/* THE ADDRESS THE PHONE IS TOLD IS WAITING, or blank (`pendingEmail` on the sign-in reply and on `myProfile`). § */
function pendingEmailOf_(r) { return addressPending_(r) ? S(r && r.email) : ''; }

/* ---------- "OPEN THE LINK FIRST": THE ONE ANSWER TO A CHILD-BINDING ACTION FROM AN UNPROVED ADDRESS § */
function confirmFirst_(r, then) {
  const at = S(r && r.email);
  return { error: text_('msg-open-the-link-we-emailed-to', { v1: (at || 'your address'), v2: then }),
           why: 'unconfirmed', pendingEmail: at };
}

/* ---------- DOES THIS PERSON STILL WANT THIS KIND OF EMAIL — `NOTIFY_KINDS` in constants.gs § */
function wants_(r, kind) {
  const K = NOTIFY_KINDS[S(kind)];
  if (!K || K.always || !K.col) return true;
  return notifyCellOn_(r, K);
}
/* A BLANK CELL IS ITS FIELD'S DEFAULT FOR THE ROLES IT REACHES THEM BY (kinds.json person.fields `def`, roleDefault_): a parent's is off until ticked. */
function notifyCellOn_(r, K) {
  const v = S(r && r[K.col]);
  if (v !== '') return TRUE_(v);
  return roleDefault_(K.col, notifyHow_(r, K)) !== false;
}
/* ONE TABLE OF DEFAULTS BY ROLE (owner queue 29 Nov, 12): a field's `def`, or its {role: value, "*": other} row for the lowest-ranked role held. */
/* because: should.once (each thing said once: defaults read from one table by role) */
function roleDefault_(field, roles) {
  const d = askProps_(field).def;
  if (!d || typeof d !== 'object') return d;
  const ranks = SHARED_SETTINGS.roles.ranks, rank = x => ranks.indexOf((SHARED_SETTINGS.roles.ids[x] || {}).rank);
  const held = (roles || []).filter(x => Object.prototype.hasOwnProperty.call(d, x)).sort((a, b) => rank(a) - rank(b));
  return held.length ? d[held[0]] : d['*'];
}

/* ---------- AND WHEN IT SAYS NO, IT IS WRITTEN DOWN, NOT DROPPED § */
function notifyHeld_(r, kind, subject) {
  try {
    console.log('notify held: ' + S(kind) + ' email not sent to ' + (pidOf_(r) || 'a row with no id')
      + ' — their ' + S((NOTIFY_KINDS[S(kind)] || {}).col) + ' says no. Subject: ' + S(subject));
  } catch (err) { /* a log that cannot be written must not stop the action that was being told about */ }
}

/* ---------- WHICH ROLES AN EMAIL REACHES SOMEBODY BY — ONE ANSWER FOR THE CARD AND FOR `setNotify` § */
function notifyRoles_(r) {
  const held = rolesOf(r).map(roleWord_).filter(x => NOTIFY_ALL_ROLES.indexOf(x) !== -1);
  return held.length ? held.filter((x, i) => held.indexOf(x) === i) : ['client'];
}
function notifyParent_(r) {
  /* A FAMILY TAB THAT CANNOT BE READ IS NOBODY'S CHILD — the roles still decide, which is what the card drew before this was asked. § */
  const id = pidOf_(r);
  if (!id) return false;
  try { return acceptedLinks().some(l => parentIdOf_(l) === id); } catch (err) { return false; }
}
function notifyHow_(r, K, parent) {
  if (!K) return [];
  const mine = notifyRoles_(r).filter(x => K.roles.indexOf(x) !== -1);
  if (!mine.length && K.parents && (parent === undefined ? notifyParent_(r) : parent)) mine.push('client');
  return mine;
}

/* ---------- WHAT THE NOTIFICATIONS CARD DRAWS FOR THIS PERSON § */
function notifyOf_(r) {
  const parent = notifyParent_(r);
  const kinds = [];
  Object.keys(NOTIFY_KINDS).forEach(k => {
    const K = NOTIFY_KINDS[k];
    /* `hidden` — still a kind, still honoured by `wants_` and `setNotify`, just not drawn (see `referrals`). */
    if (K.hidden) return;
    const mine = notifyHow_(r, K, parent);
    if (!mine.length) return;
    const notes = [];
    mine.forEach(x => { const n = (K.noteFor && K.noteFor[x]) || K.note; if (notes.indexOf(n) === -1) notes.push(n); });
    const out = { kind: k, label: K.label, note: notes.join(' · ') };
    if (K.always) out.essential = true;
    else out.on = wants_(r, k);
    kinds.push(out);
  });
  return { to: S(r && r.email), held: addressPending_(r), kinds: kinds };
}

/* ---------- AN ALERT IS A SHARED THING (owner, 3 Dec; fact `site`): `alert_(person, kind, msg)` first makes the alert one thing of the
   `alert` kind (kinds/alert.json), its set the person (the owner's own alerts, sent to no row, his), so it is in their list with all the
   other things they see (items.gs itemMaySee_: they are in its set); only then does their channel carry it (`channel_`). The channel is
   how the list reaches them, not a part of the alert. An `always` kind to an address nobody owns yet (a confirming link, a PIN) has no set
   and goes by the channel alone, as the law needs those to reach the address. tools/checks/one-channel.js: only alert_ calls channel_.
   because: site.holds+persons */
/* the one list a notice is kept in (owner, 4 Dec: notices live in the Docket). because: should.oneway */
const NOTICE_LIST_ = 'notices';
function alert_(person, kind, msg) {
  let p = null;
  try { p = person && typeof person === 'object' ? person : (person ? findPerson(S(person)) : null); } catch (err) { p = null; }
  if (!p && S(kind) === 'owner') try { p = readKind_('person').rows.find(r => isOwner_(r)) || null; } catch (err) { p = null; }
  /* ONE LANGUAGE (owner, 4 Dec): an email or notice said as a function is said in the words of the person it reaches. because: persons */
  const say = x => (typeof x === 'function' ? inLang_(S(p && p.language), x) : x);
  msg = Object.assign({}, msg || {}, { email: say(msg && msg.email), push: say(msg && msg.push) });
  const m = msg.email ? emailOf_(msg.email) : msg;
  if (p && pidOf_(p) && NOTIFY_KINDS[S(kind)]) {
    try {
      /* A NOTICE IS A SHARED TASK IN THE PERSON'S LIST (owner, 4 Dec): no notifications place; the notice is one task, its set the person, in their `notices` list. because: should.oneway+site.holds */
      const cap = f => ((((itemKind_('task') || {}).list || {}).fields || (itemKind_('task') || {}).fields || []).find(F => F.f === f) || {}).max; /* the kind's own limits (kinds/task.json) */
      itemPut_('task', null, whenSet_({ task_id: Utilities.getUuid(), person_id: pidOf_(p), list: NOTICE_LIST_,
        title: S(m.subject || (msg && msg.push && msg.push.title)).slice(0, cap('title')), notes: S(m.body || (msg && msg.push && msg.push.body)).slice(0, cap('notes')) }, { day: Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'yyyy-MM-dd') }));
    } catch (err) { /* the list is best-effort here; the channel still carries it */ }
  }
  return channel_( // what makes it known to them, not a part of it. because: site.holds
    p && S(kind) === 'owner' && !person ? null : (p || person), kind, msg);
}
/* ---------- THE CHANNEL: HOW AN ALERT REACHES A PERSON, EMAIL OR PUSH: `channel_` (person, kind, msg) (17 Nov), called by alert_ alone ----------
   1. the kind, from `NOTIFY_KINDS` — an `always` kind is sent whatever the prefs say (a PIN, a link, a warning);
   2. the person's prefs — `wants_` for email (a parent's blank is no), (no push, owner Mark 1);
   3. the mail quota, read here and nowhere else (`mailQuota_`);
   4. the channel: `msg.email` (email.gs) or `msg.subject` by `mailOut_`.
   `person` is a row or a name; null only for an `always` kind sent to `msg.to`, an address nobody owns yet.
   `msg.to` overrides the person's address (only `always` kinds may name one); `msg.need` is how many
   emails of quota it takes (default one per address); `msg.reserve` is held back (the Sunday run's).
   Never throws. Returns { email: true|false, push: n, why } — why: kind, no-address, pending, prefs, quota, failed. */
function channel_(person, kind, msg) {
  const out = { email: false, push: 0, why: '' };
  const K = NOTIFY_KINDS[S(kind)];
  if (!K) { out.why = 'kind'; return out; }
  msg = msg || {};
  let p = null;
  try { p = person && typeof person === 'object' ? person : (person ? findPerson(S(person)) : null); } catch (err) { p = null; }
  /* ONE EMAIL SHAPE (owner, 4 Dec): every email is `msg.email` (email.gs emailOf_); a bare subject or html is refused. because: should.once */
  if (msg.subject || msg.htmlBody) { out.why = 'shape'; return out; }
  /* AN EMAIL IS DATA (`emailOf_`, email.gs): {subject, heading, cards, lines, button, footer}, made into its text and its card here. */
  if (msg.email) { const m = emailOf_(msg.email); msg = Object.assign({}, msg, { subject: m.subject, body: m.body, htmlBody: m.htmlBody }); delete msg.email; }
  /* ONE CHANNEL, THE PERSON'S OWN (owner, 3 Dec; `channel` on their record, blank: push once they have it, else email): a kind they
     may turn off goes by that one channel only; an `always` kind (access, security, family, booked) goes by email at every time as well as by its channel. because: should.now+persons */
  /* NO PUSH (owner, Mark 1): every alert goes by email. */
  if (!msg.subject) return out;
  const to = (K.always && msg.to) ? S(msg.to) : S(p && p.email);
  if (!to) { out.why = 'no-address'; return out; }
  /* NOT TO AN ADDRESS NOBODY CONFIRMED (`addressPending_`) — unless an `always` mail names its own address, as a confirming link must. */
  if (!(K.always && msg.to) && addressPending_(p)) { out.why = 'pending'; return out; }
  /* NOT A KIND THEY HAVE TURNED OFF — see `wants_`. */
  if (p && !wants_(p, kind)) { notifyHeld_(p, kind, msg.subject); out.why = 'prefs'; return out; }
  const need = N(msg.need) || to.split(',').filter(x => x.trim()).length;
  const strict = msg.reserve !== undefined;
  if (mailQuota_(strict) - (strict ? N(msg.reserve) : 0) < need) { out.why = 'quota'; return out; }
  const o = { to: to, name: BRAND_NAME, subject: msg.subject, body: S(msg.body), kind: S(kind) };
  if (msg.name === null) delete o.name;
  if (typeof msg.htmlBody === 'string') o.htmlBody = msg.htmlBody;
  if (msg.firstNamesOnly) o.firstNamesOnly = true;
  try { out.email = mailOut_(o) !== false; if (!out.email) out.why = 'mail off'; } catch (err) { out.why = 'failed'; out.error = S(err && err.message || err); }
  return out;
}
/* FOR A CALLER THAT WAS WRITTEN AROUND `MailApp` THROWING: the same door, and an error when nothing went. */
function alertOrThrow_(person, kind, msg) {
  const d = alert_(person, kind, msg);
  if (!d.email) throw new Error(d.error || 'not sent: ' + d.why);
  return d;
}
/* EMAILS LEFT TODAY. One that cannot be read is one — or none where the caller keeps a reserve back (`strict`). */
function mailQuota_(strict) {
  try { return Number(MailApp.getRemainingDailyQuota()) || 0; } catch (err) { return strict ? 0 : 1; }
}

/* ---------- `kind` IS WHICH OF `NOTIFY_KINDS` THIS IS, AND EVERY CALLER NAMES ONE — through `alert_`. True when it went. */
/* `subject` and `body` may be functions, said in the reader's language (channel_). */
function notify(name, subject, body, kind) {
  const say = x => (typeof x === 'function' ? x() : x);
  return alert_(name, kind, { email: () => ({ subject: say(subject), lines: emailLines_(say(body)) }) }).email;
}

/* ---------- PEOPLE MADE, CHANGED AND REMOVED BY AN ADMIN (373) ---------- */
/* THE FOUR ROLES THE FORM TICKS, in the order it draws them. `client` is the sheet's word for a parent. */
const PEOPLE_ROLES_ = SHARED_SETTINGS.roles.form;
function adminRolesIn_(v) {
  const list = (Array.isArray(v) ? v : S(v).split(',')).map(x => norm(x) === 'parent' ? 'client' : norm(x));
  return PEOPLE_ROLES_.filter(r => list.indexOf(r) !== -1);
}
/* A DATE PICKER'S `yyyy-mm-dd` AS THE THREE BOXES `dobRefusal_` AND `dobIn` READ; null for anything else. */
function adminDobFields_(v) {
  const t = S(v);
  if (!t) return { dob_d: '', dob_m: '', dob_y: '' };
  const m = t.match(ISO_DAY_PARTS_RE);
  return m ? { dob_d: m[3], dob_m: m[2], dob_y: m[1] } : null;
}
function adminCount_(t) { return t.rows.filter(x => whoMay_(x, 'admin')).length; }

/* A PERSON AS THE ADMIN'S FORM READS THEM. `lastName` is a box the child-name net leaves whole (`kidWholeOk_`). */
function adminPersonOut_(r) {
  const pid = pidOf_(r);
  const fam = readKind_('family_link').rows.filter(f => norm(f.state) === 'accepted');
  return { personId: pid, firstName: firstNameOf_(r), lastName: lastNameOf_(r), roles: rolesOf(r),
           email: S(r.email), dob: isoDate_(r[colName_('dateOfBirth')]), handle: S(r.handle),
           /* AND WHAT AN ADMIN'S EDIT ON THEIR CARD SHOWS (edit-person): the contact cells and the other side of the family links. */
           phone: S(r.phone), address: S(r.address), postcode: S(r.postcode), listed: S(r.listed),
           parentIds: fam.filter(f => childIdOf_(f) === pid).map(f => parentIdOf_(f)),
           childIds: fam.filter(f => parentIdOf_(f) === pid).map(f => childIdOf_(f)) };
}
/* THE GROWN-UPS A CHILD CAN BE PUT ON, for the form's parent list — the people tab's parents, by whole name. */
/* because: word:name (grown-ups by their whole name) */
function adminParentChoices_() {
  return readKind_('person').rows.filter(r => pidOf_(r) && hasRole(r, 'client'))
    .map(r => ({ personId: pidOf_(r), name: personDisplayName(r) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
/* THE CARD THE COLUMN DRAWS, in `everyone`'s shape (doget.gs), so a saved person is drawn without a reload. */
function adminPersonCard_(r) {
  return Object.assign({ personId: pidOf_(r), title: nameFor_(r, true), handle: S(r.handle),
    role: ROLE_LABEL[mainRole(r)] || ROLE_LABEL.client, child: isChild_(r), image: S(r.photo) });
}

/* EVERY REFUSAL BEFORE A CELL IS WRITTEN: '' or the sentence. `r` is the row being edited, or null for a new one. */
function adminPersonRefusal_(t, body, r) {
  const first = S(body.firstName), last = S(body.lastName), email = S(body.email);
  if (!first || !last) return 'A first name and a last name, please.';
  const roles = adminRolesIn_(body.roles);
  if (!roles.length) return 'Tick at least one role.';
  if (email && !(r && norm(r.email) === norm(email)) && !FORM_TESTS.email(email)) return text_('email-does-not-look-right');
  const mine = x => !!r && pidOf_(x) === pidOf_(r);
  if (email && t.rows.some(x => !mine(x) && norm(x.email) === norm(email))) return 'Somebody else already has that email address.';
  const clash = findPerson((first + ' ' + last).trim());
  if (clash && !mine(clash)) return 'There is already somebody called ' + first + ' ' + last + '.';
  const dob = adminDobFields_(body.dob);
  if (!dob) return 'The date of birth is not a date.';
  const dobSaid = dobRefusal_(dob);
  if (dobSaid) return dobSaid;
  if (r && whoMay_(r, 'admin') && roles.indexOf('admin') === -1 && adminCount_(t) <= 1) {
    return firstNameOf_(r) + ' is the last admin — make somebody else an admin first.';
  }
  const want = Array.isArray(body.parentIds) ? body.parentIds.map(S).filter(Boolean) : [];
  for (let i = 0; i < want.length; i++) {
    const p = t.rows.find(x => pidOf_(x) === want[i]);
    if (!p) return 'One of the parents ticked is not on the people tab any more.';
    if (mine(p)) return 'Nobody is their own parent.';
    /* `linkChild`'S RULE: no child onto an account whose address nobody has proved, even by an admin. */
    if (addressPending_(p)) return personDisplayName(p) + '\'s email has not been confirmed, so no child can go on their account yet.';
  }
  return '';
}

/* THE CHILD'S ACCEPTED PARENTS MADE EXACTLY `want`: links not wanted are removed, missing ones made or settled. */
/* because: should.now (the site makes only the things it needs: the child's links exactly what is wanted) */
function adminParentsSet_(child, want) {
  const fam = readKind_('family_link');
  if (!fam.sheet) return false;
  const cid = pidOf_(child);
  fam.rows.filter(f => childIdOf_(f) === cid && norm(f.state) === 'accepted' && want.indexOf(parentIdOf_(f)) === -1)
    .sort((a, b) => b._row - a._row).forEach(f => delRow(fam, f));
  want.forEach((pid, i) => {
    const had = fam.rows.find(f => childIdOf_(f) === cid && parentIdOf_(f) === pid);
    if (had && norm(had.state) === 'accepted') return;
    if (had) { setCells(fam, had, { state: 'accepted', answered_on: new Date() }); return; }
    addRow(fam, { link_id: newId_('F'), parent_id: pid, child_id: cid,
      child_typed: '', state: 'accepted', asked_on: new Date(), answered_on: new Date() });
  });
  return true;
}

/* REMOVED WHOLE: every family row naming them, their sessions, then the row. Bookings keep the name they had. */
/* because: should.private+persons (a person's data removed whole when asked) */
function adminPersonDelete_(t, r) {
  const fam = readKind_('family_link'), pid = pidOf_(r);
  if (fam.sheet) {
    fam.rows.filter(f => parentIdOf_(f) === pid || childIdOf_(f) === pid)
      .sort((a, b) => b._row - a._row).forEach(f => delRow(fam, f, true)); /* the law says it must not keep these records. because: site.holds */
  }
  authEndSession_(t, r);
  return delRow(t, r, true); /* the law says it must not keep the record. because: site.holds */
}

/* THE OWNER (owner, 18 Nov): the admin whose address is `ownerEmail_`, never another admin. kinds.json `see.who: "owner"` (Docket, food) is
   theirs alone; the sign-in reply and `myProfile` carry `owner: true` to them, which the phone's may_('owner') reads. */
function isOwner_(r) {
  if (!r || !rankAtLeast_(r, 'admin') || !S(r.email)) return false;
  return norm(S(r.email)) === norm(ownerEmail_());
}
/* ---------- THE OWNER'S ADDRESS (400): `owner_email` on the config tab, or the first admin with a proved address ---------- */
function ownerEmail_() {
  let v = '';
  try { v = S(config()[OWNER_EMAIL_KEY]); } catch (err) { v = ''; }
  if (v.indexOf('@') > 0) return v;
  let rows = [];
  try { rows = readKind_('person').rows; } catch (err) { rows = []; }
  const a = rows.find(r => whoMay_(r, 'admin') && S(r.email) && !addressPending_(r));
  return a ? S(a.email) : '';
}

/* A PERSON'S AGE TODAY in whole years from their date of birth; null when none is given. */
function personAge_(r) {
  const d = dateOf_((r || {})[colName_('dateOfBirth')]);
  return d ? ageOf_(d, new Date()) : null;
}

/* ---------- THEIR LATEST APPLICATION, AS THE APPLICANT MAY SEE IT — the status and the day, nothing an admin wrote ---------- */
function applicationOf_(r) {
  if (!r || !pidOf_(r)) return null;
  let t;
  try { t = readKind_('application'); } catch (err) { return null; }
  if (!t || !t.sheet) return null;
  const mine = t.rows.filter(x => pidOf_(x) === pidOf_(r));
  if (!mine.length) return null;
  const last = mine[mine.length - 1];
  return { id: S(last[colName_('applicationId')]), status: norm(last.status) || 'new', at: appMs_(last.at), statusAt: appMs_(last[colName_('statusAt')]) };
}

/* A CELL'S TIME AS MILLISECONDS — a Date from the sheet or the text a hand typed; 0 for neither. */
function appMs_(v) { return v instanceof Date ? v.getTime() : (Date.parse(S(v)) || 0); }

/* ANY TEXT AS A LITERAL PATTERN, said once (tools/lib/gen.js RE_SPECIAL reads this). */
const reEsc_ = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
