// LEGO PUBLIC DATA, READ CHEAPLY (LEGO check, owner 25 Dec). tools/lego-data.js derives Rebrickable's public downloads into
// data/rebrickable/ on deploy: colors.json, sets.json, set/<shard>.json (each set's real pieces) and part/<shard>.json (part -> sets).
// One shard function here, used by the builder and the site alike, so the two can never disagree.
(function (root) {
  'use strict';
  var SHARDS = 256;
  // FNV-1a over the key's characters, two hex digits: an even spread of ~29k sets and ~50k parts over 256 small files.
  function shardOf(key) {
    var h = 0x811c9dc5;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    var s = (h % SHARDS).toString(16);
    return s.length < 2 ? '0' + s : s;
  }
  var cache = {};
  function getJson(base, path) {
    var url = base + path;
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
    return cache[url];
  }
  // A set's pieces: {p: [[part, colour, qty, spare 0/1]...], n: {part: name}}.
  function loadSet(setNum, base) {
    base = base || 'data/rebrickable/';
    return getJson(base, 'set/' + shardOf(setNum) + '.json').then(function (sh) {
      var s = sh[setNum]; if (!s) return null;
      var n = {}; s.p.forEach(function (r) { n[r[0]] = sh._n[r[0]]; });
      return { p: s.p, n: n };
    });
  }
  // The sets a part is in: [[setNum, non-spare qty in any colour]...].
  function setsWithPart(part, base) {
    base = base || 'data/rebrickable/';
    return getJson(base, 'part/' + shardOf(part) + '.json').then(function (sh) { return sh[part] || []; });
  }
  var api = { SHARDS: SHARDS, shardOf: shardOf, loadSet: loadSet, setsWithPart: setsWithPart };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LegoData = api;
})(this);
