# Silver Key Other World execution

Goal: complete the printed per-test free reroll and shared round discount for structurally supported Other World encounters.
Architecture: reuse the owning Gate/card lifecycle, shared payment ledger and private encounter checkpoint; add a per-test consumed flag. No broad whitelist. Server authority and hidden continuation remain unchanged.
Source: packages/content/src/artifacts.ts records the scan-linked printed rule: once per round spend one fewer Clue; reroll one die during an Other World test. Canonical card 2 (The Future) supplies consecutive tests and Gate closure between them.
Ruling: execute inline without additional design questions, as explicitly requested by the automation. Existing ordinary encounter design and lifecycle audit supply the architecture. Optional negative-Clue costs, ambush and Item-possession discard stay recursively rejected; involuntary losses are not payments. Trish original-pool guard is retained. No dependency or Colyseus API changes (installed 0.18.5).

- [x] RED: canonical card 2 with zero Clues fails ENCOUNTER_UNSUPPORTED before implementation.
- [x] GREEN: separate per-test and per-round choices, original Gate recycling, exactly-once encounter discard.
- [x] Restore corruption, ownership, paid Clues, decline and nested-cost exclusion regressions.
- [x] Real multiplayer restore/reconnect and privacy; full sequential checks and default/Norman/Spell browsers.
- [x] Independent review, fixes and exact applied patch reverse check. Scoped commit authorized and prepared after final browser verification.

Changed files: engine index integration (dirty foundation; commit only exact applied patch), silver-key-encounter checkpoint, protocol ActiveTest flag, new focused engine and multiplayer tests. Preserve all prior changes. Verification applies to the current dirty workspace, not a standalone clean checkout.

Independent review: fresh reviewer found no actionable defects; original 16 focused tests passed independently. Added card7 original held-Clue pool coverage; all17 now pass. Full tests: engine3023, server433; content176 and protocol25. Root lint/typecheck5/5 and test8/8; build5/5. Launcher requires .superpowers in PATH for Turbo children to avoid global pnpm registry resolution. Initial full server attempt stalled after accidental UTF-8 corruption in three existing test strings; restored exact baseline strings, both patch reverse-checks pass, repeated full suite succeeded. No production scope change.

Final browser verification: default7/7, Norman4/4, Spell2/2. Both exact applied integration patches reverse-check successfully. No push, merge, publication or schedule changes; existing ACTIVE 20-minute interval retained.
