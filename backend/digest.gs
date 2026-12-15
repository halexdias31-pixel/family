/* @family. — digest.gs THE EMAILS' INKS AND LIGHTER HTML; the Sunday parent email itself retired (owner, 1 Dec: it need not keep running), its fold and summary with it. because: should.grow § */
/* ---------- LIGHTER HTML, THE SAME EMAIL § */
function digestSlim_(html) {
  const end = html.indexOf('</style>');
  if (end < 0) return html;
  const count = {};
  const styleAttr = / style="([^"<>{}]*)"/;
  html.replace(new RegExp(styleAttr.source, 'g'), (m, v) => { count[v] = (count[v] || 0) + 1; return m; });
  /* because: word:derive (repeated styles said once) */
  const save = v => count[v] * (v.length + 9) - (v.length + 6) - count[v] * 6;
  const pick = Object.keys(count).filter(v => count[v] > 1 && save(v) > 0).sort((a, b) => save(b) - save(a) || (a < b ? -1 : 1));
  const name = {};
  let css = '', i = 0;
  pick.forEach(v => {
    const c = 'z' + (i).toString(TEXT_.idBase);
    if (css.length + v.length + c.length + 3 > DIGEST_STYLE_MAX) return;
    css += '.' + c + '{' + v + '}';
    name[v] = c;
    i++;
  });
  const body = html.slice(end).replace(/<([a-z][a-z0-9]*)\b([^<>]*)>/gi, (m, tag, attrs) => {
    let a = /^table$/i.test(tag) ? attrs.replace(/ border="0"/, '') : attrs;
    const st = styleAttr.exec(a);
    if (st && name[st[1]]) {
      const c = name[st[1]];
      a = a.replace(st[0], '');
      a = / class="/.test(a) ? a.replace(/ class="([^"]*)"/, (x, k) => ' class="' + k + ' ' + c + '"') : ' class="' + c + '"' + a;
    }
    return '<' + tag + a + '>';
  });
  return html.slice(0, end) + css + body;
}

/* THE EMAIL'S COLOURS: the site's black-and-gold screen (style.css `:root`, as DIGEST_INK in cards-gen.gs by tools/cards-gen.js; `--email-*` where an email needs its own) — page, pane, card, ink, verdicts; no paper, even for the answer box (25 Oct, 457). */
function digestInk_() {
  return Object.assign({}, DIGEST_INK, { mono: "ui-monospace,'SF Mono','Cascadia Mono',Menlo,Consolas,'Courier New',monospace" });
}

/* THE WAY BACK: every trigger of the email's handler, and every one in `DIGEST_RETIRED_RUNS`, gone, and nothing else; and the Script Properties that describe § */
function removeWeeklyDigest() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === DIGEST_RUN) { ScriptApp.deleteTrigger(t); n++; } });
  try { PropertiesService.getScriptProperties().deleteProperty(DIGEST_BOOKED); } catch (err) { /* best-effort; the next load tries again */ }
  return { removed: n };
}
/* A SUNDAY TRIGGER STILL BOOKED (the email retired, 1 Dec) removes itself when it fires. because: word:owner (the owner answers for the site and is a person it should help) */
function weeklyDigestRun() { removeWeeklyDigest(); }
