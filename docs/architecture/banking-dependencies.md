# Legitimate Banking: Debt and forced Reckoning dependencies

Audit26 October2026 at98d651a plus historical applied prerequisites. Green13 remains transcription_pending; typed Mythos texts25/51 and readiness unchanged. No gameplay implementation is claimed.

## Source evidence
Author viewed apps/web/public/cards/mythos/mythos_green_13.webp (SHA256fc1b477ee050d6fbcb06af6cd760249434dfe42440d7109f93270b69152b8610). The Lead gains Debt; if already holding Debt, resolve that card's Reckoning treating all die rolls as1. These are distinct branches: gaining the new copy does not itself immediately resolve its Reckoning.

Author also viewed all six paired crops under apps/server/private-card-assets/conditions/condition_debt_01.webp through condition_debt_06.webp. Front slot order is established by packages/content/src/conditions.ts; private text and sparse executable descriptors live in apps/server/src/private-condition-backs.ts. No Debt back currently has an executable descriptor.

| Physical copy | Printed reverse dependency | Required continuation |
| --- | --- | --- |
| 01 | Strength test; failure loses3 Health; discard Debt | Forced-die test, ordinary Health prevention/defeat, physical cleanup once |
| 02 | Will test; failure gains Amnesia; discard Debt | Forced-die test, finite Condition supply and same-kind rule, cleanup once |
| 03 | Influence test; failure discards2 Item possessions; discard Debt | Owner choice across actual Item possessions, physical Asset/Artifact disposal and shortage handling |
| 04 | Observation test; failure moves to nearest City and gains Detained unless discarding1 Ally Asset; discard Debt | Nearest-space/tie choice, Ally alternative, finite Detained supply, movement/passive interactions and restored ordering |
| 05 | Optional Dark Pact; otherwise Doom advances1; discard Debt | Private accept/decline and inability branch, existing awakening boundary and final cleanup |
| 06 | Will test; failure loses3 Sanity; discard Debt | Forced-die test, ordinary Sanity prevention/defeat, physical cleanup once |

This table is a dependency map, not a replacement for the full private source text. In particular, copy04's movement and alternative must be ordered from the printed wording, not inferred from a generic delay/Detained helper.

## Existing code versus missing live caller
- index.ts gainCondition draws finite private copies, prevents duplicate non-Boon/Bane kinds, and exposes public front IDs. Its duplicate-Debt prevention is not the printed already-held green13 branch.
- resolveConditionReckoning accepts only supported Injury/Madness reverses and Blessed/Cursed rolls. Debt returns CONDITION_EFFECT_UNSUPPORTED before rolling. resolveConditionFlip also needs an executable descriptor; neither function implements the six reverse sequences.
- ConditionBackEffect contains only five atomic reverse shapes. applyConditionBackEffect has no test/loss/movement/Item-choice/Doom continuation. Adding a descriptor alone cannot implement Debt.
- The live yellow icon path resolveMythosReckoning permits only Blessed/Cursed, blocks unsupported Monster/Ancient One effects, possessions and investigator-selected multi-Condition ordering. Green13 is an Event after its own icons, not permission to broaden this icon resolver or relabel phase.
- Existing condition_reckoning skill completion applies the supplied atomic reverse only after final failure. It does not provide a forced-result scope across newly introduced nested choices, dice, rerolls or restore. A forced context must implement printed die outcomes for this source, not set every test to failure: zero dice, thresholds, modifiers, optional rerolls and triggered dice need explicit source-backed treatment. Normal later commands must regain ordinary RNG.
- GameRoom maps private descriptors into engine content, retains physical Condition IDs privately, and projects public front kinds. Any new reverse choice/checkpoint must round-trip through engine conversion, JSON and reconnect without exposing hidden copy IDs or unrevealed backs.

## Complete implementation contract
Do not enable only the no-Debt branch or filter the six-copy supply. Implement a source-bound green13 caller plus all reachable Debt reverse effects, or select another complete independent feature. Bind original Mythos identity/cursor, Lead, round, exact held physical Debt and remaining reverse steps. Reject substituted/stale/foreign decisions before effects or RNG. Preserve per-command RNG rollback and do not rerun gain, loss, movement or discard after restoring a pause.

RED/GREEN acceptance must cover new-gain versus existing-copy branches, empty supply, every copy, forced dice and later ordinary dice, applicable prevention/defeat, Item/Ally choices and shortages, nearest-City ties, optional/unavailable Dark Pact, Doom terminal/boundary behavior, exact physical return and JSON/reconnect/owner privacy. Validate ordinary icon behavior separately; this Event does not require enabling every other Condition Reckoning.

Next gameplay candidate is this complete live green13 slice only after its forced-result and copy04 interpretation are resolved from printed/rule sources. This audit itself is complete once reviewed; do not repeat it on unchanged code or add a dormant forced-RNG helper. World Shakes remains independently pending its previously asked project ruling.
