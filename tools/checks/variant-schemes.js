/* @family. — tools/checks/variant-schemes.js A PAPER'S VARIANTS SHARE ITS ONE SCHEME, ONLY WHERE THE SCHEME NAMES THEM (owner, 9 Dec: never a
   wrong score; tools/lib/sources.js variantSchemes, namesVariant): AQA 8525/1 prints one mark scheme ("P-…-1") for its three language papers
   ("P-…-1A", "1B", "1C"); each takes it, held by its code, and the reader drops it where the scheme's text does not print that code. A paper with
   its own scheme keeps it; a paper whose id is no scheme's plus one letter takes none. Planted: the code test dropped, a paper's own scheme
   overwritten, any trailing letter matched to any scheme. because: owner */
'use strict';
const path = require('path');
function load(read, plant) {
  let src = read('tools/lib/sources.js');
  if (plant === 'code') src = src.replace("const namesVariant = (text, variant) => !variant ||", 'const namesVariant = (text, variant) => true ||');
  if (plant === 'own') src = src.replace('|| ms.has(x.paper_id) ||', '||');
  if (plant === 'any') src = src.replace('|| !ms.has(m[1])) return;', ') return;');
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require, path.join(__dirname, '..', 'lib')); return m.exports;
}
function faults(read, plant) {
  let S; try { S = load(read, plant); } catch (e) { return ['tools/lib/sources.js does not load: ' + e.message]; }
  const out = [], P = [
    { paper_id: 'P-AQA-8525-2406-1', role: 'ms', url: 'ms1' }, { paper_id: 'P-AQA-8525-2406-1A', role: 'qp', url: 'a' }, { paper_id: 'P-AQA-8525-2406-1B', role: 'qp', url: 'b' },
    { paper_id: 'P-AQA-7408-2406-3A', role: 'qp', url: 'c' }, { paper_id: 'P-AQA-7408-2406-3A', role: 'ms', url: 'own' }, { paper_id: 'P-AQA-7408-2406-3', role: 'ms', url: 'base' },
    { paper_id: 'P-AQA-8700-2406-2A', role: 'qp', url: 'd' }];
  let add; try { add = S.variantSchemes(P); } catch (e) { return ['variantSchemes throws: ' + e.message]; }
  const of = id => add.filter(x => x.paper_id === id);
  if (of('P-AQA-8525-2406-1B').length !== 1 || of('P-AQA-8525-2406-1B')[0].url !== 'ms1' || of('P-AQA-8525-2406-1B')[0].variant !== '8525/1B') out.push('8525/1B did not share the paper\'s one scheme under its code');
  if (of('P-AQA-7408-2406-3A').length) out.push('a paper with its own scheme was given another');
  if (of('P-AQA-8700-2406-2A').length) out.push('a paper whose id is no scheme\'s plus a letter was given one');
  const cover = 'GCSE COMPUTER SCIENCE\n   8525/1A, 8525/1B, 8525/1C\n   Paper 1';
  if (!S.namesVariant(cover, '8525/1B')) out.push('a scheme naming 8525/1B was refused for it');
  if (S.namesVariant(cover, '8525/1D') || S.namesVariant('8525/2 Paper 2', '8525/1A')) out.push('a scheme that does not name the variant was taken for it');
  if (!S.namesVariant('anything', undefined)) out.push('a paper\'s own scheme (no variant) was refused');
  return out;
}
module.exports = { fail: 'a mark scheme could be matched to a paper it does not name', pass: 'a paper\'s variants share its scheme only where it names them',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the code test dropped', p: 'code' }, { what: 'a paper\'s own scheme overwritten', p: 'own' }, { what: 'any lettered paper given a scheme', p: 'any' }] };
