/* post-content.gs: doPost's handlers for tutor listing, stars, suggestions and media (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* ---------- THE LINK EDITOR IS GONE AND IT NEVER HAD A DOOR § */

/* ---------- THREE RESOURCE HANDLERS WERE HERE § */

/* listing a tutor ------------------------------------------------------------------------- `listed` decides whether a tutor appears on the site at all. § */
/* ---------- IT LOOKED THE PERSON UP ITSELF, AND HALF THE ROSTER HAS NO `full_name` § */
/* `postSetListed_` WAS HERE: saved by the one generic save (items.gs itemSave_, kinds.json `cells`.listed). */

/* JOINING A WAITLIST --------------------------------------------------------------------- A DIFFERENT PRODUCT IN THE SAME SHAPE. § */
/* ---------- OPENING A WAITING LIST WITH NOBODY ON IT § */
/* ---------- STARRING SOMETHING, AND UNSTARRING IT § */
/* `postSpotlight_` WAS HERE: a spotlight is saved by the one generic save (items.gs itemSave_, kinds.json stored.spotlight). */

/* `postFavourite_` WAS HERE: a star is the one generic save, `on` false taking it off (items.gs itemSave_, kinds.json stored.favourite). */

/* ---------- SUGGEST A CHANGE (494): one `claude_notes` row ----------
   An admin's is open at once and in the Drive file; anybody else's waits (`pending`) for Confirm or Dismiss. */


