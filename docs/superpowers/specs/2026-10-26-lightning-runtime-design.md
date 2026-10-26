# Lightning Gun complete runtime design

Self-reviewed and self-approved 2026-10-26 under delegated automation authority. Execute inline in current branch. Baseline d0389c4 plus historical applied prerequisites; the same-chat human explicitly requested implementation after confirming lethal simultaneous loss.

## Approach and rules

Implement both printed abilities together. Reject bonus-only admission and reuse of Tome Lore/payment/selected-target logic: neither implements this card. Use existing highest Item dice channel, physical Artifact lifecycle, ordinary-loss prevention and physical Monster return. No new dependencies or generic trigger framework.

Exact sole descriptor: `{ type: "combat_bonus_and_space_damage", strength: 6, healthLoss: 1 }` with exactly these own JSON keys and one canonical definition. Unique physical source across all holdings/deck/discard/defeated sheets. No on-gain effect. Ordinary Strength tests get no bonus. Both board combat and verified named ambushes snapshot presence/absence and revalidate definition/copies/holder before resumed payment or RNG. Sword independently supplies Will/recovery and competes for highest Strength Item bonus.

User project ruling: holder and all original-space Monsters lose Health simultaneously, including when holder dies. This is not an official FAQ ruling. Prevention may cancel holder loss only. Resolve the complete target damage and physical return on the atomic working copy before damageInvestigator finalizes holder defeat/game-end. No combat recovery or encounter handoff from action defeats. Survivor completes one component action; defeated actor records one used action without advancing until existing RESOLVE_DEFEAT handoff. Zero targets still loses holder Health.

Target legality is all-or-nothing, preserving the current conservative unsupported Monster boundary: reject any original-space target with specialEffect (including Cultist, Wraith, Shub-Niggurath), unknown/duplicate definitions, unknown toughness or malformed damage/IDs. Do not silently skip any. Non-special ordinary/Epic targets use structured toughness; the perInvestigator coefficient represents printed player-count scaling for this action and multiplies total game seats, including defeated/eliminated seats. Do not alter existing combat/Tome living-count predicates in this slice. No awakening/Ancient One win handlers are added. No special defeat rewards are implied.

## Durable action

USE_ARTIFACT_ACTION accepts exact Lightning ID. Require current living active holder, action phase, remaining action, no delayed/Detained, active test/trade/decision/defeat/game end, or already-used physical component this round. Reuse the existing supported combat-possession boundary for ordinary prevention; independent Spell/Other World possession gates remain closed. Acquisition, other admitted Artifact action tests and encounter applicability validate the unique Gun but do not apply its combat bonus out of combat.

Private lightningAction stores actor, schema version, one ordinary-loss checkpoint, and a serialized binding of phase/turn/action accounting, complete space and pool/target definitions, holder/source identity and resources. Explicit private clone retains it. Its prevention decision uses a dedicated continuation and existing owner-only Bandages source offer/consume/revalidation. Missing or changed continuation/source/targets/loss/offered decision must reject before payment/RNG, including decline. Colleagues choose privately; consumed Bandages may legitimately disappear. Rebind only after a validated transition. No gameplay occurs until reactions end. Clear exactly once; malformed shuffle returns failure with input state unchanged.

## Acceptance and delivery

RED/GREEN tests cover exact descriptor, physical duplicates, action eligibility, no/one/multiple target/prior damage, survivor/normal/set-aside/Epic return, player scaling, lethal holder including Doom-one game-end, prevention owner/accept/decline/JSON/stale replay/tamper, shuffle rollback; both combat paths +6/highest Item/Sword recovery, generic tests unchanged, restored source before reroll/prevention, acquisition/recycle and separate gates. Real two-peer action/combat plus private colleague reconnect. UI sends intent and labels combat bonus and action accurately. One clean-context final reviewer; substantive fixes RED/GREEN. Sequential lint/typecheck/test/build and serial default/Norman/Spell plus Lightning Playwright. No push/merge/publish/schedule changes.
