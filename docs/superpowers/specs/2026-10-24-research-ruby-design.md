# Cthulhu 8 Sea Ruby reward design

## Intent and evidence
Complete the printed Sea section of apps/web/public/cards/encounters/research_cthulhu/08.webp, visually read on 2026-10-24: gain this Clue, lose 1 Sanity, Deep One ambush, gain Ruby of R'lyeh only if defeated. Ruby's printed ability and named-search shuffle already exist. No new packages or rule-source guess is required.

## Approaches
Chosen: admit exactly Ruby to the existing encounter effect parser and reuse named gain and named ambush. Add recursive pure Artifact preflight so nested rewards validate before draw/loss/RNG and again on restored decisions. A new reward command would duplicate the authoritative queue. Broad Artifact support would admit unimplemented Statue effects and is rejected.

## Contract
Bind the original physical Clue, collect it once, apply ordinary Sanity loss once, resolve printed Will/Strength and existing owner-only rerolls, search/shuffle only on victory. Ruby held elsewhere yields no reward but still shuffles. Defeat interrupts before reward; no physical Monster movement. Missing/duplicate catalog, unsupported Ruby descriptor or inconsistent Artifact supply reject before effects. Restored queues revalidate. Keep held-possession and awakening guards. Coverage becomes 23/24, no readiness promotion.

## Review and approval
Self-reviewed against canonical content, all supportedArtifact callers and current queue/preflight paths. Approved autonomously under explicit automation instructions; execute inline on current branch. Existing dirty index.ts and GameRoom.test.ts foundations stay outside commit; capture only exact newly applied deltas and verify reverse --check.
