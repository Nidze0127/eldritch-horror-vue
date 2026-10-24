# Torn Asunder prevention design

## Intent and evidence
The actual mythos_green_08.webp says each investigator loses Health equal to matching Gates; with none, advance Omen. Actual Bandages permits discarding it to prevent up to two Health loss for a same-space investigator. Whiskey prevents Sanity only. Current continueMythosDamage bypasses that optional Bandages reaction. Fix this existing live Mythos defect before undertaking the larger board-combat split. Statue remains unsupported and Cthulhu remains 23/24.

## Approaches and decision
1. Split board combat now: direct Statue dependency but requires two tests, Monster commitment and encounter progression together.
2. Complete the existing Torn Asunder ordinary-loss caller using established private Mythos checkpoint: selected because it closes a demonstrated live omission with a small bounded continuation.
3. Enable Statue immediately: rejected because combat, encounter and on-gain dependencies remain incomplete.
Author selected option 2 under the user's autonomous iteration authorization.

## Design
Add private tornAsunderLoss: MythosLossCheckpoint. Bind original card, current recipient and original pendingMythosDamage.healthLoss; remaining Health may only decrease through prevention. The public remaining seat list excludes the current recipient. Offer unique living same-space Bandages through existing owner-only mythos_damage_prevention; full/up-to-two, one point, decline. Revalidate exact source even on restored decline. No Whiskey for Health-only loss. Preserve Clues and Sanity. After reactions apply remaining loss once, clear private checkpoint before defeat/next seat; JSON and explicit private clone retain it. Zero matching Gates uses the existing Omen branch without reactions.

Keep existing conservative preflight for unsupported non-Azathoth group awakening: unlike previously completed caller slices, do not expand that boundary in this task. No new commands, packages, supported Artifacts, raw primitives, combat or payment behavior. Pure TypeScript, server-owned state and owner-only choices remain mandatory.

## Acceptance and review
Tests cover full/partial/decline, lethal prevention and defeat resume, multiple seats, remote/dead sources, uniqueness, restored source/card/lifecycle substitution, no-gate Omen, no RNG before applicable choices and exactly-once stale rejection. Real two-peer private decision and reconnect restoration. Sequential baseline checks and default/Norman/Spell browser configs. Dirty originals are preserved; commit exact own already-applied patches only and verify reverse --check.

Self-review: bounded current caller, complete continuation and explicit retained awakening boundary; self-approved 2026-10-24.
