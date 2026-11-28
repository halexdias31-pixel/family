# What still moves (audit, 28 Nov; decided on branch `static-2`)

The owner (28 Nov): "Remove dynamic stuff where possible. Where not possible, keep it." Least dynamic wins. This was the list of every
source of motion in `js/` and `style.css` after `static-1`; on `static-2` each entry is **REMOVED** or **KEPT** with the reason it cannot
go. What is kept is on the allow-list `data/settings/static-page.json` (one reason per entry), and `tools/static-page.js` fails the build on
any CSS transition/animation/@keyframes, programmatic scroll, Web Animation, smooth scroll or bare `.focus()` that is not on it. Line
numbers are as of `static-1`.

## 1. Page scrolls the site does by itself (the page jumps under the finger)

| Where | What moved | Decision |
|---|---|---|
| js/shell-go.js:74 | The window goes to the top of the new screen on every screen change (flow layout). | KEPT: changing screens must show the new screen's top. |
| js/shell-pages.js:68 | A page turned to by a tap is scrolled to its top. | KEPT: the tap asked for that page; it starts at its top. |
| js/find-pages.js:284 | Opening a question at a named part scrolls that part to the top. | KEPT: the tap asked for that part. |
| js/find-bundles.js:364 | `stuffKeepPlace_` scrolls by the height difference when pages above fill or empty. | KEPT: it holds the reading position; without it the text would move. |
| js/book-spine.js:586-588 | The booking card's redraw puts the scroll back. | KEPT: holds the place across the redraw (without it the list jumps to its top). |
| js/shell-click.js:147 | Opening a sheet scrolled it into view. | REMOVED: the sheet opens where it is. |
| js/shell-click.js:204, 233-234 | Back a step restores the old scroll (now, a frame, 250 ms, 600 ms). | KEPT: back returns to where you were reading. |
| js/me-account.js:87 | Apply smooth-scrolled to the form. | Smooth REMOVED; the jump KEPT: taking you to the form is the button's whole job. |
| js/me-settings.js:46 | A new qualification row was scrolled into view. | REMOVED. |
| js/shell-go.js:179 | Restoring a screen puts its inner scrollers back. | KEPT: the reading position. |
| js/book-rows.js:328 (`tickListShow_`), me-shelves.js | Opening a several-of-a-list field scrolled its pane 120 ms and 420 ms later. | REMOVED (the function and its caller). |

## 2. Scrolls inside a box

| Where | What moved | Decision |
|---|---|---|
| js/find-pages.js:155-161 | A card with a pen opened its pane scrolled towards its picture. | REMOVED: it opens at its top. |
| js/find-bundles.js:284, 397 (and :70, the To-top button) | A pane emptied or a new question opened goes to its top. | KEPT: new content starts at its top; To-top is asked for. |
| js/keypad-keys.js:286-291 | A long answer's drawing scrolls to keep the caret in sight. | KEPT: inside the box only, never the page; otherwise you type blind. |
| js/calc.js:47 | The calculator's line shows its end. | KEPT: inside the box; you see what you typed. |

## 3. Things that slid, grew or faded

| Where | What moved | Decision |
|---|---|---|
| js/shell-click.js `expand_` | Opening a sheet, fold or step slid what was below (FLIP) and wiped the content open. | REMOVED: `expand_` just makes the change. |
| js/shell-click.js `expandOut_` | Closing faded out, then slid up. | REMOVED: it closes at once. |
| js/shell-boot.js `arrive_`, `arriveWatch_`, `arrivePages_`; style.css `.arrive` | What replaced the loading dots faded in. | REMOVED (the fade, its watcher and its CSS). The dots' held slot stays. |
| js/writings.js:189-200 | Late sources repaint the Find column. | KEPT: the lists are what arrived; the first paint already comes from the build's answers (`find-settled.js`) and `stuffKeepPlace_` holds the place. |
| js/find-pages.js `paneReach_` | A card's pane shrunk-to-fit after its content arrives. | KEPT: without it the card would overflow its picture height. |
| js/fig-place.js:185 | Figure labels re-placed a frame later. | KEPT: a label must sit on its drawing at the drawing's real size. |
| js/find-quick.js:120-124 | A tapped filter repaints chips and results. | KEPT: the new list is the answer to the tap (tags in one fixed order, `one-order`). |
| js/keypad-keys.js:413-416 | A low box puts the pad at the top of the screen. | KEPT: the pad must not cover the box, and the page must not move (static-keypad). |
| js/keypad-keys.js:444 (`kpPin_`) | The pad follows Safari's visual viewport. | KEPT: otherwise the pad floats off the screen on an iPhone. |
| style.css toast `transition: translate`; js/shell-click.js toast `.animate` | Toasts slid and faded in and out. | REMOVED: a toast is simply there, then gone. |
| style.css `.screen` `transition: transform .3s` | Paged layout: screens slid sideways. | REMOVED: the screen is simply there. |

## 4. Endless animations

| Where | What moved | Decision |
|---|---|---|
| style.css `.sa` | Science animations. | KEPT: they ARE the content; still under reduced motion. |
| style.css `img.kc-pan` (history-topics.js `look: 'kc-pan'`) | A picture slowly zoomed and drifted. | REMOVED (CSS, `--dur-drift`, and the look). |
| style.css `.kc-tl` timeline, `tl-pop` | The line grew and each stop rose in. | REMOVED (and `--dur-pan`). |
| style.css `loading` | Spinners and busy buttons rotate. | KEPT: something is on its way; a still dot reads as stuck. |
| style.css `kp-blink`, `caret` | Carets blink. | KEPT: shows where typing goes. |

## 5. Press feedback

| Where | What moved | Decision |
|---|---|---|
| style.css cards, rows, arrows, buttons, tiles, chips, `.hr`, feed pictures | Pressed scale/colour eased in and out (`--dur-quick`). | Easing REMOVED (every such `transition`); the pressed look itself KEPT, instant: a finger needs to see the tap landed. |
| style.css fields, tick boxes | Focus ring and tick colour eased. | Easing REMOVED. |
| js/shell-click.js:796, 849 | A slow act's ring shows at once; pressed look cleared two frames later. | KEPT: that is the instant pressed look, not an animation. |

## 6. Focus jumps

| Where | What moved | Decision |
|---|---|---|
| js/map.js:513 | Focus jumped to the add box 400 ms after adding. | REMOVED. |
| js/words.js:86 | Opening a word game focused its first field. | KEPT with `preventScroll` (typing starts there; the page does not move). |
| js/me-send.js:45 | Focus went back after sending. | KEPT with `preventScroll`. |
| js/find-figures.js:782, js/find-cells.js `sheetHop_` | Focus moves with `preventScroll`. | KEPT: no scroll; they follow the person's key. |

## Not motion (checked and left out)

Timers that only wait for data (`js/data.js:132`, `js/library.js:58`), the screen reader's line (`kpSay_`, hidden), the loupe and pinch
(`find-loupe.js`, they follow the finger by design) and the preload scheduler (`shell-pages.js:296-312`, nothing shown).
