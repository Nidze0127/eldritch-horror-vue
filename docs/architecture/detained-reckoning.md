# Detained and yellow Reckoning

The verified Detained front has no Reckoning icon. Its movement/action restrictions, encounter-replacement flip and Influence local action remain separate triggers. The existing live yellow icon now preserves Detained without rolling/flipping/discarding it, including when its owner also has one Blessed/Cursed front. Trigger selection no longer depends on the order of private held Condition IDs.

Author viewed canonical copy01 front, SHA256 `e3668dffb01cc8fc2cbba3d75af871f4ff1dc55ed05ecb6fca8594910bc16acb`; content has identical front rules for all three physical copies. Only canonical Detained01–03 with matching kind and unique physical ownership are recognized as nontriggering. Missing/ambiguous/retagged content, duplicate holdings/kinds, or a copy also present in supply/another seat reject before RNG/effects. Other unsupported Conditions and multiple actual Condition triggers still block the entire icon.

Existing Ancient One/Monster/possession preflights and Lead order remain intact. Ongoing sources resolve before actual Condition triggers. Direct `resolveConditionReckoning` for Detained still rejects because there is no printed trigger to execute; no reverse behavior is enabled. No protocol/client/package changes or new readiness claims.

This corrects an already reachable state from Arrests/Research and is a necessary prerequisite for green17 Patrolling the Border. Green17 remains unsupported; Mythos coverage remains27/51. Its full implementation still needs Lead-selected entry delay, Mark's optional delay/Detained reactions, City Observation tests with rerolls/private supply/JSON continuation, source disposal after all seats, and successive Lead choices among three Ongoing cards.

Validation and execution record: docs/superpowers/plans/2026-10-26-detained-reckoning.md. Historical dirty engine index and room test registration remain outside the scoped commit; exact own already-applied patches document this iteration only. Never reapply. Checks cover the combined workspace, not a clean checkout missing historical prerequisites.
