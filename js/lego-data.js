// @lazy (loaded with js/lego-check.js when a LEGO check card is first drawn)
// LEGO PUBLIC DATA, READ CHEAPLY (LEGO check, owner 25 Dec). tools/lego-data.js derives Rebrickable's public downloads into
// data/rebrickable/ on deploy: colors.json, sets.json, set/<shard>.json (each set's real pieces) and part/<shard>.json (part -> sets, colours).
// One shard function here, used by the builder and the site alike, so the two can never disagree.
const LEGO_DATA_ = { shards: 256, shardsSrc: 'two hex digits: 16 x 16 files, each under ~300 KB for every Rebrickable set', hex: 16, hexSrc: 'base 16 (hex digits)', absDensity: 1.05, absDensitySrc: 'ABS plastic, 1.04-1.06 g/cm3 (polymer data sheets)', ldu: 0.4, lduSrc: 'LDraw file format: 1 LDU = 0.4 mm', ownColour: 16, ownColourSrc: 'LDraw colour 16 = the colour of the part that includes it' };
(function (root) {
  'use strict';
  var SHARDS = LEGO_DATA_.shards;
  // FNV-1a over the key's characters, two hex digits: an even spread of ~29k sets and ~50k parts over 256 small files.
  // A SET AS A PERSON TYPES IT ("42218", the number on the box) IS REBRICKABLE'S "42218-1": its first version unless one is typed (owner, 27 Dec:
  // "No set 42218 on file" for a set the data has)
  function setKey(t) { t = String(t == null ? '' : t).trim(); return t && t.indexOf('-') < 0 ? t + '-1' : t; }
  function shardOf(key) {
    var h = 0x811c9dc5;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    var s = (h % SHARDS).toString(LEGO_DATA_.hex);
    return s.length < 2 ? '0' + s : s;
  }
  // THE ONE SOURCE of the public downloads (tools/lego-data.js reads it from here).
  var DOWNLOADS = 'https://cdn.rebrickable.com/media/downloads/';
  // THE READERS, over the page's one fetch path: `get(url)` answers parsed JSON or null (js/store.js get_ in the page, files in node).
  function readers(get, base) {
    base = base || 'data/rebrickable/';
    var cache = {};
    var json = function (p) { return cache[p] || (cache[p] = Promise.resolve(get(base + p)).then(function (j) { if (!j) delete cache[p]; return j; })); };
    return {
      // a set's pieces: {p: [[part, colour, qty, spare 0/1]...], n: {part: name}, f: its minifigures [[fig, qty, [[part, colour, qty]...], length mm, width mm]...]}, or null
      loadSet: function (setNum) { setNum = setKey(setNum); return json('set/' + shardOf(setNum) + '.json').then(function (sh) {
        var s = sh && sh[setNum]; if (!s) return null; var n = {}; s.p.forEach(function (r) { n[r[0]] = sh._n[r[0]]; }); return { p: s.p, n: n, f: s.f || [] }; }); },
      // the sets a part is in, [[setNum, non-spare qty in any colour]...], and the colours it has come in
      setsWithPartColour: function (part, colour) { return json('part/' + shardOf(part) + '.json').then(function (sh) { return (sh && sh[part] && sh[part].k && sh[part].k[colour]) || null; }); },
      setsWithPart: function (part) { return json('part/' + shardOf(part) + '.json').then(function (sh) { return (sh && sh[part] && sh[part].s) || []; }); },
      coloursOf: function (part) { return json('part/' + shardOf(part) + '.json').then(function (sh) { return (sh && sh[part] && sh[part].c) || []; }); },
      // a part's estimated grams (LDraw volume x ABS density), or null
      weightOf: function (part) { return json('part/' + shardOf(part) + '.json').then(function (sh) { return (sh && sh[part] && sh[part].w) || null; }); },
      sets: function () { return json('sets.json'); },
      colours: function () { return json('colors.json'); }
    };
  }
  // A PRINTED PART'S PLAIN PART (…pr0001, …pat01 -> its unprinted number): the same shape and weight. Said once, here.
  function plainOf(part) { return String(part).replace(/(pr|pat)\d.*$/, ''); }
  var api = { plainOf: plainOf, K: LEGO_DATA_, SHARDS: SHARDS, DOWNLOADS: DOWNLOADS, shardOf: shardOf, setKey: setKey, readers: readers };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LegoData = api;
})(this);
