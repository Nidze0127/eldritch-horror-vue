# The Silver Key dependency audit design

Status: self-reviewed and self-approved under the automation authorization; documentation-only.

## Goal and approach

Identify the complete necessary prerequisites for both printed Silver Key abilities against the actual scan and current code after Glass runtime 9f29075. Produce an actionable source/caller map, without admitting the Artifact or creating unused primitives.

Approaches considered: ID-only admission is incomplete; implementing only Other World rerolls silently omits the global payment ability; a bounded dependency audit is selected because payment touches several independently serialized lifecycles. This audit is the deliverable, not a runtime implementation plan.

## Contract

Create only this spec, the matching plan/ledger, and docs/architecture/silver-key-dependencies.md. Visually inspect the front and record its hash. Enumerate executable Clue payments separately from discard/loss/transfer; inspect all six supportedArtifact call sites and independent possession gates, initial tests, rerolls, physical supply, once-round reset and restored continuations. Record future behavioral and actual two-client acceptance requirements. Keep current admission 11/14, Mythos28/51, Cthulhu24/24 and readiness unchanged.

No source, dependency, protocol, UI, schedule, push, merge or publish changes. Preserve dirty originals byte-for-byte and commit only the three new documents. Do not fabricate a RED/GREEN cycle for documentation; future runtime starts with failing behavioral tests. Run sequential lint/typecheck/test/build, actual multiplayer regressions, then serial default/Norman/Spell Playwright. One independent clean-context reviewer checks scan/source coverage read-only.

## Self-review

The scan and code can establish the missing dependencies without guessing payment stacking or legacy save semantics. Future design must resolve those choices with rule evidence and explicit tests before support is claimed. Scope and completion conditions are concrete and self-approved.
