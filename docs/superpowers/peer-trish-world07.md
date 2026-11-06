# Peer Trish, Sword, Statue and Silver Key in Dreamlands 07

The printed encounter tests Will with one extra die per held Clue, then Strength on success; the resulting Gate closure, Health loss and Delay or Hallucinations remain unchanged. Sword and Statue have no applicable effect in this encounter. The exact-tree guard admits a single living peer Trish only with the validated owner Statue, Sword and Key, and keeps foreign Artifacts and invalid physical sources guarded.

Tests reproduce the previous ENCOUNTER_UNSUPPORTED, then cover peer consent and decline, physical Clue payment, fixed initial dice pool, renewed consent, Gate closure and corrupted checkpoint, Gate, sources and Clue ledger. The two-client test covers private consent, unauthorized response, reconnection and Gate return. Its injected state is a test fixture, not production persistence. Independent review found no actionable defects. The existing limitation when every checkpoint provenance marker is removed remains.

The accompanying patches record only this iteration's already-applied changes to previously dirty files. Do not apply them again. They depend on the existing uncommitted foundation; use `git apply --reverse --check --unidiff-zero` to verify their presence. All verification was run on the combined working tree, not this commit alone.
