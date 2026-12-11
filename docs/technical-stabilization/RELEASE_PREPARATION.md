# Guarded corrective Android release preparation

Prepared **30 November 2026 (Asia/Kolkata)** from the completed Batch D handoff
`507e7df3e36246bb447a60f3c8ae8f4065a9dfa4`. This continues acceptance work;
the completed A–D audits are not repeated.

## Outcome and artifact identity

**FIXED AND TESTED LOCALLY:** a separate, reproducible **unsigned** corrective
package now exists for proposed **v5.11.2 / code112**. It is not installable or
accepted as a signed release. Signing, physical installation, real Para and
production remain **OWNER ACTION REQUIRED** or **PRODUCTION VERIFICATION PENDING**.

| Item | Verified identity |
| --- | --- |
| Unsigned filename | `AntarcticKingdoms-v5.11.2-unsigned.apk` |
| SHA-256 | `3e6b91ed9fd5f7626770d2fd331a99d60b67bd8d46f3a2aed62c71f727c95a33` |
| Size | 52,158,071 bytes |
| Package / proposed release | `xyz.arcticdominion.play` / 5.11.2 / 112 |
| Required signing certificate SHA-256 | `20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37` |
| Minimum / target SDK | 24 / 35, unchanged |
| Permissions | INTERNET only, unchanged |
| Candidate JavaScript SHA-256 | `7e2e25a06577262bd2cfba8ff753a0e1608f3df6037aa6bcda2afbb74bd0081f` |
| Candidate CSS SHA-256 | `19b95ee469b9bc1a1239e4c36336b381d5b5d5d2c1a48e2f0a85f2c2f8a7c078` |
| Extracted asset tree SHA-256 | `7c9e0d7c2ec2747fcca3478b148248f7ac7067290ae3118ea19e2fae911917af` |

The signed artifact will have its own SHA-256. Never use this unsigned digest
as evidence that a future signed file passed verification.

The existing builder remains the original v5.11.1 builder. Its signed review
still contains the recorded light-control and enlarged-text defects. The
approved v5.10.2 baseline, both original APKs, original patch and original
retained-pair verifier are unchanged.

## What the new preparation does

`mobile/arctic-play/scripts/prepare-storybook-release.py prepare` first uses
the existing read-only verifier to prove the exact retained APK hashes,
signatures, package, layout and baseline-to-review payload relationship.
It then derives a candidate from the verified original review.

Exactly six payload entries change:

| Entry | Bounded change |
| --- | --- |
| `AndroidManifest.xml` | Two existing typed release values become 5.11.2 / 112. |
| `assets/app.js` | Exactly one release literal becomes 5.11.2 / 112; all other JavaScript is identical to original 5.11.1. |
| `assets/app.css` | Append the exact already-reviewed accessibility correction. |
| `assets/app-version.json` | Update release identity; preserve capabilities. |
| `assets/game-assets.json` | Update release identity and recompute all 412 preload sizes; preserve URL order and other fields. |
| `assets/game-assets-sw.js` | Replace exactly one release cache key; preserve service-worker logic. |

All **438 other payload entries and all 416 artwork entries** are byte-identical
to the original signed review. Native code, resource table, loading/Home assets,
bot/learning/fair-play workers, catalogue/routes, game logic, authentication and
save behavior are not replaced. This packaging does not add later A/B/C source
fixes to the retained mobile workers.

A fresh ZIP excludes the three original signing metadata entries and the APK
signing block. Official Android Build Tools 35.0.0 verify manifest metadata and
alignment; CRC, resource-table layout and every payload byte are checked.
The output directory must be new and disjoint from inputs/source. Failed
verification publishes no candidate. Both original hashes are checked again.
There is no signing mode, key/password argument, installation or network action.

`verify-signed` is a separate read-only mode. It rebuilds expected bytes from
the mandatory exact originals and current pinned correction, then requires
the original certificate, one signer, v2/v3 signatures, exact package/release,
alignment and complete payload equality. A preparation JSON is not trusted as
proof of a signed file. Unexpected payload or signature metadata fails closed.

## Reproduce the unsigned preparation

Use the original private review APK and the public retained baseline. Keep
signing credentials outside the checkout. Output must be a new directory
outside the checkout and original-APK directories.

```sh
python3 mobile/arctic-play/scripts/prepare-storybook-release.py prepare \
  --baseline /absolute/originals/AntarcticKingdoms-v5.10.2.apk \
  --review /absolute/originals/AntarcticKingdoms-v5.11.1.apk \
  --build-tools /absolute/android-sdk/build-tools/35.0.0 \
  --output /absolute/new-output/candidate-5.11.2
```

Two separate local preparations produced the same unsigned SHA-256 above. The
report `release-preparation.json` records exact inputs, tool-source hashes,
protected payload digests, changed entries and explicit false acceptance flags.
The recorded official SDK archive is 61,958,799 bytes, SHA-256
`bd3a4966912eb8b30ed0d00b0cda6b6543b949d5ffe00bea54c04c81e1561d88`.

## Separately authorized owner signing and verification

**Do not execute this section until the founder approves signing the exact
unsigned digest and proposed release identity.** Keep the original compatible
keystore with its owner. Never send passwords, private keys or recovery material
through chat, a PR or a command-line argument.

