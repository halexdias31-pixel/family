/* @family. — backend/gen-keys.gs A GENERATED SET'S KEYS ARE READ HERE ALONE, NEVER FROM THE SITE (owner, 24 Dec: no key leaves the server;
   26 Dec: data/gen/keys/*.json was served publicly). The deploy (apps-script.yml, tools/gen-keys-post.js) sends them through the machine door
   with the CI key, in GEN_KEYS_.parts parts (a set's part from its id, genKeysPart_, the same sum in the tool); each part is one file in a
   Drive folder only this script's owner holds; marksGenSet_ (post-marks.gs) reads a set's keys from its part. tools/checks/keys-private.js */
const GEN_KEYS_ = { folderProp: 'GEN_KEYS_FOLDER_ID', folderName: '@family. Generated keys', hashProp: 'GEN_KEYS_H_', parts: 16, partsSrc: 'one part a hex digit: ~10 MB of keys in parts well under what one request carries' };
function genKeysPart_(pid) { let n = 0; S(pid).split('').forEach(ch => { n += ch.charCodeAt(0); }); return n % GEN_KEYS_.parts; }
function genKeysFolder_(make) {
  const props = PropertiesService.getScriptProperties(); let folder = null;
  try { folder = DriveApp.getFolderById(S(props.getProperty(GEN_KEYS_.folderProp))); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; }
  if (!folder && make) { folder = DriveApp.createFolder(GEN_KEYS_.folderName); props.setProperty(GEN_KEYS_.folderProp, folder.getId()); }
  return folder;
}
const genKeysName_ = i => 'part-' + i + '.json';
/* ONE SET'S KEYS: {} where none are held (its question then "can not be marked yet") */
function genKeysOf_(pid) {
  const memo = _cache['~genKeys'] = _cache['~genKeys'] || {}, i = genKeysPart_(pid);
  if (!memo[i]) { memo[i] = {}; try { const f = genKeysFolder_(false), it = f && f.getFilesByName(genKeysName_(i)); if (it && it.hasNext()) memo[i] = JSON.parse(it.next().getBlob().getDataAsString()).sets || {}; } catch (err) { memo[i] = {}; } }
  return memo[i][S(pid)] || {};
}
/* THE DEPLOY'S PARTS (the CI key already checked): `genKeysHashes` answers each part's hash held, so an unchanged part is not sent;
   `genKeys` {part, hash, sets} replaces that part's file whole. */
function genKeysDoor_(body) {
  const props = PropertiesService.getScriptProperties();
  if (body.genKeysHashes) return { success: true, hashes: Array.from({ length: GEN_KEYS_.parts }, (_, i) => S(props.getProperty(GEN_KEYS_.hashProp + i))) };
  const g = body.genKeys || {}, i = Number(g.part);
  if (!(i >= 0 && i < GEN_KEYS_.parts) || !g.sets || typeof g.sets !== 'object' || Object.keys(g.sets).some(p => genKeysPart_(p) !== i)) return { error: 'refused' };
  const folder = genKeysFolder_(true), text = JSON.stringify({ hash: S(g.hash), sets: g.sets }), it = folder.getFilesByName(genKeysName_(i));
  if (it.hasNext()) it.next().setContent(text); else folder.createFile(genKeysName_(i), text, 'application/json');
  props.setProperty(GEN_KEYS_.hashProp + i, S(g.hash));
  return { success: true, part: i, sets: Object.keys(g.sets).length };
}
