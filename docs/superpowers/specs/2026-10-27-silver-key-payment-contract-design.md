# The Silver Key: payment and reroll implementation contract

Status: design prerequisite, self-reviewed and self-approved for this documentation iteration. Runtime remains unimplemented and Silver Key unsupported. This resolves the choices deliberately left open by dependency audit 288ad22; it is not another inventory audit or a claim of card admission. Baseline is 288ad22 plus the existing dirty prerequisites. Implementation must begin with behavioral RED, not with adding the ID to supportedArtifact.

## Intent, scope and approaches

Both printed abilities must work across the current executable payment lifecycles before acquisition admission. No new package, Spell family, awakening support, unrestricted possession framework or readiness promotion. Preserve authoritative commands, private physical components and existing unsupported interactions. This run delivers the decisions and acceptance contract; the next runtime iteration writes its task-level plan from this contract and implements it. This separation is a deliberate author's scope choice: owner consent for group payments and cross-caller restoration must be settled before code changes.

Considered: (1) one free Other World option alone, which omits the global discount; (2) generic replacement-effect middleware, which would expand unrelated rule families; (3) one source-aware Clue payment capability consumed immediately by the five existing lifecycles, plus a distinct per-test reroll capability. Choose (3). Neither helper is an unused exported primitive, and neither ability substitutes for the other.

Author re-viewed apps/web/public/cards/artifacts/the_silver_key.webp, SHA256 01E95C437FA0FBF9438F7E1BD79E57C6278883BB67CF13892B5156B97ACFB08E. Exact canonical identity artifact_the_silver_key, Item/Magical. There is no action, on-gain reward, discard cost, or teammate aura.

## Rule basis and explicit implementation decisions