1. Match the unsigned file's SHA-256 and byte count above. Keep both originals.
2. Choose a fresh signed output path. The SDK signing command must use an
   explicit `--out`; otherwise it can overwrite its input.
3. After approval, the owner may run the following locally with their existing
   release keystore. `apksigner` prompts for its password; no password is included
   here. The alias is the existing recorded `arctic-play` alias, not a new key.

```sh
set -eu
test ! -e /absolute/new-output/AntarcticKingdoms-v5.11.2.apk
/absolute/android-sdk/build-tools/35.0.0/apksigner sign \
  --ks /private/existing-release-keystore.jks \
  --ks-key-alias arctic-play \
  --v2-signing-enabled true --v3-signing-enabled true \
  --v4-signing-enabled false \
  --out /absolute/new-output/AntarcticKingdoms-v5.11.2.apk \
  /absolute/new-output/candidate-5.11.2/AntarcticKingdoms-v5.11.2-unsigned.apk
```

The block stops on an error; a failed existence check must not be ignored. The package is already aligned.
Do not modify or realign it after signing. Android documents the
[signing order and explicit output behavior](https://developer.android.com/tools/apksigner)
and [alignment check](https://developer.android.com/tools/zipalign).

4. Verify the actual signed bytes before any installation or distribution:

```sh
python3 mobile/arctic-play/scripts/prepare-storybook-release.py verify-signed \
  --baseline /absolute/originals/AntarcticKingdoms-v5.10.2.apk \
  --review /absolute/originals/AntarcticKingdoms-v5.11.1.apk \
  --signed /absolute/new-output/AntarcticKingdoms-v5.11.2.apk \
  --build-tools /absolute/android-sdk/build-tools/35.0.0 \
  > /absolute/new-output/signed-verification.json
```

5. Record the signed SHA-256/certificate/report and separately approve the exact
   artifact for the named device. Follow [the owner session](RELEASE_ACCEPTANCE_SESSION.md).
   An unknown/newer installed code, certificate refusal or any save mismatch is
   a stop condition. Keep the installed app and save; no forced downgrade,
   uninstall, account reset or storage clearing is part of this procedure.

Signing approval is not public-distribution, production or live-account approval.
If the compatible keystore is unavailable, leave signing blocked; do not create
a replacement key. The original v5.10.2 signing checkout remains unresolved.

Neither existing Android workflow accepts this exact guarded unsigned payload.
`android-review-signed.yml` is main-only and rebuilds tracked mobile source with
SDK36; `android-v5105-unsigned-transfer.yml` rebuilds a separate 5.10.5/code109
branch. Do not dispatch or repoint either as a substitute. Their secret references
do not prove that signing material is available or authorize its use. Owner-local
signing needs no main merge, key upload or private-APK publication.

## Evidence scope and continuation

The new local guards cover release transformations, exact payload preservation,
malformed inputs, no-overwrite behavior, failed SDK preparation, unsigned/wrong
signer rejection and unexpected signed payload. Optimized Python also passes,
so safety checks do not depend on `assert`. The actual unsigned package is
rejected by the signed-verification command using the official SDK.

The public CI fixture reconstructs exact candidate assets from the seven public
baseline parts and original guarded patch. All 428 asset files match the actual
local unsigned package byte for byte. It needs no private signed APK or signing credential;
CI uploads browser evidence only. Candidate UI/worker/save/auth tests remain
synthetic and do not establish native, physical, real Para or production results.
Current observed commands, results and CI identities are recorded in
[RELEASE_PREPARATION_EVIDENCE.json](RELEASE_PREPARATION_EVIDENCE.json).

Preserve every inherited authorization, persistence, pending-link, receipt,
database-binding, historical-artifact and sender/settlement gate. Continue with
the founder's device context, separately authorized compatible signing and actual
physical observations. No main merge, deployment, live account/mint, contract,
DNS/billing change, private-package publication or production database operation
is authorized by this handoff.

## Final observed CI

All **12 workflows passed** on implementation
`a183eb12fc1966ecc89c170715734741eb9559c9`; subsequent handoff edits are
documentation only. [D acceptance run46341532307](https://github.com/defiventurers/articweb3/actions/runs/46341532307)
passed both 20-test Node20/24 multiplayer jobs and the retained Android/browser job.
The new 20 package regressions passed normally and with optimized Python.
The complete checkout credential scan checked 1,780 text files with zero findings.

The proposed 112 browser fixture passed 24 existing groups and 18 strict groups
on Chromium 158.0.8127.36, with zero page errors or strict issues. All six Home
pairs are pixel-identical in this run, under the unchanged thresholds. Lowest
measured affected-control contrast is 5.688:1. These results belong to the new
proposed 112 fixture; they do not rewrite earlier 5144/acb capture measurements.
The 54-PNG artifact's SHA-256 and ZIP CRC passed. Its fixture tree equals the
local unsigned APK's extracted assets. The light Adventure/catalogue and
360x800 enlarged-text captures were visually inspected: control labels are
readable and the action/Crown text remains within separate panels.

Physical Android, full accessibility, live Para, actual signed 112 verification
and production acceptance remain pending.
