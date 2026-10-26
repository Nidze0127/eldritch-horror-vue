# Rally Asset deck lifecycle design

Small live caller fix, self-reviewed and self-approved under explicit user delegation on 2026-10-26.

## Intent and evidence
Rally the People yellow05 grants the Lead one random Ally Asset from the deck. Author viewed the actual mythos_yellow_05.webp. Publisher Reference Guide printed p5 Discarding says empty decks immediately shuffle their discard to form a new deck; p6 trait gains and p10 Search retain bottom-first search and post-search shuffle. Read the existing publisher-authored PDF at .superpowers/rally-search/reference.pdf with bundled pypdf, explicit UTF-8; provenance is recorded in the prior rally-search spec. Existing gainEncounterItem already recycles before and after search; gainAllyAssetFromDeck does neither.

## Approach and constraints
Selected: reuse recycleEncounterAssets on the cloned working state before calculating search indices and after award, including no-result completion. An end-only fix leaves restored empty decks searching unshuffled discards. A generic search rewrite would broaden unrelated callers unnecessarily. Preserve existing search shuffle contract and bottom-first/discard fallback, owner authorization, Event completion, physical IDs, hidden order and reserve/held exclusion. Recycling failure returns RANDOM_INPUT_REQUIRED without publishing partial gain or completing the Event. Pre-search trait validation remains before randomness. No new packages/API/cards/readiness changes, worktree, push, merge, publication or schedule changes.

## Acceptance
Live ADVANCE_MYTHOS tests cover last-card post-recycle, restored empty pre-recycle selecting from shuffled deck, no-Ally recycle, empty discard, invalid recycling permutation and missing recycling RNG with unchanged input and retry. Existing nonempty search behavior remains. Two real-peer cases prove pre/post recycling, restored owner-only completion, conservation, privacy and duplicate rejection. One independent clean-context reviewer; sequential lint/typecheck/test/build and serial default/Norman/Spell Playwright. Dirty source foundations stay outside commits: save only exact own already-applied patches and reverse-check them. Verification covers combined workspace.
