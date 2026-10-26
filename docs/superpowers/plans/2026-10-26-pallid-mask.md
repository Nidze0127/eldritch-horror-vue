# Pallid Mask Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline in this directory and branch.

**Goal:** Complete the Pallid Mask encounter-selection passive.

**Architecture:** Exact content descriptor and physical-holder helper shared by existing handlers. Existing commands, queues and conservation own all other outcomes.

**Tech Stack:** TypeScript, installed Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0, Colyseus 0.18.5, cached pnpm 10.28.0; verify manifests before API changes.

**Spec:** docs/superpowers/specs/2026-10-26-pallid-mask-design.md

## Global Constraints

No dependencies, new command, hidden state exposure, worktree, push, merge or publication. Preserve foreign dirty foundations. Capture only exact own already-applied index/GameRoomTest patches and reverse-check them. All other edited tracked sources start clean.

## Review Focus

Definition forgery/duplicate holdings, legacy occupancy, legitimate discard on continuation, companion ownership, elected fight handoff and unchanged generated ambushes. Each is covered by the tests below or explicit reviewer inspection.

### Task 1: Complete passive vertical slice

**Files:** new engine pallid-mask.ts/test; modify engine index.ts, encounter-assets.ts, spell-test-assets.ts; content artifacts.ts; web app.vue; new real-room/browser fixtures and tests; status doc.

**Interfaces:** hasPallidMaskDefinition(content): boolean; hasUniquePallidMask(state, player, content): boolean. Existing selection intents unchanged.

- [x] Write engine tests for all three entries, malformed/duplicate/absent content and physical holdings, wrong owner/phase, companion, JSON continuation/discard, ambush/combat and acquisition.
- [x] Run focused tests from packages/engine; expect unsupported or monster-blocked failures (RED).
- [x] Implement exact helper and descriptor, integrate selection/applicability/acquisition and UI. Expected focused tests GREEN; preserve monster/cup snapshots.
- [x] Add live two-peer owner/stale/reconnect/privacy tests and browser controls; run them. Expected all pass.
- [x] Independent sole clean-context reviewer checks complete diff/spec and source; reproduce substantive findings RED then fix GREEN.
- [x] Run sequential lint/typecheck/test/build and default/Norman/Spell/dedicated Playwright configs. Expected pass; document caches and retries honestly.
- [x] Update docs/ledger, exact patch capture and reverse checks, scoped commit, memory and next candidate.

Self-review/self-approval 2026-10-26: single connected passive slice; no shared task interfaces. User authorizes inline execution and self-approval.

## Execution ledger

Pre-flight: no shared task interfaces. Base b635467. Predecessor idle and memory finalized. Historical index.ts/GameRoom.test.ts backed up in .superpowers/pallid-mask; all foreign files preserved. Actual front viewed; text matches canonical content. No runtime changes yet.

Runtime progress: RED8/38 (three entry positives, applicability and instance-backed permission); GREEN38/38. Expanded52/52 includes named search deck/discard/recycle, Puzzle Box deck/recycle, legitimate Item discard then JSON test, companion Other World, restored descriptor/physical/Gate tampering, generated Deep One loss and elected fight handoff. New boundary test exposed generic supportedArtifact accepting Mask as Ruby in direct engine calls; RED then fixed exact Ruby ID (protocol already literal Ruby). No broader input hardening. Initial Item test incorrectly used internal node rather than authored discard shape; corrected fixture after parser inspection. Ambush fixture initially rolled successes and expected loss; changed to actual failing dice after inspecting printed Deep One statistics. Before additions full engine2568/2568. Real-room sandbox fetch failed, permitted retry exposed incomplete Gate catalog fixture; corrected full physical Gate deck and passed2/2. Browser sandbox start stalled; interrupted own command; permitted RED failed at missing General control, GREEN1/1(22.2s) with actual completion and nonholder controls. Initial sandbox browser attempt overlapped read-only room checks; final configs and required checks remain strictly serial. No other automation active.

