/* @family. — tools/checks/read-send-balance.js THE READER READS NO MORE THAN THE SEND STEP TAKES (drain 53170087280, 1 Jan: 437 papers read in
   41 minutes, 25 sent in the send step's 40, 206 packs left and read again next run). tools/send-packs.js keeps its pace (a landed row's
   time, .cache/papers/send-rate.json); tools/gen/paper-pdfs.js stops reading once the rows to send would fill the send budget at that pace
   (sendFull), the budget one value in papers.yml that both steps read. Planted: the pace not kept; the reader never full; the reader's stop
   not asked. because: owner (the drain's time spent on what lands; no budget raised) */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
function faults(plant) {
  const out = [], R = path.join(__dirname, '..', '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rsb-'));
  const SP = require('../send-packs.js'), { sendFull } = require('../gen/paper-pdfs.js');
  if (plant !== 'pace') SP.keepRate(60000, 60, dir);
  let rate = null; try { rate = JSON.parse(fs.readFileSync(path.join(dir, 'send-rate.json'), 'utf8')); } catch (e) { rate = null; }
  fs.rmSync(dir, { recursive: true, force: true });
  if (!rate || rate.msPerRow !== 1000) out.push('tools/send-packs.js keeps no pace of its rows (send-rate.json)');
  const full = plant === 'never' ? () => false : sendFull;
  if (!full(2400, rate, 2400000)) out.push('2,400 rows at 1 s a row, a 40-minute send budget: the reader reads on');
  if (full(100, rate, 2400000)) out.push('100 rows to send stop the reader');
  if (sendFull(1e9, null, 2400000)) out.push('with no pace kept (a first run) the reader is stopped');
  let src = fs.readFileSync(path.join(R, 'tools/gen/paper-pdfs.js'), 'utf8');
  if (plant === 'unasked') src = src.replace('if (sendFull(toSend, sendRate, sendMs))', 'if (false)');
  if (!/if \(sendFull\(toSend, sendRate, sendMs\)\) \{ left \+= pids\.length - n; console\.log\('paper-parse --words: budget spent/.test(src)) out.push('the reader does not stop when the send step is full (or says it other than "budget spent", which asks the next run)');
  const sp = fs.readFileSync(path.join(R, 'tools/send-packs.js'), 'utf8'), wf = fs.readFileSync(path.join(R, '.github/workflows/papers.yml'), 'utf8');
  if (!/if \(rowsIn\) keepRate\(/.test(sp)) out.push('tools/send-packs.js does not keep its pace after sending');
  if (!/^\s+env: \{ SEND_BUDGET_MS: '\d+' \}/m.test(wf) || /SEND_BUDGET_MS=\d/.test(wf)) out.push('papers.yml does not give the send budget once, to the job, for both steps');
  return out;
}
module.exports = { fail: 'the reader reads more than the send step can take', pass: 'the reader reads no more than the send step takes', run: (t, tr, p) => faults(p && p.p),
  breaks: [{ what: 'the pace not kept', p: 'pace' }, { what: 'the reader never full', p: 'never' }, { what: 'the reader\'s stop not asked', p: 'unasked' }] };
if (require.main === module) { const f = faults(); ['pace', 'never', 'unasked'].forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('read-send-balance: ' + x)); console.log('read-send-balance: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
