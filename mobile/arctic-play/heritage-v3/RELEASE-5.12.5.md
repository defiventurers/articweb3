# FONSO v5.12.5 • 12 December 2026 IST

**Private story review candidate • IN PROGRESS**

The founder asked to replace the colour dialogue from Shogi onwards, reuse the illustrations and teach the game through interactive stories. This direction supersedes the earlier dialogue approval. Artwork approval remains conditional on rights review. The revised text awaits founder review.

Work began on `codex/tales-5125` from [v5.12.4 at 22b3995](https://github.com/defiventurers/articweb3/commit/22b3995b1caa25db62da8ed2fa127c4551b8f5c8). Main was [55b2146](https://github.com/defiventurers/articweb3/commit/55b21462a73199cd699fd8d8df26a822deaa8038). The [build instructions](README.md) use the pinned private 5.12.1 input and native kit. The native shell, workers, local transfer, account checks and the [5.12.4 registration handling](RELEASE-5.12.4.md) remain in place.

## What to try

Open Games and choose Tales in the hall. Tap the ring on a picture or its named button. Return to the story and turn the page. Try Riddle, then try Rules and Play the move where offered. Sources gives the context and distinguishes the scene from the evidence.

| Book | Tales | Scene to try | Guided board tales |
| --- | ---: | --- | --- |
| Shogi | 9 | Turn the silver in tale 1 to see who commands it | 5 and 9 |
| Sanguo Qi | 6 | In tale 4, claim the chariot and watch the rim | 4 and 5 |
| San You Qi | 6 | In tale 3, beat the watchman with a Flag | 3 and 5 |
| Sannin Shogi | 6 | Make an alliance in tale 4 and see what happens in the Garden | 3 and 4 |
| Sanguo Yan Yi Qi | 6 | Help the clerk count five extra pieces in tale 2 | 4 and 5 |
| Cờ Tư Lệnh | 6 | In tale 6, follow the passenger as the boat moves | 5 and 6 |
| Shanshui Xiangqi | 6 | In tale 4, find the other corner at the tea table | 3 and 5 |

The new books have 45 stories and 90 pages. The 111 app illustrations, 63 social WebPs, existing IDs and the Chaturanga and Xiangqi books are preserved. The 45 companion narration scripts are drafts. No social material was posted.

## Build evidence

| Item | Result |
| --- | --- |
| Application | antarcticgaming.co.fonso • version code 125 • minimum API 24 • target API 36 |
| Signed APK SHA256 | 1c9b0719b223c5ddc59a7f1ceef3f667caab6fe187ec67ebcde1fb8f77ad091f |
| Signed AAB SHA256 | bd4d1360a977c6e431f13fab711a178d616c33b646177ed2ecb61f6962bd22f3 |
| Unsigned APK SHA256 | edd5e7e0f5e87d4a8c2eccde58bc03e8aff6f0cf81024d612ec6e23d28cb35bd |
| Unsigned AAB SHA256 | 7f56521bfbee2e1748580eb2e0e8f0a66243f6ee175e8d0a13cc6d0c0cb5ad82 |
| Signing certificate SHA256 | 20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37 |

**VERIFIED COMPLETE for private packaging.** Two independent builds matched byte for byte before signing. The APK passed manifest, alignment, certificate, signatures v2 and v3, WebP decode and payload checks. The AAB passed bundletool validation, JAR verification and 602 signed payload checks. All 584 assets and the DEX match the APK. A universal APK generated locally from the AAB was also verified.

**VERIFIED COMPLETE for the following automated checks on extracted signed assets.**

* Chromium at 320 × 640, 393 × 852 and 430 × 932 visited 122 pages and sources, exercised both answers for all 45 riddles and 14 move questions, and opened all 45 picture clues. Seven reversible examples, the named clue buttons, Back, Escape, reset and touch checks passed. No main story prose needed scrolling at the tested default sizes.
* All 14 positions passed worker checks. At each viewport 16 guided steps and 36 candidate moves were exercised. The selected Cờ Tư Lệnh checks passed 18 tests with 64 matching actions across five profiles. Tournament rules reconciliation remains open.
* Saved Chaturanga fixtures created with the signed 5.12.1, 5.12.2, 5.12.3 and 5.12.4 runtimes resumed with the same position, turn, history and match identity. The registration pause, authentication and access checks used simulated services. No new live signups or chain activity.

## Open gates and rollback

* AWAITING FOUNDER for the revised prose and phone test. Install over the existing app and retain its data. Check the saved match, Back, text scaling and a real Google return to Home. Confirm wallet and progress after signing in again.
* BLOCKED for public release pending live delivery evidence, a complete live match with reconnect, independent historical, cultural and commercial rights review, remaining rules review, Play account and signing eligibility, and explicit release approval. The Shanshui video date remains attributed to edition notes.
* Keep the prior APKs. A correction after installation must use the original signing identity with a higher code. Preserve data and avoid forced downgrades. No merge to main, service deployment, update feed change, public distribution or Play submission.
