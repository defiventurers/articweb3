# FONSO technical stabilization checkpoint

## Recovered-runtime candidate — 11 December 2026 IST

**Private unsigned v5.12.0 APK and AAB built, independently verified and reproducible from recovered signed v5.11.4 runtime. Signing, physical/live acceptance, production and Play remain held.** PRs 127/128 merged into Batch D only; main unchanged. See [FONSO recovered-runtime review](FONSO_RECOVERED_RUNTIME_RELEASE.md) for exact checksums, provenance, build kit, private Library location, tests and remaining blockers. Preserve the recovered original and all historical APKs. Resume from codex/fonso-final-recovered-runtime, native source 07c668fbbd6a7674cde42dd6a491812391a2464d and current source checkpoint; do not substitute the older 428-asset v5.11.2 candidate. No signing or protected operations without explicit approval.

## Release acceptance resumed — 30 November 2026 (Asia/Kolkata)

**Unsigned guarded preparation and all 12 new CI workflows passed. Signing,
physical/live acceptance and production remain separate owner gates.**

- Resumed `codex/fonso-stabilization-batch-d` at
  `507e7df3e36246bb447a60f3c8ae8f4065a9dfa4`.
- Current main remains `f696f57637ec8a1433bcaeafcd0ebc494fcba96b`.
  PR #125 and #124/#123/#121 remain open/draft; #122 was merged only into A.
- All 12 workflows on prior executable candidate
  `acb88254cb83b6655de8e1e975b3ed75d5c64df5` were reverified successful.
  Completed A–D audits were not restarted.
