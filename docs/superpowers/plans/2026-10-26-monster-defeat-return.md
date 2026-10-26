# Monster Defeat Return Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in the current directory and branch.

**Goal:** Return defeated physical normal Monsters to the correct randomized supply in both live handlers.

**Architecture:** One pure internal disposition helper; existing board-combat and T'tka orchestration remain the callers.

**Tech Stack:** TypeScript, Vitest3.2.7, Nuxt4.5.2, Playwright1.63.0, cached pnpm10.28.0.

**Spec:** ../specs/2026-10-26-monster-defeat-return-design.md

## Global Constraints

No new supported card/Monster effects, network shape, package, worktree, push, merge, publication or schedule. Preserve dirty foundations and record own exact applied patches. Self-review and approval authorized.

## Review Focus

- Failed shuffle must not pay T'tka cost or consume a pending decision.
- Set-aside copies never leak into the normal cup or vanish.
- Repeated normal IDs are physical copies, not a set; shuffle preserves multiplicity.
- Epic defeat and partial damage do not consume normal-cup randomness.
- Combat simultaneous defeat and JSON/room restoration retain prior sequencing.

## Task1: Physical return in live callers

- [x] Add public-engine RED regressions for both callers, physical destinations and shuffle rollback.
- [x] Implement src/monster-defeat-return.ts and use in both engine index.ts handlers; GREEN focused tests and adapt legitimate deterministic fixtures only if new required shuffles expose missing inputs.
- [x] Add real-room coverage with private production shuffle, owner/stale/reconnect and physical/public assertions.
- [x] One independent clean-context reviewer; reproduce and fix substantive findings RED/GREEN.
- [x] Sequential lint/typecheck/test/build, real room tests and default/Norman/Spell browser configs; diff/hash/own patch checks; scoped commit and memory.

## Execution ledger

Baseline15bae41. Predecessor01a17758-6e80-7032-ba81-ec85919591e3 completed/idle with memory. No unfinished iteration. Existing dirty index.ts/GameRoom.test.ts and unrelated untracked files preserved in .superpowers/flute-dependencies. Read AGENTS/CODEX/relevant Artifact/Agency/Monster docs and installed versions. Actual Flute SHA2565F2310DA0137305BD31ABE76C3278A55035EBCF7F507B80E67EB7957A24151B5; local Reference PDF SHA256A2110A94FF92BE7F4D95E8334D9F48E6169F00FCA06C074D6DBB30C006AACD42. Extracted printed p5/6/7/8: physical return, Epic immunity and nonlethal/nonpreventable spend. No Flute/Wraith support claimed. Spec/plan self-reviewed and self-approved before code.

RED12/18 for missing full-cup shuffle and rejection of invalid shuffle; six existing-behavior cases passed, including set-aside return. Initial draft incorrectly stated set-aside return absent, corrected against current source before implementation. Set-aside behavior was already implemented; no new support claimed. GREEN18/18 and focused98/98; added four singleton/partial-damage regression cases, GREEN22/22 and focused102/102. Full engine first2519/2519 then final2523/2523. No historical deterministic fixtures required changes.

Real room sandbox fetch failure -> permitted loopback. Test assertion initially used a nonexistent array field, then treated the actual JSON-encoded monsters string as an array; corrected to JSON.parse per installed schema. Production shuffle now exercised in both live callers; room2/2 with guest/stale rejection, JSON restore/reconnect, one shuffle, repeated command rejection, conserved cup multiset and private public projection.

Initial lint used cached launcher without PATH prefix: Turbo selected global pnpm and failed package-manager metadata resolution. Prefixing .superpowers fixes launcher selection. Next lint exposed the missing engine RuleErrorCode member; added it, then final lint5/5(2cached),typecheck5/5(0cached). Full test initial sandbox multiplayer fetch failure; identical permitted retry8/8(6cached,server393 fresh; engine2523/content167/protocol23 from first fresh run). Build initial sandbox Nitro EPERM mkdir .output/server/node_modules/unhead; identical permitted retry5/5(4cached,web fresh). No product repair for environment failures.

Sole clean-context reviewer /root/review_monster_defeat_return: no substantive findings or minors; independently22/22. Review exclusions: historical foundations outside own patches, primary-source/card visual interpretation, and full repository/room/browser execution. Author checked exact patch boundaries, extracted the supplied verified-hash Reference PDF and viewed actual Flute, and executes required checks here; these exclusions do not leave an unresolved behavior decision. No product edits after review.

Final strictly serial Playwright default7/7(31.6s),Norman2/2(16.6s),Spell2/2(19.2s). Logs retained in .superpowers/flute-dependencies as verification evidence; unrelated untracked files left intact. Installed testing0.18.5 verified; direct core manifest alias absent, no production Colyseus API changed. Exact own already-applied patches reverse --check passed; staged whitespace clean. Historical originals remain outside commit; checks cover the combined workspace, not clean checkout missing prerequisites. Final integration: authorized scoped local commit only, current branch retained; no dependency/worktree/schedule/push/merge/publish changes. No remaining findings or deferred minors. Task1 complete.

Next: full source-backed remaining Artifact ability, independent candidate Pallid Mask; inspect actual front and all encounter-entry/continuation/UI guards before design. Flute remains closed on actual applicable Monster backs/general defeat reactions; do not repeat Agency audit or the now-completed physical-return fix. Pending green09/yellow19 rulings remain local; Mythos28/51,Cthulhu24/24,Artifacts6/14 unchanged.
