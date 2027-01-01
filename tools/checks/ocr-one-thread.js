/* @family. — tools/checks/ocr-one-thread.js OCR RUNS ON ONE THREAD (1 Jan: a page OCR'd in 1.1 s on one thread took 24 s on two and over ten
   minutes on four while other work held the cores, tesseract's threads spinning for each other; the words read were the same, byte for byte):
   tools/gen/paper-pdfs.js runs tesseract with OCR_ENV, OMP_THREAD_LIMIT 1. Planted: the call without it; the limit lifted. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let src = R('tools/gen/paper-pdfs.js');
  if (p === 'call') src = src.replace(/, env: OCR_ENV\(\) \}/g, ' }');
  const calls = src.match(/execFileSync\('tesseract'[^\n]*/g) || [];
  if (!calls.length) out.push('no tesseract call found');
  calls.filter(c => !/env: OCR_ENV\(\)/.test(c)).forEach(() => out.push('tesseract is run without OCR_ENV: its threads can spin for each other'));
  const env = p === 'limit' ? Object.assign({}, P.OCR_ENV(), { OMP_THREAD_LIMIT: '4' }) : P.OCR_ENV();
  if (env.OMP_THREAD_LIMIT !== '1') out.push('OCR_ENV does not hold tesseract to one thread');
  if (env.PATH !== process.env.PATH) out.push('OCR_ENV drops the rest of the environment');
  return out;
}
module.exports = { run, fail: 'OCR can run on many threads', pass: 'OCR runs on one thread',
  breaks: [{ what: 'the call without OCR_ENV', p: 'call' }, { what: 'the limit lifted', p: 'limit' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('ocr-one-thread: ' + x));
  console.log('ocr-one-thread: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
