# Silver Key Other World encounters

The Other World interpreter supports the Key owner's printed free reroll of one die per test, independently of the shared once-round Clue discount. Both choices can start at zero Clues; paying a physical Clue and declining remain separate choices. `ActiveTest.silverKeyRerollUsed` prevents repeated free use in the same test and resets only when a new authored test begins. The original held-Clue dice bonus does not shrink after payment.

The private Silver Key encounter checkpoint now covers Other World decisions, including dice, consumed sources, queue, Gate/card inventories, content and round usage. Removing the checkpoint, whole test or Key/usage together fails closed. Room restoration uses the same validator; options are sent only to the owner and survive actual reconnect. Draw sealing runs inside the existing random transaction. The owning Other World lifecycle still removes/discards the card once, closes the bound Gate and recycles the physical Gate supply normally.

Admission uses recursive instruction validation, not a card whitelist. Optional negative-Clue costs, ambushes and Item-possession discard remain unsupported with a held Key. Canonical cards 3/9/10/11/14 reject before test RNG or card removal. Ordinary involuntary Clue losses do not consume the discount. Existing unsupported possession, Akachi/Yog-Sothoth and original-pool Trish boundaries remain in force. Acquisition remains closed.

This iteration depends on the pre-existing dirty index.ts and GameRoom.test.ts foundations, including the ordinary encounter implementation. Exact integration deltas are stored as **already-applied** patches in docs/superpowers/patches/2026-10-28-silver-key-other-world-{index,GameRoomTest}.patch; never apply them again. Both pass `git apply --reverse --check --unidiff-zero`. Verification covers the dirty workspace rather than a clean checkout of the scoped commit alone.

Next: implement explicit quoted optional Clue-cost payments as a separate consumer before opening guarded cards; verify nominal versus actual spend and optional-cost continuation checkpoints. No acquisition or general readiness promotion is implied.

Verification: lint/typecheck/build5/5, test8/8 (engine3023, content176, protocol25, server433), focused engine17/17, real two-client reconnect test1/1, Playwright default7/7 Norman4/4 Spell2/2. One independent reviewer found no actionable defects.
