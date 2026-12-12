# FONSO v5.12.4 • 12 December 2026 IST

**Private candidate • IN PROGRESS**. The in-place update should resume a saved game and permit authorised play when registration is paused. It must preserve identity, consent and access checks. Play sign-off is separate.

## Source and reproducibility

Started on `codex/launch-gates-20261212` from [8152cf2](https://github.com/defiventurers/articweb3/commit/8152cf250bcf7d7980acd6598a35f51053f1d427). Main was [55b2146](https://github.com/defiventurers/articweb3/commit/55b21462a73199cd699fd8d8df26a822deaa8038). The [5.12.3 checkpoint](https://github.com/defiventurers/articweb3/commit/c3fb271e9223aa926432bc375932f8cdc329b0e0) introduced guided boards and matching bundle assembly. This candidate advances from code 123 to 124 after reproducing the founder's sign-in report. Install 124 for review. The private v5.12.1 APK and native kit are the pinned inputs to both builds. No server or launcher replacement.

| Evidence | Result |
| --- | --- |
| Android | antarcticgaming.co.fonso • code 124 • SDK 24–36 minimum and target respectively |
| APK SHA-256 | ea53f7e55d435c84bf231549cad921a60665801a8e76deb506a745640ca2480e |
| AAB SHA-256 | 94cc4406edf6bc88fb0fa0082c14acb00a6c1797ca4c95786666d00c6b600e2f |
| Unsigned APK SHA-256 | 4a4392325ab453a1d19407d918cd70eb808fb3d4cfd9c8b329ef82e1ba511401 |
| Unsigned AAB SHA-256 | f75ffa658f71832a04b7bb2f52f9b83a32d4436a34eb4e52d067feda87edd81d |
| Signing certificate SHA-256 | 20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37 |

**VERIFIED COMPLETE** for private packaging. Two independent unsigned builds matched byte for byte. APK alignment, signatures v2/v3, retained certificate, complete payload, manifest and WebP decoding passed. The signed AAB passed bundletool validation, JAR verification and per-entry signer checks on 602 payloads. Its 584 assets and DEX match the APK. A universal APK generated locally from that signed bundle passed signature, manifest, alignment and content checks. Play App Signing enrollment and the accepted upload certificate require Play Console evidence.

## Login and registration

The founder reported an in-place update over 5.12.1 with a resumed game before this candidate. The founder also reported a pause after Google sign-in, before Home. The live public registration configuration and fair-play configuration returned 503 with LAUNCH_RESET_PAUSED. The independent service health and readiness routes returned 200. Para reported enabled in beta. Delivery readiness alone cannot confirm a personal receipt.

The older code posts a registration when the identity has no cached or server Passport. The launch hold rejects this request. The prior client then leaves the player at onboarding until a separate action. We reproduced the stop against the actual 121, 122 and 123 JavaScript with a simulated callback. In 124 a missing Passport triggers a configuration read after the Para identity check. An explicit paused response to this read or a racing registration request defers the Passport for this session. It never creates a substitute record. The normal game-access and consent gates remain in force. A paused player can check availability from Passport. The retained login and server routes, pause, wallet bindings, consent flow and delivery settings were left in place.

**VERIFIED COMPLETE** for local regression. A controlled callback reaches Home without a registration POST when registration is held. Tests cover denial, pending consent, other failures, mismatched identity or chain, normal enrollment and a pause between the check and registration. Chaturanga saves created in each of the three preceding runtimes resume in 124 with matching board, turn, history and match identity. All runs used local fixtures.

## Local service checks

| Scope | Result | Open gate |
| --- | --- | --- |
| Accounts and delivery | 82 passed, zero skipped. Synthetic Para and Google identities, local PostgreSQL and local EVM. 40 concurrent requests yielded exactly 33 distinct reservations. Recovery, stale workers, duplicate protection and receipt validation passed. | Real existing-account sign-in and repeat wallet recovery, consented delivery and canonical receipts. No live transaction performed. |
| Multiplayer | 20 passed, zero skipped. Two independent WebSocket clients rejoined and completed Two Stones in five plies by immobilisation. Two signed Shogi sessions recovered both seats after a backend restart, played four plies in total and ended by signed resignation. | Two-device live signed match, shared final board and reconnect proof. The public fair-play configuration remains held. |
| Games and reader | 122 pages and their sources, 45 discoveries and 14 questions passed at 320×640, 393×852 and 430×932. All 14 playable positions, 16 steps and 36 target options rendered at each width. | Real WebView safe areas, touch, font scaling, back navigation, memory and cold start. |
| Cờ Tư Lệnh | 79 repository checks passed. A separate run of 18 existing profile tests with Android parity instrumentation compared 64 actions over all five profiles. These tests overlap. | Practice profile remains a research draft. External adjudication is outstanding. |

The account suite used the tests named fonso-login-bootstrap, google-game-wallet, para-game-wallet, antarctic-passport, passport-delivery-phase4, passport-first33, passport-recovery, passport-recovery-integration, early-signup, passport-metadata-reader, passport-metadata-recovery, wallet-public-cache and egg-metadata-paused. The multiplayer suite used free-multiplayer-socket, arctic-play-socket-recovery, two-stones-online and room-store-ordering. Run sequentially with node --test --test-concurrency=1 against disposable loopback PostgreSQL only. Set the two fixture variables AK_PASSPORT_TEST_DATABASE_URL and FONSO_MULTIPLAYER_TEST_DATABASE_URL. Keep DATABASE_URL empty and the Passport runtime, senders and high stakes disabled. Use the repository's server postinstall and contracts/launch dependencies.

## Edition and art review

The founder approved current art and colour-based dialogue for the seven storybooks on 12 December 2026, conditional on rights review. No display names were changed. This approval excludes a public announcement, third-party licensing and endorsement. Keep the signed build private.

| Edition | Checked evidence | Remaining review |
| --- | --- | --- |
| Shogi | [Nara record](https://www.pref.nara.jp/secure/292352/R4-6-shogikoma.pdf) separates find context from invention. | Independent review of dating and terminology. |
| Sannin | [Japanese museum entry](https://museumcollection.tokyo/works/6995760/) dates the magazine supplement. | Distinguish the edition from the digital Garden rules. No museum reproduction permission inferred. |
| Sanguo | [Historical discussion](https://jyx.jyu.fi/bitstream/handle/123456789/52149/978-951-39-6878-6_vaitos14122016.pdf#page=103) is an account of play. | Preserve the distinction between the story setting and the date of game evidence. |
| San You | [Variant catalogue](https://www.unicode.org/wg2/docs/n4748-xiangqi.pdf#page=15) supports attribution. | Original edition, dating and translations need independent review. |
| Yan Yi | [Design record](https://patents.google.com/patent/CN2870925Y/zh) gives documentary dates. | Review the particular digital adaptation and rights separately. |
| Cờ Tư Lệnh | [Vietnamese sports authority](https://tdtt.gov.vn/the-thao-trong-nuoc/id/14113/nguoi-thoi-hon-dat-nuoc-vao-co-tu-lenh) identifies Nguyễn Quý Hải and reports recognition on 16 November 2010. | Obtain written commercial clearance. The [reviewed video profile](../../../docs/games/co-tu-lenh-youtuber-rules-v1.md) keeps the older four variants isolated. Editorial decisions on stacked turns, simultaneous effects, event order and competitive clocks still require an edition authority. |
| Shan Shui | [Landscape essay](https://www.metmuseum.org/essays/landscape-painting-in-chinese-art) supports cultural context. | The [video](https://www.bilibili.com/video/BV1JqsKeuEGG/) date remains an attributed edition note. Obtain an accessible creator record and permissions. |

All three rules implementations agree on the selected Cờ Tư Lệnh scenarios. Keep the [explicit clarifications](../../../frontend/public/assets/co-tu-lenh/youtuber-rules-v1.json) visible. No tournament or third-party approval is claimed. Track original assets, reference ownership, culturally sensitive depictions and permitted distribution channels before public use. No independent reviewer has signed off here.

## Next physical run and rollback

1. Keep the existing installation and data. Install 124 as an update, open the saved game and compare position, turn and history. Record model, Android version and prior code.
2. With the same existing account, verify Google returns from the Auth Tab to Home. Check that Passport shows a pause when applicable, then confirm the same wallet and progress on a second session. Never share private keys, codes or tokens.
3. Try the second page of Shogi tale five, capture and drop the silver, reset and return. Check touch controls and the system Back action on the shortest supported screen.
4. With an approved live test setup, verify two independent seats, disconnect, reconnect and compare the terminal result. Confirm existing delivery evidence privately. Do not create test accounts, mint, or change holds without authorisation.
5. Verify Play Console phone status, organisation access, package and upload certificate, testing track, policy disclosures and listing readiness before any submission decision.

Rollback keeps all signed predecessors. For an installed 124, restore the prior reviewed sources and use a higher version code and original signing identity for any repair. Avoid uninstallation, data clearing and forced downgrades. No main merge, service deployment, update-feed change, Play submission or public distribution is part of this checkpoint.
