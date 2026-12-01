/* THE SPINE — ONE ROW LIST, TWO DOCUMENTS. § */
/* ---------- THE FORM IS THE ARCHETYPE, SO THE FORM IS WHERE THIS COMES FROM § */
/* ---------- FOUR LABELS WERE TOO LONG FOR THEIR OWN COLUMN § */
/* ---------- `only` — WHICH DOCUMENT CAN EVER FILL THIS ROW § */
/* WHERE A BOOKING HAS GOT TO, AS FOUR TICKS RATHER THAN ONE SENTENCE. § */
/* ---------- AND EVERY TICK CARRIES THE DAY IT HAPPENED § */

const SPINE_EXTRA = [
  { after: 'Subject', row: text_('extra-subj') },
  /* THE ROOM UNDER ITS VENUE (owner, 7 Nov), on the form and the booking alike. */
  { after: 'Venue',   row: 'Room' },
  { after: 'When',    row: text_('per-session'), only: 'wait' },
  /* ---------- THE TALLY OF EVERYBODY'S ANSWER TO `When free`, UNDER THAT QUESTION § */
  { after: text_('when-free'), row: text_('can-come'),  only: 'receipt' },
  /* ---------- PINNED TO THE FOOT RATHER THAN TO WHICHEVER QUESTION IS LAST § */
  { after: '',        row: 'About',     only: 'wait' },
  { after: 'When',    row: 'Dates' },
  { after: '',        row: 'Note' },
  /* THE TWO WAITING-LIST ROWS. § */
  { after: '',        row: 'A seat',    only: 'wait' },
  /* `Shared by` IS THE WAITING LIST'S SEAT COUNT; a session has no split since 12 Nov (owner). */
  { after: '',        row: text_('shared-by'), only: 'wait' },
  /* A SAVED BOOKING STILL SAYS WHO SHARES IT (stored splitEmails, or the free seats); the form stopped asking on 12 Nov. */
  { after: 'Term',    row: 'Split',     only: 'receipt' },
  /* LAST, ALWAYS. Where a booking has got to is the closing of the document, after everything it is about — which is where a receipt puts it and where the form now § */
  ...JOB_STAGES.map(st => ({ after: '', row: st.row, tick: true })),
  /* NO `Status` (owner, 29 Oct: "What is status for? … all those bits above status … tell you the status"): the four ticks are it. */
];

const SPINE = (() => {
  const out = [];
  const tail = SPINE_EXTRA.filter(x => !x.after).map(x => x.row);
  BOOK_STEPS.forEach(st => {
    if (!st.short) return;
    /* ---------- A WEEK STEP IS SEVEN ROWS AND THEY ARE THE SAME SEVEN ON BOTH BRANCHES § */
    /* THE WEEK'S ROWS UNDER THEIR DRAWN NAME (`day_`, Mon…Sun): under the full name they missed the spine and fell below the ticks. */
    if (st.week) SLOT_DAYS.forEach(([, label]) => {
      if (out.indexOf(fmtDate_(label, 'day')) === -1) out.push(fmtDate_(label, 'day'));
    });
    else out.push(st.short);
    SPINE_EXTRA.forEach(x => { if (x.after === st.short) out.push(x.row); });
  });
  /* AN EXTRA PINNED TO A STEP THAT NO LONGER EXISTS would vanish silently, which is the same class
     of fault as everything else tonight. Anything unplaced goes on the end, where it is visible,
     and `check-spine.js` reports it. */
  SPINE_EXTRA.forEach(x => {
    if (x.after && out.indexOf(x.row) === -1) out.push(x.row);
  });
  return out.concat(tail);
})();

/* One row name to the one document that can fill it, read off the two lists that declare rows so there is no third one to keep in step. § */
/* WHICH DOCUMENTS A FLAG NAMES, READ THE SAME WAY BY BOTH READERS. § */
function onlyHas_(only, on) {
  if (!only || !on) return true;
  const want = String(only).split(',').map(x => x.trim()).filter(Boolean);
  return String(on).split(',').map(x => x.trim()).some(o => want.indexOf(o) !== -1);
}

const ONLY_ON = (() => {
  const m = {};
  SPINE_EXTRA.forEach(x => { if (x.only) m[x.row] = x.only; });
  BOOK_STEPS.forEach(st => { if (st.only && st.short) m[st.short] = st.only; });
  return m;
})();

