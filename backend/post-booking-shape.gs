/* WHO, WHEN, WHERE AND WHAT IT COSTS, checked once for a new lesson and for an event made a lesson. `it` is the event (start, rrule, rdate,
   exdate, moved); the result is { error } or { ls, tutor, learner } — the lesson not yet saved. */
function lessonShape_(me, body, it, opts) {
  const admin = rankAtLeast_(me, 'admin');
  /* WHO IT IS FOR: an id, else a child of theirs by name (the booking form's), else themselves. */
  /* AN ADMIN BOOKING A CLIENT IN (owner, 30 Nov): the name is looked for among the named payer and their children, not the admin's own. */
  const fam = admin && S(body.payerId) ? findPerson('', S(body.payerId)) : null;
  const pool = fam ? [fam].concat(acceptedChildren(pidOf_(fam))) : acceptedChildren(pidOf_(me));
  const byName = S(body.learner) ? pool.find(c => key(personDisplayName(c)) === key(body.learner) || key(firstNameOf_(c)) === key(body.learner) || key(nameFor_(c)) === key(body.learner)) : null;
  if (fam && !byName && !S(body.learnerId)) return { error: text_('msg-who-is-the-lesson-for') };
  const learner = S(body.learnerId) ? findPerson('', S(body.learnerId)) : (byName || me);
  if (!learner) return { error: text_('msg-who-is-the-lesson-for') };
  const yours = p => pidOf_(p) === pidOf_(me) || acceptedChildren(pidOf_(me)).some(c => pidOf_(c) === pidOf_(p));
  /* SIBLINGS (owner, 28 Nov): one lesson, its learners; the first is where it is kept. */
  const more = (Array.isArray(body.learnerIds) ? body.learnerIds : S(body.learnerIds).split(',')).map(x => S(x).trim()).filter(Boolean).map(x => findPerson('', x));
  if (more.some(x => !x)) return { error: text_('msg-who-is-the-lesson-for') };
  const group = [learner].concat(more).filter((x, i, a) => a.findIndex(y => pidOf_(y) === pidOf_(x)) === i);
  const mine = group.every(yours);
  if (!mine && !admin) return { error: text_('msg-you-can-book-only-for-yourself'), why: 'not-yours' };
  /* THROUGH WHOM (owner, 28 Nov): @family, or another company's name; only an @family lesson is priced. */
  const through = S(body.through || it.through).trim().slice(0, LINE_MAX) || LESSON_US, ours = lessonOursPure_({ through });
  /* ITS PLACE, one private record (placeId, else a place's name); Online carries the Meet link. */
  const place = placeFindPure_(allPlaces_(), S(body.placeId || it.placeId), S(body.place || body.venue));
  if (S(body.placeId) && !place) return { error: text_('msg-that-place-is-not-one-of') };
  /* THE PAYER: the booker, or (an admin making it) the one named, else a parent of the learner, else the learner. */
  const named = admin && S(body.payerId) ? findPerson('', S(body.payerId)) : null;
  const payer = named || (admin && !mine ? (acceptedParents(pidOf_(learner))[0] || learner) : me);
  const tutor = findPerson(S(body.tutor), S(body.tutorId));
  if (!teaches_(tutor)) return { error: text_('msg-choose-a-tutor') };
  if (pidOf_(tutor) === pidOf_(learner)) return { error: text_('msg-a-tutor-cannot-book-a-lesson') };
  const minutes = Math.round(N(body.minutes || it.minutes) || 60);
  /* NO SHORTEST OR LONGEST LESSON (owner, 2 Dec: no limits but the world's): only that it takes some time. because: owner+world (change takes time) */
  if (!(minutes > 0)) return { error: text_('msg-how-long-is-the-lesson') };
  if (lsMin_(whenRead_(it).start) == null) return { error: text_('msg-when-is-the-first-lesson') };
  if (it.rrule && !/^(RRULE:)?FREQ=(WEEKLY|DAILY)(;[A-Z]+=[A-Z0-9,]+)*$/i.test(it.rrule)) return { error: text_('msg-that-repeat-is-not-one-the') };
  /* ONE LINK (owner, 9 Dec: any task can carry a link): an online lesson's Meet link is its `link`, the place's or the one sent; no `meet` field. */
  const link = (place && lessonMeet_(place.link)) || lessonMeet_(body.link);
  if (S(body.link) && !lessonMeet_(body.link)) return { error: text_('msg-an-online-lesson-takes-a-google') };
  /* FROM TODAY (or the first one) TO THE END DATE, EVERY WEEK, NO HOLIDAY SKIPPED: money counts forward only (owner, 28 Nov). */
  /* NO END DATE (owner, 29 Nov): open-ended, every week until stopped; its dates are drawn a year ahead (lessonHorizonPure_), end ''. */
  const end = lessonEnd_(body, it);
  const now = tickIso_(Math.floor(Date.now() / 6e4)), from = now.slice(0, ISO_DAY_LEN);
  const plan = lessonPlanPure_(whenWrite_(Object.assign({}, it), Object.assign(whenRead_(it), { start: lessonFirstFromPure_(it, now) || whenRead_(it).start })), end || lessonHorizonPure_(now));
  if (!end && plan.term) plan.term.name = 'from ' + LESSON_DMY_(plan.term.from);
  const dates = plan.dates.filter(d => d > now);
  if (!plan.term || !dates.length) return { error: text_('msg-no-lesson-falls-between-the-start') };
  /* THE TUTOR'S YES IN ADVANCE, and nobody booked twice. */
  /* WHO CAN TAKE IT (canTakePure_): what they teach, and no other lesson of theirs at the same time (tutorBusy_). because: owner+should.now */
  /* A STANDING ARRANGEMENT (`opts.standing`, server-side only: the regular clients' sessions moved in, owner 29 Nov) is a fact already
     agreed, not a request: who-can-take is not asked of it (the owner's Docket holds those same lessons as events, so it read as busy). */
  const cant = opts && opts.standing ? '' : canTakePure_(qualsList_(tutor), body.subject || it.subject, body.level || it.level, dates, minutes, tutorBusy_(tutor, dates[dates.length - 1]));
  if (cant === 'subject') return { error: personDisplayName(tutor) + ' does not teach that subject at that level.', why: 'not-theirs' };
  if (cant) return { error: personDisplayName(tutor) + ' already teaches another lesson at that time: choose a time that does not overlap it.', why: 'clash' }; // because: owner+should.now+persons (the only refusal the world makes: one person in two lessons at once)
  /* THE VENUE AND ROOM HELD TO THEIR DECLARATION (kinds.json booking fields), refused when too long, never cut. */
  /* THE VENUE IS THE PLACE'S, by `placeId` (worked out when shown); typed only when there is no place. */
  const lsPlace = place ? '' : S(body.venue).trim(), lsRoom = S(body.room).trim();
  const lsBad = itemKind_('booking').fields.filter(F => F.f === 'venue' || F.f === 'room').map(F => itemField_(F, F.f === 'venue' ? lsPlace : lsRoom).bad).filter(Boolean);
  if (lsBad.length) return { error: lsBad.join(' '), why: 'fields' };
  const pb = Object.assign({}, body, { venue: place ? S(place.name) : S(body.venue), link });
  let price = ours ? lessonPrice_(pb, tutor, dates, minutes) : {};
  if (!price) return { error: text_('msg-that-lesson-could-not-be-priced') };
  /* LEARNERS THAT VARY EACH WEEK (owner, 30 Nov): every possible learner held; one lesson priced for 1, 2, … of them by the same rules, each
     session then priced by who came (lessonOncePure_); the booking's own figures are for everyone, the default. */
  const varies = TRUE_(body.varies || it.varies) && group.length > 1;
  let seat = null, money = {};
  if (varies && ours) {
    const each = group.map((g, i) => (i ? lessonPrice_(pb, tutor, dates, minutes, i + 1) : price));
    if (each.some(x => !x)) return { error: text_('msg-that-lesson-could-not-be-priced') };
    seat = { varies: true, came: it.came && typeof it.came === 'object' ? it.came : {} }, money = seatPence_(each, dates.length);
    price = each[each.length - 1];
  } else if (varies) seat = { varies: true, came: it.came && typeof it.came === 'object' ? it.came : {} };
  const ex = (Array.isArray(it.exdate) ? it.exdate : []).filter((d, i, a) => a.indexOf(d) === i);
  const ls = Object.assign({}, it, { kind: 'lesson', minutes, rrule: S(it.rrule), rdate: Array.isArray(it.rdate) ? it.rdate : [],
    exdate: ex, moved: Array.isArray(it.moved) ? it.moved : [], term: S(plan.term.name), from, end,
    tutorId: pidOf_(tutor), learnerId: pidOf_(learner), learners: group.map(x => pidOf_(x)), payerId: pidOf_(payer), through, placeId: place ? S(place.id) : '',
    subject: S(body.subject || it.subject).slice(0, LINE_MAX), level: S(body.level || it.level).slice(0, TAG_MAX),
    venue: lsPlace, room: lsRoom, link,
    paid: {}, bookedAt: now }, seat || {});
  whenWrite_(ls, { start: whenRead_(it).start, dates });
  /* ITS MONEY IS ITS AGREEMENT'S (booking.gs agreementMoney_): set to those who agreed, never a child. because: site.holds+owner */
  if (ours) ls.agreement = Object.assign({ set: agreementSet_(ls), totalPence: price.totalPence, perLessonPence: price.perLessonPence, tutorPayPence: price.tutorPayPence }, money);
  if (!S(ls.title)) ls.title = ('Lesson ' + S(ls.subject)).trim().slice(0, LINE_MAX); // because: should.now (a title only as long as a line needs)
  return { ls, tutor, learner };
}
