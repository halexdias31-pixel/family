#!/usr/bin/env bash
# @family. — tools/ledger-cards.sh NEW PAPERS' CARDS AND THEIR WORD FIELDS, READ FROM THE LEDGER (tools/machine-cards.js; backend/library-machine.gs),
# so the build adds the new rows. Run before `node tools/build.js --fast` by pages.yml and public-words.yml (one copy of the reading, not two).
# A read that fails leaves no file and warns; the build then serves without them.
# THE THREE READS SIDE BY SIDE (deploy speed, 26 Dec: one after another they took 75 s of the deploy): each is its own `( ... ) &`, each
# keeps its own failure (its file removed, its warning said), and the script waits for all three (tools/checks/deploy-overlap.js).
api=$(grep -oE 'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec' js/store.js | head -1); mkdir -p data/machine
( curl -sSfL "$api?cards=machine" -o data/machine/cards.json && node -e 'if(!Array.isArray(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))))process.exit(1)' data/machine/cards.json \
  || { rm -f data/machine/cards.json; echo "::warning::the Ledger's minted cards could not be read"; } ) &
# and which words each row holds (names only), so a held card's lib_has follows a key an import added
( curl -sSfL "$api?cards=has" -o data/machine/has.json && node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));if(!j||Array.isArray(j)||typeof j!=="object")process.exit(1)' data/machine/has.json \
  || { rm -f data/machine/has.json; echo "::warning::the Ledger's word fields could not be read"; } ) &
# and each row's checksum, so a row whose words changed is fetched again by tools/public-words.js (a re-read paper refreshes on the next deploy)
( curl -sSfL "$api?cards=sums" -o data/machine/sums.json && node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));if(!j||Array.isArray(j)||typeof j!=="object"||!Object.keys(j).some(k=>/^Q-/.test(k)))process.exit(1)' data/machine/sums.json \
  || { rm -f data/machine/sums.json; echo "::warning::the Ledger's row checksums could not be read"; } ) &
wait
exit 0