The [official Reference Guide](https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf), printed pp3/9/11/13, separates Clue payments from losses, limits an unbounded possession effect to one use per trigger, permits different reroll effects on a test, and describes Norman and Trish. The [official FAQ](https://images-cdn.fantasyflightgames.com/filer_public/6d/33/6d33e762-f0e4-4f51-89b6-88e3354634cc/eh_errata__faq_2017-08-11.pdf), printed pp3/4, confirms optional choices and gives Ursula's analogous token discount a zero-cost outcome. That analogy supports the following zero-cost decision; it is not a Silver-Key-specific published ruling. Group allocation and the software consent protocol below are author's implementation decisions, not attributed FAQ answers.

- **Discount:** for a positive nominal Clue cost N, explicitly chosen Silver Key use reduces it to N-1, floor zero. It can make a one-Clue effect available with zero held Clues. Never consume it for an already-zero cost, offer it during setup, or apply it to loss, discard, transfer or gain. Validate physical inventory even when the actual payment is zero.
- **Independence:** one discount per physical Key per round, across all callers and owners; the Other World free reroll is once per test and consumes no discount. Each subsequent test has its own free reroll. A Clue-paid reroll discounted to zero and the printed free reroll remain separate selectable options. The same die may be rerolled by distinct effects; using either does not re-enable that effect.
- **Norman order:** apply discount to the Clue cost first, then optionally substitute one remaining Clue with Norman's existing one-Sanity cost. For Norman's two-Clue action the choices are (2 Clues), (1 Clue + 1 Sanity), (1 Clue + Key), (0 Clues + 1 Sanity + Key). For a nominal one-Clue payment, Key and Norman are alternatives; never consume both for a single unit. Preserve existing Norman timing restrictions on test contexts and Sanity >=2 payment rule. Expanding Norman to new contexts is out of scope.
- **Trish:** her two-die Clue-reroll interaction is not currently executable. Retain existing guards; add a narrow Silver-Key-holder test guard when a living Trish shares the tester's space, the pool has at least two dice and a Clue-reroll payment (ordinary or discounted) is available. Reject before initial RNG and on restoration. Do not decide whether zero-cost payments trigger Trish, silently provide only one die, or broaden the guard to unrelated players/tests. The printed Other World free reroll is not a Clue payment. One-die tests remain possible. Full Trish support requires a separate implementation.

## Representation and immediate consumers

Add one exact descriptor to the engine and canonical content: `{ type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 }`. Require exactly these keys/values, exactly Item/Magical traits without duplicates, one definition/effect and one conserved physical card. Reject malformed definitions even when the Key is absent from the tester's holdings but present in a production catalog. No title checks.

Put source, usage and payment quoting in packages/engine/src/silver-key.ts; use existing artifact-lifecycle.ts and statue.ts physical validators rather than a new component inventory. Internal interfaces for the subsequent runtime plan:

```ts
type CluePaymentMode = "clues" | "silver-key" | "norman" | "silver-key-norman";
interface CluePaymentQuote {
  playerId: string;
  nominalClues: number;
  cluesSpent: number;
  sanitySpent: 0 | 1;
  silverKeyUsed: boolean;
}
// undefined means unavailable; these functions do not mutate or consume RNG.
quoteCluePayment(state: GameState, playerId: string, nominalClues: number,
  mode: CluePaymentMode, content: GameContent): CluePaymentQuote | undefined;
// Caller supplies an atomic clone and a previously validated lifecycle.
// Re-quote and compare before mutation. Return undefined on failure.
consumeCluePayment(state: GameState, quote: CluePaymentQuote,
  content: GameContent): GameEvent[] | undefined;
canUseSilverKeyOtherWorldReroll(state: GameState, test: ActiveTest,
  content: GameContent): boolean;
```

Quotes do not grant Norman eligibility in a caller that does not already support it; that caller filters modes before quoting. Do not accept a client-supplied quote, cost or owner. Commit validates source/usage and exact real Clues, decrements the public count by cluesSpent, moves only those private token IDs, spends Norman Sanity through its existing helper, then marks Key use. Zero-Clue payment moves no token. Reject atomically on source failure or subsequent invalid RNG; no partial usage/event publication.

Use existing events for actual nonzero token/Sanity spending. Add a strict protocol event `{ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId, artifactId: "artifact_the_silver_key", nominalClues, cluesSpent }`; no physical token IDs. Emit it once on successful discounted payment; do not emit CLUE_SPENT_FOR_REROLL or a one-Clue discard event for zero tokens. Existing aggregate action/group events must report actual cluesSpent and sanitySpent. A Key free reroll uses TEST_DIE_REROLLED and no payment event; the owner-visible resolved option identifies the source without a new event.

## Five payment lifecycles

1. **Shared test rerolls:** keep `die-N` paid options and existing Norman/Asset options. Add `silver-key-discount:N` for the discounted nominal one-Clue payment in every currently executable shared test context; add `silver-key-reroll:N` only for the separate Other World effect. Choices are optional, one per command, with the existing empty selection finalizing the test. Availability must participate in initial checkpoint creation, not just createTestRerollDecision, including zero-Clue Acquire Assets/Spell/Tome/Puzzle Box/Mythos/encounter tests. Retain independent source guards for each context. Recompute successes through countActiveTestSuccesses, preserving Blessed/Cursed and Glass weighting. Discount does not alter the pool, success threshold or action completion.

2. **Statue prevention:** keep paid Statue and decline; add discounted Statue acceptance only when its owner has the unique Key and both round abilities are unused. Zero Clues must still produce the reaction. Extend the offered private source with the selected payment mode, and regenerate exact options/labels on restore. Re-quote before consumePrevention, consume both ledgers only on acceptance, prevent the original Sanity loss once. Covers ordinary encounter, board Horror and every existing Mythos caller; do not reinterpret Sanity spends as loss. Do not add Norman substitution to Statue in this slice.

3. **Norman action:** extend USE_INVESTIGATOR_ACTION with optional strict boolean useSilverKey, default false. Existing useSanity remains independent; together select the four exact choices above. Server derives actor, nominal cost and actual quote. UI exposes an explicit discount toggle only when applicable, alongside the existing Sanity choice; no automatic consumption. Preserve Monster/Gate checks, shuffle transaction, action limits and actual payment events. Unknown properties/nonbooleans reject at protocol boundary; useSilverKey=true on another investigator's action rejects before effects rather than being ignored.

4. **Haunting Nightmares:** add `pay-silver-key` alongside pay-clue/pay-norman/skip. Nominal cost one; no combined Norman-Key option. Zero Clues can now avoid the loss/Madness branch once per round. Binding includes current seat, regenerated payment choices and Key source/usage. A decline or later invalid transition consumes nothing; existing loss and Madness/seat completion remain exactly once.

5. **All For Nothing:** retain the existing printed-event lifecycle, including its no-solved-Mystery branch. Nominal group payment remains ceil(total seats/2). Generate one additional `silver-key:<holderId>` payment unit for the living unique Key holder with unused discount, including zero held Clues. The unit represents that holder reducing their contribution by one; it does not reduce another investigator's payment or create a token. Lead selects exactly the nominal number of units from real Clues, existing Norman substitution and this unit, OR one solved Mystery. Never select more than one unit from the Key; combined Key/Norman use can cover two distinct nominal units, not one.

   If the selected Key holder is Lead, selecting the unit is explicit consent. Otherwise store the exact proposed plan privately and ask that holder an owner-only accept/decline decision BEFORE any payment, Sanity cost, usage mark or shuffle. Acceptance revalidates the entire proposed allocation and commits all contributors atomically. Decline consumes nothing and returns a regenerated Lead choice with the Key unit unavailable for this Event (private declined-holder marker). Ordinary payment and return-Mystery options remain; do not auto-return a Mystery or choose payment on behalf of the holder. PendingDecision min/max for confirmation is 1/1. Add an explicit `mythos_all_for_nothing_key_consent` continuation to the runtime schema and authoritative dispatch; Lead selection remains its existing continuation. Never parse arbitrary player IDs by splitting delimiters; use regenerated exact IDs. No colleague can answer the confirmation; reconnect preserves seat ownership. Snapshot includes proposal, stage and declined marker so restore cannot skip consent or replay payment. Clue recycle remains valid when the discounted allocation discards zero tokens.

## Other World scope and possession boundaries

The free effect requires the active test's original sourceEncounterDeck=other_world, matching pendingLocationEncounter owner/card/Gate/location and a reachable bound test node. It applies to each ordinary test in that authored encounter, including later branch tests. Standalone board Combat/Research/Location/Spell/Tome/Action tests are ineligible even on a Gate. Fixed non-test rolls are ineligible.

Nested ambushes while holding Key remain explicitly unsupported in this slice: reject recursively before encounter effects/RNG and after restore, rather than guess whether the nested Combat counts as Other World. This restriction does not remove existing supported ambushes when Key is absent. Global discount still works for ordinary supported non-Other-World encounter test payments. Keep other existing nested Item-discard/ambush, unsupported Asset/Spell, Akachi/Yog and awakening guards. This is a bounded card implementation, not unrestricted encounter support.

Allow exact valid Key co-possession with Glass for Feed the Mind shared payments, preserving Glass trusted progression, weighted counts and own-Spell prevention. Allow it with Statue for the explicit payment integration, and with Gate Box for the existing Other World pool/closure reward. Preserve existing unsupported pairs not made executable here (for example Statue ordinary-loss reactions during Spell casting). Do not remove a broader possession guard by labeling the global discount irrelevant.

Trusted Other World Item-possession discard may remove the Key: validate the input binding first, apply the authorized discard, retain its consumed round/test usage and reseal the successful result. Future options omit the now-absent Key. Do not keep a stale reroll option or re-enable the discount if it is later reacquired that round. Existing `discard_item_assets` nodes remain Asset-only; an Artifact's Item trait never changes its card type. Unsupported Artifact trading stays unsupported; if a future legitimate ownership transition is added, usage follows the physical card.

## Private usage, source and restoration contract

Add versioned private Key state initialized for new production games, including when the Key is in the deck: schemaVersion=1, discountUsedRound optional, activeTestUsage optional `{ testId, used: boolean }`, and a pending binding when a test/payment/consent checkpoint exists. A fresh test initializes its own used=false; only successful free-reroll consumption sets true. Changing an offered option or paying a Clue does not reset it. Round advance clears only round discount at the established reset boundaries; it must not refresh a still-active test or allow an action out of phase. A successful finalization retires activeTestUsage. Reject extra keys, stale/future rounds, duplicate/inconsistent usage and mismatched test IDs.

Use a deterministic private version-1 consistency tuple, not an authentication token. Bind exact definition/traits, physical presence AND absence in deck/discard/living/defeated holdings, holder status, round/usage, active test ID/owner/source/dice/threshold/successes, original encounter node/cursor/Gate, payment nominal cost/modes, actual quoted resources, continuation/stage/decision identity/options, and group proposal/consent/decline state. Compose with existing Glass, Gate Box and caller bindings; do not replace their checks. Include relevant Clue count/held IDs and Norman availability for offered payments. Avoid binding unrelated deck order or unrelated player resources except group payment participants.

Validate all applicable bindings before external continuation, effects and RNG, even for an empty selection/decline. Reseal only a successful trusted transition, after all existing validators pass; never recompute an invalid restored tuple into a valid one. Cover snapshots/working-copy clones so nested private state is not shared with the input. Two identical copies of mutable state and its serialized binding can establish consistency, not cryptographic authenticity; server-owned persistence is the trust boundary.

Production pending saves containing the Key definition but missing version/binding fail closed with the caller's existing content/source error. No automatic grant of an unused discount or free reroll on restore. Minimal custom catalogs with no Key definition AND no physical Key may retain legacy behavior. A production quiescent legacy state may initialize only at an explicit trusted game-load migration, never opportunistically in RESOLVE_DECISION; migration is out of this slice, so fail closed where state is missing. New-game setup supplies it before any checkpoint. No private usage, binding, deck order, proposal token identities or private physical Clue IDs enter public snapshots; only the existing visible holdings/counts, owner options and public events do.

## Admission and behavioral acceptance

Only after all five callers and free reroll tests pass, admit exact descriptor/physical Key at all six supportedArtifact callers and independent encounter/OtherWorld/Spell gates. It is passive and never authorizes Ruby/Tome actions. Reuse both conserved gain paths, named search/post-search shuffle including unavailable copies and random Puzzle Box/recycle behavior; no on-gain effect and no filtering unsupported draws. On actual supported acquisition Artifacts may advance from11/14 to12/14; Mythos28/51, Cthulhu24/24 and readiness stay unchanged. This design iteration changes none of those counts.

Required runtime acceptance fixtures (all start behavioral RED, then GREEN):

| Family | Concrete assertions |
| --- | --- |
| Payment quote/commit | Nominal1 with0Clues/Key =>0actual; nominal2 =>1actual; explicit ordinary payment keeps discount; zero nominal rejects Key; physical mismatch rejects even at0cost; negative/NaN/fractional costs reject. |
| Shared rerolls | Key discount works in every active-test continuation currently using Clue payments, including condition Action/Reckoning and each Mythos continuation; initial zero-Clue checkpoint exists; selecting discount then ordinary paid reroll consumes one Key use total; declining preserves usage. |
| Independence | OtherWorld0Clues uses printed reroll then discounted reroll or reverse order; both limited independently; later test gets one new printed reroll but no new round discount; same die may change through distinct effects, then finish once. |
| Round reset | Exhaust discount, finish current checkpoints, legitimately advance round: discount available again. Attempt round advance with an active test rejects and preserves both ledgers; forged turn/usage changes reject on restore. Round reset alone never refreshes the same test's used free reroll. |
| Statue | With0Clues prevent ordinary encounter/board Horror/Mythos loss; both uses consumed; decline consumes neither; used Key still permits paid Statue; used Statue gives no discounted prevention; loss/action/seat resumes once. |
| Norman/Nightmares | All four Norman action costs; cost1 does not consume both abilities; insufficient Sanity rejects; rollback after invalid Monster shuffle retains both ledgers and holdings. Nightmares0Clues pay/decline/restored seat progression; no extra Madness/loss. |
| Group | Costs1 and2; mixed contributors and zero-Clue holder; Key holder Lead vs colleague; wrong actor rejects consent; decline returns Lead choice; forged/replayed proposal/stage/options reject before payment/RNG; no-solved branch unchanged; IDs with colons safe; physical pools/Mysteries conserved. |
| Counting and boundaries | Normal/Blessed/Cursed; Glass six weighting and totals>dice; GateBox initial pool/closure unchanged; Key on teammate offers no personal options; fixed rolls and non-OtherWorld get no printed reroll; nested ambush and applicable Trish reject before RNG; one-die Trish case remains legal. |
| Trusted changes/restoration | JSON before/after each free/discount use, pending Statue/Nightmares/group consent and subsequent test; Item discard removes options without refreshing usage; inserted/removed/substituted/duplicated definition or physical copy, changed usage/version/dice/source/stage/cost/options, missing binding and shallow clone mutations reject without effects/RNG. |
| Acquisition | Exact Key named/PuzzleBox gain; invalid descriptor/copy rejects before shuffle; held-elsewhere named search shuffles without new reward; Item discard conserves Artifact zones; no new action authorization. |
| Actual transport/UI | Two-client owner choices, wrong-owner rejection, disconnect/reconnect during zero-cost reroll and group consent, visible actual costs/results, no private tuple/deck/held-token leakage. Browser Norman discount toggle and one owner consent path. |

Run focused engine/content/protocol tests in package cwd and actual Colyseus room tests; finish strictly sequential pnpm lint, typecheck, test, build, default/Norman/Spell Playwright plus the targeted new Key browser config. Preserve pnpm10.28.0 cached launcher and permitted loopback. Sole independent reviewer at runtime end; substantive code findings require failing repro tests and fixes. Dirty originals require exact own already-applied patches and reverse --check; checks certify combined workspace, not clean checkout without prerequisites.

## Design completion check

Every audit decision has a concrete outcome: zero-cost availability, five consumers, Norman order, guarded Trish/nested Combat boundaries, holder consent for group use, independent round/per-test usage, exact source/version/absence and trusted discard policy, legacy fail-closed, co-possession and public/private projection. No runtime implementation is approved as complete or represented as passing by this document. Current iteration is complete only after independent document review, required regression checks, scoped documentation commit and automation memory.
