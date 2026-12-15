/* @family. — backend/papers-drive.gs AN UPLOADED FOLDER OF PAPERS, READ BY THE PAPERS RUN (owner, 7 Dec: option 2).
   The papers workflow (.github/workflows/papers.yml) holds the same CI key as the machine door (library-machine.gs). With it, this door
   lists the PDFs under ONE folder (and its subfolders) and serves one of them, as base64. Read-only: it opens files, never changes one.
   The folder is the Script Property PAPERS_FOLDER when set, else the one the run names (the GitHub secret PAPERS_FOLDER), else the
   Ledger's config tab row key `papers_folder` (CONFIG_PRIVATE); never in the repository. A file outside that folder is refused, whatever id is asked for. */
function postPapersDrive_(body) {
  return jsonTry_(() => {
    const want = typeof CI_KEY_HASH === 'string' ? CI_KEY_HASH : '';
    if (!want) return { error: text_('msg-no-ci-key-deployed') };
    const got = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(body.ciKey || ''), Utilities.Charset.UTF_8)
      .map(b => ('0' + (b & PUSH_.byte).toString(TEXT_.hex)).slice(-2)).join('');
    if (got !== want) return { error: 'refused' };
    /* the folder: the Script Property, else the run's secret, else the Ledger's config row `papers_folder` (private: never sent to a phone) */
    const root = String(PropertiesService.getScriptProperties().getProperty('PAPERS_FOLDER') || body.folder || S(config()[PAPERS_FOLDER_KEY] || '')).trim();
    if (!DRIVE_ID_RE.test(root)) return { error: 'no folder' };
    if (body.op === 'list') {
      const out = [], walk = (f, at) => {
        const fs = f.getFilesByType(MimeType.PDF);
        while (fs.hasNext()) { const x = fs.next(); out.push({ name: (at ? at + '/' : '') + x.getName(), record: x.getId(), size: x.getSize(), modified: x.getLastUpdated().toISOString() }); }
        const ds = f.getFolders(); while (ds.hasNext()) { const d = ds.next(); walk(d, (at ? at + '/' : '') + d.getName()); }
      };
      walk(DriveApp.getFolderById(root), '');
      return { files: out };
    }
    if (body.op === 'get') {
      const file = DriveApp.getFileById(String(body.record || ''));
      if (!papersDriveUnder_(file, root)) return { error: 'outside the folder' };
      if (file.getMimeType() !== MimeType.PDF) return { error: 'not a PDF' };
      return { name: file.getName(), base64: Utilities.base64Encode(file.getBlob().getBytes()) };
    }
    return { error: 'op is list or get' };
  });
}
/* is this file in the folder, at any depth (its parents walked up, a few levels at most) */
function papersDriveUnder_(file, root) {
  let level = [file], seen = 0;
  while (level.length && seen++ < 8) {
    const next = [];
    for (let i = 0; i < level.length; i++) { const ps = level[i].getParents(); while (ps.hasNext()) { const p = ps.next(); if (p.getId() === root) return true; next.push(p); } }
    level = next;
  }
  return false;
}

/* A DRIVE FILE OR FOLDER ID, said once (videos-drive.gs reads it too). */
const DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,}$/;
