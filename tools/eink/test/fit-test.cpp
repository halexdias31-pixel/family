// fit-test.cpp - fit.h on a computer with a pretend font (every character 11 px wide, as FreeSans12pt's letters roughly are).
// Run: sh tools/eink/test/fit-test.sh  (g++, no board). Exit 1 on any wrong answer.
#include "../fit.h"
#include <cstdio>

static int fails = 0;
static void want(bool ok, const char *what) { if (!ok) { std::printf("FAILED - %s\n", what); fails++; } }

int main() {
  auto w = [](const std::string &s) { return (int)s.size() * 11; };
  fit::List r;

  want(fit::parseList("eink-list\n= Docket\n~ 15\n! Late thing\n- Floss\n- Read\n", r) && r.rows.size() == 3 && r.rows[0].over && !r.rows[1].over && r.rows[2].title == "Read"
       && r.heading == "Docket" && r.minutes == 15, "a list of three under its heading, the first overdue, 15 minutes");
  want(fit::parseList("eink-list\r\n= Maths\r\n- A\r\n", r) && r.rows.size() == 1 && r.rows[0].title == "A" && r.heading == "Maths", "Windows line ends");
  want(fit::parseList("eink-list", r) && r.rows.empty() && r.minutes == fit::SLEEP_DEFAULT, "all done: the heading line alone, the default minutes");
  want(fit::parseList("eink-list\n~ 1\n", r) && r.minutes == fit::SLEEP_MIN, "too few minutes are clamped up");
  want(fit::parseList("eink-list\n~ 99999999\n", r) && r.minutes == fit::SLEEP_MAX, "too many minutes are clamped down");
  want(!fit::parseList("eink-list\n~ soon\n", r), "minutes that are not a number make it not a list");
  want(!fit::parseList("That is not this screen's address.", r), "a refusal is not a list");
  want(!fit::parseList("docket-list\n- A", r), "the old Docket address's answer is not this list");
  want(!fit::parseList("<!doctype html><html>", r), "a sign-in page is not a list");
  want(!fit::parseList("eink-list\nsomething else", r), "a strange line makes it not a list");
  want(!fit::parseList("", r), "an empty answer is not a list");

  { // a card's picture (backend/eink.gs einkPicText_): exactly the panel's 5000 bytes, high bit first
    const char *B = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    auto enc = [&](const std::vector<unsigned char> &v) { std::string s; for (size_t i = 0; i < v.size(); i += 3) { unsigned a = v[i], b = i + 1 < v.size() ? v[i + 1] : 0, c = i + 2 < v.size() ? v[i + 2] : 0;
      s += B[a >> 2]; s += B[((a & 3) << 4) | (b >> 4)]; s += i + 1 < v.size() ? B[((b & 15) << 2) | (c >> 6)] : '='; s += i + 2 < v.size() ? B[c & 63] : '='; } return s; };
    std::vector<unsigned char> px(fit::PIC_BYTES); for (int i = 0; i < fit::PIC_BYTES; i++) px[i] = (unsigned char)(i * 37);
    fit::Pic p;
    want(fit::parsePic("eink-pic\n~ 15\n* " + enc(px), p) && p.bits == px && p.minutes == 15, "a picture: its 5000 bytes as sent, 15 minutes");
    want(fit::parsePic("eink-pic\r\n~ 1\r\n* " + enc(px) + "\r\n", p) && p.minutes == fit::SLEEP_MIN, "a picture: Windows line ends, minutes clamped");
    px.pop_back();
    want(!fit::parsePic("eink-pic\n~ 15\n* " + enc(px), p), "a picture of the wrong size is not a picture");
    want(!fit::parsePic("eink-pic\n~ 15\n", p), "no bits, no picture");
    want(!fit::parsePic("eink-list\n- A", p), "a list is not a picture");
    want(!fit::parseList("eink-pic\n~ 15\n* AAAA", r), "a picture is not a list");
  }

  want(fit::asciiOf("Mum\xE2\x80\x99s tea \xE2\x80\x93 caf\xC3\xA9") == "Mum's tea - cafe", "curly quote, dash and accent");
  want(fit::asciiOf("Water \xF0\x9F\x92\xA7  now ") == "Water now", "an emoji dropped, spaces tidied");

  want(fit::fitTitle("Floss", 170, w) == "Floss", "a short title is left alone");
  std::string longT = "Charge the batteries for the camera";
  std::string got = fit::fitTitle(longT, 170, w);
  want(w(got) <= 170 && got.size() > 3 && got.compare(got.size() - 3, 3, "...") == 0, "a long title is cut to fit with ...");
  want(got == "Charge the...", "cut at a word near the end");
  want(fit::fitTitle("Supercalifragilisticexpialidocious", 170, w) == "Supercalifra...", "one long word cut mid-word");
  want(w(fit::fitTitle("x", 20, w)) <= 33, "a tiny width does not loop");

  fit::Layout L = fit::layout(10, 26, 200, 29);
  want(L.shown == 6 && L.more == 4, "ten items: six shown, four more");
  L = fit::layout(3, 26, 200, 29);
  want(L.shown == 3 && L.more == 0, "three items: all shown");
  L = fit::layout(0, 26, 200, 29);
  want(L.shown == 0 && L.more == 0, "nothing open");

  std::printf("fit-test: %d wrong\n", fails);
  return fails ? 1 : 0;
}
