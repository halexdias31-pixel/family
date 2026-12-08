# E-ink screen

The little Waveshare e-paper screen on the desk (ESP32-S3-ePaper-1.54) shows the top of whatever Finder selection the owner chose on
the site, for example the top of his Docket. It looks again every 15 minutes (settings.json `eink.refreshMinutes`).

**Not yet tried on a board.** The firmware builds and its parts are tested on a computer (below); nobody has run it on the screen yet.

The screen has two buttons: **☀ (BOOT)** and **⏻ (PWR)**.

1. **Choose what it shows.** On the site, signed in as the owner, open the selection (say, Docket). On any card, tap **Share**, then
   **Show on e-ink**. It says "On the e-ink screen: Docket" and the **screen address** (it holds the screen's secret key). Press it again
   on another selection at any time: the screen follows on its next refresh, no setup again.
2. On a **Chromebook** or computer, open **https://atfamily.co.uk/tools/eink/install.html** in Chrome.
3. **Install.** Unplug the screen. Hold **☀**, plug it in while holding ☀, let go. Press **Install** and choose the screen
   (in this mode Chrome calls it "USB JTAG/serial debug unit"). About a minute. "Installed."
4. **Unplug the screen and plug it back in.** It says "Plug in to set up".
5. **Wi-Fi and the screen address.** On the install page type the Wi-Fi name and password, paste the screen address from step 1,
   press **Send to the screen** and choose "@family. screen". If it is not in the list, press **⏻ once** and press Send again.
   "Done. Your selection is on the screen."
6. Unplug it and put it on its charger or battery.

On the screen: a black band with the selection's name, then one row per thing: an empty tick box and its title (a long one is cut with
"..."). **+3 more** in the band means three more did not fit. **offline** means it could not reach the site this time and is showing the
last list it got. "All done" when the selection is empty.

A Docket chosen whole is planned afresh at every refresh (what is due now moves through the day). Any other selection is the list the site
showed when Show on e-ink was pressed; press it again to bring the screen up to date.

New Wi-Fi: plug the screen in, press ⏻ once, and do step 5 again. **New screen address** (under Show on e-ink, after a sync) makes a new
key; the old address stops answering, so do step 5 again with the new one.

---

## Technical notes

- **Site** (`js/learn.js` `einkPills_`, under a card's Share, the owner alone): sends the one action `item`, mode `eink`, op `sync`: the
  selection's path (the address after `#`), its words, `kind: 'docket'` when the path is the Docket alone, and the first
  `eink.lines` card headings in the site's own order (`STUFF.sel`, `cardFace_`). Op `renew` makes a new key.
- **Backend** (`backend/eink.gs`): the source is the Script Property `EINK`, the key `EINK_KEY` (made at the first sync; never in the repo
  or a log). `?eink=<key>` on doGet, or the action `item` mode `eink` op `list` with `key`, answers plain text:
  `eink-list`, `= <heading>`, `~ <minutes>`, then `- <title>` per row (at most `eink.lines`). A Docket source is planned by
  `tickNowNextOf_` (js/shared-time.js), the private Docket address's own plan (`docketPlanOf_`). A wrong key gets the refusal text, which
  the screen reads as no list. `tools/checks/eink.js` checks all of this.
- **Secrets are never in the repo or the .bin.** The Wi-Fi name, its password and the screen address are typed into `install.html`, sent
  over the USB cable (Web Serial, 115200) and kept only in the board's NVS (`Preferences`, namespace `eink`: `ssid`, `pass`, `url`, plus
  `last`, the last good answer). The page does not store them (no localStorage, no cookie, `autocomplete="off"`, the password field is
  emptied after sending). The board never says them back. `FORGET` over serial wipes the namespace.
- **Serial lines** (`eink.cpp` `hear()`, while the screen is awake): `HELLO` → `READY eink 1`; `WIFI <name>`, `PASS <password>` (empty for
  an open network), `URL <screen address>` → `OK`; `SAVE` → `SAVED`, then a fetch and `DRAWN fresh` or `DRAWN offline`;
  `REFRESH` → `DRAWN …`; `FORGET` → `FORGOTTEN`.
- **Each wake** (`eink.cpp`): Wi-Fi (20 s at most), GET (15 s, redirects followed: Apps Script answers through one; HTTPS not
  certificate-pinned, `setInsecure`), draw, keep, then deep sleep for the answer's `~` minutes (clamped 5 to 240; 15 before any answer).
  After a plug-in, RESET or ⏻ it stays awake 60 s, and as long as a computer has it mounted, listening; a timer wake listens 3 s. Board
  code (pins, panel power GPIO 6, battery latch GPIO 17, USB name "@family. screen") is from `tools/epaper-verse` (git 19873046^).
- **Fitting** (`fit.h`, pure C++): FreeSans 12 pt rows of 29 px under a 26 px band, so 6 rows; titles made ASCII (curly quotes, dashes,
  accents; an emoji dropped), then cut with "...", at a word when one ends in the last third.
  Test, no board: `sh tools/eink/test/fit-test.sh` (g++, a pretend font).
- **Installer test**, no board: `node tools/eink/test/install-test.js` (Playwright, a pretend board and a pretend esptool-js).
- **Build: `tools/eink/build.sh`** (PlatformIO, `platformio.ini`; `PIO=` and `OUT=` choose the pio binary and the cache dir) writes
  `eink.bin` and `eink.md5`, which the installer page needs beside it (the installer reads the flash back against the md5).
- Restored from `tools/docket-screen` (added 972d2615, deleted 7e1f30fd). Licence GPL-3.0 (`COPYING`), as GxEPD2; other notices in
  `NOTICE.txt`.
