#!/usr/bin/env node
/* @family. — tools/sign-walk.js THE SIGN-IN PATH REACHES verifyLogin (owner, 1 Dec: he could not sign in on his iPhone). On an iPhone 13, signed out:
   a made-up handle typed in the box, the box left three ways (Enter; the keyboard's Done, a blur with no Enter; a back-and-forth return then
   Enter), then four digit keys tapped; each way must post exactly one `verifyLogin` carrying that handle and a PIN. The answer is faked,
   so no real account or PIN is ever used. `--prove` breaks the path and fails unless the break is caught. because: word:derive (least work: code does it, not a person) */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');
const WHO = 'zz-walk-nobody';
const ready = () => typeof signWho_ === 'function' && !!document.getElementById('in-name');

async function walk(leave, brk) {
  const posted = [];
  let err = '';
  const pg = await SB.open({ as: 'none', ready, answer: q => { posted.push(q);
    return q && q.action === 'verifyLogin' ? (q.probe ? { success: false, probe: true, known: true } : { success: false, why: 'wrong', error: 'Wrong PIN' }) : null; } });
  try {
    if (brk) await pg.evaluate(brk);
    if (leave === 'bfcache') { await pg.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))); await pg.waitForTimeout(300); }
    await pg.evaluate(() => { const b = document.getElementById('banner'); if (b) b.classList.add('hidden'); });   /* the fixture backend's own notice, not the phone's */
    const box = pg.locator('.sign-box').first();
    await box.tap({ timeout: 8000 }).catch(() => box.focus({ timeout: 8000 })).catch(async () => { throw new Error('no name box on screen: ' + await pg.evaluate(() => [location.href, window.VERSION_SAID || '', document.querySelectorAll('.sign-box').length, (document.body.innerText || '').slice(0, 120).replace(/\s+/g, ' ')].join(' · '))); });
    await pg.keyboard.type(WHO);
    if (leave === 'done') await pg.evaluate(() => document.activeElement && document.activeElement.blur());
    else await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => SIGN.step === 'pin' && !!document.querySelector('[data-do="sign-digit"]'), null, { timeout: 5000 }).catch(() => {});
    await pg.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500);   /* the probe's repaint settled */
    for (const d of ['1', '2', '3', '4']) {
      const k = pg.locator('[data-do="sign-digit"][data-d="' + d + '"]').first();
      if (!(await k.count())) break;
      await k.tap({ timeout: 8000 }).catch(() => k.tap({ force: true, timeout: 8000 })).catch(e => { throw new Error('digit ' + d + ': ' + e.message.split('\n')[0]); }); await pg.waitForTimeout(120);
    }
    await pg.waitForTimeout(800);
  } catch (e) { err = String(e.message || e).split('\n')[0]; } finally { await pg.close(); }
  const sent = posted.filter(q => q && q.action === 'verifyLogin' && !q.probe);
  if (err) return 'leaving the box by ' + leave + ': ' + err;
  return sent.length === 1 && sent[0].email === WHO && /^\d{4}$/.test(String(sent[0].pin)) ? '' : 'leaving the box by ' + leave + ' posted ' + sent.length + ' verifyLogin with a PIN, not one';
}

/* SIGNED IN, THE HOME PAINTS (owner, 2 Dec: signed in he saw only "Sign out", and a right PIN never left the keypad: paint threw).
   As admin, paint() must run without throwing and show the first question; then, signed out, a right PIN must leave the keypad. */
/* SIGNED IN, THE PATH IS [@f.] [handle] (owner, 4 Dec): one "@f." on the page, the handle filled on the path, never among the next choices. because: site.form */
const pathSays_ = () => { const vis = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) if (x.hidden || x.classList.contains('hidden')) return false; return true; };
  const marks = [...document.querySelectorAll('.logo, .pill, button')].filter(e => vis(e) && e.textContent.trim() === '@f.').length;
  const row = document.querySelector('#s-stuff p.chips'), on = row ? [...row.querySelectorAll('.logo, [aria-pressed="true"]')].map(e => e.textContent.trim()) : [];
  const h = USER && '@' + USER.handle, rows = [...document.querySelectorAll('#s-stuff button:not([aria-pressed="true"])')].filter(b => b.textContent.trim() === h);
  return marks !== 1 ? marks + ' "@f." on the page' : JSON.stringify(on) !== JSON.stringify(['@f.', h]) ? 'the path is [' + on.join(', ') + '], not [@f., ' + h + ']' : rows.length ? 'the handle is a next choice' : ''; };
