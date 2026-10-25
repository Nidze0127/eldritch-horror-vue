# The World Shakes dependency audit design

## Intent and scope
Finish the source/code investigation requested by the preceding All For Nothing ledger before approving gameplay work. Baseline89f651f, with historical applied dirty index.ts/GameRoom.test.ts prerequisites. Deliver a bounded dependency map and an executable next-iteration contract; no partial Event, package, dormant primitive, readiness promotion or schedule change.

## Approaches and decision
1. Enable only loss/delay: rejected because the printed Expedition search/removal is mandatory.
2. Add a generic boxed-card helper first: rejected because it has no live caller and misses restore/marker behavior.
3. Audit the full caller and physical lifecycle, then implement the complete Event in the next gameplay iteration: selected by author under the user's delegated self-approval. This run closes investigation only; it does not claim gameplay delivery.

## Evidence and deliverable
Visually inspect yellow19 and verify its hash. Read the official Reference Guide for adjacency, Search, Return to Game Box, Expedition marker and empty-deck rules. Trace Expedition setup/validation/draw/discard, room persistence, ordinary Mythos prevention and Mark delay handling. Separate confirmed rules from unresolved all-matches Search interpretation. Record exact source paths and acceptance cases in docs/architecture/world-shakes-dependencies.md.

## Verification and boundaries
Existing Expedition regressions, sequential lint/typecheck/test/build, a real two-peer room smoke and default/Norman/Spell Playwright run serially. No artificial failing test for documentation-only work. One independent fresh-context final reviewer checks scan/rules/code and overclaims; correct substantive documentation errors before committing. Preserve dirty foundation hashes, stage only three newly authored documents. Self-review: each requirement maps to the plan; self-approved for inline execution, without extra approval questions as explicitly authorized.
