#include <Arduino.h>
// eink.cpp - a card sent from the owner's phone (Send > "Send to e-ink", the iPhone Shortcut: its picture, derived for this panel on the
// backend, js/shared-eink.js) or a synced list, on the Waveshare ESP32-S3-ePaper-1.54
// (200x200, black and white). GPL-3.0, as GxEPD2. Restored from tools/docket-screen (972d2615) with the board code of tools/epaper-verse.
// Every wake: Wi-Fi on, ask the screen address (backend/eink.gs, `?eink=<key>`) for its lines, draw the heading and the first rows
// (a tick box and the title each), keep the answer in NVS, deep-sleep the minutes the answer says (settings.json eink.refreshMinutes, 15).
// No answer: the last good list, marked "offline". The Wi-Fi name, its password and the screen address are NOT in this file or the .bin:
// install.html sends them over USB (README.md). NOT YET TRIED ON A BOARD.

#include <Preferences.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <USB.h>
#include "tusb.h"
#include <GxEPD2_BW.h>
#include <Fonts/FreeSans12pt7b.h>
#include <Fonts/FreeSansBold9pt7b.h>
#include <Fonts/FreeSans9pt7b.h>
#include "fit.h"

#define EPD_PWR 6    // panel power, LOW = on; e-paper keeps its picture with the power off
#define VBAT_PWR 17  // the battery latch: HIGH keeps a battery-only board on after ⏻ (tools/epaper-verse 485)
GxEPD2_BW<GxEPD2_154_D67, GxEPD2_154_D67::HEIGHT> display(GxEPD2_154_D67(/*CS*/ 11, /*DC*/ 10, /*RST*/ 9, /*BUSY*/ 8));

const char *const VERSION = "READY eink 2";
const unsigned long AWAKE = 60000, WIFI_WAIT = 20000;
unsigned long sleepMs = (unsigned long)fit::SLEEP_DEFAULT * 60 * 1000;   // from the last good answer's "~ <minutes>"
const int TOP = 26, ROW_H = 29, BOX = 16, TEXT_X = 28, MAX_BODY = 8000;   // a picture's answer is about 6.7 KB

Preferences keep;   // namespace "eink": ssid, pass, url (from the installer), last (the last good answer)

int textWidth(const std::string &s) {
  int16_t x, y; uint16_t w, h;
  display.getTextBounds(s.c_str(), 0, 0, &x, &y, &w, &h);
  return w;
}

// The heading band in black: the selection's words on the left (cut to fit); on the right "offline", "+N more" or nothing.
// Then one row per item: an empty tick box (a thick one when overdue) and the title, cut to fit (fit.h).
void drawList(const std::string &heading, const std::vector<fit::Row> &rows, bool offline, const char *say) {
  fit::Layout L = fit::layout(rows.size(), TOP, 200, ROW_H);
  pinMode(EPD_PWR, OUTPUT); digitalWrite(EPD_PWR, LOW);
  display.init(0, true, 2, false);
  display.setRotation(0);
  display.setFullWindow();
  display.firstPage();
  do {
    display.fillScreen(GxEPD_WHITE);
    display.fillRect(0, 0, 200, TOP - 4, GxEPD_BLACK);
    display.setTextColor(GxEPD_WHITE);
    display.setFont(&FreeSansBold9pt7b);
    std::string right = offline ? "offline" : L.more ? "+" + std::to_string(L.more) + " more" : "";
    display.setFont(&FreeSans9pt7b);
    int rightW = right.empty() ? 0 : textWidth(right) + 6;
    if (!right.empty()) { display.setCursor(194 - textWidth(right), 16); display.print(right.c_str()); }
    display.setFont(&FreeSansBold9pt7b);
    std::string head = fit::fitTitle(fit::asciiOf(heading.empty() ? "@family." : heading), 188 - rightW, textWidth);
    display.setCursor(6, 16); display.print(head.c_str());
    display.setTextColor(GxEPD_BLACK);
    display.setFont(&FreeSans12pt7b);
    if (say) {   // nothing to list: all done, or how to set the screen up
      std::string a = fit::fitTitle(say, 188, textWidth);
      display.setCursor((200 - textWidth(a)) / 2, 112); display.print(a.c_str());
    }
    for (int i = 0; i < L.shown; i++) {
      int y = TOP + i * ROW_H, by = y + (ROW_H - BOX) / 2;
      display.drawRect(4, by, BOX, BOX, GxEPD_BLACK);
      if (rows[i].over) { display.drawRect(5, by + 1, BOX - 2, BOX - 2, GxEPD_BLACK); display.drawRect(6, by + 2, BOX - 4, BOX - 4, GxEPD_BLACK); }
      std::string t = fit::fitTitle(fit::asciiOf(rows[i].title), 200 - TEXT_X - 2, textWidth);
      display.setCursor(TEXT_X, y + ROW_H - 8); display.print(t.c_str());
    }
  } while (display.nextPage());
  display.hibernate();
  digitalWrite(EPD_PWR, HIGH);
}

