# Sanctuary acquisition dependency contract

Status: audit only; Sanctuary is not executable. General12 City Service rewards remain closed. This audit follows completed Silver Twilight Ritual acquisition and does not reopen Artifact or Cthulhu work.

## Printed source

Author viewed `apps/web/public/cards/assets/sanctuary.webp`, SHA256 `075583c0921f2af9e268ef90af5d8bd25880c0fcd612531f657ddf52c5348e42`. Sanctuary costs2, is a Service, and permits immediate discard of one Condition on gain, followed by discard of Sanctuary. The optional part is the Condition discard; the Service discard is unconditional. `packages/content/src/assets.generated.ts` agrees. Its current empty engineEffects is not execution support.

## Existing paths and missing continuation

`executeCommand`'s acquire_assets_purchase branch in `packages/engine/src/index.ts` validates total budget and optionally gains a Bank Loan Debt, removes all selected cards from Reserve, refills, loops through gains, then completes one action. Ritual and Private Care are synchronous branches. Sanctuary currently falls through into held Assets without executing its printed text. No Sanctuary descriptor or resumable purchase-gain queue exists.

A descriptor alone would therefore grant an inert Service. Calling discardCondition automatically would also be wrong: the owner may decline or choose any one held Condition, including Debt just gained through the same purchase. Immediate choice must finish before subsequent purchased gain effects continue. The continuation must retain the paid purchase and remaining gain order without charging again, drawing another Debt, gaining earlier cards twice, or finishing the action early.

Use a private purchase-gain checkpoint, copied by executeCommand's explicit privateState clone and retained through JSON/server restore. Store the selected physical cards awaiting gain and the active Service, with a decision binding. Resumed processing validates actor, phase, active source, exact executable descriptor and physical ownership; decline must validate the same source as acceptance. Do not expose the checkpoint through projectStateForPlayer or room Schema.

## Condition lifecycle and privacy

`discardCondition` delegates to `returnConditionToPool`, removing the actual held ID and returning it to `condition:<kind>`. It emits a public front ID. It does not flip the Condition or execute backEffect; `resolveConditionFlip` is a separate path. These existing helpers are the correct discard semantics, but the low-level return helper alone does not establish physical uniqueness across holders/pools. The future caller must validate the selected physical card, including restored or duplicated inventory, before returning it.

The existing `debtTradeDecision` is a useful front-ID selection precedent. `projectStateForPlayer` strips privateState and converts held Condition IDs via publicConditionId, but an owner-visible pendingDecision is cloned with optionIds unchanged. Even its owner must not learn which hidden reverse copy they hold. Offer public front identities and bind each uniquely to a private held physical ID; never put physical Condition IDs, copy numbers or reverse text into options/labels/events. Unknown or ambiguous cards fail before effects. No held Conditions requires no empty-option decision: discard Sanctuary and continue.

## Integration boundaries and proof required

Implement the live Acquire Assets caller first, preserving multi-buy order, Bank Loan ordering, budget, one action, Reserve refill and deterministic empty-deck recycling. Conservation must count pending purchased cards while they are outside Reserve and holdings. A source cannot be bought twice or recycled before its on-gain choice ends. Any recycle failure must leave the command input unchanged.

Add typed content/schema support only together with that caller. `packages/engine/src/encounter-item-rewards.ts` currently rejects immediate effects for Item/Weapon catalogs by enumerating the two existing effect types; adding Sanctuary requires extending this guard so tampered Item/Weapon traits cannot route a new immediate effect through inert reward acquisition. Service encounter grants remain closed until Delivery Service and every possible immediate Service effect is executable.

Required RED/GREEN cases for the implementation: accept each Condition kind without reverse effects; decline; no Conditions; Bank Loan Debt selection; multi-purchase before/after Sanctuary; JSON resume; owner/injection/replay rejection; source and Condition substitution/duplication on accept and decline; one action and gain events exactly once; exhausted-deck recycle rollback and final Reserve fill; public front-only projection. A real two-peer test must restore/reconnect at the Sanctuary choice and confirm guest privacy and synchronization. This audit adds no tests or gameplay and claims no RED/GREEN cycle.

Implementation follow-up: see sanctuary-gain.md for the completed live Acquire Assets queue and optional discard. This document remains the historical dependency audit; General12 and Delivery Service remain closed.
