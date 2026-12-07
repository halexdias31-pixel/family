# Premise layers for every subject (DRAFT for the owner's review, 7 Dec 2026)

The owner's target (docs/derive.md): a subject is the set of concepts that reach the same root premise group in the learning web, and exam-board subjects are views onto it. Premises are the one hand-written part of the web, so each line below waits for the owner's yes, no or rewording. **Nothing here is wired into the live site** except Maths, whose premises are already in `data/settings/premises.json`. Every other subject keeps the Ofqual register view until its layer is reviewed and its web is built.

Each layer is cut to the most fundamental presuppositions, with as few roots as possible. A premise one subject needs and another already states is not repeated; it is named as shared.

## Shared roots (needed by every subject)
- **pr.logic**: a statement is true or false, never both; not, and, or, if … then. (In premises.json.)
- **pr.collection**: things can be grouped and a thing is in a group or not. (In premises.json.)
- **pr.equality**: two things can be the same in some respect. (In premises.json.)
- **pr.sign** (new): a mark or sound can stand for something other than itself.
- **pr.before-after** (new): events happen one after another, and an earlier one can bring about a later one.

## Maths (root group name: Mathematics, Wikidata Q395); already in premises.json
- pr.successor: every number has a next one.
- pr.counting: one number to each thing; the last says how many.
- pr.order: less than, greater than.
- pr.addition: counting on.
- pr.subtraction: counting back, the missing part.
- pr.multiplication: repeated addition.
- pr.division: equal sharing, the missing factor.
- pr.place-value: a digit counts groups of ten.
- pr.measure: how many equal units fit.
- pr.space: points, lines, turns (Euclid's premises).

## English (root group: English language, Q1860); planned in docs/concept-web.md
- en.sounds: speech is made of a small set of distinct sounds.
- en.letters: writing is made of a small set of letters, in an order on the line.
- en.sound-letter: a letter or group of letters stands for a sound (rests on pr.sign).
- en.word-meaning: a word carries a meaning, and the same word means the same thing each time.
- en.sentence: words in an order say who did what (a statement can be true or false: pr.logic).
- en.purpose: a text is made by someone, for someone, to do something (tell, persuade, move).

## Science (root group: natural science, Q7991); one group, with Biology, Chemistry and Physics as views
- sc.observe: what happens can be seen or measured, and the same conditions give the same result.
- sc.matter: everything is made of matter, which has mass and takes up space.
- sc.particles: matter is made of tiny particles that move.
- sc.energy: change needs energy, which is passed on but not made or lost.
- sc.force: a push or pull changes how a thing moves.
- sc.living: a living thing takes in, grows, reproduces and dies.
- sc.cause-test: a cause is found by changing one thing and keeping the rest the same.

## History (Q309)
- hi.past: things happened before now, in an order (rests on pr.before-after).
- hi.evidence: we know the past only through what it left: objects, writings, remains.
- hi.people-choose: people in the past chose and acted for reasons of their own.
- hi.change: some things change over time and some stay the same.

## Geography (Q1071)
- ge.place: every thing is somewhere, and places can be found from each other (rests on pr.space).
- ge.earth: the Earth's land, water and air change by natural processes.
- ge.people-place: people live in places, use them and change them.
- ge.map: a map is a sign of a place (rests on pr.sign).

## Religious Studies (Wikidata id to confirm)
- rs.belief: people hold beliefs about what is ultimately true and good.
- rs.practice: beliefs are lived out in practices, texts and communities.
- rs.ethics: some acts are right and some wrong, and people give reasons for which.

## Languages other than English (one group, each language a view; Wikidata id to confirm)
- ml.other-signs: another people uses other sounds and words for the same meanings (rests on en.word-meaning and pr.sign).
- ml.grammar: each language has its own rules for putting words in order.

## Computing (Q21198)
- co.instruction: a machine follows instructions exactly, one after another.
- co.data: information can be written as symbols (ultimately two states) (rests on pr.sign).
- co.algorithm: a task can be broken into steps that always finish.

## Economics and Business (Q8134)
- ec.scarcity: wants are more than the things to meet them, so choices must be made.
- ec.exchange: people trade what they have for what they want, for mutual gain.
- ec.money: money is a sign of value that everyone accepts (rests on pr.sign).

## Art and Design, Design and Technology (Q735; D&T id to confirm)
- ar.make: a person can make a thing on purpose, from materials, to a plan.
- ar.see: form, colour and line are seen and can show or move.

## Music (Q638)
- mu.sound: sound is vibration, high or low, long or short, loud or soft.
- mu.pattern: sounds in an order and at times make rhythm and melody.

## Physical Education (Wikidata id to confirm)
- pe.body: the body moves by muscles and is changed by use and rest.
- pe.rules: a game is a set of agreed rules.

## Psychology, Sociology, Citizenship (Q9418, Q21201; Citizenship id to confirm)
- ps.mind: a person perceives, remembers, feels and decides.
- so.society: people live in groups with roles, rules and shared ways.
- ci.law: a community makes laws, and a citizen has rights and duties under them.

## For the owner to decide
1. Are the shared roots right, and is it right to add pr.sign and pr.before-after beside the maths ones?
2. Should Science stay one group with Biology, Chemistry and Physics as views, as above?
3. Each line above: keep, cut or reword.
4. The labels: each group takes its Wikidata item's English name. For Maths this means "Mathematics", so the site would stop saying "Maths". Or should "Maths" stay as the shown short name?
