# Pallid Mask integration audit

## Intent and scope

Determine the complete live prerequisite for admitting Pallid Mask, from its actual front through acquisition, encounter selection, restored continuation and client controls. This iteration delivers an evidence-backed integration map, not gameplay support. The previous physical Monster-return implementation is complete and must not be repeated.

## Source and constraints

Author visually inspected apps/web/public/cards/artifacts/pallid_mask.webp, SHA256 E631FD219D4F746E9D6C5075E4D63C5F780B1EBAE119EEB2CD7069C052D7A568. Its sole printed ability allows choosing an encounter during the Encounter Phase as though no Monsters were on the holder's space. The canonical transcription agrees. It is an Item, Magical; no cost, action, exhaustion or once-round restriction is printed.

Server owns eligibility and random results. Do not delete, relocate, defeat or mark Monsters fought to simulate the choice. Do not extend the ability to another investigator or to encounter-generated ambushes. A scan-backed passive is different from an acquisition-only whitelist. Existing unrelated possession/rule guards remain independent.

## Approaches and decision

1. Whitelist the ID in supportedArtifact and remove the initial Monster guard: rejected. Other World and restored possession guards still reject it; UI still hides choices.
2. Implement one encounter family and announce Artifact support: rejected. The printed ability is not limited to that family.
3. Audit the complete selection and continuation surface before a single full passive slice: selected by the author under the user's autonomous-iteration authorization. The output must name concrete code boundaries and future regression assertions, with no inflated coverage claims.

## Deliverables and acceptance

Create docs/architecture/pallid-mask-dependencies.md and an execution journal. Inspect all six supportedArtifact callers, the separate encounter/Other World/Spell boundaries, board combat completion and public controls. Identify a complete next implementation slice and what remains unchanged. Keep runtime files, dependency manifests and historical dirty foundations byte-identical. Run sequential lint, typecheck, test, build, a fresh real multiplayer suite, and default/Norman/Spell Playwright configurations. One final reviewer gets a clean context. Commit only the three new documents and update automation memory.

## Non-goals

No gameplay implementation, new packages, general Artifact random rewards, Flute/Monster reaction support, casting expansion, source-search repetition, worktree, push, merge, publication or schedule changes. Artifacts remain 6/14; Mythos 28/51 and Cthulhu 24/24.

## Self-review and approval

Self-reviewed and independently checked against the inspected code: explicit docs-only scope, concrete source and acceptance evidence, no unsupported runtime claim. Self-approved by the author as requested by the automation; no intermediate user approval required. Runtime RED/GREEN is inapplicable to this documentary audit; source assertions and independent review verify the document instead.
