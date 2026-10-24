# From Bad to Worse prevention

## Intent and evidence
Implement the next live prerequisite for ordinary-loss reactions: Whiskey and Bandages during From Bad to Worse. Actual local scans whiskey.webp, bandages.webp and mythos_yellow_17.webp visually verified: discard Item to prevent up to two appropriate resource loss for an investigator on the same space; Mythos loses one Health per Injury, one Sanity per Madness and discards one Clue per Deal.

## Approaches and choice
Reusing the encounter queue would invent an encounter owner/card and risk finishing the wrong phase. A universal damage dispatcher would require migrating unrelated callers. Choose a private, serializable From Bad to Worse loss checkpoint using the existing prevention source enumeration and generic owner-only decision UI. This is a used prerequisite; no Statue admission or dormant general primitive.

## Contract
Before damage, offer each applicable living same-space holder their exact unique physical Item. Allow prevent up to two, prevent one when loss exceeds one, or decline. Declines apply to that physical card for this effect. Keep both resource losses simultaneous; never discard a Clue or advance seats before reactions finish. Store original Mythos ID, recipient, remaining losses, Clue discard amount and declined sources privately. Existing public lifecycle retains remaining seat order. Bind restored choices to original source/owner/decision and card; reject stale/foreign/substituted/duplicated sources without mutation. Resolve damage once, then original physical Clue discard, then defeat continuation or following seat. JSON/reconnect must not replay any effect. Existing unsupported awakening boundaries stay closed. Other ordinary-loss callers and Sanity costs unchanged.

## Verification and limits
Engine RED/GREEN: acceptance/decline/partial, lethal simultaneous loss, source substitution/duplicates/remote/defeated, private projection, original card binding, JSON exactly once and remaining seat order. Real two-peer ownership/private reconnect round trip. Sequential lint/typecheck/test/build and default/Norman/Spell Playwright. No new dependencies, publication, push, merge or schedule change. Preserve dirty originals; commit exact own already-applied patch with reverse check rather than their foundation.

## Self-review and approval
Self-approved under explicit delegated user authority. Reviewed timing, physical conservation, owner privacy and resume boundaries; no unanswered rule requirement. Statue and Cthulhu3 Sea remain unsupported, Cthulhu23/24.