- New scoped implementation: `a183eb12fc1966ecc89c170715734741eb9559c9`,
  tree `41d133edec301a88b113623655dd74366405568b`. This adds guarded unsigned
  packaging, future signed verification, explicit candidate test coverage and
  public-fixture CI. All 12 workflows passed on this exact commit, including
  [D acceptance run46341532307](https://github.com/defiventurers/articweb3/actions/runs/46341532307).
  No backend/application rules or original builders changed.

### Current results

| Item | Status and observed evidence |
| --- | --- |
| Guarded unsigned 5.11.2/code112 preparation | **FIXED AND TESTED LOCALLY**. Two independent preparations produce the same SHA-256; official SDK/payload/CRC/alignment checks pass. |
| Package regressions | **FIXED AND TESTED LOCALLY**. 20/20 normal and optimized Python; original 11+5+8 verifier/layout/staging gates still pass. |
| Candidate runtime | **FIXED AND TESTED LOCALLY**. 6 bounded UI/worker/save/auth groups and 9 navigation groups pass. Both originals still pass their 6 groups. |
| Corrected browser candidate | **FIXED AND VERIFIED IN TEST ENVIRONMENT**. 24 existing + 18 strict browser groups pass on proposed 112 metadata; zero issues and all 6 Home pairs pixel-identical. |
| Corrected signed APK / physical and live acceptance | **OWNER ACTION REQUIRED**. Candidate remains unsigned; no physical/live result recorded. |
| Production | **PRODUCTION VERIFICATION PENDING**. No main merge or deployment. |

Unsigned filename: `AntarcticKingdoms-v5.11.2-unsigned.apk`, **52,158,071 bytes**.
SHA-256: `3e6b91ed9fd5f7626770d2fd331a99d60b67bd8d46f3a2aed62c71f727c95a33`.
It is saved for owner review. The signed file will need a different recorded
SHA-256. Exactly six payload entries change from original 5.11.1; 438 entries
and all 416 artwork entries remain identical. All 428 reconstructed public
candidate assets match those extracted from the actual unsigned package.

Both original APK hashes/signatures/payloads are reverified and unchanged.
Original signed 5.11.1 still has its recorded presentation defects. The proposed
5.11.2 package includes the pinned correction plus refreshed manifest/app/cache/
preload metadata; it is distinct from the earlier browser-only correction.
The original builder and original pair verifier remain unchanged.

### Owner handoff and continuation

1. Review the exact unsigned digest and proposed 5.11.2/code112 identity. Approve
   compatible signing separately and retain the original keystore privately.
   The new read-only `verify-signed` command must pass before installation.
2. Provide installed app version, phone/Android/WebView versions, preserved game
   and mode plus whether it resumes, and spare-device/empty-profile availability.
   Keep the original app/save; no uninstall, clear-data, forced downgrade or new
   game in its slot. Installation requires the exact signed artifact approval.
3. Use the session protocol and blank result template for actual observations.
   Keep native/physical, real Para, free-network and production evidence separate.
4. Preserve current authority/historical hold and all A/B/C/D safeguards, active
   database/sender holds, pending-link/receipt constraints and known persistence
   limits. No live account/mint, contract/DNS/billing change, held private-package
   publication or irreversible database operation was performed.

Records: [release preparation](RELEASE_PREPARATION.md),
[combined evidence](RELEASE_PREPARATION_EVIDENCE.json),
[founder session](RELEASE_ACCEPTANCE_SESSION.md),
[blank results](RELEASE_ACCEPTANCE_RESULT.template.json).

> Resume release acceptance only from `codex/fonso-stabilization-batch-d` and
> PR #125. Read this current section, `RELEASE_PREPARATION.md`,
> `RELEASE_PREPARATION_EVIDENCE.json`, `RELEASE_ACCEPTANCE_SESSION.md` and the
> preserved Batch D rollout/acceptance records. Verify current main/PR/CI state.
> Preserve both original APKs and the existing phone/save. Proposed5.11.2/code112
> unsigned SHA is `3e6b91ed9fd5f7626770d2fd331a99d60b67bd8d46f3a2aed62c71f727c95a33`.
> Continue compatible signing only after the owner's exact approval, then run
> read-only signed-payload verification before any approved installation.
> Record founder-assisted physical/live observations; do not infer them from
> CI or reset saved data. Keep all inherited holds. No main merge, production
> deployment, live accounts/mints, contracts/DNS/billing, held private-package
> publication or irreversible database operation without separate authorization.

## Preserved Batch D implementation handoff

Updated: **28 November 2026 (Asia/Kolkata)**. **Batch D implementation, local
and CI verification complete. All 12 final workflows passed. Stop after D.**
Physical Android, live Para/free-network acceptance and production remain owner gates.

## Current review state

- Reviewed main: `f696f57637ec8a1433bcaeafcd0ebc494fcba96b`, rechecked during the
  final handoff. PR #122 was merged into A; main was not merged by this session.
- Branch: `codex/fonso-stabilization-batch-d`, based on completed C checkpoint
  `75328370f0703ab7907dda9dc833f8aab93c21f9`. Completed A/B/C work was preserved.
- [D PR #125](https://github.com/defiventurers/articweb3/pull/125) remains open/draft,
  stacked on C PR #124. PRs #121, #123 and #124 remain open/draft.
- Final executable candidate: `acb88254cb83b6655de8e1e975b3ed75d5c64df5`,
  tree `d44827b9d99a95f579a712dc958d4831fbea35de`.
  Later handoff edits change documentation only. Exact CI/PR identities and scoped
  commits are in `BATCH_D_EVIDENCE.json`.
- No production deployment, main merge, live account/mint, funded match,
  contract/DNS/billing change, production database mutation, APK modification or
  signing, or held private-package publication was performed.

## Batch D outcomes

| Item | Status | Evidence / boundary |
| --- | --- | --- |
| Retained APK identity/payload mismatch | **NOT REPRODUCIBLE** | Exact v5.10.2 and signed v5.11.1 match their recorded hashes, compatible signer/package and expected complete payloads. |
| APK verifier and retained-runtime harness | **FIXED AND TESTED LOCALLY** | 11 verifier and 5 layout tests; 6 scenario groups on each exact APK, plus existing baseline 4/review 9 navigation groups. |
| Review-presentation correction | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | Original contrast/Crown failures reproduced under strict checks; separate CSS-only browser candidate passes. Original signed v5.11.1 still contains the defects. |
| Free socket authorization and replay | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | 18 wallet-profile families require signature-bound identity; accepted Two Stones IDs persist outside rules/proof input. |
| Room persistence ordering | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | Older pooled writes and late mutable snapshots reproduced; immediate snapshots and per-room FIFO pass deterministic and real PostgreSQL recovery tests. |
| Two independent free clients | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | Natural Two Stones win and signed Shogi completion, disconnect/reconnect, stored restart, matching results and independent proof verification. |
| Local browser/emulator | **BLOCKED BY ACCESS** | Local Chromium executable unavailable and official download 403; no emulator/adb/KVM. Fresh browser checks ran in CI. |
| Corrected signed APK and physical acceptance | **OWNER ACTION REQUIRED** | No corrected APK was produced. v5.11.1 remains an unaccepted signed review; preserve the founder's save. |
| Live Para/free match and production | **PRODUCTION VERIFICATION PENDING** | Separate owner consent, deployment, active-database and inherited A/B/C gates remain. |

## Root causes and changes

1. Global wallet-profile existence did not prove socket ownership. An unsigned
   socket could act for a seated wallet or create rooms in other prefixed games.
   Shared ingress now checks the existing signed session for 18 wallet families;
   Two Stones also checks identity before changing its broadcast socket.
2. Turn legality alone permitted an old request to execute again at ply 12 after
   first succeeding at ply 5. Accepted request fingerprints now bind match, wallet
   and typed ID, persist in optional room metadata and cover all 44 possible
   actions without eviction. Rules, proofs and SQL schema remain unchanged.
3. A later CI run stored ply 10 after 12 acknowledgements, failing before restart.
   Deterministic tests proved older pooled writes could overwrite newer ones and
   live objects could mutate before snapshot capture. The shared store now takes
   immediate immutable snapshots and orders each room's writes, including players.
   Other rooms remain concurrent; failed writes reject without replay.
4. The existing signed review's light theme used dark text on dark controls, and
   enlarged text exceeded fixed action/Crown rows. An opt-in CSS append restores
   readable control text and content-dependent enlarged layouts. Complete-tree
   guards stage a separate browser candidate; original APKs, original patch,
   artwork, Home, JavaScript, workers, rules and saves remain intact.

## Test evidence

- Original APKs: v5.10.2/code106 SHA
  `275cf9bf69aadfa4f4d844ff412e0885d8a5a656539f4bb583af27bfc95e8ecd`;
  v5.11.1/code111 SHA
  `91fbc8cd0578462511356888e8fab5e6008f9008e555571dbf93473783488f3e`.
  Both original v2/v3 signatures, CRC and alignment pass. 438/444 payload entries
  and all 416 artwork entries are identical; six expected changes reproduce exactly.
- APK verifier 11/11 and existing layout 5/5 tests pass. Six bounded DOM/worker/
  save/auth groups pass on each exact retained APK. These use account/native/image
  fixtures and are not physical or live Para acceptance.
- Presentation staging 8/8 and candidate navigation 9 groups pass. Original strict
  rendering records the contrast and Crown failures; the corrected candidate
  passes 24 existing groups and 18 strict groups with zero strict issues. Measured
  affected-control minimum contrast improves 1.193:1 to 5.688:1. All six Home pairs
  pass unchanged thresholds: five are identical, one has 12 pixels at delta 1 on
  the top border.108 negative/corrected PNGs and exact JSON evidence are retained.
- Final isolated PostgreSQL 18.7 multiplayer gate: **20/20, zero skips on Node
  20.20.2 and 24.22.3**, including four deterministic storage regressions. Both
  final CI matrix jobs also pass 20/20. The unchanged twelve-ply expectation and
  real process-restart tests pass; no delay, retry or weaker assertion hid the bug.
- Shared-store B compatibility/health/recovery gate: 44/44 on each runtime.
  Existing funded/request-security/transformation gates: 24/24 on each runtime.
  Published rules integrity still validates 113 inputs under unchanged authority.
- Final [D CI](https://github.com/defiventurers/articweb3/actions/runs/46106864044)
  passed all three jobs, including both 20-test multiplayer jobs and the original,
  negative and corrected browser gates. All 12 final workflows passed; the PR
  preview succeeds. Full-checkout credential scan: 1,776 text files, zero findings.
- Earlier failed runs are retained in evidence: the old unsigned recovery fixture,
  first nondeterministic Home capture, original review presentation defects and
  actual stale room persistence. Each has a specific correction and regression.

These gates overlap; do not add them as unique tests. See [combined evidence](BATCH_D_EVIDENCE.json),
[APK verification](BATCH_D_ANDROID.md), [retained/physical acceptance](BATCH_D_ACCEPTANCE.md),
[presentation correction](BATCH_D_PRESENTATION.md),
[presentation evidence](BATCH_D_PRESENTATION_EVIDENCE.json),
[multiplayer](BATCH_D_MULTIPLAYER.md) and [rollout/rollback](BATCH_D_ROLLOUT.md).

## Remaining risks and exact owner actions

1. Review PR #125 with its A/B/C dependency and pin the accepted candidate.
   Development review/merge is not production approval; the recorded Render
   configuration auto-deploys main.
2. Keep both original APKs. The separate CSS correction needs reviewed guarded
   packaging, a distinct release identity, the compatible original signer and
   fresh binary verification before it can become a corrected signed review.
   The existing builder still produces original 5.11.1; do not mislabel its output.
3. Preserve the current phone/save and privately record its board/turn/history.
   After approval of the exact signed artifact, test an in-place upgrade and the
   existing save first. Use only a spare device/empty profile for clean installation.
   Complete the native/visual/Back/TalkBack/performance/crash checklist. No routine
   uninstall, data clearing, forced downgrade or replacement of the save.
4. Resolve the active runtime database binding privately, review collectible queues,
   and separately approve any exact backend-first deployment. Keep sender/funded/
   settlement gates closed without their explicit approvals. C pending-link
   reservations prohibit a blind pre-C auth rollback.
5. Personally perform approved real Para consent/signatures and a controlled
   two-device free match with existing accounts. New accounts/mints and held C
   operational/contract-package publication require their own explicit approvals.
6. Preserve the stated limits: pre-upgrade IDs cannot be recovered; room ordering
   is process-local; the legacy service still acknowledges before durable save.
   Tests establish saved-state restart recovery, not crash durability in that
   interval or coordination of multiple backend writers. The original v5.10.2
   signing checkout and historical proof artifact remain unresolved. Keep the hold.

## Exact next continuation instruction

> Resume release acceptance only from `codex/fonso-stabilization-batch-d` in
> `defiventurers/articweb3`. Read this checkpoint, `BATCH_D_EVIDENCE.json`,
> `BATCH_D_ANDROID.md`, `BATCH_D_ACCEPTANCE.md`, `BATCH_D_PRESENTATION.md`,
> `BATCH_D_MULTIPLAYER.md`, `BATCH_D_ROLLOUT.md` and PR #125 with its A/B/C
> dependencies. Verify current main/PR/CI states; all 12 workflows passed on the
> recorded executable candidate. Do not restart completed A–D audits.
> Preserve the exact v5.10.2 baseline, original review artifacts, founder's save,
> current authority, historical hold and all authorization/storage/receipt gates.
> Distinguish the corrected browser candidate from the unchanged signed 5.11.1.
> Guide approved guarded signing/release preparation and physical/live acceptance
> only when their prerequisites and explicit approvals are supplied. Do not deploy,
> merge main, create live accounts, mint, change contracts/DNS/billing, publish
> held private packages or perform irreversible database operations without
> separate founder authorization. Record actual observations; automated tests
> do not constitute physical or production acceptance.

## Preserved Batch C handoff

Updated: **28 November 2026 (Asia/Kolkata)**. **Batch C code and isolated
verification complete. Production and live collectible acceptance remain
pending. Stop after C.**

## Current review state

- Reviewed main: `f696f57637ec8a1433bcaeafcd0ebc494fcba96b`.
- Resumed the saved Batch C instruction after the founder said “Merged resume from where you left off.” PR #122 is merged into the A development branch, while PR #121 remains open/draft toward main. Documentation PR #123 remains open/draft at the last check. This session did not merge main or deploy production.
- Branch: `codex/fonso-stabilization-batch-c`, based on final B checkpoint `30ab0a5d346bb6087da13ea0322e08c8b24a1a80`. [C PR #124](https://github.com/defiventurers/articweb3/pull/124) is open/draft and stacked on the B branch to preserve its documentation supplement. Tested implementation: `9a5c65dff6c69b878554bdf0e6eaa00eed11b115`. Final PR/CI state is recorded in `BATCH_C_EVIDENCE.json`.
- Approved v5.10.2 APK, artwork, board geometry, catalogue/direct URLs, rules, saved-game formats, Abstract support, A funded authorization and historical holds, and B health/database safeguards are preserved.

## Batch C outcomes

| Item | Status | Evidence / boundary |
| --- | --- | --- |
| C1 existing Passport metadata recovery | **FIXED AND TESTED LOCALLY** | Live #3 metadata404 reproduced despite successful canonical mint/current ownership. Verified read-only fallback retains existing art and avoids invented account/date/achievements. |
| C1 candidate live-read check | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | Local company HTTP service plus fixture association store and read-only official RPC returned #3=200/#999=404. Test-only workspace transport; production default transport remains pending. |
| C1 intended live URL | **PRODUCTION VERIFICATION PENDING** | No production deployment or tokenURI change. |
| C2 compiler API | **FIXED AND TESTED LOCALLY** | Restored missing compileBundle export; existing outputs and all Solidity unchanged. |
| C2 exact provenance / source publication | **OWNER ACTION REQUIRED** | All three creation inputs/current runtimes match. Full source/constructor/transaction/verification package prepared privately; explorer still unverified and publication not approved. |
| C3 auth, receipt recovery and lease protection | **FIXED AND TESTED LOCALLY** | Current-session link authorization, expiring pending-link protection, failed-refresh gate, strict Passport/Egg receipts, original-mint hash recovery and stale-worker fencing. |
| C3 live Para consent/delivery | **OWNER ACTION REQUIRED** | Mocked/isolated automated flow passed; no live account, wallet signature or mint performed. |
| Runtime database binding / historical association | **BLOCKED BY ACCESS** | Prior B runtime-binding gap remains. Private operational reconciliation is retained separately for the founder. |
| Batch D | **NOT STARTED** | Physical Android and free-match acceptance must not be inferred from these results. |

## Root causes and actual changes

- Metadata relied exclusively on a confirmed backend receipt join and returned404 when the association was missing, despite the existing token. A signer-free reader checks reviewed collection/code, chain, two-block owner/URI and canonical block with bounded RPC/cache behavior. Configured database failures remain503. Existing associated metadata stays intact.
- The contract verification callers imported a missing compiler export. The additive builder restores that API, using pinned source/dependencies and identical bytecode. Exact review payloads were prepared without submission.
- An already-minted claim bypassed canonical receipt validation. Crash recovery now proves and saves its original mint hash, with no resend of an existing claim. Job writes match the current attempt and lease.
- Explicit Para linking checked authorization before a later account-binding transaction. It now rechecks inside that transaction and holds incomplete mappings behind a short reservation. The web page now closes Home on failed/stale session or wallet refresh. Egg acceptance also checks the proof chain.

## Test evidence

All local gates passed on **Node20.20.2** and **Node24.22.3**, with zero skips:

| Gate | Passed per runtime |
| --- | ---: |
| Metadata, invalid artifacts, privacy, cache and HTTP/chain acceptance | 32 |
| Synthetic PostgreSQL18.7 + actual local EVM delivery/lease/first33 tests | 33 |
| Account service, saved gameplay, Para authorization and signup | 35 |
| Actual early-page DOM using existing CI jsdom26.1.0 pin | 15 |
| Existing contract/compiler/local-EVM regressions | 9 |
| Additional exact-evidence verification tests in private package | 9 |

[Batch C CI](https://github.com/defiventurers/articweb3/actions/runs/46103075618) passed all five public gates on both runtimes with no failures or skips; the full-checkout credential scan checked 1,753 text files with zero findings. A/B and existing Passport acceptance CI also passed on this implementation. Later handoff commits change documentation only.

These gates overlap; do not add them as unique test cases. The private package is
not published in CI. The initial Node20/jsdom30 harness attempt failed before
application assertions; the existing CI jsdom26.1.0 pin passed on both runtimes.
No application dependency change was made. Rules integrity still checks113 inputs
against the unchanged published authority. The lightweight credential scan found
zero findings. Independent metadata, auth and delivery reviews found no blocker.

- [Metadata](BATCH_C_METADATA.md) and [local HTTP/live-read evidence](BATCH_C_METADATA_EVIDENCE.json)
- [Compiler repair / private source-verification gate](BATCH_C_CONTRACTS.md)
- [Signup/authentication](BATCH_C_SIGNUP.md) and [test evidence](BATCH_C_SIGNUP_EVIDENCE.json)
- [Delivery recovery](BATCH_C_DELIVERY.md) and [test evidence](BATCH_C_DELIVERY_EVIDENCE.json)
- [Exact rollout/rollback and live acceptance](BATCH_C_ROLLOUT.md)
- [Combined evidence and PR/CI state](BATCH_C_EVIDENCE.json)

## Private evidence and publication boundary

Automatic approval review blocked public GitHub upload of connected-database
observations/internal SQL, and separately of the complete contract source/input/
transaction/submission package. The private operational appendix and contract
review ZIP were saved for the founder. The current public candidate contains
code, tests and sanitized handoff instructions. Publishing those private packages
requires explicit approval. An earlier C1 commit contained a brief operational
summary; current documents remove it, but Git history has not been erased. The
founder has the exact history detail in the private appendix.

## Exact owner actions

1. Review the stacked C PR and A/B dependency. Pin an accepted candidate; do not infer production approval from a development merge.
2. Establish active database binding privately, review pending collectible jobs, and approve any intended resumption. Deploying an enabled sender can process existing work in addition to a new test signup.
3. Separately approve a backend-first deployment with sender/funded gates closed unless their actions are explicitly authorized. Validate B health/compatibility and C1 default RPC transport/token metadata before accepting production.
4. Review and explicitly authorize publication/submission of the exact private contract-verification ZIP. All three explorer sources remain unverified until actual success is checked.
5. Approve and personally perform the controlled Para consent/wallet test; authorize its eligible mints and any backlog separately. Preserve transaction evidence and repeat sign-in to demonstrate no duplicate issuance.
6. Use the C rollback runbook. **Pre-C auth does not understand pending-link reservations**; retain the hardened logic or perform separately reviewed reconciliation before such a rollback. No blind database reset, remint or old pre-A runtime rollback.

## Exact next continuation instruction

> Execute Batch D only for FONSO from `codex/fonso-stabilization-batch-c` in
> `defiventurers/articweb3`. Read `docs/technical-stabilization/CHECKPOINT.md`,
> `BATCH_C_EVIDENCE.json`, `BATCH_C_ROLLOUT.md`, the C task reports, PR #124 and dependency PRs #121–#123 first. Verify current main and PR states;
> do not restart completed A/B/C investigations. Preserve current-authority
> recovery, funded authorization, historical hold, strict health/readiness,
> database failure safeguards, pending-link authorization, canonical collectible
> receipts and the approved v5.10.2 APK baseline. Execute D1: recover and compare
> the exact retained v5.10.2 and signed v5.11.1 APKs, verify digests/signatures/
> package/versions/payload changes and guarded patch provenance, run available
> automated/emulator checks, and prepare a precise physical-device checklist
> without clearing the founder's existing save. Execute D2: demonstrate a small
> free match with independent clients, legal move rejection, seat/turn authority,
> disconnect/reconnect restoration and final-result agreement. Distinguish
> automated, emulator, live and physical evidence. Reproduce current failures,
> implement scoped fixes/tests/PRs and save checkpoints incrementally. Do not
> deploy production, enable paid/funded modes, create live accounts, mint, change
> contracts/DNS/billing, publish the private operational or contract-verification
> packages, or perform irreversible database operations without separate founder
> authorization. Stop after Batch D with evidence and exact remaining owner steps.

## Preserved Batch B handoff

Updated: **2026-11-28 (Asia/Kolkata)**. **Batch B implementation and isolated
verification complete; production acceptance remains pending. Stop after B.**

## Current review state

- Reviewed `main`: `f696f57637ec8a1433bcaeafcd0ebc494fcba96b`, rechecked before handoff.
- Batch A [PR #121](https://github.com/defiventurers/articweb3/pull/121) remains open, draft and unmerged to main. Its development head is now `148e319c129d91421c21466c8567ddcc10ec145e`, containing the merged Batch B implementation.
- Development branch: `codex/fonso-stabilization-batch-b`, originally based on A head `19ceaa6c2d66ce726f9050ef1c674c3d06553e19`. Implementation [PR #122](https://github.com/defiventurers/articweb3/pull/122) was merged into the A development branch by `defiventurers` at 2026-11-28T03:02:26Z (08:32:26 IST), during final evidence recording. This session did not perform that merge. Tested implementation/CI commit: `6c71981b08c6036a844fa67ed7381f70964a031b`.
- Final documentation is collected in [PR #123](https://github.com/defiventurers/articweb3/pull/123), targeting the A branch. The merged A development tree exactly matches tested implementation tree `390b455791013506c8b9707af84fae91f96f2440`; the supplement changes documentation only. PR #121 now carries A and B together toward main. Review that combined candidate before any approved main merge: Render automatically deploys main.
- This batch performed no production deployment, main merge, environment/DNS/billing change, live signup/mint/funding, contract action, production data export or database mutation.

## Batch B acceptance and outcome

| Item | Status | Evidence / remaining boundary |
| --- | --- | --- |
| B1: historical frontend/backend SHA-skew defect | **NOT REPRODUCIBLE** | Current GitHub/Vercel `f696f576` and Render `8324ff30` have identical relevant server/shared/frontend source trees. Differences alone do not justify a deployment. |
| B1: candidate compatibility gate | **FIXED AND TESTED LOCALLY** | Read-only contract/identity/policy probe and real transformed startup tests cover API capabilities, saved sessions, Para binding and socket envelopes. |
| B2: misleading health routes and monitoring | **FIXED AND TESTED LOCALLY** | Exact rewrites, strict JSON monitor, live database/schema/privilege checks and startup-restoration latch. Production route verification remains pending. |
| B3: durable-store failure recovery | **FIXED AND VERIFIED IN TEST ENVIRONMENT** | Five initialization failures reproduced; retry/failure handling tested. Isolated PostgreSQL 18.7 outage/restart and 14-table/14-record dump/restore passed using synthetic data only. |
| B3: current Render-to-Neon binding | **BLOCKED BY ACCESS** | Connected Neon catalogs match 12 application tables, but no runtime configuration read proves that Render uses this branch. Owner-local configuration inspection is prepared; it is not automatically active-process proof. |
| Candidate production acceptance | **PRODUCTION VERIFICATION PENDING** | Backend-first rollout, runtime authority, strict company-domain health and configured DB evidence must pass on the approved deployed pair. |
| Deployment, configured binding and recovery objectives | **OWNER ACTION REQUIRED** | Exact actions and rollback safeguards are in the task runbooks below. |
| Batches C and D | **NOT STARTED** | Continue sequentially; no live consent, collectible delivery or physical Android acceptance claimed. |

## Reproduced causes and actual changes

**B1.** Provider deployment IDs and independent runtime commit evidence were
captured. The SHA difference does not change the relevant interfaces. A bounded
six-GET probe now distinguishes incompatible contracts, unresolved identity and
launch-policy holds. Actual startup transformations and build-generation paths
were traced; no frontend build is represented as the approved APK.

**B2.** The apex `/api/health` returns 307 to the Coming Soon HTML page because
the host redirect runs before the rewrite. Backend `/readyz` currently hits a
200/plain text fallback. The candidate exempts only the two intended company
health paths and serves schema-tagged `/healthz` and `/readyz`. Monitoring rejects
redirects, HTML, stale/malformed/oversized responses and status disagreement.
Required persistence failures produce 503. Readiness checks six gameplay tables,
the operations required by current stores, and completed startup restoration.
Initial restore failure stays held until a controlled restart.

**B3.** Five stores cached failed initialization forever and silently returned
memory results despite configured durable storage. They now retry with bounded
backoff, handle connection failure and reject failed durable operations without
automatically replaying writes. Idle-error handlers and six history callers were
hardened. Read-only schema/binding inspection and a fixture-only restore utility
were added; no application schema migration or lockfile was changed.

## Evidence and tests

- [Deployment compatibility / rollout / rollback](BATCH_B_COMPATIBILITY.md)
- [Health implementation / strict monitor / founder actions](BATCH_B_HEALTH.md)
- [Database binding / outage recovery / restore procedure](BATCH_B_DATABASE.md)
- [Combined commands, test digests and limitations](BATCH_B_EVIDENCE.json)
- [Provider records and live HTTP reproduction](BATCH_B_PROVIDER_EVIDENCE.json)
- [Read-only live compatibility observations](BATCH_B_COMPATIBILITY_OBSERVATIONS.json)
- [Sanitized Neon catalogs and actual isolated restore evidence](BATCH_B_DATABASE_EVIDENCE.json)

**141 selected tests passed on each runtime: Node 20.20.2 (observed Render version)
and Node 24.22.3.** This comprises 44 infrastructure checks and 97 relevant account,
free-game, Para, persistence and funded-isolation regressions. The final 16-test
readiness subset passed again after schema-CREATE checks were tightened. No
failures/skips remain. Test-only credential fixtures were adjusted after the
strict repository scanner flagged their dummy URL literals; the scanner was
preserved and rerun. Exact final reruns and CI evidence are recorded in the JSON.

[Batch B CI](https://github.com/defiventurers/articweb3/actions/runs/46100756791)
passed on Node 20.20.2 and Node 24 at the tested implementation commit: 44 + 97
tests on each, zero failures/skips. The full-checkout scanner checked 1,734 text
files with zero findings. All 14 GitHub checks passed, including Batch A, existing
frontend builds, game/server suites and security; the Vercel PR preview also
completed. Later handoff-only commits do not change that tested code. A preview
is not production acceptance.

Published authority integrity and exact reconstruction still pass: 113 declared
inputs checked, 60 loaded modules and 299,733 identical engine bytes. The immutable
rules manifest, engine digests, historical hold and approved visual/APK baseline
are preserved. Batch A source transformations remain in force; B2 adds readiness recording
after boot. Account/session formats, game rules, catalogue IDs and direct game
URLs are preserved. Only the two health paths gain routing exceptions. The database rehearsal compared 14 synthetic tables and
14 records; no production account data was read or exported.

## Remaining risks and exact owner actions

1. **Review merged implementation PR #122, documentation PR #123 and the combined main-bound PR #121.** Keep production changes
   separately approved. Pin the reviewed candidate SHA and build IDs; control
   automatic deployments before any merge to `main`.
2. **Establish database configuration evidence privately.** Follow the hidden
   local prompt in `BATCH_B_DATABASE.md` using the current Render Environment and
   linked group. Save only sanitized hostname/database/schema output and deploy
   metadata. Render Free has no shell/SSH/one-off job; do not upgrade billing for
   this check. A saved-only configuration change can differ from the live process,
   so retain that distinction until an approved runtime diagnostic establishes it.
3. **Approve an exact isolated candidate before rollout.** Keep all sender/indexer
   workers off, prepare its required account schema, verify role privileges and
   successful boot-room restoration, and run the compatibility and health CLIs.
   Failed durable writes are not a queue; an initial restore failure requires a
   controlled restart. Do not call in-memory progress durably saved during an outage.
4. **Approve backend-first production rollout separately.** Current live responses
   still advertise internal funded mode/high stakes and fair-config returns 503
   `LAUNCH_RESET_PAUSED`. Preserve Batch A authorization and historical holds;
   prepare funded-off settings for the approved release. The old Render artifact
   predates A and is not a safe automatic rollback. Do not open funded/registration
   gates merely to make a probe pass.
5. **After backend acceptance**, approve the frontend health rewrites and Render
   health path `/readyz`; verify exact apex JSON with the strict monitor. Render's
   own status-only check does not replace content validation. Rollback must retain
   safe code/configuration; an application rollback does not reverse database writes.
6. **Choose recovery objectives/retention.** Connected Neon reports a six-hour
   history window and no listed snapshots/schedule. Approve a named isolated cloud
   recovery target if a real-data rehearsal is required. No production restore,
   reset, remint or replay is authorized by this checkpoint.

## Exact next continuation instruction

> Execute Batch C only for FONSO from `codex/fonso-stabilization-batch-b` in
> `defiventurers/articweb3`. Read `docs/technical-stabilization/CHECKPOINT.md`,
> `BATCH_B_EVIDENCE.json`, `BATCH_B_COMPATIBILITY.md`, `BATCH_B_HEALTH.md`,
> `BATCH_B_DATABASE.md`, their linked evidence, PR #121, merged implementation [PR #122](https://github.com/defiventurers/articweb3/pull/122) and documentation [PR #123](https://github.com/defiventurers/articweb3/pull/123) first. Verify current main and all PR states; do not restart
> completed A/B audits. Preserve current-authority recovery, funded authorization,
> historical hold, strict health/readiness, database failure safeguards and the
> approved v5.10.2 APK baseline. Implement C1 Passport #3 metadata recovery without
> changing ownership/supply/artwork; C2 exact provenance and bytecode matching for
> the three existing Robinhood testnet contracts using current official docs;
> and C3 Para signup-to-collectible idempotency, eligibility, ownership and failure
> recovery with isolated automated tests. Reproduce current issues before fixes,
> use scoped commits/PRs and save checkpoints incrementally. Prepare exact
> controlled live test and owner actions. Do not create a live account, mint,
> change/deploy contracts, publish additional source for verification, deploy
> production, change DNS/billing or perform irreversible database operations
> without separate founder authorization. Stop after Batch C with evidence and
> the Batch D continuation prompt.

## Preserved Batch A handoff

The following preserves the completed Batch A evidence. The current Batch B status and Batch C continuation above govern new work.

## Outcome and review baseline

A1 and A2 fixes are implemented and tested locally. **167 selected automated
regression tests passed, with no failures or skips.** Exact reconstruction also
matches the published proof engine byte for byte. Production verification is
pending; this checkpoint is not launch approval.

- Repository: `https://github.com/defiventurers/articweb3`.
- Reviewed `main`: `f696f57637ec8a1433bcaeafcd0ebc494fcba96b`, independently
  checked through Git and the GitHub branch API and rechecked before handoff.
- Development branch: `codex/fonso-stabilization-batch-a`.
- Draft pull request: [#121](https://github.com/defiventurers/articweb3/pull/121).
- Tested implementation commit: `0fdfe6fda6e4c1a38d0c44f6434f99f89774e224`.
- Earlier saved A1 implementation commit: `f4365ed80206076a62f9106d1aeb792b0fc088e7`.
- PRs #118 and #119 were read; both are merged. #119 is the reviewed main merge.
- Company Master Context, portable context, Engineering/Architecture/Backlog,
  APK Registry, QA, Infrastructure, Security Risk Register, Launch Readiness and
  Master Priority Backlog were read. Setup revision **1.7** was confirmed.

## Acceptance and status

| Item | Status | Evidence or remaining boundary |
| --- | --- | --- |
| A1: current `9fa0be4a…` authority | **FIXED AND TESTED LOCALLY** | Exact immutable artifact recovery; valid signed fixtures independently replay; altered inputs, rules identifiers/versions, signers and stale replays are rejected. |
| A1: live client/backend pair | **PRODUCTION VERIFICATION PENDING** | Public fair-config request returned 503 `LAUNCH_RESET_PAUSED`; live authority was not established. |
| A1: older `63845f4d…` authority | **OWNER ACTION REQUIRED** | Retain its hold. Recover the exact historical build if those historical proofs must be verified; do not repin them. |
| A2: application/server funded isolation | **FIXED AND TESTED LOCALLY** | Actual local startup wrappers and WebSocket dispatch reject outsiders and forged identities; approved identities succeed; free rooms remain usable. Source wallet writes require fresh server authorization. |
| A2: deployed backend/environment | **PRODUCTION VERIFICATION PENDING** | No live environment change or intrusive live access test was performed. |
| A2: direct on-chain vault closure | **OWNER ACTION REQUIRED** | Backend gates cannot prevent direct calls to an unpaused public vault. Active binding, bytecode and pause flags must be independently verified before any funded reopening. |
| At the Batch A handoff: B, C and D | **NOT STARTED** | Historical status; use the current Batch B section above. |

## Reproduced causes and implemented fixes

### A1 — fair-play authority

The integrity checker and old core tests selected `arcticPlayEngine.cjs`, while
the manifest and server proof service select `fairPlayEngine.cjs`. The latter
already has the correct published digest. A single declared source also drifted:
Dominion's approved pawn artwork expression and adjacent comment. The worker
compiled mutable source while applying a hold for a different historical rules
identifier. The ordinary source build could rewrite the published manifest and
both engines.

The candidate archives the exact original Dominion compilation input, preserves
its published source hash, compiles under its original module identity and checks
all 299,733 output bytes against the unchanged engine. The gate uses the correct
engine and checks declared inputs plus the exact reviewed presentation exception.
The worker loads that pinned engine, keeps historical/unknown authorities on
hold and clears replay after failures. Version checks and restored-proof guards
prevent writing new records under an incompatible authority or key. Unsupported
restored bot rooms preserve their state without repeatedly trying invalid moves.

Full provenance, digests, changed behavior, reproduction and rollback notes:
[`BATCH_A_FAIR_PLAY.md`](BATCH_A_FAIR_PLAY.md).

### A2 — funded access

A correctly signed but unapproved local fixture wallet could create an internal
funded room. The original gate checked only global launch configuration; it did
not establish participant membership and did not cover all existing-room,
spectator, background-start or settlement paths. An explicit disabled flag could
be overridden by a configured vault; unsupported chains could pass as testnet.

The candidate defaults internal access to denial unless the existing
signature-authenticated wallet is in the server-only allowlist. Stored room mode
controls all ingress aliases, filtered outputs/broadcasts and background actions.
Explicit disabling wins; the existing Abstract testnet path accepts only 11124.
Operator requests use header credentials, with the matching protected CORS
preflight. Source deposits/locks require a fresh wallet/chain-bound policy reply,
recheck identity after awaiting it and reject stale rooms or an older backend.
Withdrawals and expired-entry recovery remain available.

Full reproduction, endpoint/protocol coverage, deployment preparation and direct
contract limitations: [`BATCH_A_FUNDED_ACCESS.md`](BATCH_A_FUNDED_ACCESS.md).

## Changed files and preserved scope

The exact **38 changed paths** are in
[`BATCH_A_EVIDENCE.json`](BATCH_A_EVIDENCE.json). They comprise:

- Fair-play checker, immutable reproduction utility/archive/provenance, core,
  source worker/panel, server proof continuation and bot scheduling safeguards.
- The three source-build entrypoints and their shared authority guard.
- Funded access policy and production source transformation, launch chain gate,
  operator CORS, source frontend preflight and header-authenticated operator client.
- Focused regression tests, `.github/workflows/fonso-batch-a.yml`, `.env.example`
  documentation and this stabilization documentation directory.

`rules-manifest.json`, `release-readiness.json`, both tracked CJS game engines and
the current Dominion presentation source are byte for byte unchanged from main.
No game rule, catalogue ID, direct game URL, board geometry, approved artwork,
contract, migration or signed APK was changed. No source build is represented as
reproducing the approved APK. Historical source/Android delivery differences
remain for the later Android batch.

## Test evidence

Node **24.22.3**, existing lockfiles; dependencies installed using
`npm ci --ignore-scripts --no-audit --no-fund` in `server`, `shared/fair-play` and
`mobile/arctic-play/build-deps`. No install lifecycle build was run.

| Check | Result |
| --- | --- |
| `node shared/fair-play/check-rules-integrity.mjs` | PASS; 113 declared sources and the pinned archive checked |
| `node shared/fair-play/reproduce-rules-authority.mjs` | PASS; Rolldown 1.2.15, 60 loaded modules, 299,733 identical output bytes |
| A1 proof/artifact/server/worker suite | **36 passed**, 0 failed, 0 skipped |
| A2 access/launch/operator/frontend/free-socket suite | **34 passed**, 0 failed, 0 skipped |
| Existing Chaturanga/Arctic Play/Shanshui Node regressions | **20 passed**, 0 failed, 0 skipped |
| Existing San You Qi/Sannin Shogi/Shogi Vitest suites | **77 passed**, 0 failed, 0 skipped |
| Source UI verification | Changed JSX screens parse/transform; Fair Play status rendering checked |
| `git diff --check` | PASS |
| `node scripts/security-scan.mjs` | PASS; 1,431 available tracked text files, zero findings (lightweight scanner) |
| GitHub CI | Batch A workflow PASS at the tested implementation commit; 167 tests and full-checkout scanner (1,705 files, zero findings). Other check results are recorded in the evidence snapshot. |

CI evidence: [Batch A workflow](https://github.com/defiventurers/articweb3/actions/runs/46098826536). Existing frontend testnet/mainnet builds and server configuration checks also passed. The existing Vercel integration generated a successful PR preview; it is not a production release. Later commits updating only this handoff do not change the tested code.

Exact commands, log digests, unchanged artifact digests and sanitized observations
are in `BATCH_A_EVIDENCE.json`. The new workflow reruns these checks. An initial
attempt to run Vitest suites under Node's runner was corrected to use the pinned
Vitest executable; all 77 cases then passed.

The browser-targeted worker executes in a Node VM with isolated fixture keys.
Its fixture coverage is the eight tables exposed by `arcticPlayGames.GAME_LIST`
plus the paired long-dice profile. Co Tu Lenh and Shanshui 2v2 have separate
core/service coverage. No browser, emulator, physical-device or live-mainnet
acceptance is claimed. Local socket fixtures use actual production wrappers,
signature verification and game dispatch; financial calls are mocked/disabled.

Independent reviews checked A1 provenance/worker/build callers and A2
transformation/alias/authorization paths. Review findings were addressed and the
final 36- and 34-test suites rerun.

## Accepted decisions and owner-only steps

1. Preserve published authority digests and the current approved presentation.
   An exact archived source input is allowed only when its full published digest
   and reproduced engine agree; arbitrary source changes fail closed.
2. Keep the unsupported historical authority and retained APK hold. No guessed
   artifact, success override or change to expected hashes is acceptable.
3. Enforce internal authorization on the server's signed socket identity. A
   client flag, role, room mode or global launch-status reply grants no access.
4. Use the repository's supported transformed `npm start` path. Raw
   `node server/index.js` bypasses existing transformation layers and is not a
   validated deployment command.
5. Review the draft PR. Batch B must reconcile actual frontend/backend artifacts
   and test the candidate pairing before proposing a production rollout.
6. For an eventual approved rollout, retain `LOCKED_MATCH_MODE=off`,
   `HIGH_STAKES_ENABLED=false`, `LEGAL_PUBLIC_MAINNET_APPROVED=false` and a blank
   internal allowlist until a separate funded rehearsal is explicitly approved.
   No production settings were changed here.
7. Before any funded reopening, verify the active vault's chain, address, bytecode
   and deposit/lock/settlement pause flags. Prepare any required owner transaction
   for separate approval and preserve withdrawals/expired-lock recovery. No
   contract or wallet action was taken in this batch.
8. No new infrastructure, production deployment, merge to main, live account,
   mint, funded match, DNS/billing change or production database operation occurred.

## Batch A continuation completed

The former Batch B instruction has been executed. Use the current Batch C
continuation at the start of this checkpoint; do not restart the Batch A audit.
