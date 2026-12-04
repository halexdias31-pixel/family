#!/usr/bin/env node
/* @family. — tools/roles-same.js THE DERIVED ROLES GRANT EXACTLY WHAT THE TYPED ONES DID (2 Dec): settings.json's role table as it stood at
   BEFORE (its tiers and `may` rules typed by hand), read from git, against the table tools/lib/roles-derive.js derives from the facts; every role's tier, rank and
   alias, and every `may` word (data/settings/roles.js mayWord_, rankTier_) for every tier, rank and owner-ness, must answer the same. because: should.private */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BEFORE = '4c31bdf4ba5650c9a3ce9916ec5bd33f8b757984', FILE = 'data/settings/settings.json';
const git = c => execSync('git ' + c, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
function old() {
  try { return JSON.parse(git('show ' + BEFORE + ':' + FILE)).roles; } catch (e) { git('fetch -q --depth=1 origin ' + BEFORE); return JSON.parse(git('show ' + BEFORE + ':' + FILE)).roles; }
}
const now = () => require('./lib/roles-derive.js').derived(require('./lib/one-settings.js').values().roles);
const helpers = roles => { const c = { SHARED_SETTINGS: { roles } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/settings/roles.js'), 'utf8') + '\n;this.out={ROLE_IDS,RANKS,ROLE_ALIASES,SEE_ROLES,ROLE_THREE_,rankTier_,mayWord_,relRank_};', c); return c.out; };
const noAbout = o => Object.fromEntries(Object.entries(o).filter(([k]) => k !== '_about'));
/* EVERY ANSWER A TABLE GIVES: the lists, each role's fields but its `fact`, `label`, `say` and `because` (words, not permissions), rankTier_ of every rank, mayWord_ of every word, tier, rank and owner-ness. */
function answers(roles) {
  const H = helpers(roles), ranks = roles.ranks.concat(roles.guest.rank, '', 'nobody'), tiers = roles.tiers.concat('', 'nobody'), out = {};
  out.lists = JSON.stringify([H.ROLE_IDS, H.RANKS, H.ROLE_ALIASES, H.SEE_ROLES, H.ROLE_THREE_, roles.tiers, roles.default, roles.guest, roles.notify, roles.form, noAbout(roles.may), roles.see]);
  H.ROLE_IDS.forEach(id => { const r = Object.assign({}, roles.ids[id]); delete r.fact; delete r.label; delete r.because; delete r.say; out['role ' + id] = JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]])); });
  ranks.forEach(r => { out['rankTier_ ' + r] = H.rankTier_(r); });
  Object.keys(roles.may).concat('nothing').forEach(w => tiers.forEach(t => ranks.forEach(r => [true, false].forEach(o => {
    out['mayWord_ ' + [w, t, r, o].join(' ')] = String(H.mayWord_(w, t, r, o)); }))));
  return out;
}
/* RELATIONS, NOT ROLES (owner, 3 Dec): every set of role cells a person can hold, and the relations each cell stands for (keeper: answers for
   the site; teacher: has agreed to teach; carer: looks after a child; child: a carer looks after them; contact: no way to sign in), must
   give the same rank by relRank_ as the cell gives by its order of precedence (people.gs rankOf). because: should.once+persons (those the law names look after a child; one rank) */
function relationAnswers(roles) {
  const H = helpers(roles), ids = H.ROLE_IDS, out = {}, F = id => roles.ids[id].fact;
  for (let m = 0; m < 1 << ids.length; m++) {
    const held = ids.filter((_, i) => m & 1 << i), has = f => held.some(id => F(id) === f);
    const was = roles.ids[held[0] || roles.default].rank;
    const now = H.relRank_({ keeper: has('keeper'), teaches: has('teacher'), cares: has('carer'), cared: has('child'), signsIn: !(held.length && held.every(id => roles.ids[id].signIn === false)) });
    out['relRank_ ' + (held.join('+') || 'none')] = [was, now];
  }
  return out;
}
function main() {
  const rel = relationAnswers(now()), rbad = Object.keys(rel).filter(k => rel[k][0] !== rel[k][1]);
  rbad.forEach(k => console.error('  ' + k + ': cell ' + rel[k][0] + ', relations ' + rel[k][1]));
  console.log('roles-same: ' + Object.keys(rel).length + ' relation answers, ' + rbad.length + ' differ');
  if (rbad.length) process.exitCode = 1;
  const a = answers(old()), b = answers(now()), keys = [...new Set(Object.keys(a).concat(Object.keys(b)))];
  const bad = keys.filter(k => a[k] !== b[k]);
  bad.slice(0, 20).forEach(k => console.error('  ' + k + ': was ' + a[k] + ', now ' + b[k]));
  console.log('roles-same: ' + keys.length + ' answers, ' + bad.length + ' differ');
  if (bad.length) process.exit(1);
}
module.exports = { answers };
if (require.main === module) main();
// @check (tools/check.js runs it in CI)
