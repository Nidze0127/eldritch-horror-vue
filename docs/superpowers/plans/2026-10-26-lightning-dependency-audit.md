# Lightning Gun Dependency Audit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Establish the complete prerequisite boundary for Lightning Gun without admitting it.

**Architecture:** Documentation follows existing pure engine, authoritative server and private continuation boundaries. Reuse existing combat, prevention and physical-return machinery in future work rather than adding unused primitives now.

**Tech Stack:** Installed Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0, Colyseus testing 0.18.5; cached pnpm 10.28.0.

**Spec:** docs/superpowers/specs/2026-10-26-lightning-dependency-audit-design.md

## Global Constraints

Inline execution in the current directory/branch; no worktree, dependencies, push, merge, publish or schedule change. Preserve dirty index.ts/GameRoom.test.ts and foreign files. Only three newly authored documents belong to this iteration. No runtime support/card-count/readiness promotion.

## Review Focus

- All means every Monster: selected-target filtering cannot silently skip unsupported targets.
- Investigator Health loss is preventable ordinary loss, not a survival-gated payment.
- Non-combat Monster defeat must not trigger Sword combat recovery.
- Lethal holder loss cannot accidentally erase or repeat unresolved Monster damage.
- Existing source bindings explicitly encode Sword; a second weapon cannot be added only to dice arrays.

### Task 1: Complete dependency map and validate

**Files:** Create the spec, this plan/ledger and docs/architecture/lightning-gun-dependencies.md. No source edits.

**Interfaces:** Consumes local scan, catalog, current command/checkpoint and physical-return code. Produces an audit and next-runtime acceptance matrix, not a callable API.

- [x] Confirm predecessor completed with commit and memory; read repository instructions, status/diff/log, prior ledgers and installed versions.
- [x] Visually inspect scan and trace both combat paths, all admission callers, action dispatch and loss/return helpers.
- [x] Write source-backed map; self-review spec and plan and self-approve under automation authority.
- [x] Have one fresh-context reviewer inspect the three documents and relevant source/scan; correct substantive findings.
- [x] Run sequential pnpm lint, typecheck, test, build; real multiplayer tests; serial default/Norman/Spell Playwright. Expected: exit 0, record actual counts/cache and limitations.
- [x] Review exact scoped diff/whitespace and unchanged historical hashes; commit only these new documents and finalize automation memory (commit identity recorded in memory).

## Execution ledger

Pre-flight: no shared implementation interfaces; one documentation task. Self-review approved.

Ruling: RED/GREEN does not apply to this documentation-only audit; no product behavior or executable test is changed. Future runtime implementation must begin with actual failing behavior tests. Cost if wrong: audit could omit a dependency; independent source review is required.

Final review: sole fresh-context reviewer /root/review_lightning_audit visually verified scan/hash and checked relevant source. No substantive findings. Corrected P3 factual source-map typo: nonexistent validAmbushCombat replaced by actual validAmbushSource/validAmbushResume and sealAmbushResult. Documentation correction requires no executable behavior change or artificial failing test; no deferred minor remains.

Final: Ruling: reviewer declined to decide lethal-holder/scaling timing. This audit explicitly leaves it unsettled for local rule-source investigation before runtime design/admission. No runtime timing is chosen here; cost if wrong is an incomplete future design, prevented by the stated source gate.

Final regression evidence: sequential lint 5/5 (3 cached), typecheck 5/5 (3 cached), test 8/8 (7 cached final), build 5/5 (4 cached; server fresh), all exit 0. Root test initial engine 2653/2653 fresh, content 167/167 and protocol 23/23 from cache; server 294 sandbox fetch failures. Inspected under systematic-debugging; unchanged permitted loopback retry server 399/399 fresh. No code/config/timeout repair. Full real multiplayer suite includes physical Monster return and Sword board/ambush rooms. Strictly serial permitted Playwright default 7/7 (56.3s), Norman 2/2 (25.6s), Spell 2/2 (29.2s), all exit 0. Logs .superpowers/lightning-dependency-audit.

Task 1: complete. Documentation-only scope reviewed; runtime implementation is neither done nor approved. No unaddressed reviewer findings. Final historical dirty source hashes unchanged: index.ts 30A3D4D41166DD35677A71C9FEC1D66CE1C24EA5FA82A37B433E8F463EF7E07E; GameRoom.test.ts B69A5FB6C029627F56420DB183F91686EB93D596CA11A8B1C1EF74140604D8D8. No own source delta/patch needed; NEVER reapply historical patches. Checks validate combined dirty workspace, not clean checkout without historical prerequisites. Foreign .superpowers and two exec-plan documents preserved. No worktree/dependencies/PR/push/merge/publish/schedule change; cadence remains 20 minutes.

Next: use this completed audit to design the complete Lightning Gun, first settling local single-effect/defeat/scaling timing and special-Monster applicability. Then a separate approved runtime plan must start real RED/GREEN for both combat paths and the all-target action; do not repeat the audit or whitelist only the bonus.
