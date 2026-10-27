# Silver Key shared encounter lifecycle audit

## Intent and scope

Resolve the next-step uncertainty left by 95ce422 by tracing the actual shared Location/Research/Other World instruction interpreter. Deliver an evidence-backed implementation boundary, not another payment contract or runtime admission. Existing payment contract remains authoritative. No gameplay, package, protocol, supported-card count or readiness change belongs to this audit.

## Approaches

1. Add another continuation to the shared reroll allowlist. Rejected: zero-Clue initial tests never reach that allowlist; it also omits non-test payments and trusted queue changes.
2. Implement every remaining Key ability together. Rejected for this iteration: independent Other World per-test use, encounter payments and possession admission have different lifecycles.
3. Trace the shared interpreter, distinguish live paths from exported helpers, and specify a bounded next consumer with explicit retained guards. Selected and self-approved under automation authorization.

## Audit acceptance

- Identify initial checkpoint creation, option regeneration, payment, test finalization, physical card removal and trusted Item discard from code.
- Check whether Condition Reckoning tests are actually reachable from the live yellow icon before proposing a guard or integration.
- Identify additional modeled payment paths without claiming an unverified printed card is executable.
- Record where existing private bindings do and do not supply Key source validation. Do not invent authentication guarantees.
- One clean-context final reviewer; sequential standard checks and default/Norman/Spell browsers; preserve dirty foundations; commit only new audit documents.

## Non-goals and execution ruling

No new raw helper, package, whitelist or test that merely mirrors unchanged implementation. RED/GREEN applies to future runtime implementation; this documentation-only audit introduces no rule to implement or regression to repair. This is an explicit scope ruling, not a claim of passing new gameplay tests. Do not modify a closed internal helper simply because it can be called in isolation.

Self-review: all acceptance items have concrete source evidence in the companion architecture note. Self-approval covers the audit tasks only; the proposed next runtime slice still needs its own written spec/plan and RED/GREEN execution.
