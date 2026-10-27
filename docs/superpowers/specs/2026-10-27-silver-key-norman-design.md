# Silver Key source and Norman payment runtime

Status: self-reviewed and self-approved. Implements the first bounded runtime slice of the settled Silver Key payment contract, not another audit or ordinary-payment extraction.

The complete contract remains `2026-10-27-silver-key-payment-contract-design.md`. Implement the actual optional discount in Norman's authoritative investigator action, including combination with his Sanity substitution. Keep acquisition unsupported until shared rerolls, Statue, Nightmares, group consent and Other World rerolls are complete. This deliberately permits tests/server-owned fixtures to exercise a held Key before acquisition admission; it does not claim normal games can acquire the card yet.

## Approaches and decision

Considered full cross-caller admission now, a dormant source helper, and source/usage integrated with the existing action command. Choose the third: it delivers executable discount behavior with a small transactional boundary, while preserving every unsupported interaction guard. The cost of this author-selected staging is that other callers must integrate before acquisition becomes available. No additional audit/design-only iteration or package.

## Behavior

The printed scan `apps/web/public/cards/artifacts/the_silver_key.webp` was viewed again: Item/Magical, optional once-round one-Clue discount, plus independent Other World reroll. Canonical content gains the exact descriptor from the settled contract, without changing supportedArtifact or readiness.

`USE_INVESTIGATOR_ACTION.useSilverKey` is an optional strict boolean, default false. Norman can explicitly pay 2 Clues, 1 Clue + 1 Sanity, 1 Clue + Key, or 0 Clues + 1 Sanity + Key. Discount is applied first. A one-unit cost cannot use both substitutes. Other investigators reject this field, including false, as they reject other Norman-only fields.

Extend the used clue-payment quote/consume boundary with two Key modes. Bind exact Key definition/effect/traits, entire conserved Artifact inventory (including defeated sheets and absence), holder, versioned private round usage and current round, plus existing held Clue IDs and actual costs. Requote before any resource mutation. Quotes remain private transient consistency data, never authenticated client input. Do not opportunistically initialize missing usage on a payment or reset the effect on ownership changes. New games initialize schemaVersion=1 and round; actual next-round transitions update round and clear only discount usage. The extra stored round is an explicit refinement of the prior contract: it detects stale/future round state even while discount is unused. Per-test state/bindings belong to the later test lifecycle slice, not this action without a checkpoint.

Reject absent/duplicate/substituted Key, malformed/extra descriptor keys or traits, missing/stale/extra-key usage, a colleague's source, malformed Clue inventory even at zero cost and stale quotes before RNG. Retain actual action/Monster/Gate restrictions, pure engine, random transaction rollback, physical Clue movements and existing Norman usage. Failed shuffle spends neither ability. Emit exactly one public ARTIFACT_CLUE_DISCOUNT_USED event with nominal/actual cost, no private IDs; action aggregate reports actual costs. Existing ordinary modes leave Key usage untouched.

The UI offers an explicit Key checkbox when Norman holds it, adjusts displayed Clue costs and sends the optional intent only when selected. Server remains authoritative for private usage availability; no private usage is exposed. Existing Norman controls and labels remain unchanged with no Key selected.

## Acceptance

Behavioral RED before implementation: all four prices, zero-token conservation, explicit non-use, once-round across JSON restore and actual round reset, absent/moved/duplicate source, invalid descriptor/usage/round, stale quote physical source, insufficient Sanity and rollback. Protocol accepts booleans and rejects nonbooleans/extra fields. Actual two-client room tests exercise both discounted prices, wrong actor/malformed input, restored private usage and public omission. Run sequential lint/typecheck/test/build and default/Norman/Spell Playwright configs. One final independent clean-context reviewer; reproduce material findings as RED and fix. Commit clean/new own files, only an exact already-applied patch for initially dirty index.ts, reverse-check it, preserve all historical foundations.
