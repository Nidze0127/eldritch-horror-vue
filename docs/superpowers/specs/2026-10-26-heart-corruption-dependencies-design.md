# Heart of Corruption dependency audit

## Intent and scope

Identify the next complete, live prerequisite for green05 without enabling a partial Event or choosing a reward from a filtered Artifact deck. This iteration is documentation only. Self-reviewed and self-approved under the automation's explicit authorization; implementation approval is limited to this audit.

## Evidence and approaches

The actual green05 front says the Lead gains one Artifact, then rolls one die; on 1 or 2 loses two Health and two Sanity. A direct Event implementation would encounter nine unsupported printed Artifact abilities. Filtering the draw to supported IDs changes the rule and is rejected. Implementing all nine abilities together spans unrelated combat, movement, encounter, payment and Spell systems. Prefer a bounded next prerequisite: the complete Necronomicon action, backed by the existing Tome action and physical Spell inventory machinery. This audit does not implement or approve that gameplay change.

## Deliverable and constraints

Write an evidence map covering both existing Artifact acquisitions, supply/recycling, all six supportedArtifact callers, the post-gain ordering constraint, and the exact future Necronomicon acceptance boundary. Preserve readiness, Mythos28/51, all24 Cthulhu sections, existing unsupported applicability and historical dirty sources. No new packages, protocol IDs, source code or tests. No artificial runtime RED/GREEN for prose; compare each documentary assertion with actual source and the viewed scans. Run the requested baseline and serial browser checks against the combined workspace and obtain one fresh-context reviewer.
