# Silver Key encounter checkpoint evidence

A pending encounter whose restored decision still offers a Silver Key reroll or payment, or whose active test records use of its free reroll, requires the Silver Key checkpoint even if the holder, usage and checkpoint marker were removed. This rejects such inconsistent snapshots before resolving a decision or restoring a room. The existing checkpoint continues to bind the complete pending state and content.

This is a bounded integrity improvement, not proof against arbitrary deletion of every provenance signal. In particular, Other World card 14 with an exhausted discount can offer only Norman's Sanity payment and decline. If the Key, usage, seal and marker are all stripped, the remaining state can be indistinguishable from a legitimate non-Key encounter. Independent review reproduced that case. A broader solution needs a mandatory encounter provenance scheme and an explicit legacy-save migration or fail-closed boundary; do not infer provenance from ordinary option IDs or claim this case is protected.

The room test depends on the existing dirty room-test foundation. Its exact already-applied delta is recorded in `docs/superpowers/patches/2026-10-28-key-checkpoint-evidence-room.patch`; do not apply it again. Verification covers the combined working tree, not a clean checkout of this scoped commit.

## Trust boundary clarification (2026-10-28)

`GameRoom.applyEngineState` is private and its production caller applies an engine command result; the room tests invoke it directly to exercise validation. Reconnection retains the live room state and sends the pending decision again. These tests do not demonstrate restoration of a persisted snapshot: no production snapshot restoration entry point currently exists. An independent review confirmed that checking a previous room seal only for the same state version would protect the test-only invocation and could be bypassed by changing the version, so that experiment was discarded.

A future persistence implementation needs an independently trusted integrity/provenance boundary and an explicit policy for legacy snapshots. A self-contained mutable snapshot cannot prove whether all Key provenance was removed. The existing engine validation still rejects inconsistent snapshots when evidence survives; it does not authenticate arbitrary serialized state.

## Trish-Key provenance evidence (2026-11-06)

A remaining `trish-key:` reroll option or peer consent request/approval now requires the Silver Key encounter checkpoint. The engine rejects a missing seal even if the Key, usage and marker have been removed, while ordinary `trish-clue:` decisions remain valid. This is evidence-based validation, not authentication of arbitrary snapshots; complete removal of all provenance remains indistinguishable from a legitimate non-Key state. The Statue Key-payment evidence is covered by the follow-up below.

The two-client room test exercises private consent and the internal restoration validator, not production persisted-snapshot restoration. The room test file was already dirty; its exact **already-applied** delta is `docs/superpowers/patches/2026-11-06-trish-key-evidence-room.patch`. Never reapply it. Verification covers the combined working tree and depends on that pre-existing foundation.

## Statue Key-payment evidence (2026-11-06)

A pending Statue reaction now requires the Key checkpoint when either its decision retains the exact Silver Key payment option or its queued offer retains the Silver Key payment mode. These signals are checked independently, including before a declined decision mutates state. Ordinary Statue Clue payment does not itself imply Key provenance. This remains bounded validation: removing every provenance signal cannot be detected from a self-contained mutable snapshot. Existing non-Key ambush tests exercise the physical Clue payment; the new negative helper control alone is not a real encounter.

The room test depends on the pre-existing dirty room-test foundation. Its exact already-applied delta is `docs/superpowers/patches/2026-11-06-statue-key-evidence-room.patch`; never reapply it. Checks cover the combined working tree.

## Malformed evidence (2026-11-06)

Pending encounters reject non-array or non-string decision options, sparse options, and non-string peer request or approval evidence before either Trish or Silver Key checkpoint inspection. The seal path also rejects these shapes. This is defensive validation of those fields, not authentication of a snapshot or complete validation of its other fields. Real non-Key peer Trish continuations remain supported.

The room test depends on the pre-existing dirty room-test foundation. Its exact already-applied delta is `docs/superpowers/patches/2026-11-06-malformed-evidence-room.patch`; never reapply it. Checks cover the combined working tree.

## Malformed artifact inventories (2026-11-06)

Pending encounter checkpoint inspection rejects malformed artifact inventories before Key or Trish evidence is read, including sparse and non-string entries. This prevents a malformed Norman inventory from throwing during Trish checkpoint inspection. The room test exercises the internal validation boundary and a live continuation, not persisted restoration. This is not general snapshot validation or authentication; the complete provenance-removal limitation remains.

The room test depends on the existing dirty foundation. Its exact already-applied delta is `docs/superpowers/patches/2026-11-06-malformed-inventory-room.patch`; never reapply it. Checks cover the combined working tree.

Pending encounter evidence validation also rejects a non-array player collection and null, primitive or sparse player entries before inspecting Artifact inventories. This is a narrow readability guard, not general snapshot validation or authentication. A real two-client room test checks atomic rejection and continued play at the internal state boundary; it does not demonstrate persisted restoration. The room test depends on the existing dirty foundation; its exact already-applied delta is `docs/superpowers/patches/2026-11-06-malformed-player-room.patch` and must not be reapplied.
