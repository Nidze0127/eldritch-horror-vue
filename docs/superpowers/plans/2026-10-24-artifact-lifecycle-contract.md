# Artifact lifecycle contract review plan

> REQUIRED SUB-SKILL: superpowers:executing-plans inline in the current directory/branch.

**Goal:** Pin the exact source and caller contract for the next live Artifact discard implementation.
**Architecture:** Documentation only, derived from scans, official rules and current callers.
**Tech Stack:** installed TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-artifact-lifecycle-contract-design.md

## Global constraints

No production changes, packages, schedule changes, worktree, push, merge or publish. Preserve existing dirty index.ts and GameRoom.test.ts and .superpowers. Only this iteration's new documents may be committed. Checks cover the combined dirty workspace, not a clean checkout without prior applied prerequisite patches.

## Review focus

Direct discard acquisition must not accidentally fire a deck-only reward. Empty-deck recycling changes the card's source. Defeated holdings are unavailable but conserved. Private deck order must stay private. Physical identity and once-round usage must survive discard/reacquisition and restored choices.

### Task1: Source and caller contract

- [x] Read memory, AGENTS/CODEX, relevant docs, status/diff/log, installed versions; no unfinished iteration or other active run found.
- [x] View actual Statue front; verify canonical descriptor and official Discarding/Gaining rules.
- [x] Trace both acquisition sites, every physical Artifact inventory expression, public/schema roundtrip and once-round reset sites.
- [x] Write architecture contract with future transition regressions. Self-review and self-approve the documentation scope.

### Task2: Review and verification

- [x] Independent reviewer with clean context, no product edits or concurrent suites.
- [x] Sequential pnpm lint, typecheck, test, build; actual multiplayer test and default/Norman/Spell Playwright.
- [x] Check baseline hashes/diff, stage only these new documents, scoped commit and automation memory.

## Ledger

BASE5a06ca3. Initial tracked changes: packages/engine/src/index.ts and apps/server/test/GameRoom.test.ts; .superpowers untracked. SHA256 index11D0FAED65035B23A15346FDF28E639326379092E0321F530AC89C40FB2C0047; room test5E9D965457CB8ACEE10E8C3031A520173DA2E3537630D3F313FD8FE0D76AFE58. No patch required because this documentation scope made no source edits. Existing patches remain already applied and must never be reapplied.

Official old FFG PDF URL returned404 on direct open; CDN PDF exceeds browser text size. Targeted web search returned indexed primary-source Discarding p5 and Gaining p6 text; actual local Statue front viewed directly. No rule invented from the failed fetch. No RED/GREEN claimed for documentation. Future implementation tasks are acceptance criteria, not completed or approved software work.

Independent clean-context reviewer review_lifecycle_contract checked actual Statue front, code caller inventory and official indexed rules: no important factual or coverage findings. No suites or servers run by reviewer. Author final sequential lint5/5, typecheck5/5, test8/8(engine1998,content166,protocol22,server343), build5/5 pass. Initial sandbox test failed localhost fetch; identical permitted loopback retry passed. Final root retry reused7 matching caches; initial engine was fresh, server343 fresh on retry. Build4 cached. Separate actual two-peer Item possession room1/1 and sequential default/Norman/Spell Playwright7/2/2 pass. Logs .superpowers/artifact-lifecycle-contract. Both preexisting dirty source hashes unchanged, git diff --check clean. Only the three new contract/spec/plan documents are included in scoped commit; no product patches or gameplay completeness claim.

Next: implement the complete live Artifact discard/search/recycle/mixed Item-possession slice, with a fresh self-approved gameplay design/plan, using this contract. Do not repeat this audit, existing Item Asset distinction, completed General08/12 Asset-only behavior, or Cthulhu24/24. Preserve deck-vs-discard provenance for Statue; keep unsupported domains closed.