// A card's picture, whole panel (fit.h parsePic: already 200x200, 1 bit), with a small "offline" corner when it is the last one kept.
void drawPic(const fit::Pic &pic, bool offline) {
  pinMode(EPD_PWR, OUTPUT); digitalWrite(EPD_PWR, LOW);
  display.init(0, true, 2, false);
  display.setRotation(0);
  display.setFullWindow();
  display.firstPage();
  do {
    display.fillScreen(GxEPD_WHITE);
    display.drawBitmap(0, 0, pic.bits.data(), fit::PIC_W, fit::PIC_H, GxEPD_BLACK);
    if (offline) {
      display.setFont(&FreeSans9pt7b);
      int w = textWidth("offline") + 8;
      display.fillRect(200 - w, 200 - 20, w, 20, GxEPD_BLACK);
      display.setTextColor(GxEPD_WHITE); display.setCursor(200 - w + 4, 195); display.print("offline");
    }
  } while (display.nextPage());
  display.hibernate();
  digitalWrite(EPD_PWR, HIGH);
}

// True with the body when the address answered with a list or a picture. Apps Script answers through a redirect, so redirects are followed.
// The certificate is not pinned (setInsecure): the link is still encrypted, the key is the only secret, and it can be renewed on the site.
bool fetch(std::string &body) {
  String ssid = keep.getString("ssid", ""), pass = keep.getString("pass", ""), url = keep.getString("url", "");
  if (!ssid.length() || !url.length()) return false;
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), pass.c_str());
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < WIFI_WAIT) delay(100);
  bool ok = false;
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure tls; tls.setInsecure();
    HTTPClient http;
    http.setFollowRedirects(HTTPC_FORCE_FOLLOW_REDIRECTS);
    http.setTimeout(15000);
    if (http.begin(tls, url) && http.GET() == 200) {
      String b = http.getString();
      if (b.length() <= MAX_BODY) { body = b.c_str(); fit::List l; fit::Pic p; ok = fit::parsePic(body, p) || fit::parseList(body, l); }
    }
    http.end();
  }
  WiFi.disconnect(true); WiFi.mode(WIFI_OFF);
  return ok;
}

// Fetch, draw, keep. What the serial "SAVE" and every wake run. Returns true when the list came fresh.
bool refresh() {
  if (!keep.getString("url", "").length()) {
    drawList("", {}, false, "Plug in to set up");
    return false;
  }
  std::string body; fit::List list;
  bool fresh = fetch(body);
  // kept as bytes: a picture's answer is longer than an NVS string may be
  if (fresh) keep.putBytes("last", body.data(), body.size());
  else { size_t n = keep.getBytesLength("last"); body.assign(n, '\0'); if (n) keep.getBytes("last", &body[0], n); }
  fit::Pic pic;
  if (fit::parsePic(body, pic)) { sleepMs = (unsigned long)pic.minutes * 60 * 1000; drawPic(pic, !fresh); return fresh; }
  bool have = fit::parseList(body, list);
  sleepMs = (unsigned long)list.minutes * 60 * 1000;
  drawList(list.heading, list.rows, !fresh, list.rows.size() ? nullptr : have ? "All done" : "No list yet");
  return fresh;
}

