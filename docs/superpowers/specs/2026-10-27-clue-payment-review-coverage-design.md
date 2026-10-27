# Clue payment review coverage

Status: self-reviewed and self-approved under standing automation authorization. Test-only completion of deferred review findings from fa6abb1/2b62e07; no new runtime capability or Silver Key admission.

## Intent and alternatives

Before changing the payment modes, pin the two documented remaining test weaknesses: each sole surviving empty physical Clue zone must disable count-only legacy payment, and successful paid lifecycles must use the same physical catalog from initial roll through payment/finalization. Also cover the earlier review's valid conserved holdings-count change between quote and consume. These are explicit outstanding findings, not another conservation implementation or audit.

Alternatives: defer all coverage to the full Key implementation, or close it in a small independent test commit. Author chooses the latter to distinguish existing guarantees from new Key behavior; cost is delaying the larger feature by this bounded iteration. Do not modify production code merely to manufacture RED.

## Acceptance

- Parameterize reserve, discard, held, board and defeated empty zones with no catalog; each alone must reject the restored paid reroll with CLUE_CONTENT_MISSING, preserve input and leave the next die unconsumed. The existing no-zone legacy success remains its counterpart.
- Quote an affordable ordinary/Norman payment, then legitimately move another canonical Clue from reserve into the payer's holdings and update their count without changing round/version. The new quote is affordable and inventory is valid; the original quote must reject atomically. This distinguishes identity binding from generic conservation rejection.
- Tome action, Condition Reckoning and ordinary acquisition repaired in 2b62e07 use their physical content throughout their complete tested lifecycle. Assert exact discard/held identities and no unintended second payment at finalization where applicable.
- Preserve production code, support counts, old dirty files, secrets and all existing gameplay outcomes. No dependencies, network/protocol/UI changes or schedule changes.

This is coverage of already-implemented behavior, not a new defect claim. Run new assertions on the existing code first; report an immediate pass honestly. Any actual failure requires systematic debugging and behavioral RED before a production fix. Independent fresh-context review once, full sequential lint/typecheck/test/build and serial default/Norman/Spell Playwright remain required. Full checks certify the combined dirty workspace.
