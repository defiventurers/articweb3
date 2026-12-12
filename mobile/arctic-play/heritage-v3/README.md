# FONSO 5.12.5 · Heritage stories

**12 December 2026 IST · Private Android review candidate · No public release**

Open Games, choose a hall in Adventure or All Games and select Tales. Shogi through Shanshui Xiangqi have 45 new stories across 90 pages. Chaturanga and Xiangqi keep their original 15 stories across 32 pages.

Each opening page has a clue in the illustration. Tap its ring or use the named button. Seven of these scenes have a second action that readers can try and reset. On the next page, open Riddle to test the idea. Two tales per book also offer Rules and Play the move. Make a move, reset or leave the guided board to return to the same page. Sources includes the hall illustration and costume study.

The founder requested a new narrative direction on 12 December 2026. The storyteller addresses the reader directly. A character who speaks is identified by a role or the surrounding action. The illustrated penguins retain their identities and the original assets. Records, uncertain attributions, cultural context, reconstructions, modern variants and Lantern Harbor fiction are distinguished in the books. Reading and trying the positions cannot grant rewards or change a saved game.

## Source and scope

- GitHub base main at 55b21462a73199cd699fd8d8df26a822deaa8038. The FONSO native shell and Auth Tab source came from [46cad12](https://github.com/defiventurers/articweb3/commit/46cad1209fde9692d5ce357d62df6688e952d449). The signed 5.12.1 APK is the pinned input. The Android package is antarcticgaming.co.fonso, version code 125, minimum API 24, target API 36.
- The separate web entry frontend/src/main.jsx and the WebSocket service bootstrapped by server/allGamesBackendBootstrap.js are unchanged. The retained Android entry loads assets/index.html and assets/app.js, whose Games frame opens assets/games-v3/index.html. The build updates the story reader and preserves the Passport pause handling from 5.12.4. See the [5.12.5 checkpoint](RELEASE-5.12.5.md) for upgrade tests and live gates. The parent bridge, source-native pieces, workers, launcher, local transfer and native DEX remain byte-identical.
- Each book has a square card, a hall view, a costume and a unique illustration for each page. The images directory contains 111 app WebPs. The social directory has 63 additional WebPs for full-size cover art, rendered carousel stills and Reel frames. Its 45 scripts are draft narration and shot lists. No media has been posted. No rejected alternatives, private inputs, signing files, full APKs or company records are in this change.
- The exercise tests use arranged positions from the hashed 5.12.1 workers, both standalone rules modules and controlled in-memory access to the test engines. The app offers questions and playable guided positions generated from those workers. These exercises have selected solutions and automatic replies. Full open-ended matches remain in the regular play modes. The transfer check starts at the compulsory claim. The Han checks cover the Red activation scenario. Neither establishes tournament completeness. The Cờ Tư Lệnh example is specific to the current practice profile.

## Reproduce privately

Use Python 3.11+, JDK 17+ and Node 24 on Linux. Supply the original FONSO-v5.12.1-auth-tab-signed.apk and fonso-auth-native-46cad120.zip from its authorized private kit. Input hashes, manifest version, compiled assets, XML differences, alignment, archive integrity and certificate identity are checked before writing a new unsigned candidate. The versioned builder refuses an existing output path. It never signs or publishes.

Run from the repository root. Set OLDER_ASSETS to the extracted assets of signed 5.12.1, 5.12.2, 5.12.3 or 5.12.4. Set CHROMIUM_PATH if needed. Point BASE, KIT and WORK to private paths outside the checkout. Use the locked build-deps installation for the retained tests and a local Playwright installation with Chromium for the browser test.

```sh
MOBILE=mobile/arctic-play
H="$MOBILE/heritage-v3"
python3 "$H/build.py" --base "$BASE" --kit "$KIT" --out "$WORK/build"
unzip -q "$WORK/build/unsigned.apk" 'assets/*' -d "$WORK/extracted"
A="$WORK/extracted/assets"
node "$H/test-engines.cjs" "$A"
npm ci --prefix "$MOBILE/build-deps" --ignore-scripts --no-audit --no-fund
node "$MOBILE/tests/recovered-games.mjs" "$A"
node "$MOBILE/tests/recovered-acceptance.mjs" "$A"
node "$H/test-reader.cjs" "$A" "$WORK/browser"
node "$H/test-scenes.cjs" "$A" "$WORK/scenes"
node "$H/test-drills.cjs" "$A" "$WORK/boards"
node "$H/test-profile.cjs" "$A"
FONSO_UPGRADE_FROM="$OLDER_ASSETS" node "$MOBILE/tests/recovered-acceptance.mjs" "$A"
python3 "$H/bundle.py" --kit "$KIT" --build "$WORK/build"
```

Repeat against assets extracted from the signed candidate. The signed review APK is kept outside GitHub. Official Android build tools verified signatures v2 and v3, the single signer, alignment, manifest and payload. The [checkpoint](RELEASE-5.12.5.md) lists unsigned and signed hashes, validation and the retained certificate. After private signing, verify the AAB with bundletool and jarsigner, then run java "$H/CheckBundle.java" "$SIGNED_AAB" "$CERT_SHA256" with the recorded certificate digest. Keep all credentials outside the checkout.

## Evidence review

Selected sources were rechecked for the seven books. The Japanese record of the [Hinode supplement](https://museumcollection.tokyo/works/6995760/) provides a more precise date than its English catalogue. The [Nara excavation record](https://www.pref.nara.lg.jp/documents/21225/r4-6-shogikoma.pdf), [Japan Shogi Association](https://www.shogi.or.jp/history/story/20.php), [Three Kingdoms account discussion](https://jyx.jyu.fi/bitstream/handle/123456789/52149/978-951-39-6878-6_vaitos14122016.pdf#page=103), [Three Friends attribution](https://www.unicode.org/wg2/docs/n4748-xiangqi.pdf#page=15) and [Yan Yi design record](https://patents.google.com/patent/CN2870925Y/zh) support specific evidence notes. For Cờ Tư Lệnh, see the [school event](https://daihocchinhtri.edu.vn/vi/tuoi-tre-sang-tao/Co-tu-lenh/) and [Hồ Gươm programme](https://saigonchess.org.vn/news/kydaihoguom74). The [landscape essay](https://www.metmuseum.org/essays/landscape-painting-in-chinese-art) is cultural context. The Shanshui video date is attributed to edition notes and remains independently unconfirmed. No claimed affiliation or commercial clearance follows from these records.

## Release holds and rollback

The [release checkpoint](RELEASE-5.12.5.md) records conditional art approval, remaining independent reviews, the device retest and a data-preserving rollback. Public release remains held.