// What install.html sends over USB (Web Serial, 115200) while the screen is awake, one line each:
//   HELLO -> READY eink 1;  WIFI <name> / PASS <password> / URL <screen address> -> OK (held, not yet kept);
//   SAVE -> SAVED (kept in NVS), then a fetch and DRAWN fresh|offline;  FORGET -> FORGOTTEN (all of it wiped);  REFRESH -> DRAWN ...
// Nothing said back ever repeats the password or the address.
String heard, nSsid, nPass, nUrl;
bool gotSsid = false, gotPass = false, gotUrl = false;
bool hear() {
  bool acted = false;
  while (Serial.available()) {
    char c = Serial.read();
    if (c != '\n' && c != '\r') { if (heard.length() < 600) heard += c; continue; }
    String h = heard; heard = "";
    if (h == "HELLO") Serial.println(VERSION);
    else if (h.startsWith("WIFI ")) { nSsid = h.substring(5); gotSsid = true; Serial.println("OK"); }
    else if (h.startsWith("PASS")) { nPass = h.length() > 5 ? h.substring(5) : ""; gotPass = true; Serial.println("OK"); }   // an open network has none
    else if (h.startsWith("URL ")) { nUrl = h.substring(4); nUrl.trim(); gotUrl = true; Serial.println("OK"); }
    else if (h == "SAVE") {
      if (!gotSsid || !gotUrl || !nUrl.startsWith("https://")) { Serial.println("NO need WIFI and an https URL"); continue; }
      keep.putString("ssid", nSsid); keep.putString("pass", gotPass ? nPass : ""); keep.putString("url", nUrl); keep.remove("last");
      nPass = ""; gotSsid = gotPass = gotUrl = false;
      Serial.println("SAVED"); Serial.flush();
      Serial.println(refresh() ? "DRAWN fresh" : "DRAWN offline");
      acted = true;
    }
    else if (h == "REFRESH") { Serial.println(refresh() ? "DRAWN fresh" : "DRAWN offline"); acted = true; }
    else if (h == "FORGET") { keep.clear(); Serial.println("FORGOTTEN"); refresh(); acted = true; }
    else if (h.length()) Serial.println("NO");
    Serial.flush();
  }
  return acted;
}

// After a plug-in, RESET or ⏻ the screen stays awake 60 s, and as long as a computer is attached, listening (deep sleep turns its
// USB off, tools/epaper-verse 482); the timer wake listens 3 s. Awake on a computer, it still refreshes on the same minutes.
void setup() {
  gpio_hold_dis((gpio_num_t)VBAT_PWR);
  pinMode(VBAT_PWR, OUTPUT); digitalWrite(VBAT_PWR, HIGH);
  gpio_hold_en((gpio_num_t)VBAT_PWR);
  keep.begin("eink", false);
  bool timer = esp_sleep_get_wakeup_cause() == ESP_SLEEP_WAKEUP_TIMER;
  USB.manufacturerName("@family.");
  USB.productName("@family. screen");
  Serial.begin(115200);
  USB.begin();
  SPI.begin(12, -1, 13, 11);
  display.epd2.selectSPI(SPI, SPISettings(4000000, MSBFIRST, SPI_MODE0));
  refresh();
  Serial.println(VERSION);
  unsigned long drawn = millis(), until = millis() + (timer ? 3000 : AWAKE);
  while ((long)(until - millis()) > 0 || tud_mounted()) {
    if (hear()) { drawn = millis(); until = millis() + AWAKE; }
    if (millis() - drawn >= sleepMs) { refresh(); drawn = millis(); }
    delay(10);
  }
  keep.end();
  gpio_deep_sleep_hold_en();
  esp_sleep_enable_timer_wakeup((uint64_t)sleepMs * 1000ULL);
  esp_deep_sleep_start();
}

void loop() {}
