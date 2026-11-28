# What still moves (audit, 28 Nov, branch `static-1`)

The owner (28 Nov): "least dynamic wins"; a static page feels sturdier. This is the list of every remaining source of motion in `js/` and
`style.css` after `static-1` (the Type button; the keypad never scrolls the page). Nothing here was changed. Grouped, most noticeable
first within each group; line numbers are as of `static-1`.

## 1. Page scrolls the site does by itself (the page jumps under the finger)

| Where | What moves, and when |
|---|---|
| js/shell-go.js:74 | The whole window jumps to the top of the new screen (`scrollIntoView`) every time you go to another screen in the flow layout. |
| js/shell-pages.js:68 | A page turned to by a tap (a question opened, its answer shown) is scrolled to the top, after the slide's fills have run. |
| js/find-pages.js:284 | Opening a question at a named part scrolls that part to the top, one task after the card is drawn (`Q_SCROLL_TO`). |
| js/find-bundles.js:364 | `stuffKeepPlace_`: when pages above are filled or emptied, the window is scrolled by the height difference to hold the view (a correction jump, visible on slow frames). |
| js/book-spine.js:586-588 | Redrawing the booking card puts the window's scroll back where it was, now and again a frame later (a visible snap if the redraw shifted it). |
| js/shell-click.js:147 | Opening a sheet (an inline panel) scrolls it into view (`block: nearest`). |
| js/shell-click.js:204, 233-234 | Going back a step puts the old scroll back, then again after a frame, 250 ms and 600 ms (up to four snaps as Find repaints late). |
| js/me-account.js:87 | Apply: the form below is smooth-scrolled to (the only `behavior: 'smooth'` left). |
| js/me-settings.js:46 | Adding a qualification scrolls its new row into view (`block: nearest`). |
| js/shell-go.js:179 | Restoring a screen puts saved scroll offsets back on its inner scrollers. |

## 2. Scrolls inside a box (the page stays, the box's content moves)

| Where | What moves, and when |
|---|---|
| js/find-pages.js:155-161 | A card with a pen whose pane must scroll opens scrolled towards its picture and bar. |
| js/find-bundles.js:284, 397 | A pane emptied, or a new question opened, is put back to its top (`scrollTop = 0`). |
| js/book-rows.js:328 | The booking list's pane scrolls to bring the chosen row and its head into view. |
| js/keypad-keys.js:286-291 | While typing, a long answer's drawing scrolls sideways or down inside its box to keep the caret in sight (only the box moves, never the page). |
| js/calc.js:47 | The calculator's line scrolls to its end as you type. |

## 3. Things that slide, grow or fade as content opens or arrives (layout visibly moves)

| Where | What moves, and when |
|---|---|
| js/shell-click.js:301-321 (`expand_`) | Opening a sheet, a fold (`<details>`, :360) or a step (:222): everything below slides down from where it was (FLIP `translate`, `--dur-move` 280 ms, spring ease) and the new content wipes open. |
| js/shell-click.js:325-340 (`expandOut_`) | Closing one: it fades out, then everything below slides up to close the gap. |
| js/shell-boot.js:290-294, style.css:1102 | Whatever replaces the loading dots fades in (`.arrive`, 440 ms); the dots' slot is held at `min-height: 6rem` (style.css:1095) and the real content then grows or shrinks the page. |
| js/writings.js:189-200 | Late sources (writings, mechanics, chemistry) landing repaint the Find column in front a moment after it was drawn: lists and counts change and the page below shifts. |
| js/find-pages.js:169 (`paneReach_`), :234 | A card's pane is shrunk-to-fit (zoomed) after its content arrives, and again on later arrivals: the card resizes once drawn. |
| js/fig-place.js:185 | Every added drawing, a resize and a font load re-place figure labels a frame later (labels shift slightly). |
| js/find-quick.js:120-124 | A tapped filter repaints Find's chips and results after a frame plus a task: the chip row reflows and the list below changes. |
| js/keypad-keys.js:413-416, style.css:3434 | New in `static-1`: a box low on the screen puts the keypad on the top of the screen instead of the foot (the pad itself, not the page). |
| js/keypad-keys.js:444 (`kpPin_`) | The keypad is lifted by the visual-viewport gap on every Safari pan and resize (iPhone). |
| style.css:972-978, js/shell-click.js:636-661 | Toasts slide in and out (`translate`, spring), stacked. |
| style.css:419-434 | Paged layout only: whole screens slide sideways (`transform .3s`); off in the flow layout (style.css:1250). |

## 4. Endless animations (always moving while on screen)

| Where | What moves, and when |
|---|---|
| style.css:4408-4437 | Science animations (`.sa`): steps fade in turn on a 10 s loop, arrows flow, parts jiggle, slide, spin, swing and pulse, forever (off under reduced motion). |
| style.css:4397, 4401 | A picture with `kc-pan` slowly zooms and drifts back and forth, forever. |
| style.css:4386-4400, 4139 | Timelines: the line grows and each stop rises in as it is drawn or scrolled into view (`animation-timeline: view()`); `tl-pop` pops a stop in. |
| style.css:1084-1089 | Loading spinners and busy buttons/tiles rotate. |
| style.css:3388-3389, 1209, 3616 | Carets blink (the keypad's, the calculator's, the mental-maths one). |

## 5. Press feedback (small, on touch)

| Where | What moves, and when |
|---|---|
| style.css:496, 1904, 3002-3021 | Tapped cards and rows shift/scale (`transform`) and their arrow moves on press. |
| style.css:523-533, 2884-2893, 1184-1191, 1664-1674 | Buttons, tiles, chips and `.hr` controls scale and recolour on press (`--dur-quick` 120 ms). |
| style.css:554-565, 885-891 | Fields' focus ring and tick boxes animate their colour/shadow. |
| style.css:1231 | Feed pictures scale on press. |
| js/shell-click.js:796, 849 | A slow act shows its ring at once and works a frame later; the pressed look is cleared two frames later. |

## 6. Focus jumps (focus, and on some browsers the page, moves by itself)

| Where | What moves, and when |
|---|---|
| js/map.js:513 | After adding a docket question, focus jumps to the add box 400 ms later (no `preventScroll`: the browser may scroll to it). |
| js/words.js:86 | Opening a word game focuses its first field (no `preventScroll`). |
| js/me-send.js:45 | After sending, focus goes back to the control that was focused (no `preventScroll`). |
| js/find-figures.js:782 | Closing a figure's answer moves focus to its toggle (with `preventScroll`: no scroll). |
| js/find-cells.js:409-417 (`sheetHop_`) | Done or an arrow at a table cell's edge moves typing to the next cell (with `preventScroll`: no scroll). |

## Not motion (checked and left out)

Timers that only wait for data (`js/data.js:132`, `js/library.js:58`), the screen reader's line (`kpSay_`, hidden), the loupe and pinch
(`find-loupe.js`, they follow the finger by design) and the preload scheduler (`shell-pages.js:296-312`, nothing shown).
