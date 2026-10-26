# Sword of Saint Jerome dependency audit

## Purpose and scope

Produce a source-checked map for the next complete Artifact implementation, following completed Pallid Mask support. This iteration changes documentation only. Sword remains unsupported; Artifacts remain 7/14, Mythos 28/51, Cthulhu 24/24. Heart of Corruption remains closed.

Alternatives considered: admit Sword's ID now (rejected: both printed effects would be missing); implement only the board combat bonus (rejected: named ambush and recovery would be incomplete); first audit both executable combat paths and continuation boundaries (selected). No new generic reaction framework, package, command, worktree or reward filtering.

## Deliverable

Read the actual Sword front and canonical content, identify existing highest-Item-bonus calculation, map board combat and expanded named ambush tests/results, restored source validation, physical acquisition and non-combat applicability. Record a concrete full-slice RED/GREEN matrix and distinguish existing mechanisms from missing callers. Do not invent source-backed timing for simultaneous defeat: the implementation design must resolve that against the local rules before changing behavior.

Preserve all historical dirty source files byte-for-byte. Only three new audit/spec/plan documents may be committed. Run sequential lint/typecheck/test/build, actual two-peer tests, then default/Norman/Spell browser configurations serially. One independent reviewer checks the audit against actual code and image. Record limitations and next step.

Self-review/self-approval, 2026-10-26: scope is a dependency audit, not an implementation claim. User authorizes self-approval and current-directory inline execution. Completion means the map and verification are complete; it does not mean Sword is executable.