async function home(brk) {
  const bad = [];
  let pg = await SB.open({ as: 'admin' });
  try {
    if (brk) await pg.evaluate(brk);
    const r = await pg.evaluate(() => { try { paint(); } catch (e) { return 'paint threw: ' + e.message; }
      return document.querySelector('#s-stuff .chips [data-do="filter"]') ? '' : 'no first question on the signed-in home'; });
    if (r) bad.push('signed in as admin: ' + r);
    const p = await pg.evaluate(pathSays_); if (p) bad.push('signed in: ' + p);
  } finally { await pg.close(); }
  const U = SB.USERS.admin;
  pg = await SB.open({ as: 'none', ready, answer: q => (q && q.action === 'verifyLogin' ? (q.probe ? { success: false, probe: true, known: true } : Object.assign({ success: true }, U, { user: U })) : null) });
  try {
    if (brk) await pg.evaluate(brk);
    await pg.evaluate(() => { const b = document.getElementById('banner'); if (b) b.classList.add('hidden'); });
    const box = pg.locator('.sign-box').first();
    await box.tap({ timeout: 8000 }).catch(() => box.focus({ timeout: 8000 }));
    await pg.keyboard.type(U.handle); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => !!document.querySelector('[data-do="sign-digit"]'), null, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(500);
    for (const d of ['1', '2', '3', '4']) { const k = pg.locator('[data-do="sign-digit"][data-d="' + d + '"]').first(); if (!(await k.count())) break; await k.tap({ force: true, timeout: 8000 }); await pg.waitForTimeout(120); }
    await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => (document.querySelector('[data-do="sign-digit"]') ? 'a right PIN left the keypad on screen' : document.querySelector('#s-stuff .chips [data-do="filter"]') ? '' : 'a right PIN reached no first question'));
    if (r) bad.push('signing in: ' + r);
    const p = await pg.evaluate(pathSays_); if (p) bad.push('signed in: ' + p);
  } catch (e) { bad.push('signing in: ' + String(e.message || e).split('\n')[0]); } finally { await pg.close(); }
  return bad;
}

async function look(brk) {
  const bad = await home(brk);
  for (const how of ['enter', 'done', 'bfcache']) { const b = await walk(how, brk); if (b) bad.push(b); }
  return bad;
}

async function run() {
  if (process.argv.indexOf('--prove') > 0) {
    const bad = await look(() => { signWho_ = () => {}; });
    const hb = await home(() => { const p = paint; paint = () => { p(); throw new Error('broken paint'); }; });
    if (!hb.length) throw new Error('sign-walk --prove: a throwing home paint was not caught');
    const hp = await home(() => { const p = paint; paint = () => { p(); const b = document.querySelector('#s-stuff [data-do="signout"][aria-pressed="true"]'); if (b) b.removeAttribute('aria-pressed'); }; });
    if (!hp.some(b => /signed in: /.test(b))) throw new Error('sign-walk --prove: the handle off the path was not caught');
    console.log('sign-walk --prove: the handle off the path caught — ' + hp.find(b => /signed in: /.test(b)));
    await SB.done();
    if (!bad.length) throw new Error('sign-walk --prove: a dead name box was not caught');
    console.log('sign-walk --prove: a dead name box caught — ' + bad[0]); return;
  }
  const bad = await look(null);
  await SB.done();
  console.log('sign-walk: a handle, left by Enter, by Done and after a back-and-forth, then four digits, reaches verifyLogin' + (bad.length ? '' : ' — ok'));
  bad.forEach(b => console.log('  ' + b));
  if (bad.length) throw new Error('sign-walk: ' + bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
// @check (tools/check.js runs it in CI)
