# Refactor and derive (owner, 6 Dec 2026)

The owner's standing instruction: **refactor and derive everything**.

- **Refactor** = one way to do each thing, each fact in one place (covers unifying and fewer sources of truth; see `docs/ssot.md`).
- **Derive** = nothing hand-picked that could be worked out from a root. A choice that is not a root is a bug.

## The roots (the only things allowed to be chosen)
1. **Outside-world facts**: government curricula (DfE, Ofqual register), exam boards' own papers and mark schemes, Wikidata, the calendar and council term dates, published texts.
2. **One premise per web**: the learning web's starting premise (sequences of numbers); everything in it derived.
3. **The owner's personal and business choices**: his Docket, his prices and rates, his places, his people, the few style roots (`--space`, `--ratio`, the hues).

Everything else is derived from these. Each derived thing names its root.

## Defaults until the owner says otherwise
- **Main menu** (Learn · Docket · Tutoring): derived from the data's own `goal` values (knowing, again, teaching, own, business), so a new goal adds an entry and none is hand-placed. Long term the home page is simply the Finder's first choice.
- **Subjects**: from the Ofqual register of what is examined; the learning web replaces this for maths first, then other subjects as the web grows.
- **Order** (subjects, menu, Finder steps, pills): by rule, never by hand. The Finder offers the facet that splits the current set most evenly first; ties go by the learning web's build order.
- **Words and labels**: each word carries its Wikidata sense where one exists; a word without one is listed as a gap.
- **Sizes and colours**: from the style roots by rule (`tools/checks/derived.js`).
- **Card pills**: the facets the path did not fix, each once (the one card rule).

## How work proceeds
- Inventory: list every hand-picked value, say which root it should derive from, or mark it a root (in `docs/ssot.md`).
- One PR per item: replace the choice with its derivation, prove behaviour unchanged where money, dates or what children see are involved, and add a check that fails if the choice comes back.
- Stop when every remaining value is a root.