/* ---------- AND WHICH SPINE ROWS ARE A TICK RATHER THAN A VALUE § */
const TICK_ROW = (() => {
  const m = {};
  SPINE_EXTRA.forEach(x => { if (x.tick) m[x.row] = true; });
  return m;
})();

/* ---------- PUT ROWS IN SPINE ORDER, AND FILL WHAT IS MISSING § */
/* ---------- AND ONE OF THE TWO DOCUMENTS DOES NOT WANT THE DASHES § */
function spineRows_(rows, opts) {
  const say = {};
  const extra = [];
  rows.forEach(r => {
    /* EVERY ROW IS PUSHED UNDER ITS SPINE NAME (a price row's `row`, the step's `short`): no translation table (check-spine). */
    const k = r.k;
    if (!k) { extra.push(r); return; }
    if (SPINE.indexOf(k) === -1) { extra.push(r); return; }
    if (!say[k]) say[k] = Object.assign({}, r, { k: k });
  });
  const fill = !opts || opts.fill !== false;
  /* WHICH DOCUMENT IS ASKING. § */
  const on = (opts && opts.on) || '';
  /* ---------- AND A ROW WHOSE FIGURES WENT ONTO A QUESTION IS NOT A ROW TO INVENT § */
  const gone = (opts && opts.said) || {};
  const out = SPINE.map(k => (say[k] || (fill && !gone[k]
    && onlyHas_(ONLY_ON[k], on) ? {
    /* `blank` MARKS A ROW THE SPINE ADDED because neither document had one — it holds its place in the sequence and takes half the height of a row with something in § */
    n: '', k: k, v: TICK_ROW[k] ? '' : dash_(), mul: '', rate: '', total: '', free: true,
    faint: !TICK_ROW[k], blank: !TICK_ROW[k], tick: TICK_ROW[k] ? false : undefined,
  } : null))).filter(Boolean);
  return out.concat(extra);
}

/* THE FORM'S ROWS IN SPINE ORDER: the questions, their priced figures merged on, the room, the note. */
function formRows_(L) {
  /* `L` IS NULL UNTIL ENOUGH IS ANSWERED TO COST IT — no subjects, or no venue on a shared class. § */

  /* ---------- ONE LIST, AND IT IS THE FORM § */
  const steps = stepRows_();
  /* A CHILD'S FORM HAS THE QUESTIONS AND NO FIGURES (398) — no priced rows, no figure columns, no total. */
  const kid = !may_('prices');
  const priced = L && !kid ? breakdownRows(L) : [];

  /* ---------- WHICH PRICED LINES BELONG TO A QUESTION § */
  /* ONE RULE, ASKED TWICE. § */
  /* ---------- THE BASE LINE MERGES ONTO THE TUTOR ROW LIKE EVERY OTHER PRICED LINE § */
  const ownRow = r => true;

  /* ---------- THE BASE LINE SAID THE TUTOR'S NAME, AND SO DID THE TUTOR ROW § */
  /* THE FIGURES, NOT THE NAME. Merged onto the Tutor row, whose value is already the tutor. */
  priced.forEach(r => { if (r.key === 'base') r.v = ''; });

  const byStep = {};
  priced.forEach(r => {
    if (!ownRow(r)) return;
    if (r.step && !byStep[r.step]) byStep[r.step] = r;
  });
  /* WHICH PRICED ROWS WERE CONSUMED BY A QUESTION, under the name the spine knows them by — so
     `spineRows_` does not invent a blank for a row whose figures are already on the card. */
  const merged = {};
  steps.forEach(r => {
    const p = byStep[r.id];
    if (!p) return;
    /* A ROW'S OWN FIGURE STAYS when its priced line has none: the week's `× 4` was wiped by its day lines' blank (525). */
    r.mul = S_(p.mul) ? p.mul : (r.mul || ''); r.rate = p.rate; r.total = S_(p.total) ? p.total : (r.total || '');
    p.used = true;
    if (p.k) merged[p.k] = true;
  });

  /* WHAT THE QUESTIONS ALREADY SAY, both by name and by which step they stand for. § */
  const said = {};
  const mine = {};
  steps.forEach(r => { said[norm(r.k)] = true; mine[r.id] = true; });

  /* ---------- A CONSEQUENCE SITS UNDER THE ANSWER THAT CAUSED IT § */
  const AFTER = { complexity: 'subjects' };

  const leftover = priced.filter(r =>
    !r.used && !said[norm(r.k)] && !(ownRow(r) && mine[r.step]));

  const placed = {};
  const body = [];
  steps.forEach(r => {
    body.push(r);
    /* THE ROOM IS OURS TO SET (owner, 7 Nov), so the unpriced form says so under Venue as the priced one does. */
    if (r.id === 'loc' && !priced.some(p => p.k === 'Room')) body.push({ n: '', k: 'Room', v: 'set by us', mul: '', rate: '', total: '', step: '', free: true });
    leftover.forEach(p => {
      if (placed[p.key] || AFTER[p.key] !== r.id) return;
      placed[p.key] = true;
      body.push(p);
    });
  });

  /* THE SPINE APPLIED AS THE LIST IS BUILT, not to a `const` afterwards — which is what the last version did, and `Assignment to constant variable` took the whole § */
  /* `on` SAYS WHICH OF THE FORM'S TWO BRANCHES THIS IS, so the other one's rows are not invented as dashes — see the note over `SPINE_EXTRA`. § */
  /* ---------- A DAY THE WEEK LEFT OUT IS NOT A DAY TO INVENT § */
  const weekLeft = weekLeft_(steps);
  const rows = spineRows_(body
    .concat(leftover.filter(p => !placed[p.key]))
    .concat([noteRow_()]), { on: bookOn_(), said: Object.assign({}, merged, weekLeft) });
  /* ---------- THE PICTURE IS DRAWN FROM THIS LIST, NOT FROM ITS OWN § */
  /* ---------- ONE SEQUENCE OF LINE NUMBERS, COUNTED AFTER THE MERGE § */
  return rows;
}