Own already-applied index/GameRoomTest deltas captured separately from historical dirty foundations; both ordinary reverse --check pass. No patches reapplied. Spec/plan self-approved before runtime edits; using executing-plans inline, no worktree. Ledger tracked here instead of Unix-only helper scripts, preserving Windows environment and retained evidence under .superpowers/pallid-mask. Current implementation ready for sole fresh-context review; verification pending.

Final review: sole clean-context reviewer /root/review_pallid_mask viewed actual front and reviewed exact own changes, independently52/52 focused. One P2 finding: held duplicate Mask passed Tome entry/restored payment because validateArtifactTestAssets only checked definition. Reproduced8/8 RED (entry/restored × deck/discard/companion/same-holder); fixed with hasUniquePallidMask only for held Mask in shared Tome applicability. No minors. No second reviewer.
Final: Ruling: historical dirty foundations outside reviewed delta — preserve them and certify combined workspace only; cost if wrong is unreviewed historical behavior, not a clean-checkout guarantee.
Final: Ruling: automatic post-combat handoff — retain existing tested semantics as approved spec; changing printed-rule interpretation would require separate source-backed work, cost if wrong is a missed post-fight selection opportunity.
Final: Ruling: broader unsupported Artifact/Spell/Monster support — retain all independent guards; cost is unavailable encounters/actions until complete abilities are implemented, rather than silently incomplete rules.
Strengthened author regressions before final report: explicit JSON reroll after actual Mask discard with held Clue, regional entry, multiple-target fight/replay, supported Tome companion passive;55/55 before review regression. No production edits after the P2 fix pending final checks.

Final P2 GREEN:63/63 Mask tests and23/23 Necronomicon (86 total). Fresh full final engine2586/2586; server395 passing. Required final sequence lint5/5(3cached),typecheck5/5(3cached),test8/8(5cached; engine+server fresh, content167/protocol23 cached),build5/5(3cached; web+server fresh). All four commands completed in that order after the only review fix, with permitted loopback/build access; no final failures. Default/Norman/Spell/Mask Playwright strictly serial follow the completed build; results pending. Existing compile/deprecation/Turbo output-configuration notices are unchanged nonfatal tooling notices, no gameplay failure.

Physical foundation snapshots match prior memory: index252E140695139D2B240A8D3CEAFE377357261B8488251C855A581C3A51A45EEF, room testECA94D8ED92E4D3D76D9AFF9F362377EA24BF24F8AAB977E6168840E0902F098. Exact own applied deltas include the P2 fix and ordinary reverse checks pass. They depend on these historical uncommitted foundations. Only these patch files, not either dirty original, enter the scoped commit. Other edited tracked files were clean at baseline; remaining committed files created this iteration. Staged diff whitespace clean.

Next candidate: complete Sword of Saint Jerome printed combat bonuses and post-defeat Sanity recovery; inspect its actual front and all board/named-ambush/test/defeat callers before spec/plan. Not yet audited or approved. Do not repeat Mask implementation/audit or reopen local Flute/Wraith/green09/yellow19 gates; no generic Artifact reward filtering or partial admission.

Final strict serial browsers after build: default7/7(54.1s),Norman2/2(24.2s),Spell2/2(28.1s),Mask1/1(21.0s), exit0 each. All final logs .superpowers/pallid-mask/verified-*. No production edits after P2 fix; only final journal and historical audit cross-reference changed afterward. Mask front verified by author and sole reviewer. Review P2 fixed RED8→GREEN63 plus86 focused, final full suite2586 engine/395 server green. Both exact own source patches ordinary reverse --check pass after staging. No declined findings remain unfixed; boundary rulings above carry the review exclusions. No deferred minors.
Task 1: complete, inline implementation and independent final review; lint/typecheck/test/build and four browser configs all passed. Using finishing-a-development-branch: authorized integration choice is local scoped commit, keep current branch/directory; no merge/push/PR/publish/worktree/schedule changes. Sixteen own files scoped, including historical audit status cross-reference. Historical dirty originals, unrelated exec docs and .superpowers remain outside commit. Schedule stays every20minutes; memory finalized after successful commit.