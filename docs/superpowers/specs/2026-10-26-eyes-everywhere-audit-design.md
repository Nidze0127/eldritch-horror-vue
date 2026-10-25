# Eyes Everywhere dependency audit

Intent: determine whether yellow09 can be implemented completely using existing live handlers, without widening unsupported Monster rules by accident.

Source: visually inspect `apps/web/public/cards/mythos/mythos_yellow_09.webp`. Each investigator rolls one die: 1–2 loses 2 Health and 2 Sanity; 3–5 suffers a Monster ambush; 6 has no effect.

Approaches considered: enable only loss/no-effect outcomes (rejected: partial printed Event); reuse board spawn/combat as an ambush (rejected: different phase, physical lifecycle and spawn effects); audit exact reusable boundaries first (selected by author under autonomous approval). This iteration delivers documentation, not a partial runtime feature.

Constraints: preserve canonical server state and hidden supply; no packages, worktree, schedule changes, push or merge. Preserve historical dirty originals. Do not infer general ambush rules from named Research ambushes. Missing Agency evidence is a local gate only.

Deliverables: source-backed architecture dependency map, next-step acceptance criteria, self-reviewed execution plan and one fresh-context independent review. Run sequential repository checks and default/Norman/Spell browser configurations. No fabricated RED/GREEN for documentation-only changes; any implementation selected later requires its own source review, specification and real failing tests.

Self-review: scope is a finite new audit of yellow09, not repeated Agency/Artifact work. No gameplay or readiness promotion is authorized by this design. Self-approved per automation instruction.