/* ONE RENDERER, BOTH DOCUMENTS (owner, 8 Nov): the form is `bookingDoc_(null, foot)`, a saved booking `bookingDoc_(j, foot)` — same rows, filled and read-only. */
function bookingDoc_(j, foot, price) {
  const L = j ? null : (price !== undefined ? price : bookPrice());
  const kid = !j && !may_('prices');
  const rows = j ? jobRows(j) : formRows_(L);
  /* ONE SEQUENCE OF LINE NUMBERS, counted after the spine has put the rows in order. */
  let seq = 0;
  rows.forEach(r => { if (r.n !== '') r.n = String(++seq).padStart(3, '0'); });
  const pay = j ? jobMoney_(j) : null;
  const wait = j ? norm(j.kind) === 'waitlist' : isWaiting_();
  /* THE FOOT, LINE FOR LINE: Discount, then an admin's money lines (`moneyLines_`) or everybody else's total bar. */
  const lines = j ? !pay.none && !wait && pay.more.length : false;
  const pays = j ? (lines ? moneyLines_(pay) : '') : (kid ? '' : payRow_(L));
  const base = {
    lines: [],
    cols: j ? !pay.none : !kid,
    rows: rows.map(receiptRow),
    before: (j ? (pay.none || wait ? '' : discountSaid_(j)) : discountRow_(L)) + pays,
    foot: foot || '',
  };
  if (!j) return receiptHtml(Object.assign(base, {
    client: BOOKING.client || (USER && USER.name) || '',
    noTotal: kid || !!pays,
    /* £0.00 IS NOT A PRICE, IT IS AN ANSWER NOBODY GAVE. */
    total: (L && L.total > 0) ? fmtMoney_(L.total) : dash_(),
  }));
  return receiptHtml(Object.assign(base, {
    /* `done` marks the saved document read-only; `stage`, `was` and `accepted` pick its stamp. */
    done: true, stage: jobStage_(j), was: norm(j.kind) || 'session', accepted: jobAccepted_(j),
    totalLabel: pay.label || (wait ? text_('your-seat') : 'Cost'),
    total: pay.total,
    noTotal: !!pay.none || !!lines,
    more: lines ? [] : pay.more,
    ref: 'Session ' + esc(String(j.id || j.jobId || '')),
  }));
}
/* KEPT AS IT IS TYPED, REDRAWN ON A CHANGE. § */
document.addEventListener('input', e => {
  const el = e.target && e.target.closest && e.target.closest('input[data-do="book-disc"]');
  if (!el || el.dataset.field !== 'discValue') return;
  BOOKING.discValue = String(el.value || ''); bookKeep_();
});
document.addEventListener('change', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-do="book-disc"]');
  if (!el || el.dataset.field !== 'discValue' || !(typeof may_ === 'function' && may_('admin'))) return;
  BOOKING.discValue = String(el.value || '').trim();
  drawBooker();
});

