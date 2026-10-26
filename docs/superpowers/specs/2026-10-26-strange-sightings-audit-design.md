# Strange Sightings lifecycle dependency audit

## Intent and scope
Identify the complete, live prerequisite for the first Ongoing Mythos card, using the actual green10 front and existing engine/server/client flow. This iteration produces a source-backed dependency contract, not executable card support. No readiness or typed-card count changes.

## Evidence
Author viewed `apps/web/public/cards/mythos/mythos_green_10.webp`: investigators cannot perform Rest actions; its Reckoning discards this card. SHA256: `84a2761fb1af22857048c1b76c8302fea39649e0121e97d152bd2f54c99bbe35`.

The publisher-authored Reference Guide, printed pages 9 and 16, locally available at `.superpowers/rally-search/reference.pdf`, places Ongoing cards in play after their text step. They remain until discarded. Reckoning order is Monsters, Ancient One, Mythos in play, then investigator possessions/Conditions. A corner reminder does not itself trigger Reckoning. Mythos discards never recycle into the Mythos deck. The PDF is existing local reference material and must not be committed.

## Approaches and decision
1. Add a global Rest boolean: cheap but loses source identity, removal timing and reconnect provenance; rejected.
2. Admit green10 through the existing Event finisher: loses the card when the current-card slot clears and has no in-play Reckoning stage; rejected.
3. Add a complete sourced Ongoing lifecycle, including activation, persistent public identity, restriction and Reckoning disposal: required future gameplay approach.

This run audits approach 3 before implementation because neither the public state nor the current Reckoning flow represents that lifecycle. It does not install an unused flag or promote a partially supported card. Self-review and self-approval are delegated by the automation request; no human approval is inferred for unresolved rules outside this scope.

## Deliverables and constraints
Architecture dependency map, exact source pointers, and an executable next-iteration acceptance contract. Preserve historical dirty sources byte-for-byte. No packages, worktrees, network commands, publication, push, merge or schedule changes. One independent reviewer with clean context. Run required sequential baseline and browser checks on the combined workspace; distinguish cached results and fresh tests. Documentation work needs no artificial gameplay RED/GREEN.

## Self-review
Scope and support boundary explicit; scan and printed timing agree; disposal cannot erase the newly revealed yellow card; no reliance on absent Mythos discard state; all public identity conversion boundaries included. Approved for audit execution only.
