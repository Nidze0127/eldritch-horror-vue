# Base-game Reference Guide

The authoritative rules source is the user-supplied `eh01_reference_guide1.pdf` (16 pages, SHA-256 `a2110a94ff92be7f4d95e8334d9f48e6169f00fca06c074d6dbb30c006aacd42`). The PDF remains outside the repository.

The guide's golden rules establish this precedence:

1. Component text overrides the Reference Guide and rulebook.
2. The Reference Guide overrides the rulebook.
3. An effect using `cannot` is absolute.

Confirmed errata and official FAQ answers can correct or clarify these rules. The provenance policy and candidate regressions from the supplied 2024 community compilation are recorded in `docs/rules/base-game-faq.md`.

This means component-specific behavior cannot be declared complete until the corresponding card, sheet, or token text is verified, even when its general rule is documented here.

## Implementation evidence index

Updated 26 October 2026 against the working tree. The former early-development matrix is superseded: its blanket “not implemented” entries did not describe the current engine. The entries below locate executable code and focused tests; they do **not** certify every rule in a family, unrestricted possession interactions or a complete playable session. The page numbers still refer to the supplied Reference Guide.

| Rule family | Pages | Scoped implementation evidence and boundaries |
| --- | --- | --- |
| Actions, Acquire Assets, Bank Loan | 2 | Authoritative command handling in [engine index](../../packages/engine/src/index.ts), with [engine tests](../../packages/engine/test/engine.test.ts). Service purchase support has explicit limits; see [Service dependencies](../architecture/service-dependencies.md) and [Agency rejection](../architecture/agency-purchase-guard.md). |
| Clues and rerolls | 3, 10 | Physical gain/spawn/collection and test rerolls in the engine index; [Clue spawning tests](../../packages/engine/test/clue-spawn.test.ts) and [held Clues](../../packages/engine/src/held-clues.ts). Fixed non-test rolls remain distinct from skill tests. |
| Combat and Monster damage | 3 | [Combat math](../../packages/engine/src/combat.ts), [board combat](../../packages/engine/src/board-combat.ts), engine encounter orchestration and [combat tests](../../packages/engine/test/combat.test.ts). Monster text, possessions and caller timing remain bounded by specific supported paths. |
| Complex encounters and possessions | 3, 6-7 | Location, Research and Other World entry points exist in the engine index. [Location tests](../../packages/engine/test/location-encounter.test.ts), [Research tests](../../packages/engine/test/research-encounter.test.ts) and [Other World tests](../../packages/engine/test/other-world-encounter.test.ts) certify their scoped cases, not every encounter/card. |
| Component actions and limitations | 3 | [Ruby action tests](../../packages/engine/test/ruby-ability.test.ts) and [Norman action](../../packages/engine/src/norman-action.ts) cover specific abilities. Presence of an ability does not establish support for all component/local actions. |
| Conditions, defeat, delay and replacement | 4 | [Condition lifecycle](../../packages/engine/src/conditions.ts), engine defeat/replacement/Delayed handling, [Condition lifecycle tests](../../packages/engine/test/condition-lifecycle.test.ts) and [No Peace disposition](../architecture/no-peace.md). Condition backs and triggers require caller-specific support. |
| Doom, Epic Monsters and expeditions | 5 | Engine Omen/Doom and spawn handlers, [Omen tests](../../packages/engine/test/omen.test.ts), [expedition lifecycle](../../packages/engine/src/expeditions.ts) and [expedition tests](../../packages/engine/test/expedition-discard.test.ts). These are distinct partial subsystems; their presence does not establish every Epic Monster or awakening. |
| Gates and spawning | 6-7, 11 | Engine physical Gate/Monster/Clue handlers; [Gate tests](../../packages/engine/test/gate-open.test.ts), [Monster spawn tests](../../packages/engine/test/monster-spawn.test.ts) and [Mythos Gate tests](../../packages/engine/test/mythos-gates.test.ts). Component conservation and unsupported awakening boundaries still apply. |
| Health, Sanity, hidden information and skills | 7 | Engine loss/projection functions, [skill tests](../../packages/engine/src/skill-tests.ts) and [ordinary-loss prevention](../../packages/engine/src/mythos-prevention.ts). Supported prevention checkpoints are caller-specific; Sanity payments are costs. |
| Lead, Monsters, Mysteries and Mythos | 8 | Engine turn/Lead sequencing and applyMysteryProgress exist. For current typed Mythos text, icon order and guarded Reckoning coverage, use [the current Mythos inventory](base-game-mythos.md), not historical dated counts. This is not complete card-specific Mystery support. |
| Omen, paths, travel and Reckoning | 9 | [Omen logic](../../packages/engine/src/omen.ts), engine Travel/Prepare commands, [surge tests](../../packages/engine/test/monster-surge.test.ts) and [Patrolling lifecycle](../architecture/patrolling.md). Reckoning is guarded, not a general resolver for every category. |
| Reference cards, Reserve, Research and Rumors | 10 | Player-count Reference data is used by the engine's spawn handlers; see [Mythos Clue/spawn tests](../../packages/engine/test/clue-spawn.test.ts). Reserve and Research have live scoped paths. All 12 Rumor texts remain unsupported in the current Mythos inventory. |
| Spells and tests | 11 | [Physical Spell lifecycle](../../packages/engine/src/spells.ts), [casting](../../packages/engine/src/spell-casting.ts) and skill-test logic are separate contracts. A physical Spell gain does not enable its printed casting ability. |
| Trade, traits and victory/loss | 12 | See the engine command boundary for exact accepted commands and terminal transitions. Do not infer unrestricted Trade, card traits, awakening or full-game completion from generic progress/terminal handling. |
| Investigator abilities | 13 | Selected executable paths exist, including Norman action/substitution and Mark refusal in [Patrolling](../architecture/patrolling.md). Display text alone does not certify an investigator's complete interactions. |
| Optional difficulty and solo rules | 14 | No new support is claimed by this index; these require separate scope and evidence. |

This index describes the combined working tree, including historical already-applied engine/server prerequisites. It does not certify a clean checkout lacking those prerequisites. Tests listed here identify evidence locations; successful execution must be recorded separately for each iteration.

## Engineering consequences

- Simultaneous-effect conflicts require an authoritative active-investigator or Lead Investigator choice rather than client-side ordering.
- Hidden Condition backs, double-sided cards, random decks, and token pools must remain server-side.
- Component limits must be handled explicitly: unavailable components cannot be gained or spawned, and empty-pool fallbacks differ by component type.
- Clue rerolls replace the selected die result and can occur repeatedly when the investigator can pay; fixed dice rolls that are not tests do not accept test rerolls.
- A component action is limited per component per round, even if ownership changes, while local actions have different per-investigator limits.
- Defeat can interrupt an action or encounter and must terminate the current resolution safely.
- Mythos and Reckoning ordering must be modeled explicitly; it cannot be inferred from UI order.

Pages 1, 3, 8, 15, and 16 were visually inspected after rendering. Text extraction was used for indexing and discovery, not as executable card or component content.