/* ---------- `joinBlock` STOOD HERE, UNDER THE PAPER, AND IT IS THREE PIECES OF THE PAPER NOW § */

/* REDRAW WITHOUT MOVING. § */
/* ---------- KEEPING THE PLACE ACROSS A REDRAW § */
function redrawBooker_(draw) {
  const card = $('bookr');
  const held = bookFocusOf_(card);
  const pane = card && card.closest('.pane'), was = pane ? pane.scrollTop : 0, y = window.scrollY || 0;
  /* ONLY WHAT CHANGED IS TOUCHED (owner, 12 Nov: "it jumps me back up to the top"): the card is patched against a fresh
     `bookerCard()`, so the Find page round it is never rebuilt; no card, the caller paints. */
  let done = false;
  try {
    const t = document.createElement('div');
    t.innerHTML = card && card.isConnected ? bookerCard() : '';
    if (t.children.length === 1 && t.firstElementChild.id === card.id) { patchNode_(card, t.firstElementChild); done = true; }
  } catch (e) { done = false; }
  if (!done) draw();
  bookFocusBack_(held);
  const keep = () => {
    const now = $('bookr') && $('bookr').closest('.pane');
    if (now && was && Math.abs(now.scrollTop - was) > 1) now.scrollTop = was;
    if (Math.abs((window.scrollY || 0) - y) > 1) window.scrollTo(window.scrollX || 0, y);
  };
  if (!done) { keep(); requestAnimationFrame(keep); }
}

/* A NODE MADE TO MATCH ANOTHER, keeping every element whose shape is the same — so a focused control stays the one in the page. */
function patchNode_(old, fresh) {
  if (old.nodeType !== fresh.nodeType || old.nodeName !== fresh.nodeName) { old.replaceWith(fresh); return; }
  if (old.nodeType !== 1) { if (old.nodeValue !== fresh.nodeValue) old.nodeValue = fresh.nodeValue; return; }
  [...old.attributes].forEach(a => { if (!fresh.hasAttribute(a.name)) old.removeAttribute(a.name); });
  [...fresh.attributes].forEach(a => { if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value); });
  /* A CONTROL'S LIVE STATE IS A PROPERTY, NOT ITS ATTRIBUTE: set from what was drawn, unless it is being typed in now. */
  const ctl = /^(SELECT|INPUT|TEXTAREA)$/.test(old.tagName);
  if (!ctl && old.innerHTML === fresh.innerHTML) return;
  const a = [...old.childNodes], b = [...fresh.childNodes];
  if (a.length !== b.length) old.replaceChildren(...b);
  else a.forEach((n, i) => patchNode_(n, b[i]));
  if (!ctl) return;
  if (/^(checkbox|radio)$/.test(old.type)) old.checked = fresh.hasAttribute('checked');
  else if (old.options) old.selectedIndex = Math.max(0, [...old.options].findIndex(o => o.hasAttribute('selected')));
  else if (document.activeElement !== old && old.value !== (fresh.getAttribute('value') || '')) old.value = fresh.getAttribute('value') || '';
}

/* ---------- AND THE FOCUS STAYS ON WHAT WAS JUST ANSWERED § */
function bookFocusOf_(card) {
  const a = document.activeElement;
  if (!card || !a || a === document.body || !card.contains(a) || !a.dataset || !a.dataset.do) return null;
  const fine = !!(window.matchMedia && matchMedia(CAN_HOVER_).matches);
  const tick = a.tagName === 'INPUT' && a.type === 'checkbox';
  if (!(tick || a.tagName === 'BUTTON' || (a.tagName === 'SELECT' && fine))) return null;
  return { tag: a.tagName, data: bookDataOf_(a), value: tick ? a.value : null };
}
const bookDataOf_ = el => JSON.stringify(Object.keys(el.dataset).sort().map(k => [k, el.dataset[k]]));
function bookFocusBack_(k) {
  if (!k) return;
  const card = $('bookr');
  if (!card) return;
  const el = [...card.querySelectorAll('[data-do]')].find(x => x.tagName === k.tag && bookDataOf_(x) === k.data
    && (k.value === null || x.value === k.value));
  if (el && !el.disabled && document.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e) { /* focus is a nicety; an old browser without the option still works */ } }
}

/* THE BOOKING COLUMN WAS HERE; it is Find › Booking (find-only, 16 Nov) and go('booking') opens the branch. */
