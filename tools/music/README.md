# Music tidy (runs on the owner's Windows PC)

Once, in the repo folder: `node tools\music\music.js install`. After that it starts with Windows by itself.

- Drop an album folder (or loose songs) into `Music\Music Inbox`.
- Each album's real release is looked up (Apple catalogue, then MusicBrainz + Cover Art Archive). Every tag is rewritten from it, with full-size cover art. Stray tags such as comments, "AI" or encoder notes are dropped.
- The files are filed as `Artist\Album\NN Title` and moved into Apple Music's or iTunes' "Automatically Add to Music" folder. Plug the phone in and sync.
- An album no source knows keeps its tags and goes to `Music Inbox\_not found`. It is listed in `Music Inbox\report.txt`.
- `node tools\music\music.js song "Artist" "Title"` prints the album the song belongs to.
- The tool never downloads music.
