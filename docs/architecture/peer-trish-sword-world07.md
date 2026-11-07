# Dreamlands 07: peer Trish with Sword and Silver Key

The exact verified Dreamlands 07 tree admits a unique colocated peer Trish with the Key owner holding a unique Sword, without requiring Grotesque Statue. Sword does not apply to either ordinary test. Self Trish and Norman with peer Trish without Statue remain guarded; other Artifact, source, content, Gate and checkpoint restrictions remain in force.

Engine tests cover consent and refusal, physical Clue payment, fixed initial Clue bonus, renewed consent, Gate/card lifecycle, Health/Delay and Hallucinations outcomes, and invalid sources and restored state. A two-client room test exercises private consent, unauthorized commands and reconnection; its injected fixture is not production persisted-snapshot restoration. Complete removal of all checkpoint provenance remains the limitation documented in `silver-key-checkpoint-evidence.md`.

This iteration depends on the pre-existing dirty engine and room-test foundations. Its exact **already-applied** changes are `docs/superpowers/patches/2026-11-07-peer-sword-world07-{index,room}.patch`; do not reapply them. Both pass reverse check with `--unidiff-zero`. Checks cover the combined working tree, not a standalone checkout of this commit.
