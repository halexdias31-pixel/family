# E-ink screen

The little Waveshare e-paper screen on the desk (**ESP32-S3-ePaper-1.54 V2**: a 1.54" 200x200 black-and-white panel, GxEPD2_154_D67,
on an ESP32-S3 board with Wi-Fi) shows **any card, as it looks**, sent from the phone with the card's **Send** tag. It looks again every
15 minutes (settings.json `eink.refreshMinutes`).

**Not yet tried on a board.** The firmware's parts are tested on a computer (below); nobody has run it on the screen yet.

The screen has two buttons: **☀ (BOOT)** and **⏻ (PWR)**.

1. **The screen's keys.** On the site, signed in as the owner, open **your own card** (People › you) and tap **E-ink screen**. It shows
   the **screen address** (for step 5) and the **send key** (for the Shortcut). Tap "A new send key" the first time to make one.
2. On a **Chromebook** or computer, open **https://atfamily.co.uk/tools/eink/install.html** in Chrome.
3. **Install.** Unplug the screen. Hold **☀**, plug it in while holding ☀, let go. Press **Install** and choose the screen
   (in this mode Chrome calls it "USB JTAG/serial debug unit"). About a minute. "Installed."
4. **Unplug the screen and plug it back in.** It says "Plug in to set up".
5. **Wi-Fi and the screen address.** On the install page type the Wi-Fi name and password, paste the screen address from step 1,
   press **Send to the screen** and choose "@family. screen". If it is not in the list, press **⏻ once** and press Send again.
6. Unplug it and put it on its charger or battery.
7. **Add "Send to e-ink" to the iPhone** (once, below). Then on any card: **Send** › **Send to e-ink**. The screen shows the card on its
   next wake (at most 15 minutes; plug it in and press ⏻ to see it at once).

**How the card is made to look right on e-paper.** Nobody draws it by hand: the backend takes the picture the phone shared and derives the
panel's picture by one mechanism (js/shared-eink.js, numbers in settings.json `eink.panel` and `eink.look`): a dark-mode card is made
light, the empty margin is cut away, grey, auto-contrast (1% cut), a gamma lift (0.8) so fine lines do not drown, fitted whole by
averaging, a light sharpen, then Floyd-Steinberg dithering to 1 bit — the same recipe that made the old icons look right (479).
On the site the card stays exactly as it is. **offline** in the corner means the screen could not reach the site and shows the last card.

## Send to e-ink: the iPhone Shortcut

Apple only installs shared Shortcuts from an iCloud link made on a phone, so this one is made by hand, once (about 3 minutes).
In the **Shortcuts** app: **+** (new shortcut), name it **Send to e-ink**, then add these actions in order:

1. Tap the **ⓘ** at the bottom › turn on **Show in Share Sheet**; under "Receive", choose **Images** only.
   "If there's no input": **Stop and respond**.
2. **Resize Image** — Shortcut Input, width **600** (height automatic). Keeps the upload small.
3. **Convert Image** — Resized Image to **PNG**.
4. **Base64 Encode** — Converted Image (Line Breaks: **None**).
5. **Get Contents of URL** — URL: the site's backend address (the screen address from step 1 *without* the `?eink=…` part, ending in
   `/exec`). Method **POST**, Request Body **JSON**, with these fields (all Text):
   `action` = `task`, `mode` = `eink`, `op` = `pic`, `key` = *your send key from step 1*, `png` = *Base64 Encoded* (the variable).
6. **Show Notification** — Contents of URL (it says "On the e-ink screen." or why not).

Then on any card tap **Send**: the phone's share sheet opens with the card's picture; scroll the actions and tap **Send to e-ink**
(Edit Actions can pin it near the top). **A new send key** on your card stops the old one; put the new key in step 5.

---

## Technical notes

- **Site**: every card's one **Send** tag (`js/learn.js` `sendTap_`) hands the phone's share sheet the card's PNG and link; the owner's
  own card's **E-ink screen** (`einkPad_`) shows the screen address and the Shortcut's send key (ops `keys`, `renew`, `sendkey`).
- **A sent card**: the Shortcut posts op `pic` with `key` (the send key, Script Property `EINK_SEND`) and `png` (base64). The backend
  derives the panel's 5000 bytes (`einkPicOf_`, js/shared-eink.js), keeps them as `EINK_PIC` and answers the screen `eink-pic`,
  `~ <minutes>`, `* <base64>`; the firmware's `fit::parsePic` reads exactly that and draws it whole (`drawBitmap`). `tools/checks/eink-look.js`
  holds the look to the panel (size, 1 bit, dithered, dark mode made light, no hand-made bitmap). The older text-list mode (op `sync`) is
  still answered as below.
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
