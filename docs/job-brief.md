# The job brief

Every job is briefed in this one shape, five lines, nothing else:

1. **Seen:** what the owner saw, where, on what (his words; the screen's path of pills).
2. **Rule:** the stated rule it breaks (`because: <id>` from data/settings/axioms.json; a new rule goes there first).
3. **Code:** the file and function that owns it (one place).
4. **Test:** the rule test that fails on it now and passes after (a `// @check` tool or tools/checks/ card, its `--prove` break naming this case), run on the live data's shape (tools/shape.js).
5. **Done:** seen live: merged on green, deployed, and the live look after the deploy (tools/live-check.js) green on that commit.
