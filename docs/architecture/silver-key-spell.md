# Silver Key Feed the Mind payment

Feed the Mind is the second shared test-reroll consumer after Acquire Assets. Its owner may explicitly select `silver-key-discount:<die>` at zero Clues. Existing quote/consume atomically records the shared once-round use, emits ARTIFACT_CLUE_DISCOUNT_USED and spends no physical token. Ordinary Clue, Norman and Asset choices remain independent. Spell target, recipient-owned improvement, reverse and loss resolution retain the original cast.

Private silverKeySpell binds the whole pending cast, test, decision, Key definition/conservation/presence/absence/round use, players, physical Spells/Clues, applicable content and reroll ledgers. Every command and GameRoom restoration validates it before mutation; only successful transitions reseal and completed casts retire it. The checkpoint continues beyond the test through later Spell choices and is omitted from public state. This is trusted persistence consistency, not authentication. Existing structural Spell validation remains separate.

Applicable zero-Clue Key/Trish multi-die tests remain closed. The guard uses the original active test and ends with its test stage: a legal one-die cast may improve its caster's Lore and still resolve the original reverse. Earlier ordinary-Clue/Norman guards remain unchanged.

No Silver Key acquisition admission or Other World free reroll. Remaining shared encounter/Tome/Puzzle Box/Mythos/condition tests and relevant co-possession/transport transitions still require integration. Artifacts11/14, Mythos28/51, Cthulhu24/24 and readiness unchanged.

Spec/ledger: docs/superpowers/specs/2026-10-27-silver-key-spell-design.md and docs/superpowers/plans/2026-10-27-silver-key-spell.md. Historically dirty originals are excluded; own already-applied patches under docs/superpowers/patches/2026-10-27-silver-key-spell-*.patch must never be applied again. Checks cover the combined workspace, not a clean checkout missing prerequisites.
