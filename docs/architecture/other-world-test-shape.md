# Other World test instruction shape

The encounter parser rejects unknown keys on printed test nodes instead of silently dropping them. Other World 02 with the Silver Key demonstrated the issue before its first roll; the regression checks rejection without state mutation or RNG. A restored encounter also rejects altered content through its existing checkpoint. The supported optional `diceBonus` field remains valid. No new encounter is admitted.

The parser file already contained unrelated changes. The exact delta for this iteration is stored in `docs/superpowers/patches/2026-11-04-test-shape-instructions.patch` and is **already applied** to the working tree; do not apply it again. This change depends on that dirty foundation. Verification covers the combined workspace rather than the scoped commit alone. Multiplayer tests use canonical server content and do not inject modified content.
