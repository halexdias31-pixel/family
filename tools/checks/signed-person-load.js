/* @family. — tools/checks/signed-person-load.js SIGNED IN ON PERSON WITH A THROW IN THE LOAD: the screen still comes back live.
   One scene of tools/checks/signed-person.js (a page on tools/lib/site-browser.js, in a child process), its own rule so the shard dealer spreads
   it; its break takes the guard away and the dead screen must be caught. because: should.now+persons */
'use strict';
module.exports = require('./signed-person.js').piece('load', ' (load() threw)', { what: 'load() throws as the sign-in lands, unguarded', plant: 'load-bare' });
