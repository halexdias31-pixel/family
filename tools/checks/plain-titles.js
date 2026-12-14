/* @family. — tools/checks/plain-titles.js A TITLE NEVER SAYS AGAIN A DETAIL ITS TASK HAS (owner, 11 Dec: "Leviathan", not "Watch: Leviathan";
   the Movie detail says what it is): every task the repository makes, the fixed ones (schema.json kinds.task.items) and every video row the
   backend derives from a file (backend/videos-drive.gs videoRowOf_, on made-up file names), has a title holding none of its own details' values
   as words (its year, its type, its category, its show), nor a "Word: " lead naming what it is. An episode's title is its season and episode
   in words (owner, 13 Dec: "3 1" said nothing), so those two are its title, not repeated. Planted: the year left in a film's title. because: owner */
'use strict';
const vm = require('vm');
const SKIP = new Set(['id', 'kind', 'title', 'say', 'notes', 'play', 'file', 'see', 'activity', 'minutes', 'sharedWith', 'madeBy', 'list', 'area', 'as']);
const words = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function repeats(x) {
  const t = ' ' + words(x.title) + ' ', out = [], ep = x.season !== '' && x.season != null && x.episode != null;
  if (t.trim() === words(x.videoYear || '-')) return out; /* a film named only its year (1917): the year is its name */
  if (/^[A-Z][a-z]+:\s/.test(String(x.title))) out.push('leads with "' + String(x.title).split(':')[0] + ':"');
  Object.keys(x).filter(k => !SKIP.has(k) && !(ep && (k === 'season' || k === 'episode'))).forEach(k => { const v = words(x[k]); if (v.length >= 2 && t.indexOf(' ' + v + ' ') !== -1) out.push('says its ' + k + ' (' + x[k] + ')'); });
  return out;
}
function run(read, tracked, plant) {
  const out = [], S = JSON.parse(read('data/settings/schema.json'));
  ((S.kinds.task || {}).items || []).filter(x => typeof x.title === 'string' && !/\{/.test(x.title)).forEach(x => repeats(x).forEach(r => out.push('schema.json task item ' + x.id + ': its title ' + r)));
  let src = read('backend/videos-drive.gs'); if (plant && plant.p === 'year') src = src.replace("tidy(yr ? bare.replace(new RegExp('(^|[^0-9])' + yr + '(?![0-9])', 'g'), '$1 ') : bare)", 'tidy(bare)');
  const box = { S: x => (x == null ? '' : String(x)) }; try { vm.runInNewContext(src + '\nthis.row = videoRowOf_;', box); } catch (e) { return out.concat('backend/videos-drive.gs does not load: ' + e.message); }
  const V = JSON.parse(read('data/settings/settings.json')).videos, mov = { width: 1920, height: 1080, durationMillis: 7.2e6 };
  [['Some.Story.1999.mkv', []], ['Leviathan 2014.mp4', ['Movies']], ['Evening (2019).mp4', []], ['1917.mkv', []], ['Sunset_walk (2024).mp4', ['Reels']], ['S03E01.mkv', ['B Show']]]
    .forEach(([name, path]) => { const x = box.row({ id: 'F' + name.length, name, videoMediaMetadata: mov }, path, V); repeats(x).forEach(r => out.push('a video from "' + name + '": its title "' + x.title + '" ' + r)); });
  return out;
}
module.exports = { run, fail: 'a task\'s title says again a detail it has', pass: 'every title the site makes says only what no detail of its task says',
  breaks: [{ what: 'the year left in a film\'s title', p: 'year' }] };
