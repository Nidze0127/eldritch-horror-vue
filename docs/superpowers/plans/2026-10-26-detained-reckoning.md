# Detained Reckoning implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline in the current directory/branch. Standing user authorization overrides worktree and human approval defaults.

**Goal:** Do not block or roll nontriggering Detained fronts at the existing live yellow Reckoning icon.

**Architecture:** Validate held content before any effects, count only actual supported Reckoning triggers, and select that trigger after Ongoing resolution. Preserve existing condition resolver and all other guards.

**Tech stack:** Pure TypeScript, Vitest3.2.7, Colyseus core0.18.14/testing0.18.5, Nuxt4.5.2, Playwright1.63.0, cached pnpm10.28.0.

**Spec:** docs/superpowers/specs/2026-10-26-detained-reckoning-design.md.

## Global constraints

Server-authoritative, hidden physical copies/reverses stay private. No packages, new Ongoing admission, worktree, schedule changes, push/merge/publish. Pre-dirty originals excluded from commit; exact own already-applied patches only.

## Review focus

Both held orderings; inactive fronts must not hide Blessed/Cursed. Missing/ambiguous/counterfeit identities cannot bypass guards. Duplicate restored physical copies reject. Conditions remain after Ongoing before cursor advancement. Detained movement/encounter restrictions stay unchanged.

## Tasks

- [x] 1. Add packages/engine/test/detained-reckoning.test.ts with real command failures for inert copies, mixed holdings/order/JSON and atomic negative cases. Run from package cwd and observe RED.
- [x] 2. Modify only resolveMythosReckoning in pre-dirty index.ts: validate exact nontriggering identity, count active triggers and choose supported trigger independent of held order. Observe GREEN with existing Reckoning/Bankruptcy/Condition tests.
- [x] 3. Create apps/server/test/DetainedReckoning.test.ts and register in dirty GameRoom.test.ts. Verify two real peers, restored order, reconnect, owner/stale denial and no private IDs/decks exposed. One clean-context independent reviewer; reproduce/fix significant findings RED/GREEN.
- [x] 4. Update architecture/rules; sequential full checks and browser configs; inspect diff, record exact already-applied own patches, reverse-check, scoped commit and memory. Recommend complete green17 only after remaining lifecycle dependencies.

## Execution ledger

Preflight: memory, AGENTS/CODEX, recent commits/status/diff and Bankruptcy completed ledger read. Other previous chats idle; no unfinished implementation. Historical dirty index/GameRoomTest and unrelated untracked files preserved. Actual green17 and Detained01 fronts viewed. Installed versions inspected (core via pnpm directory, not unavailable direct root resolution).

Ruling: choose complete live Detained nontrigger correction before green17 — current blanket Condition guard falsely blocks an already reachable state; full new Ongoing remains separately scoped. Cost: one prerequisite iteration; no partial card enabled.

Spec/plan self-reviewed and self-approved 2026-10-26. No intermediate approval needed under user's explicit instructions.

Task1/2: first fixture used wrong createLobby signature; corrected to actual array API before accepting RED. Valid RED9/19 (all nine allowed Detained states blocked). GREEN97/97 initial focused. Added counterfeit/duplicate-kind/retagged-copy adversarial cases; retagged-copy RED1/22 proved actual unexpected roll (then deterministic input supplied to assert false vs true); fixed identity/kind agreement. Final focused100/100, including22new cases. No invented direct Reckoning trigger; direct Detained resolver stays unsupported.

Task3: actual two-peer test initial sandbox fetch-failed; permitted identical loopback run passed2/2. Both restore Ongoing order through JSON and actual socket reconnect, preserve private physical Detained/supply, check nonowner and stale commands, yellow cursor and hidden-deck filtering. Historical dirty file registration only. Sole clean-context reviewer /root/review_detained_reckoning dispatched; final verification pending. Exact own patches captured against before snapshots and ordinary reverse --check both pass; never reapply.

Independent final review: sole fresh-context reviewer /root/review_detained_reckoning viewed actual Detained front and relevant context, no actionable findings/minors. Independently100/100 focused and both reverse checks passed. Server execution/full suite outside reviewer scope; verified by author.

Final checks so far: sequential lint5/5(3cached),typecheck5/5(3cached),test8/8(5cached; engine2424/server387 fresh,content167/protocol23 cached),build5/5(4cached). Root test uses Turbo package cwd, never root Vitest. Browser configs running strictly serial with permitted loopback. Full checks certify combined dirty workspace, not clean checkout without historical already-applied prerequisite patches.

Final certification2026-10-26T05:22:30Z: strictly serial permitted Playwright default7/7(36.3s),Norman2/2(18.7s),Spell2/2(21.9s). No product changes after certification. Full baseline and independent review passed as above. Staged whitespace clean; nine own files only, dirty index/GameRoomTest originals excluded. Both ordinary reverse checks pass. All four tasks complete. Finishing-a-development-branch: standing authorization selects keep current master with local scoped commit; no worktree/schedule/packages/push/merge/publish changes.

Next: implement complete green17 after fresh scan/context inspection. Detained nontrigger correction is complete and must not be repeated. Entry Lead choice/Mark refusal, City Observation test applicability/rerolls, separate optional Delayed and Detained Mark choices, finite supply, private resumable progression and disposal after all seats remain; three-Ongoing Reckoning requires successive Lead source choices rather than current automatic remaining pair order. Do not enable via ID whitelist or treat this prerequisite as card completion. Yellow19 ruling remains independently pending, not global blocker.
