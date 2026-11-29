# The question screen — derived, uniform, or hand-set

Owner, 29 Nov: the whole question screen a child sees must be derived and uniform. Every button is the one button (an
actions.json `card` row, drawn by `tile_` through the one renderer: one shape, size and colour tokens). This lists every
element on the screen in the order the card draws it (kinds.json `question.card.question.parts.order`) and its state.

| Element | Where it is made | Derived | Uniform | State |
|---|---|---|---|---|
| The card itself | `renderCard` (js/cards-render.js) via `cardOfItem_`, kinds.json `question.card` | yes | yes | done |
| Picture (`pic`) | kinds.json `question.card.question.stem` (`qCardPic_`) | yes | yes | done |
| Tags (`tags`) | kinds.json `question.card.tags` (subject, board, level, key stage, year) | yes | yes | done |
| Stem words (`stem`) | the question's own text (`qsheet-stem`) | yes (data) | yes | done |
| Part words (`words`) | the part's own text (`qsheet.qtext`) | yes (data) | yes | done |
| Options (`choices`) | js/find-marking.js `choiceList_`: a list read A, B, C, typed on the keypad's letters | yes (from `choices`) | yes (a text list, not buttons) | done |
| The answer sheet (`theirs`) | js/find-cells.js `ansBox_`, the face from qtypes.js `qtFace_` (qengine.json types): one lined sheet for every part, a table's cells, a guide's slot (29 Nov) | yes | yes | done |
| Type button | actions.json `kp-type` row (kind `answer`), drawn by `actionOpts_` in `kpField_` (29 Nov) | yes | yes (the tile) | done |
| Tool row: Pen, Measure, Read aloud, Calculator | actions.json rows `qt-pen`, `qt-inst`, `read-aloud`, `qt-calc` (kind `question`), read by js/qtools.js `QT_TOOLS` (29 Nov); lit state and the calculator's paper rule stay in `qtToolOpts_` / `QT_TILE` | yes | yes (the tile) | done |
| Undo | actions.json `pad-undo` row (kind `question`) | yes | yes | done |
| Check | js/qtools-row.js `qtCheckOpts_`: the act follows the part's marker (`qp-check`, `qp-cells-check`, `pad-check`, `qp-noscheme`, `qp-send`) | yes (from the marker) | yes (`send: true`, the one Check tile) | done: its act is behaviour, its look the tile's |
| Share | the card's own row (`kcFour_` lead tile) | yes | yes | done |
| Row order | qengine.json `buttons`, every tile in its place, greyed where a part cannot use it (`qtAll_`) | yes | yes | done |
| Verdict (`verdict`) | `fcVerdict_` (find-cells.js), the latest submission's words | yes | yes | done |
| Saved line | `fcSaved_` | yes | yes | done |
| Answer card (`answer`) | `qans-card`, kinds.json `question.card.question.box` | yes | yes | done |
| Keypad keys | js/keypad-keys.js: its own `kp-key` buttons, laid out per layer (maths, letters, the options' letters) | partly (layers from qengine.json `padLayer`) | no: the keys are not the tile | **still hand-set**: the keys are a keyboard, not card actions; making each key a tile is the next step |
| Pen/measure overlays (ruler, protractor, calculator float) | js/find-measure.js, js/calc.js: drawn instruments | n/a (instruments) | own look | hand-set (instruments, not buttons) |

Colours on the screen: every grey (and the paper's inverse, black on white, and the email's panes) is a step in `--greys`
(style.css), written as hex by tools/bundle.js; hues stay hues. Corners: every one `--r-round`. Text size: the browser's.

Fixed 29 Nov on this branch: the Type button (was a hand-made `<button class="kp-type">`), the tool tiles (were a hand list
in js/qtools.js), the guide's slot (was its own box), the paper and email colours (were fixed hex).
