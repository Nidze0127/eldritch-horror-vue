# Other World Delay and Condition shape

The encounter content parser rejects additional fields on Delay and Condition effects instead of silently discarding them. Canonical effects remain supported. This is a defensive validation change for malformed server content, not a claim that any printed card is incorrect or that arbitrary saved snapshots are authenticated. No new card is admitted.

A deterministic engine regression verifies rejection before drawing or rolling with the state unchanged. A two-client room test injects malformed server content and verifies `ENCOUNTER_UNSUPPORTED` and unchanged room state. The existing checkpoint, physical Clue, and Gate lifecycle rules remain in force. Independent review found and verified a fix for an enumerable-property bypass; re-review found no material issues.

The parser and room test already had uncommitted foundations. Their exact deltas for this iteration are recorded as already-applied patches in `docs/superpowers/patches/2026-11-07-condition-delay-{parser,room}.patch`; do not apply them again. They depend on the existing dirty foundation. Verification covers the combined working tree, not the scoped commit alone.
