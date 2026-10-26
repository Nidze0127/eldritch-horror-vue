# Glass of Mortlan implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Execute inline in this directory/branch, no worktree.

**Goal:** Execute both Glass abilities with source-safe Spell continuation before admission.
**Architecture:** Focused glass-of-mortlan.ts owns definition/count/source binding. spell-casting.ts owns private prevention stage; existing command transaction owns rollback.
**Tech Stack:** installed Colyseus0.18.5, Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0; no new dependencies.

Self-reviewed and self-approved against matching spec. Historical index.ts and GameRoom.test.ts baselines copied under .superpowers/glass-runtime; exact own deltas only in final commit. Prior audit complete; do not repeat it.

## Tasks

- [x] 1. Write behavioral tests in packages/engine/test/glass-of-mortlan.test.ts using existing casting fixtures and canonical Artifact definition. Initial [6,6] produces4; [6,1] produces2; >dice totals survive JSON; absent/colleague holdings ordinary; source tampering rejects without RNG. Run package-cwd Vitest and observe behavioral RED. Add strict descriptor to packages/content/src/artifacts.ts and GameContent union; focused module exports hasGlassDefinition, hasUniqueGlass, countSpellSuccesses, glassBindingIsValid, sealGlassResult. Integrate countActiveTestSuccesses, Spell active/final validation and executeCommand boundary. Run GREEN and existing Spell suites.
- [x] 2. Add failing accept/decline 1/2 loss, lethal/full prevention, loss-free and JSON/replay tests. Extend PendingSpellCast stage/fields and applyLoss/decision validation in spell-casting.ts, reusing protocol decision. Verify actual reverse thresholds and owner/recipient boundaries. Run GREEN and existing reverse/Norman tests.
- [x] 3. Add failing named acquisition, irrelevant encounter/OtherWorld/Action and unsupported co-possession tests. Admit exact Glass in supportedArtifact and independent encounter-assets/spell-test-assets/index.ts guards. Verify conservation and no passive action authorization; include content strictness tests. Run focused Artifact/Spell suites.
- [x] 4. Extend actual GameRoom multiplayer tests for deterministic cast, weighted public result, colleague rejection, real disconnect/reconnect and private snapshot omission. Run permitted loopback test alone. One fresh reviewer of whole change with no inherited context; reproduce material findings with failing tests and correct.
- [x] 5. Sequential pnpm lint, typecheck, test, build using cached launcher, package-cwd test execution; serial default/Norman/Spell Playwright. Update status and this ledger, inspect diff, produce exact own dirty-file patches and reverse --check, scoped commit then memory with next dependency.

## Review focus

Weighted totals exceeding pool; source insertion while absence was bound; forged prevention amount bypassing reverse; recipient-owned improvement then caster-owned prevention; lethal decline/action exactly-once. Tests belong to Tasks1/2/4.

## Execution ledger

Prepared 2026-10-27 local date. Predecessor01a17a40-aff9-7092-a016-7abb20386ffd idle/completed with finalized22:14:02Z memory and66e3c6c. No concurrent iteration. Read AGENTS/CODEX/audit/source/status/history/versions and actual scan. Self-approval authorized by automation. No implementation claims yet.

Task1-3 implementation complete pending final independent review/full checks. Initial behavioral RED13fail/1pass; edge RED1zero-result validation bug plus1fixture assertion corrected (last action advances seat/reset actions to2); GREEN25. Absent malformed catalog RED1/25 -> GREEN26; snapshot validator isolated RED1/27 -> GREEN28; duplicate passive Tome source RED1/28 -> GREEN29. Focused303passed before last Tome test, content4passed. Real multiplayer2passed after sandbox fetch-failed retry with permitted loopback. No timeout/config changes.

Ruling: use .superpowers/glass-runtime as plan-owned scratch instead of shell-specific workspace script; existing baseline/log paths stay stable. Plan itself is the tracked ledger. Task1 snapshot/count and Task2 loss-stage share PendingSpellCast; Task3 admission waits for both; Task4 uses completed runtime. No conflicting interface names.

Ruling: do not trust a negative test with insufficient random dice; corrected absent-catalog fixture from one die to full two-die successful input, then observed genuine RED before fix. Source insertion validator test uses no sixes so unchanged totals cannot mask missing source validation.

Sole fresh-context reviewer /root/review_glass_runtime found one Important: forged sanity_prevention could skip required front improvement/reverse loss choice. Reproduced both physical Spell copies RED2/29; added trusted stage/recipient/final dice/results/pending amount to private binding, GREEN31 then focused306/306. No Critical findings. Minor integrated-scope coverage addressed with actual Location/DeepOne ambush/board/OtherWorld transitions, ordinary six successes and ordinary Sanity loss. Fixture correction: synchronous encounter paths emit resolved events, not TEST_ROLLED without a reroll; DeepOne Strength-1 makes base2 pool1. No production changes for these fixture corrections.

Task4 complete: sole-review Important fixed by RED2/29 -> GREEN31; supplemental integrated scopes and two-direction Norman rerolls now36 own engine cases,4content and2actual two-client room cases. Last full sequential lint5/5(3cached),typecheck5/5(3cached),test8/8(5cached;engine2794fresh/server407fresh20s;content175 and protocol24 retained from preceding full run),build5/5(4cached;serverfresh). Earlier build had webfresh and all checks exit0. No Nuxt config/timeout changes. Browser final sequence and commit still pending below.

Ruling: trusted checkpoint progression is included in version1 binding before first release of this feature; source-only tuple was insufficient. Changing stage/recipient/final dice/result/pending loss now invalidates the bound snapshot, preventing skipped front/choice steps. No second reviewer; one material-fix pass and direct regression evidence satisfy the requested workflow. Minor review coverage request was addressed, not deferred.

Integration is authorized scoped local commit on current master; no merge/push/PR/publish/worktree/schedule changes. Next candidate after completion: The Silver Key dependency audit using actual scan and every physical Clue payment/reroll caller; no ID-only admission, no repetition of completed Glass/GateBox/Lightning/Sword or prior Flute/Wraith source questions.

Task5 complete: final serial permitted Playwright default7/7(27.4s),Norman2/2(16.8s),Spell2/2(19.9s),all exit0. No product changes after final sequential lint/typecheck/test/build. Own36engine+4content+2real-room cases included. One reviewer Important reproduced and fixed; no deferred findings. Final staged diff/whitespace and exact already-applied index patch reverse --check pass. Own index delta depends on prior dirty baseline4827A8FA26271FE056030C67EC8FD7E3230E6E75A0B92C6D92878D2956AD2B95; current26F025CA7ED6F541E12CD2BB952EC4AEF3A6D2C1CD865368F06C2F2B28B7B14C. GameRoomTest8BA6F24865586DEBBAFB7EA5FBD70F7CA674B21BF859CA752A15FEF3DC32B9C0 and lightning-dependencies5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged/excluded. NEVER reapply patch. Tests certify combined workspace, not clean checkout. Exactly14own files staged; historical originals/foreign scratch/two exec docs/secrets excluded. Final integration uses finishing-a-development-branch with already authorized keep-current-branch/scoped-local-commit choice; no extra approval or merge.
