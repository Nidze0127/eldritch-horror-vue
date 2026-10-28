# Norman and Silver Key Other World optional payment

The checkpoint-backed Other World optional Clue cost offers Norman's once-round Sanity substitution, the Silver Key discount, and their combination where each is applicable. Paying Sanity alone preserves the Key; the combined mode requires at least two nominal Clues. The consumer re-quotes before spending and emits SANITY_SPENT_FOR_CLUE_PAYMENT for actual Sanity payment. Canonical card 14 is tested through Gate closure and card discard. Mixed costs and ordinary optional payments remain outside this slice.

This delivery depends on the existing uncommitted engine foundation. The exact already-applied changes are recorded in 2026-10-28-norman-world-cost-index.patch and 2026-10-28-norman-world-cost-support.patch; do not apply them again. Both pass git apply --reverse --check. Verification covers the combined working tree, not the scoped commit alone.

Verification: focused engine 3/3; full lint and typecheck 5/5; test 8/8 (server 436 passing, including two-peer Other World); build 5/5; Playwright default 7/7, Norman 4/4, Spell 2/2. Previous full-suite ordinary encounter timeout did not reproduce in the final run; its cause remains undetermined. Independent review identified the missing Sanity event and lifecycle test, both added.
