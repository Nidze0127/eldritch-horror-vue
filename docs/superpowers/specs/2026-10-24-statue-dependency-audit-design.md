# Grotesque Statue dependency audit

## Intent and scope

Establish the actual prerequisite for the last Cthulhu Research section before enabling an Artifact whose printed effects cross multiple engine continuations. This iteration delivers a source-backed dependency audit, not executable Statue support. Cthulhu remains 23/24. The user delegated scope selection, self-review and self-approval; no further approval is required for this audit.

## Evidence and constraints

Read AGENTS.md, CODEX.md, automation memory, current dirty diff, recent commits, Artifact search/Ruby/Research status and the existing Asset prevention rule notes. Visually inspect the actual Statue crop and trace every `supportedArtifact` use, both `ARTIFACT_GAINED` emission sites, physical Clue gain, ordinary damage and explicit Sanity costs. Record actual installed versions. Do not change packages, production behavior, existing dirty source, supported IDs, readiness, schedules or remote state.

## Approaches

1. Admit Statue and add five Clues: rejected because it silently omits printed prevention.
2. Extend only encounter `damage_reaction`: rejected as a complete prerequisite because Mythos ordinary losses bypass that queue. Ambush Artifact guards remain deliberate boundaries; ordinary board combat currently guards Assets only and must also be accounted for before Statue admission.
3. Finish a bounded dependency audit and write a concrete implementation contract covering acquisition and the reachable loss continuations: selected by the agent. It provides no gameplay expansion; its value is avoiding an incomplete whitelist or an unused primitive.

## Deliverables and acceptance

- `docs/architecture/statue-dependencies.md`: verified printed text, acquisition and support-call matrix, ordinary-loss/cost distinctions, restoration risks, concrete next implementation slice and regression requirements.
- An execution ledger under `docs/superpowers/plans/`, including independent fresh-context review and fresh verification results. Clearly distinguish observed code from proposed architecture.
- Preserve pre-existing dirty files byte-for-byte. Commit only this iteration's new documents. No source patch is necessary because no source is edited.

No RED/GREEN claim is appropriate for documentation-only work. Existing tests may substantiate current behavior but do not demonstrate implementation of Statue. Future behavior changes still require RED/GREEN, real multiplayer and browser checks.

## Self-review and approval

Self-reviewed and approved under the user's explicit delegation. All acceptance criteria are documentation/audit criteria; the future gameplay implementation is explicitly outside this audit's completion claim. This is a scoped investigation iteration, not completion of the user's ongoing project objective.
