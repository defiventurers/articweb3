# FONSO — founder-assisted release acceptance session

Prepared 30 November 2026 (Asia/Kolkata), continuing the Batch D handoff at
`507e7df3e36246bb447a60f3c8ae8f4065a9dfa4`. This is a session procedure, not a
record of completed physical or live acceptance. Use a copy of
[RELEASE_ACCEPTANCE_RESULT.template.json](RELEASE_ACCEPTANCE_RESULT.template.json)
to record observations. Leave unperformed checks `NOT TESTED`.

## Artifact selection comes first

| Artifact | Role in this session | Physical acceptance status |
| --- | --- | --- |
| Original v5.10.2 / code106, SHA-256 `275cf9bf69aadfa4f4d844ff412e0885d8a5a656539f4bb583af27bfc95e8ecd` | Founder-approved visual baseline. Preserve the original bytes. | The visual baseline remains approved; no new device result is inferred. |
| Original signed v5.11.1 / code111, SHA-256 `91fbc8cd0578462511356888e8fab5e6008f9008e555571dbf93473783488f3e` | Historical signed Adventure/All Games review, with its recorded contrast and large-text defects. Preserve it unchanged. | `OWNER ACTION REQUIRED`; it is not the corrected candidate. |
| Corrected browser presentation from executable candidate `acb88254cb83b6655de8e1e975b3ed75d5c64df5` | Existing strict browser evidence; all 12 recorded workflows passed. | Browser success does not establish an Android result. |
| Proposed v5.11.2 / code112 corrective preparation | `AntarcticKingdoms-v5.11.2-unsigned.apk`, with `release-preparation.json` from `prepare-storybook-release.py`. Its version is a proposal, not a signed or accepted release. | `OWNER ACTION REQUIRED`; do not install an unsigned package or call it a signed release. |

The detailed [physical checklist](BATCH_D_ACCEPTANCE.md) still describes the
original 5.11.1 installation. For a later corrective artifact, substitute only
the **explicitly selected and verified signed artifact's** filename, SHA-256,
version name/code and verification report. Keep all save-protection and stop
conditions. Never rename or relabel original 5.11.1 as the correction.

Package must remain `xyz.arcticdominion.play`; the retained signing certificate
SHA-256 is
`20d0b3350e4ce0db32b5df678dbaea4967de560ac4da59db0a57154213c7ec37`.
The approved baseline, originals, current rules authority and historical hold
remain unchanged. APK preparation does not incorporate every later A/B/C backend
or source-client fix into the retained workers.

## Stage 0 — collect the minimum device context

The founder can provide these facts now without signing in, installing or
changing app data:

1. Currently installed app version; phone model, Android version and Android
   System WebView version if available. `Unknown` is acceptable until checked.
2. Whether a save must be preserved, its game and mode, and whether it currently
   resumes correctly. Keep the actual board, turn, history and match identity
   privately as the before-upgrade comparison; do not post a save export.
3. Whether a spare device or an empty Android test profile is available.

Do not request account IDs, wallet keys, recovery material, session or seat
tokens, signing passwords, or full device/log exports. Do not clear storage,
uninstall, change account, force a downgrade or start a match over the saved slot.

## Stage 1 — approve and verify the exact signed installation candidate

The preparation report must first identify the proposed **v5.11.2/code112**
unsigned artifact and its expected complete payload. The new
`mobile/arctic-play/scripts/prepare-storybook-release.py` prepares this candidate
without changing the original 5.11.1 builder. Signing uses the existing compatible identity
only after a separate owner approval; retain keys/passwords with their owner.
After signing, verify archive integrity, alignment, package/version, v2/v3
signatures, certificate and the complete expected payload again using the new
tool's `verify-signed` path. It must compare the actual bytes with the rebuilt
expected payload rather than accept a preparation report as proof. Record the
**signed** SHA-256 separately from the unsigned SHA-256. Preserve both originals.

Before installation, the founder approves this exact signed artifact for an
in-place update on the recorded device. If the installed version is newer, its
version code is unknown, Android refuses the update, the certificate differs or
the payload report does not match, stop. Do not enable downgrade options or use
an unrelated source build. Approval for signing/physical testing is not approval
for public distribution, production deployment or a main merge.

