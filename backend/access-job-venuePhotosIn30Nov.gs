/* VENUE PHOTOS KEPT, NOT HOT-LINKED (owner, 30 Nov): each venue whose `photo` is an outside address has the picture fetched once,
   kept in the photo folder (driveKeep_, shared by link) and its cell set to the Drive address. Backup tab first (venue row, old address),
   read back; a photo already on Drive or blank is left, so a re-run is a no-op. A picture that will not fetch is named and the rest go on. */
/* a migrate_ job: a picture that will not fetch leaves its cell as it is. */
const venuePhotosJob_ = () => ({ tab: TAB.venues, said: l => l.length + ' venue photo(s) kept on Drive',
  from: t => (t.rows || []).filter(r => /^https?:\/\//i.test(S(r.photo)) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(S(r.photo))),
  to: r => { try { const res = UrlFetchApp.fetch(S(r.photo), { muteHttpExceptions: true, followRedirects: true });
      const type = S(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type']).split(';')[0];
      if (res.getResponseCode() !== 200 || !/^image\//i.test(type)) return {}; // because: persons (the keeper reads what the job did; sheet rows count from the header, 1)
      const url = driveKeep_(propFolder_(PHOTO_FOLDER_PROP, PHOTO_FOLDER_NAME), 'data:' + type + ';base64,' + Utilities.base64Encode(res.getContent()), 'venue-' + r._row);
      return url ? { photo: url } : {}; } catch (e) { return {}; } } });
