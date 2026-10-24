# Artifact lifecycle contract review

## Intent and scope

Resolve the acquisition-source and conservation contract before adding the first live Artifact discard. This iteration is documentation only; it does not implement or approve the gameplay extension. General08 City/12 Sea remain supported only without held Artifacts. All24 Cthulhu sections are already complete.

## Approaches

1. Remove the possession guard and return discarded cards directly to the deck: rejected, contradicts the single-sided discard rules.
2. Add only a discard array: rejected, current acquisition and physical-source validators would reject or overlook that zone, and Statue rewards would conflate deck and discard acquisition.
3. First record an exact transition/caller contract, then implement one complete live lifecycle slice against it: selected autonomously under the automation's self-approval instruction.

## Deliverable

A source-linked architecture contract distinguishing deck gain, direct discard search gain, and gain after empty-deck recycling; an exhaustive current physical-inventory caller map; concrete future regression cases. No new package, primitive, command, gameplay claim or readiness change. Preserve dirty source files byte-for-byte. No schedule/worktree/push/merge/publish changes.

## Verification

Inspect actual Statue front and canonical descriptor, official Reference Guide Discarding p5 and Gaining Possessions p6, and every engine occurrence of Artifact holdings. One independent clean-context reviewer checks the contract against code and source. Run requested sequential repository and browser checks; report environment failures honestly. Documentation needs source verification, not artificial RED/GREEN software tests.

## Self-review and approval

The source distinction is necessary because the current on-gain descriptor explicitly says `on_gain_from_deck_clues`. The map must include Spell applicability as well as ordinary encounters, actions and acquisition. Current private/public boundaries remain intact. Self-approved for the documentation deliverable only; future gameplay requires its own self-approved design and implementation plan.