## Stage 2 — protect and verify the existing save

1. Privately confirm the current save opens and record its board, active player,
   turn, visible history and identity. Use an already approved backup/sync method
   if one exists; this procedure does not establish a new backup mechanism.
2. Install the verified signed candidate through Android's ordinary update flow.
   Keep the current installation and its data. Immediately resume the existing
   save before starting any other game or changing authentication.
3. Compare the same save fields after update, after background/foreground, after
   normal app restart and after the approved force-stop/relaunch check. If a
   mismatch appears, stop interacting with that save and preserve the observations.
4. Run clean-install and new-game checks only on the spare device/empty profile,
   or a verified unused slot. If the app has only the preserved slot, leave new
   local/bot game tests pending until a separate test profile is available.

## Stage 3 — record physical behavior

Use the full functional/accessibility table in
[BATCH_D_ACCEPTANCE.md](BATCH_D_ACCEPTANCE.md). Record `PASS`, `FAIL` or `NOT TESTED`
for each row, the exact artifact/device and a brief observation. This session
adds two explicit correction checks:

- In light theme, inspect unselected Adventure/All Games controls, How to Play,
  Game Setup, filters and cards. Labels must be readable on their retained panels.
- With enlarged system text, inspect Adventure actions and Crown copy, scroll to
  every control, and return to Home. Record the actual text/display setting; do
  not equate the browser fixture's 24px root with a native accessibility setting.

Loading/Home/art, both Games views, direct navigation, Chaturanga/legal moves,
How-to-Play/practice, a complete bot game, native Back, TalkBack, safe areas,
restart/crash recovery and observed performance remain separate checklist rows.
Do not infer a pass from CI, a screenshot, or a single legal bot move. Preserve
original 5.11.1 defect evidence even if a later corrected binary passes.

## Stage 4 — separately authorized live checks

**Status: `OWNER ACTION REQUIRED`.** No live account creation, Para consent,
wallet signature or collectible delivery is authorized by this document.

Before a live sign-in, the owner must name the exact existing account test and
approved environment. Follow [BATCH_C_SIGNUP.md](BATCH_C_SIGNUP.md) and
[BATCH_C_DELIVERY.md](BATCH_C_DELIVERY.md): prove the active database binding,
review the intended queue and sender/registration/eligibility controls, and
ensure the chosen action cannot incidentally deliver a collectible. A read of
Passport status or repeated sign-in is not assumed to be side-effect free.
If delivery could occur, stop for its specific approval. Founder performs
personal consent/signatures; record only the sanitized observed outcome.

For free multiplayer, first pin the separately approved backend runtime/build
and client artifacts. Source CI does not establish that production is running
the candidate. Follow [BATCH_D_MULTIPLAYER.md](BATCH_D_MULTIPLAYER.md)'s live
continuation using two authorized existing accounts and a separate free Shogi
match. Check distinct seats, matching turns, legal/invalid move handling,
disconnect/reconnect with the same saved seat, and agreement on the completed
result. Record whether completion was natural or resignation and verify the
exported proof through the existing flow. Keep paid entry, deposits, settlement,
senders and chain writes disabled. Do not intentionally crash a production
backend or perform impersonation/replay exploitation against it.

## Stop conditions and the final owner decision

Stop for save drift, wrong account/seat, signature/version mismatch, blank or
stuck screen, illegal authoritative move, inaccessible essential action, crash,
ANR, unexpected payment/collection prompt or conflicting final results. Record
the smallest safe reproduction and preserve data. Do not reset receipts, jobs,
identity reservations, saves or database rows to obtain a passing result.

Follow [BATCH_D_ROLLOUT.md](BATCH_D_ROLLOUT.md) for rollback; lower APK version
codes are not ordinary upgrades. Backend rollback must retain A funded checks,
B health/database controls, C pending-link/canonical receipts and D socket/replay/
persistence safeguards. Existing process-local ordering and acknowledgment-to-
durability limitations still apply. Held private packages remain unpublished.

The founder's recorded decision must name the exact signed artifact and scope:
accepted, rejected or held for specified physical/live checks. Keep production,
public APK distribution, new accounts/mints and contract publication approvals
separate. Until observations exist, physical/live acceptance remains pending.
