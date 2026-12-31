/* @family. — tools/lib/walk-budget.js THE WALK'S ONE BOUND IS ITS TIME (coordinator, 31 Dec: the 80-screen cap stopped the walk with 200 screens
   left and time to spare): tools/walk-signed.js walks while a screen is queued and its budget (limits budgetS) is not spent, however many
   screens that is. tools/checks/walk-budget.js */
'use strict';
const goOn = (queued, T0, now, L) => queued > 0 && now - T0 < L.budgetS * 1000;
module.exports = { goOn };
