# Silver Key encounter queue readability

The Silver Key checkpoint examines queued Statue payment offers before resolving a command or applying an engine state to a room. A missing or non-array queue, a null or sparse queue entry, and a Statue offer with a non-array `paymentModes` are rejected instead of throwing during that examination. The same guard applies when sealing a successful result. The engine test checks rejection without state mutation or random draws; the two-client room test checks atomic rejection by the internal `applyEngineState` boundary and that the live encounter can continue.

This is a narrow readability guard, not complete validation or authentication of arbitrary snapshots. Room reconnection retains a live room; this test does not establish production persisted-snapshot restoration. The pre-existing limitation when all Key provenance is removed remains documented in `silver-key-checkpoint-evidence.md`.

The room test was already dirty. Its exact **already-applied** delta is `docs/superpowers/patches/2026-11-06-malformed-key-queue-room.patch`; never apply it again. This change depends on the existing dirty foundation, and verification covers the combined working tree rather than an isolated checkout.
